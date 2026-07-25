package com.poca.medication

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface MedicationRepository : JpaRepository<Medication, UUID> {
    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): Medication?

    fun findByPatientProfileIdAndStatusInOrderByMedicationNameAsc(
        patientProfileId: UUID,
        statuses: Collection<MedicationStatus>,
    ): List<Medication>

    @Query(
        """
        SELECT m FROM Medication m
        WHERE m.patientProfileId = :patientProfileId
          AND m.status IN :statuses
          AND LOWER(m.medicationName) LIKE :pattern
        ORDER BY m.medicationName ASC
        """,
    )
    fun findByPatientProfileIdAndStatusInAndNamePattern(
        @Param("patientProfileId") patientProfileId: UUID,
        @Param("statuses") statuses: Collection<MedicationStatus>,
        @Param("pattern") pattern: String,
    ): List<Medication>
}
