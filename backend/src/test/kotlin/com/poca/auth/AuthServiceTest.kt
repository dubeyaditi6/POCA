package com.poca.auth

import com.poca.common.ConflictException
import com.poca.security.JwtService
import com.poca.user.AccountHolderType
import com.poca.user.User
import com.poca.user.UserRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.Mock
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.any
import org.mockito.kotlin.never
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import org.springframework.security.authentication.AuthenticationManager
import org.springframework.security.crypto.password.PasswordEncoder
import java.util.Optional
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class AuthServiceTest {
    @Mock
    private lateinit var userRepository: UserRepository

    @Mock
    private lateinit var passwordResetTokenRepository: PasswordResetTokenRepository

    @Mock
    private lateinit var passwordEncoder: PasswordEncoder

    @Mock
    private lateinit var jwtService: JwtService

    @Mock
    private lateinit var authenticationManager: AuthenticationManager

    private lateinit var authService: AuthService

    @BeforeEach
    fun setUp() {
        authService =
            AuthService(
                userRepository = userRepository,
                passwordResetTokenRepository = passwordResetTokenRepository,
                passwordEncoder = passwordEncoder,
                jwtService = jwtService,
                authenticationManager = authenticationManager,
                passwordResetExpirationMs = 3_600_000,
                frontendBaseUrl = "http://localhost:5173",
                exposeResetUrlInResponse = true,
            )
    }

    @Test
    fun `register creates user with hashed password`() {
        val request =
            RegisterRequest(
                email = "Patient@Example.com",
                password = "password123",
                accountHolderType = AccountHolderType.PATIENT,
            )
        val userId = UUID.randomUUID()

        whenever(userRepository.existsByEmailIgnoreCase("patient@example.com")).thenReturn(false)
        whenever(passwordEncoder.encode("password123")).thenReturn("hashed-password")
        whenever(userRepository.save(any())).thenAnswer { invocation ->
            val user = invocation.arguments[0] as User
            User(
                id = userId,
                email = user.email,
                passwordHash = user.passwordHash,
                accountHolderType = user.accountHolderType,
            )
        }
        whenever(jwtService.generateToken(userId.toString(), "patient@example.com")).thenReturn("jwt-token")
        whenever(jwtService.expirationMs()).thenReturn(86400000)

        val response = authService.register(request)

        assertEquals("jwt-token", response.accessToken)
        assertEquals("patient@example.com", response.user.email)
        assertEquals(AccountHolderType.PATIENT, response.user.accountHolderType)
        verify(passwordEncoder).encode("password123")
    }

    @Test
    fun `register rejects duplicate email`() {
        whenever(userRepository.existsByEmailIgnoreCase("patient@example.com")).thenReturn(true)

        assertThrows(ConflictException::class.java) {
            authService.register(
                RegisterRequest(
                    email = "patient@example.com",
                    password = "password123",
                ),
            )
        }

        verify(userRepository, never()).save(any())
    }

    @Test
    fun `forgot password returns reset url in dev for existing user`() {
        val userId = UUID.randomUUID()
        val user =
            User(
                id = userId,
                email = "patient@example.com",
                passwordHash = "hash",
            )

        whenever(userRepository.findByEmailIgnoreCase("patient@example.com")).thenReturn(user)
        whenever(passwordResetTokenRepository.save(any())).thenAnswer { it.arguments[0] }

        val response = authService.forgotPassword(ForgotPasswordRequest("patient@example.com"))

        assertNotNull(response.resetUrl)
        verify(passwordResetTokenRepository).save(any())
    }

    @Test
    fun `forgot password hides reset url for unknown email`() {
        whenever(userRepository.findByEmailIgnoreCase("missing@example.com")).thenReturn(null)

        val response = authService.forgotPassword(ForgotPasswordRequest("missing@example.com"))

        assertNull(response.resetUrl)
        verify(passwordResetTokenRepository, never()).save(any())
    }
}
