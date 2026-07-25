package com.poca.document

import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.delete
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.springframework.test.web.servlet.put
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.header
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import java.nio.file.Files

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class MedicalDocumentIntegrationTest {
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

        private lateinit var storageDir: String

        @JvmStatic
        @DynamicPropertySource
        fun configureProperties(registry: DynamicPropertyRegistry) {
            storageDir = Files.createTempDirectory("poca-documents-test").toString()
            registry.add("spring.datasource.url", postgres::getJdbcUrl)
            registry.add("spring.datasource.username", postgres::getUsername)
            registry.add("spring.datasource.password", postgres::getPassword)
            registry.add("poca.security.jwt-secret") { "test-jwt-secret-key-with-at-least-32-characters" }
            registry.add("poca.documents.storage.local.base-path") { storageDir }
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
                          "email": "document-user-${System.nanoTime()}@example.com",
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
    fun `upload list filter update download and delete document`() {
        val portalResponse =
            mockMvc
                .post("/api/v1/portal-connections") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "portalName": "MyChart",
                          "portalUrl": "https://mychart.example.com",
                          "uploadUrl": "https://mychart.example.com/upload"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                }.andReturn()
                .response.contentAsString

        val portalId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(portalResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing portal id")

        val metadata =
            """
            {
              "displayName": "CT Chest Report",
              "documentType": "CT_REPORT",
              "dateOfService": "2026-03-01",
              "facility": "City Cancer Center",
              "notes": "Baseline scan",
              "tags": ["baseline", "chest"],
              "portalConnectionId": "$portalId"
            }
            """.trimIndent()

        val createResponse =
            mockMvc
                .perform(
                    multipart("/api/v1/documents")
                        .file(
                            MockMultipartFile(
                                "file",
                                "ct-report.pdf",
                                "application/pdf",
                                "%PDF-1.4\n% POCA test document".toByteArray(),
                            ),
                        ).file(
                            MockMultipartFile(
                                "metadata",
                                "",
                                "application/json",
                                metadata.toByteArray(),
                            ),
                        ).header("Authorization", "Bearer $token"),
                ).andExpect(status().isOk)
                .andExpect(jsonPath("$.displayName").value("CT Chest Report"))
                .andExpect(jsonPath("$.documentType").value("CT_REPORT"))
                .andExpect(jsonPath("$.tags[0]").value("baseline"))
                .andReturn()
                .response.contentAsString

        val documentId =
            Regex(""""id"\s*:\s*"([^"]+)"""")
                .find(createResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing document id")

        mockMvc
            .get("/api/v1/documents") {
                header("Authorization", "Bearer $token")
                param("documentType", "CT_REPORT")
                param("search", "chest")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].id") { value(documentId) }
            }

        mockMvc
            .get("/api/v1/documents/$documentId/download") {
                header("Authorization", "Bearer $token")
                param("inline", "true")
            }.andExpect {
                status { isOk() }
                header { string("Content-Type", "application/pdf") }
            }

        mockMvc
            .put("/api/v1/documents/$documentId") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "displayName": "Updated CT Chest Report",
                      "documentType": "CT_REPORT",
                      "tags": ["baseline", "follow-up"]
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.displayName") { value("Updated CT Chest Report") }
                jsonPath("$.tags[1]") { value("follow-up") }
            }

        mockMvc
            .delete("/api/v1/documents/$documentId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNoContent() }
            }

        mockMvc
            .get("/api/v1/documents/$documentId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNotFound() }
            }
    }
}
