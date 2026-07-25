package com.poca.config

import com.fasterxml.jackson.databind.ObjectMapper
import com.poca.common.ErrorResponse
import com.poca.security.AppUserDetailsService
import com.poca.security.JwtAuthenticationFilter
import jakarta.annotation.PostConstruct
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.security.access.AccessDeniedException
import org.springframework.security.authentication.AuthenticationManager
import org.springframework.security.authentication.ProviderManager
import org.springframework.security.authentication.dao.DaoAuthenticationProvider
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.core.AuthenticationException
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.access.AccessDeniedHandler
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter
import org.springframework.stereotype.Component

@Configuration
@EnableWebSecurity
class SecurityConfig(
    private val jwtAuthenticationFilter: JwtAuthenticationFilter,
    private val appUserDetailsService: AppUserDetailsService,
    private val authenticationEntryPoint: JsonAuthenticationEntryPoint,
    private val accessDeniedHandler: JsonAccessDeniedHandler,
) {
    @Bean
    fun passwordEncoder(): PasswordEncoder = BCryptPasswordEncoder()

    @Bean
    fun authenticationManager(passwordEncoder: PasswordEncoder): AuthenticationManager {
        val provider = DaoAuthenticationProvider()
        provider.setUserDetailsService(appUserDetailsService)
        provider.setPasswordEncoder(passwordEncoder)
        return ProviderManager(provider)
    }

    @Bean
    fun securityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http
            .csrf { it.disable() }
            .cors { }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests { auth ->
                auth
                    .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/v1/health").permitAll()
                    .requestMatchers(
                        HttpMethod.POST,
                        "/api/v1/auth/register",
                        "/api/v1/auth/login",
                        "/api/v1/auth/forgot-password",
                        "/api/v1/auth/reset-password",
                    ).permitAll()
                    .anyRequest().authenticated()
            }
            .exceptionHandling { exceptions ->
                exceptions
                    .authenticationEntryPoint(authenticationEntryPoint)
                    .accessDeniedHandler(accessDeniedHandler)
            }
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter::class.java)

        return http.build()
    }
}

@Component
class StartupSecurityValidator(
    @Value("\${spring.profiles.active:dev}") private val activeProfiles: String,
    @Value("\${poca.security.jwt-secret}") private val jwtSecret: String,
    @Value("\${spring.datasource.password}") private val dbPassword: String,
) {
    @PostConstruct
    fun validate() {
        if (activeProfiles.split(",").any { it.trim().equals("dev", ignoreCase = true) }) {
            return
        }

        val issues = mutableListOf<String>()

        if (jwtSecret.length < 32 || jwtSecret.contains("replace-with-long-random", ignoreCase = true)) {
            issues.add("JWT_SECRET must be at least 32 characters and not use the local-dev placeholder")
        }

        if (dbPassword == "change-me-local-only") {
            issues.add("DB_PASSWORD must not use the local-dev placeholder")
        }

        if (issues.isNotEmpty()) {
            throw IllegalStateException(
                "Refusing to start outside the dev profile with insecure configuration: ${issues.joinToString("; ")}",
            )
        }
    }
}

@Component
class JsonAuthenticationEntryPoint(
    private val objectMapper: ObjectMapper,
) : AuthenticationEntryPoint {
    override fun commence(
        request: HttpServletRequest,
        response: HttpServletResponse,
        authException: AuthenticationException,
    ) {
        writeJsonError(objectMapper, response, HttpStatus.UNAUTHORIZED, "Authentication required")
    }
}

@Component
class JsonAccessDeniedHandler(
    private val objectMapper: ObjectMapper,
) : AccessDeniedHandler {
    override fun handle(
        request: HttpServletRequest,
        response: HttpServletResponse,
        accessDeniedException: AccessDeniedException,
    ) {
        writeJsonError(objectMapper, response, HttpStatus.FORBIDDEN, "Access denied")
    }
}

private fun writeJsonError(
    objectMapper: ObjectMapper,
    response: HttpServletResponse,
    status: HttpStatus,
    message: String,
) {
    response.status = status.value()
    response.contentType = MediaType.APPLICATION_JSON_VALUE
    objectMapper.writeValue(
        response.outputStream,
        ErrorResponse(
            status = status.value(),
            error = status.reasonPhrase,
            message = message,
        ),
    )
}
