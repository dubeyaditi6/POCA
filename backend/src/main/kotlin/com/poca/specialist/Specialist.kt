package com.poca.specialist

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.PrePersist
import jakarta.persistence.PreUpdate
import jakarta.persistence.Table
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "specialists")
class Specialist(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "full_name", nullable = false)
    var fullName: String,
    @Column(nullable = false)
    var specialty: String,
    @Column
    var organization: String? = null,
    @Column(name = "phone_number")
    var phoneNumber: String? = null,
    @Column
    var email: String? = null,
    @Column
    var address: String? = null,
    @Column
    var notes: String? = null,
    @Column(name = "last_appointment_date")
    var lastAppointmentDate: LocalDate? = null,
    @Column(name = "next_appointment_date")
    var nextAppointmentDate: LocalDate? = null,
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
