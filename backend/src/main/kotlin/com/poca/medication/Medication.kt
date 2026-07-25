package com.poca.medication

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
import java.util.UUID

enum class MedicationStatus {
    ACTIVE,
    PAUSED,
    COMPLETED,
}

enum class MedicationFilter {
    ACTIVE,
    PAST,
}

@Entity
@Table(name = "medications")
class Medication(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "specialist_id")
    var specialistId: UUID? = null,
    @Column(name = "medication_name", nullable = false)
    var medicationName: String,
    @Column(nullable = false)
    var dosage: String,
    @Column(nullable = false)
    var unit: String,
    @Column(nullable = false)
    var frequency: String,
    @Column
    var instructions: String? = null,
    @Column(name = "start_date", nullable = false)
    var startDate: LocalDate,
    @Column(name = "end_date")
    var endDate: LocalDate? = null,
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var status: MedicationStatus = MedicationStatus.ACTIVE,
    @Column
    var purpose: String? = null,
    @Column(name = "side_effects_notes")
    var sideEffectsNotes: String? = null,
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
