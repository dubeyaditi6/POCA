package com.poca.specialist

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface SpecialistRepository : JpaRepository<Specialist, UUID> {
    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): Specialist?

    fun findByPatientProfileIdOrderByFullNameAsc(patientProfileId: UUID): List<Specialist>

    @Query(
        """
        SELECT s FROM Specialist s
        WHERE s.patientProfileId = :patientProfileId
          AND LOWER(s.specialty) LIKE :pattern
        ORDER BY s.fullName ASC
        """,
    )
    fun findByPatientProfileIdAndSpecialtyPattern(
        @Param("patientProfileId") patientProfileId: UUID,
        @Param("pattern") pattern: String,
    ): List<Specialist>
}
