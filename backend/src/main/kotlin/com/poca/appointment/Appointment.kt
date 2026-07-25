package com.poca.appointment

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.PrePersist
import jakarta.persistence.PreUpdate
import jakarta.persistence.Table
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

enum class AppointmentStatus {
    SCHEDULED,
    COMPLETED,
    CANCELLED,
}

enum class AppointmentFilter {
    UPCOMING,
    COMPLETED,
    CANCELLED,
}

@Entity
@Table(name = "appointments")
class Appointment(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "specialist_id")
    var specialistId: UUID? = null,
    @Column(nullable = false)
    var title: String,
    @Column(name = "appointment_date", nullable = false)
    var appointmentDate: LocalDate,
    @Column(name = "start_time", nullable = false)
    var startTime: LocalTime,
    @Column(name = "end_time")
    var endTime: LocalTime? = null,
    @Column(name = "appointment_type", nullable = false)
    var appointmentType: String,
    @Column
    var location: String? = null,
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var status: AppointmentStatus = AppointmentStatus.SCHEDULED,
    @Column(name = "preparation_notes")
    var preparationNotes: String? = null,
    @Column(name = "questions_to_ask")
    var questionsToAsk: String? = null,
    @Column(name = "appointment_notes")
    var appointmentNotes: String? = null,
    @Column(name = "follow_up_instructions")
    var followUpInstructions: String? = null,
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
