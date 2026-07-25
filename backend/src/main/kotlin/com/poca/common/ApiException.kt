package com.poca.common

import org.springframework.http.HttpStatus
import java.time.Instant

data class FieldErrorResponse(
    val field: String,
    val message: String,
)

data class ErrorResponse(
    val status: Int,
    val error: String,
    val message: String,
    val timestamp: Instant = Instant.now(),
    val errors: List<FieldErrorResponse>? = null,
)

open class ApiException(
    val status: HttpStatus,
    override val message: String,
) : RuntimeException(message)

class ConflictException(message: String) : ApiException(HttpStatus.CONFLICT, message)

class UnauthorizedException(message: String) : ApiException(HttpStatus.UNAUTHORIZED, message)

class BadRequestException(message: String) : ApiException(HttpStatus.BAD_REQUEST, message)
