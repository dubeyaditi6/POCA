package com.poca.timeline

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
class TimelineIntegrationTest {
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
                          "email": "timeline-user-${System.nanoTime()}@example.com",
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
    fun `timeline includes generated and manual events`() {
        val appointmentDate = LocalDate.now().plusDays(10)

        mockMvc
            .post("/api/v1/appointments") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "title": "Oncology follow-up",
                      "appointmentDate": "$appointmentDate",
                      "startTime": "10:00:00",
                      "appointmentType": "Follow-up"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
            }

        val manualResponse =
            mockMvc
                .post("/api/v1/timeline/manual-events") {
                    header("Authorization", "Bearer $token")
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "eventType": "DIAGNOSIS",
                          "title": "Initial diagnosis",
                          "eventDate": "2026-01-10",
                          "description": "Confirmed by pathology"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.title") { value("Initial diagnosis") }
                }.andReturn()
                .response.contentAsString

        mockMvc
            .get("/api/v1/timeline") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$.length()") { value(2) }
            }

        mockMvc
            .get("/api/v1/timeline") {
                header("Authorization", "Bearer $token")
                param("category", "MANUAL")
            }.andExpect {
                status { isOk() }
                jsonPath("$[0].category") { value("MANUAL") }
            }

        val eventKey =
            Regex(""""eventKey"\s*:\s*"([^"]+)"""")
                .find(manualResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing event key")

        mockMvc
            .get("/api/v1/timeline/events/detail") {
                header("Authorization", "Bearer $token")
                param("eventKey", eventKey)
            }.andExpect {
                status { isOk() }
                jsonPath("$.details[0].label") { value("Event type") }
            }

        val manualId =
            Regex(""""sourceId"\s*:\s*"([^"]+)"""")
                .find(manualResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing manual id")

        mockMvc
            .put("/api/v1/timeline/manual-events/$manualId") {
                header("Authorization", "Bearer $token")
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "eventType": "DIAGNOSIS",
                      "title": "Updated diagnosis event",
                      "eventDate": "2026-01-10"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.title") { value("Updated diagnosis event") }
            }

        mockMvc
            .delete("/api/v1/timeline/manual-events/$manualId") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isNoContent() }
            }
    }
}
