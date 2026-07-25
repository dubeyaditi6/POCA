package com.poca.specialist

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

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class SpecialistIntegrationTest {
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
                          "email": "specialist-user-${System.nanoTime()}@example.com",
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
    fun `create list update and delete specialist`() {
        val createResponse =
            mockMvc
                .post("/api/v1/specialists") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "fullName": "Dr. Jane Smith",
                          "specialty": "Medical Oncology",
                          "organization": "City Hospital",
                          "phoneNumber": "555-0100",
                          "email": "jane@hospital.org",
                          "lastAppointmentDate": "2026-06-01",
                          "nextAppointmentDate": "2026-08-15"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.fullName") { value("Dr. Jane Smith") }
                    jsonPath("$.specialty") { value("Medical Oncology") }
                }.andReturn()
                .response.contentAsString

        val specialistId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing specialist id")

        mockMvc
            .get("/api/v1/specialists") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].fullName") { value("Dr. Jane Smith") }
            }

        mockMvc
            .get("/api/v1/specialists") {
                header("Authorization", "Bearer $token")
                param("specialty", "cardio")
            }.andExpect {
                status { isOk() }
                jsonPath("$.length()") { value(0) }
            }

        mockMvc
            .get("/api/v1/specialists") {
                header("Authorization", "Bearer $token")
                param("specialty", "onco")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].id") { value(specialistId) }
            }

        mockMvc
            .put("/api/v1/specialists/$specialistId") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "fullName": "Dr. Jane Smith",
                      "specialty": "Radiation Oncology",
                      "organization": "City Hospital"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.specialty") { value("Radiation Oncology") }
            }

        mockMvc
            .delete("/api/v1/specialists/$specialistId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNoContent() }
            }

        mockMvc
            .get("/api/v1/specialists/$specialistId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNotFound() }
            }
    }

    @Test
    fun `specialists require authentication`() {
        mockMvc
            .get("/api/v1/specialists")
            .andExpect {
                status { isUnauthorized() }
            }
    }

    @Test
    fun `user cannot access another users specialist`() {
        val otherUserResponse =
            mockMvc
                .post("/api/v1/auth/register") {
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "email": "other-user-${System.nanoTime()}@example.com",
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
                .post("/api/v1/specialists") {
                    header("Authorization", "Bearer $otherToken")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "fullName": "Dr. Other",
                          "specialty": "Oncology"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val specialistId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing specialist id")

        mockMvc
            .get("/api/v1/specialists/$specialistId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNotFound() }
            }
    }

    @Test
    fun `create rejects invalid payload`() {
        mockMvc
            .post("/api/v1/specialists") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "fullName": "",
                      "specialty": "Oncology",
                      "email": "not-an-email"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isBadRequest() }
                jsonPath("$.message") { value("Validation failed") }
            }
    }
}
