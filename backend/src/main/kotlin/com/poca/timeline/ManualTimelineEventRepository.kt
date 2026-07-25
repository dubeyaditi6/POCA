package com.poca.timeline

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ManualTimelineEventRepository : JpaRepository<ManualTimelineEvent, UUID> {
    fun findByPatientProfileIdOrderByEventDateAscTitleAsc(patientProfileId: UUID): List<ManualTimelineEvent>

    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): ManualTimelineEvent?
}
