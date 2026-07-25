package com.poca.document

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface MedicalDocumentRepository : JpaRepository<MedicalDocument, UUID> {
    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): MedicalDocument?

    @Query(
        """
        SELECT DISTINCT d FROM MedicalDocument d
        LEFT JOIN d.tags t
        WHERE d.patientProfileId = :patientProfileId
          AND (:documentType IS NULL OR d.documentType = :documentType)
          AND (:facilityPattern IS NULL OR LOWER(COALESCE(d.facility, '')) LIKE :facilityPattern)
          AND (:tagPattern IS NULL OR LOWER(t) LIKE :tagPattern)
          AND (:searchPattern IS NULL OR LOWER(d.displayName) LIKE :searchPattern)
        ORDER BY d.dateOfService DESC NULLS LAST, d.createdAt DESC
        """,
    )
    fun searchByPatientProfileId(
        @Param("patientProfileId") patientProfileId: UUID,
        @Param("documentType") documentType: DocumentType?,
        @Param("facilityPattern") facilityPattern: String?,
        @Param("tagPattern") tagPattern: String?,
        @Param("searchPattern") searchPattern: String?,
    ): List<MedicalDocument>
}
