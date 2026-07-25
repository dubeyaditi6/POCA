package com.poca.medication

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
class MedicationIntegrationTest {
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
                          "email": "medication-user-${System.nanoTime()}@example.com",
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
    fun `create list filter search get update and delete medication`() {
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

        val startDate = LocalDate.of(2026, 1, 15)

        val createResponse =
            mockMvc
                .post("/api/v1/medications") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "medicationName": "Tamoxifen",
                          "dosage": "20",
                          "unit": "mg",
                          "frequency": "Once daily",
                          "instructions": "Take with food",
                          "specialistId": "$specialistId",
                          "startDate": "$startDate",
                          "purpose": "Hormone therapy",
                          "sideEffectsNotes": "Mild nausea"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.medicationName") { value("Tamoxifen") }
                    jsonPath("$.status") { value("ACTIVE") }
                    jsonPath("$.specialist.fullName") { value("Dr. Jane Smith") }
                }.andReturn()
                .response.contentAsString

        val medicationId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing medication id")

        mockMvc
            .get("/api/v1/medications") {
                header("Authorization", "Bearer $token")
                param("filter", "ACTIVE")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].id") { value(medicationId) }
            }

        mockMvc
            .get("/api/v1/medications") {
                header("Authorization", "Bearer $token")
                param("filter", "ACTIVE")
                param("name", "tam")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].medicationName") { value("Tamoxifen") }
            }

        mockMvc
            .get("/api/v1/medications/$medicationId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$.instructions") { value("Take with food") }
            }

        mockMvc
            .put("/api/v1/medications/$medicationId") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "medicationName": "Tamoxifen",
                      "dosage": "20",
                      "unit": "mg",
                      "frequency": "Once daily",
                      "startDate": "$startDate",
                      "status": "COMPLETED",
                      "endDate": "2026-06-01"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.status") { value("COMPLETED") }
            }

        mockMvc
            .get("/api/v1/medications") {
                header("Authorization", "Bearer $token")
                param("filter", "PAST")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].id") { value(medicationId) }
            }

        mockMvc
            .get("/api/v1/medications") {
                header("Authorization", "Bearer $token")
                param("filter", "ACTIVE")
            }.andExpect {
                status { isOk() }
                jsonPath("$.length()") { value(0) }
            }

        mockMvc
            .delete("/api/v1/medications/$medicationId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNoContent() }
            }

        mockMvc
            .get("/api/v1/medications/$medicationId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNotFound() }
            }
    }

    @Test
    fun `cannot access another users medication`() {
        val otherUserResponse =
            mockMvc
                .post("/api/v1/auth/register") {
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "email": "other-medication-user-${System.nanoTime()}@example.com",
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
                .post("/api/v1/medications") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "medicationName": "Private med",
                          "dosage": "10",
                          "unit": "mg",
                          "frequency": "Daily",
                          "startDate": "2026-01-01"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val medicationId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing medication id")

        mockMvc
            .get("/api/v1/medications/$medicationId") {
                header("Authorization", "Bearer $otherToken")
            }.andExpect {
                status { isNotFound() }
            }
    }
}
