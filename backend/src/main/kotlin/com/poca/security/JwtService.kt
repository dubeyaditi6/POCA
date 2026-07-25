package com.poca.security

import io.jsonwebtoken.Claims
import io.jsonwebtoken.ExpiredJwtException
import io.jsonwebtoken.JwtException
import io.jsonwebtoken.Jwts
import io.jsonwebtoken.security.Keys
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import java.util.Date
import javax.crypto.SecretKey

@Service
class JwtService(
    @Value("\${poca.security.jwt-secret}") private val jwtSecret: String,
    @Value("\${poca.security.jwt-expiration-ms}") private val jwtExpirationMs: Long,
) {
    fun generateToken(
        userId: String,
        email: String,
    ): String {
        val now = Date()
        val expiry = Date(now.time + jwtExpirationMs)

        return Jwts
            .builder()
            .subject(userId)
            .claim("email", email)
            .issuedAt(now)
            .expiration(expiry)
            .signWith(signingKey())
            .compact()
    }

    fun extractUserId(token: String): String = claims(token).subject

    fun extractEmail(token: String): String = claims(token)["email"].toString()

    fun isTokenValid(token: String): Boolean =
        try {
            claims(token).expiration.after(Date())
        } catch (_: ExpiredJwtException) {
            false
        } catch (_: JwtException) {
            false
        }

    fun expirationMs(): Long = jwtExpirationMs

    private fun claims(token: String): Claims =
        Jwts
            .parser()
            .verifyWith(signingKey())
            .build()
            .parseSignedClaims(token)
            .payload

    private fun signingKey(): SecretKey = Keys.hmacShaKeyFor(jwtSecret.toByteArray())
}
