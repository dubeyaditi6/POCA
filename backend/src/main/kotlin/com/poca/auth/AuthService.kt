package com.poca.auth

import com.poca.common.BadRequestException
import com.poca.common.ConflictException
import com.poca.common.UnauthorizedException
import com.poca.security.JwtService
import com.poca.user.AccountHolderType
import com.poca.user.User
import com.poca.user.UserRepository
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.authentication.AuthenticationManager
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Instant
import java.util.Base64

@Service
class AuthService(
    private val userRepository: UserRepository,
    private val passwordResetTokenRepository: PasswordResetTokenRepository,
    private val passwordEncoder: PasswordEncoder,
    private val jwtService: JwtService,
    private val authenticationManager: AuthenticationManager,
    @Value("\${poca.auth.password-reset-expiration-ms:3600000}") private val passwordResetExpirationMs: Long,
    @Value("\${poca.auth.frontend-base-url:http://localhost:5173}") private val frontendBaseUrl: String,
    @Value("\${poca.auth.expose-reset-url-in-response:false}") private val exposeResetUrlInResponse: Boolean,
) {
    @Transactional
    fun register(request: RegisterRequest): AuthResponse {
        val normalizedEmail = request.email.trim().lowercase()

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ConflictException("An account with this email already exists")
        }

        val user =
            userRepository.save(
                User(
                    email = normalizedEmail,
                    passwordHash = passwordEncoder.encode(request.password),
                    accountHolderType = request.accountHolderType,
                ),
            )

        return buildAuthResponse(user)
    }

    fun login(request: LoginRequest): AuthResponse {
        val normalizedEmail = request.email.trim().lowercase()

        authenticationManager.authenticate(
            UsernamePasswordAuthenticationToken(normalizedEmail, request.password),
        )

        val user =
            userRepository.findByEmailIgnoreCase(normalizedEmail)
                ?: throw UnauthorizedException("Invalid email or password")

        return buildAuthResponse(user)
    }

    fun currentUser(email: String): UserResponse {
        val user =
            userRepository.findByEmailIgnoreCase(email)
                ?: throw UnauthorizedException("Authentication required")

        return UserResponse(
            id = user.id.toString(),
            email = user.email,
            accountHolderType = user.accountHolderType,
        )
    }

    @Transactional
    fun forgotPassword(request: ForgotPasswordRequest): ForgotPasswordResponse {
        val normalizedEmail = request.email.trim().lowercase()
        val user = userRepository.findByEmailIgnoreCase(normalizedEmail)
        var resetUrl: String? = null

        if (user != null) {
            passwordResetTokenRepository.invalidateActiveTokensForUser(user.id, Instant.now())
            val rawToken = generateResetToken()
            passwordResetTokenRepository.save(
                PasswordResetToken(
                    user = user,
                    tokenHash = hashToken(rawToken),
                    expiresAt = Instant.now().plusMillis(passwordResetExpirationMs),
                ),
            )

            if (exposeResetUrlInResponse) {
                resetUrl = "$frontendBaseUrl/reset-password?token=$rawToken"
            }
        }

        return ForgotPasswordResponse(
            message = "If an account exists for that email, password reset instructions have been sent.",
            resetUrl = resetUrl,
        )
    }

    @Transactional
    fun resetPassword(request: ResetPasswordRequest): MessageResponse {
        val token =
            passwordResetTokenRepository.findByTokenHash(hashToken(request.token.trim()))
                ?: throw BadRequestException("Invalid or expired reset link")

        if (!token.isValid()) {
            throw BadRequestException("Invalid or expired reset link")
        }

        val user =
            userRepository.findById(token.user.id).orElseThrow {
                BadRequestException("Invalid or expired reset link")
            }

        user.passwordHash = passwordEncoder.encode(request.password)
        userRepository.save(user)
        token.usedAt = Instant.now()
        passwordResetTokenRepository.save(token)

        return MessageResponse("Password updated. You can log in with your new password.")
    }

    private fun generateResetToken(): String {
        val bytes = ByteArray(32)
        SecureRandom().nextBytes(bytes)
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
    }

    private fun hashToken(token: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(token.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun buildAuthResponse(user: User): AuthResponse {
        val token = jwtService.generateToken(user.id.toString(), user.email)

        return AuthResponse(
            accessToken = token,
            expiresInMs = jwtService.expirationMs(),
            user =
                UserResponse(
                    id = user.id.toString(),
                    email = user.email,
                    accountHolderType = user.accountHolderType,
                ),
        )
    }
}

data class RegisterRequest(
    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Email must be valid")
    val email: String,
    @field:NotBlank(message = "Password is required")
    @field:Size(min = 8, message = "Password must be at least 8 characters")
    val password: String,
    val accountHolderType: AccountHolderType = AccountHolderType.PATIENT,
)

data class LoginRequest(
    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Email must be valid")
    val email: String,
    @field:NotBlank(message = "Password is required")
    val password: String,
)

data class UserResponse(
    val id: String,
    val email: String,
    val accountHolderType: AccountHolderType,
)

data class AuthResponse(
    val accessToken: String,
    val tokenType: String = "Bearer",
    val expiresInMs: Long,
    val user: UserResponse,
)

data class ForgotPasswordRequest(
    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Email must be valid")
    val email: String,
)

data class ResetPasswordRequest(
    @field:NotBlank(message = "Reset token is required")
    val token: String,
    @field:NotBlank(message = "Password is required")
    @field:Size(min = 8, message = "Password must be at least 8 characters")
    val password: String,
)

data class ForgotPasswordResponse(
    val message: String,
    val resetUrl: String? = null,
)

data class MessageResponse(
    val message: String,
)
