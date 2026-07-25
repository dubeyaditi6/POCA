package com.poca.appointment

import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.springframework.test.web.servlet.put
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.LocalDate

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class AppointmentIntegrationTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    private lateinit var token: String

    companion object {
        @Container
        @JvmStatic
        val postgres =
            PostgreSQLContainer("postgres:16-alpine")
                .withDatabaseName("poca_test")
                .withUsername("poca")
                .withPassword("test")

        @JvmStatic
        @DynamicPropertySource
        fun configureProperties(registry: DynamicPropertyRegistry) {
            registry.add("spring.datasource.url", postgres::getJdbcUrl)
            registry.add("spring.datasource.username", postgres::getUsername)
            registry.add("spring.datasource.password", postgres::getPassword)
            registry.add(
                "poca.security.jwt-secret",
            ) { "test-jwt-secret-key-with-at-least-32-characters" }
        }
    }

    @BeforeEach
    fun registerUser() {
        val response =
            mockMvc
                .post("/api/v1/auth/register") {
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "email": "appointment-user-${System.nanoTime()}@example.com",
                          "password": "password123"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        token =
            Regex(""""accessToken"\s*:\s*"([^"]+)"""")
                .find(response)
                ?.groupValues
                ?.get(1)
                ?: error("Missing access token")
    }

    @Test
    fun `create list filter update and delete appointment`() {
        val specialistResponse =
            mockMvc
                .post("/api/v1/specialists") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "fullName": "Dr. Jane Smith",
                          "specialty": "Oncology"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val specialistId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(specialistResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing specialist id")

        val appointmentDate = LocalDate.now().plusDays(7)

        val createResponse =
            mockMvc
                .post("/api/v1/appointments") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "title": "Oncology follow-up",
                          "appointmentDate": "$appointmentDate",
                          "startTime": "10:30:00",
                          "endTime": "11:00:00",
                          "appointmentType": "Follow-up",
                          "specialistId": "$specialistId",
                          "location": "City Cancer Center",
                          "preparationNotes": "Bring recent labs",
                          "questionsToAsk": "Discuss side effects"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.title") { value("Oncology follow-up") }
                    jsonPath("$.status") { value("SCHEDULED") }
                    jsonPath("$.specialist.fullName") { value("Dr. Jane Smith") }
                }.andReturn()
                .response.contentAsString

        val appointmentId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing appointment id")

        mockMvc
            .get("/api/v1/appointments/upcoming") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].id") { value(appointmentId) }
            }

        mockMvc
            .get("/api/v1/appointments") {
                header("Authorization", "Bearer $token")
                param("filter", "UPCOMING")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].id") { value(appointmentId) }
            }

        mockMvc
            .put("/api/v1/appointments/$appointmentId") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "title": "Oncology follow-up",
                      "appointmentDate": "$appointmentDate",
                      "startTime": "10:30:00",
                      "appointmentType": "Follow-up",
                      "status": "COMPLETED",
                      "appointmentNotes": "Discussed treatment plan"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.status") { value("COMPLETED") }
            }

        mockMvc
            .get("/api/v1/appointments") {
                header("Authorization", "Bearer $token")
                param("filter", "COMPLETED")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].status") { value("COMPLETED") }
            }

        mockMvc
            .delete("/api/v1/appointments/$appointmentId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNoContent() }
            }
    }

    @Test
    fun `appointments require authentication`() {
        mockMvc
            .get("/api/v1/appointments")
            .andExpect {
                status { isUnauthorized() }
            }
    }

    @Test
    fun `user cannot access another users appointment`() {
        val otherUserResponse =
            mockMvc
                .post("/api/v1/auth/register") {
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "email": "other-appointment-${System.nanoTime()}@example.com",
                          "password": "password123"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val otherToken =
            Regex(""""accessToken"\s*:\s*"([^"]+)"""")
                .find(otherUserResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing access token")

        val createResponse =
            mockMvc
                .post("/api/v1/appointments") {
                    header("Authorization", "Bearer $otherToken")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "title": "Private visit",
                          "appointmentDate": "${LocalDate.now().plusDays(3)}",
                          "startTime": "09:00:00",
                          "appointmentType": "Consultation"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val appointmentId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing appointment id")

        mockMvc
            .get("/api/v1/appointments/$appointmentId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNotFound() }
            }
    }
}
