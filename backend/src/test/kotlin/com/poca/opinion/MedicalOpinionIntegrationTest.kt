package com.poca.opinion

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
class MedicalOpinionIntegrationTest {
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
                          "email": "opinion-user-${System.nanoTime()}@example.com",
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
    fun `create list compare update and delete medical opinion`() {
        val specialistResponse =
            mockMvc
                .post("/api/v1/specialists") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "fullName": "Dr. Jane Smith",
                          "specialty": "Oncology",
                          "organization": "City Cancer Center"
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

        val opinionDate = LocalDate.of(2026, 3, 10)

        val createResponse =
            mockMvc
                .post("/api/v1/medical-opinions") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "opinionLabel": "First Opinion",
                          "opinionDate": "$opinionDate",
                          "specialistId": "$specialistId",
                          "organization": "City Cancer Center",
                          "summary": "Localized disease",
                          "recommendedTreatment": "Surgery first",
                          "supportingReasoning": "Tumor is resectable",
                          "linkedDocuments": [
                            {
                              "documentLabel": "Pathology report",
                              "notes": "Biopsy from March"
                            }
                          ]
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.opinionLabel") { value("First Opinion") }
                    jsonPath("$.linkedDocuments[0].documentLabel") { value("Pathology report") }
                }.andReturn()
                .response.contentAsString

        val firstOpinionId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing opinion id")

        val secondOpinionResponse =
            mockMvc
                .post("/api/v1/medical-opinions") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "opinionLabel": "Second Opinion",
                          "opinionDate": "2026-03-15",
                          "organization": "Regional Cancer Institute",
                          "recommendedTreatment": "Chemotherapy first",
                          "supportingReasoning": "Reduce recurrence risk"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val secondOpinionId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(secondOpinionResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing second opinion id")

        mockMvc
            .get("/api/v1/medical-opinions") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$.length()") { value(2) }
            }

        mockMvc
            .get("/api/v1/medical-opinions/$firstOpinionId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$.summary") { value("Localized disease") }
            }

        mockMvc
            .post("/api/v1/medical-opinions/compare") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "opinionIds": ["$firstOpinionId", "$secondOpinionId"]
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.fields[?(@.field == 'recommendedTreatment')].alignment") { value("DIFFER") }
            }

        mockMvc
            .put("/api/v1/medical-opinions/$firstOpinionId") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "opinionLabel": "First Opinion",
                      "opinionDate": "$opinionDate",
                      "recommendedTreatment": "Chemotherapy first",
                      "summary": "Updated summary"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.summary") { value("Updated summary") }
            }

        mockMvc
            .post("/api/v1/medical-opinions/compare") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "opinionIds": ["$firstOpinionId", "$secondOpinionId"]
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.fields[?(@.field == 'recommendedTreatment')].alignment") { value("AGREE") }
            }

        mockMvc
            .delete("/api/v1/medical-opinions/$firstOpinionId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNoContent() }
            }

        mockMvc
            .get("/api/v1/medical-opinions/$firstOpinionId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNotFound() }
            }
    }

    @Test
    fun `cannot access another users opinion`() {
        val otherUserResponse =
            mockMvc
                .post("/api/v1/auth/register") {
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "email": "other-opinion-user-${System.nanoTime()}@example.com",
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
                .post("/api/v1/medical-opinions") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "opinionLabel": "Private opinion",
                          "opinionDate": "2026-01-01"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val opinionId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing opinion id")

        mockMvc
            .get("/api/v1/medical-opinions/$opinionId") {
                header("Authorization", "Bearer $otherToken")
            }.andExpect {
                status { isNotFound() }
            }
    }
}
