package com.poca.document

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface PatientPortalConnectionRepository : JpaRepository<PatientPortalConnection, UUID> {
    fun findByPatientProfileIdOrderByPortalNameAsc(patientProfileId: UUID): List<PatientPortalConnection>

    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): PatientPortalConnection?
}
