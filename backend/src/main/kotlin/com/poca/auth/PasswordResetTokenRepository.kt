package com.poca.auth

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.time.Instant
import java.util.UUID

interface PasswordResetTokenRepository : JpaRepository<PasswordResetToken, UUID> {
    fun findByTokenHash(tokenHash: String): PasswordResetToken?

    @Modifying(clearAutomatically = true)
    @Query(
        """
        UPDATE PasswordResetToken t
        SET t.usedAt = :usedAt
        WHERE t.user.id = :userId AND t.usedAt IS NULL
        """,
    )
    fun invalidateActiveTokensForUser(
        @Param("userId") userId: UUID,
        @Param("usedAt") usedAt: Instant,
    ): Int
}
