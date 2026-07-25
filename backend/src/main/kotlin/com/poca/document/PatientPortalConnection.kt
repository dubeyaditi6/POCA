package com.poca.document

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.PrePersist
import jakarta.persistence.PreUpdate
import jakarta.persistence.Table
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "patient_portal_connections")
class PatientPortalConnection(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "portal_name", nullable = false)
    var portalName: String,
    @Column(name = "portal_url", nullable = false)
    var portalUrl: String,
    @Column(name = "upload_url")
    var uploadUrl: String? = null,
    @Column
    var description: String? = null,
    @Column
    var notes: String? = null,
    @Column(name = "created_at", nullable = false, updatable = false)
    var createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false)
    var updatedAt: Instant = Instant.now(),
) {
    @PrePersist
    fun onCreate() {
        val now = Instant.now()
        createdAt = now
        updatedAt = now
    }

    @PreUpdate
    fun onUpdate() {
        updatedAt = Instant.now()
    }
}
