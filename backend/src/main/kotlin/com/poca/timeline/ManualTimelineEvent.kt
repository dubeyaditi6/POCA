package com.poca.timeline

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

enum class TimelineEventCategory {
    APPOINTMENT,
    DOCUMENT,
    MEDICATION,
    OPINION,
    MANUAL,
}

enum class TimelineSourceType {
    APPOINTMENT,
    DOCUMENT,
    MEDICATION,
    OPINION,
    MANUAL,
}

enum class ManualTimelineEventType {
    DIAGNOSIS,
    SURGERY,
    HOSPITALIZATION,
    TREATMENT,
    PROCEDURE,
    MILESTONE,
    OTHER,
}

@Entity
@Table(name = "manual_timeline_events")
class ManualTimelineEvent(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "specialist_id")
    var specialistId: UUID? = null,
    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 50)
    var eventType: ManualTimelineEventType,
    @Column(nullable = false)
    var title: String,
    @Column(name = "event_date", nullable = false)
    var eventDate: LocalDate,
    @Column(name = "end_date")
    var endDate: LocalDate? = null,
    @Column
    var description: String? = null,
    @Column
    var location: String? = null,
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
