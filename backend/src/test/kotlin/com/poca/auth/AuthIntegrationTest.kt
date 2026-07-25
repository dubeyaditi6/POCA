package com.poca.auth

import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class AuthIntegrationTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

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

    @Test
    fun `register login and access protected endpoint`() {
        val registerBody =
            """
            {
              "email": "caregiver@example.com",
              "password": "password123",
              "accountHolderType": "CAREGIVER"
            }
            """.trimIndent()

        val registerResponse =
            mockMvc
                .post("/api/v1/auth/register") {
                    contentType = MediaType.APPLICATION_JSON
                    content = registerBody
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.accessToken") { exists() }
                    jsonPath("$.user.email") { value("caregiver@example.com") }
                }.andReturn()
                .response.contentAsString

        val token =
            Regex(""""accessToken"\s*:\s*"([^"]+)"""")
                .find(registerResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing access token")

        mockMvc
            .post("/api/v1/auth/login") {
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "email": "caregiver@example.com",
                      "password": "password123"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.accessToken") { exists() }
            }

        mockMvc
            .get("/api/v1/auth/me") {
                header("Authorization", "Bearer $token")
            }.andExpect {
                status { isOk() }
                jsonPath("$.email") { value("caregiver@example.com") }
                jsonPath("$.accountHolderType") { value("CAREGIVER") }
            }
    }

    @Test
    fun `register rejects duplicate email`() {
        val body =
            """
            {
              "email": "duplicate@example.com",
              "password": "password123"
            }
            """.trimIndent()

        mockMvc
            .post("/api/v1/auth/register") {
                contentType = MediaType.APPLICATION_JSON
                content = body
            }.andExpect {
                status { isOk() }
            }

        mockMvc
            .post("/api/v1/auth/register") {
                contentType = MediaType.APPLICATION_JSON
                content = body
            }.andExpect {
                status { isConflict() }
                jsonPath("$.message") { value("An account with this email already exists") }
            }
    }

    @Test
    fun `login rejects invalid password`() {
        mockMvc
            .post("/api/v1/auth/register") {
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "email": "login-user@example.com",
                      "password": "password123"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
            }

        mockMvc
            .post("/api/v1/auth/login") {
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "email": "login-user@example.com",
                      "password": "wrong-password"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isUnauthorized() }
                jsonPath("$.message") { value("Invalid email or password") }
            }
    }

    @Test
    fun `me requires authentication`() {
        mockMvc
            .get("/api/v1/auth/me")
            .andExpect {
                status { isUnauthorized() }
            }
    }

    @Test
    fun `forgot and reset password flow`() {
        mockMvc
            .post("/api/v1/auth/register") {
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "email": "reset-flow@example.com",
                      "password": "old-password"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
            }

        val forgotResponse =
            mockMvc
                .post("/api/v1/auth/forgot-password") {
                    contentType = MediaType.APPLICATION_JSON
                    content =
                        """
                        {
                          "email": "reset-flow@example.com"
                        }
                        """.trimIndent()
                }.andExpect {
                    status { isOk() }
                    jsonPath("$.resetUrl") { exists() }
                }.andReturn()
                .response.contentAsString

        val resetUrl =
            Regex(""""resetUrl"\s*:\s*"([^"]+)"""")
                .find(forgotResponse)
                ?.groupValues
                ?.get(1)
                ?: error("Missing reset URL")

        val token =
            Regex("""token=([^"]+)""")
                .find(resetUrl)
                ?.groupValues
                ?.get(1)
                ?: error("Missing reset token")

        mockMvc
            .post("/api/v1/auth/reset-password") {
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "token": "$token",
                      "password": "new-password123"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
                jsonPath("$.message") { value("Password updated. You can log in with your new password.") }
            }

        mockMvc
            .post("/api/v1/auth/login") {
                contentType = MediaType.APPLICATION_JSON
                content =
                    """
                    {
                      "email": "reset-flow@example.com",
                      "password": "new-password123"
                    }
                    """.trimIndent()
            }.andExpect {
                status { isOk() }
            }
    }
}
