package com.poca.opinion

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface MedicalOpinionRepository : JpaRepository<MedicalOpinion, UUID> {
    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): MedicalOpinion?

    fun findByPatientProfileIdOrderByOpinionDateDescOpinionLabelAsc(patientProfileId: UUID): List<MedicalOpinion>

    @Query(
        """
        SELECT o FROM MedicalOpinion o
        LEFT JOIN FETCH o.linkedDocuments
        WHERE o.id = :id AND o.patientProfileId = :patientProfileId
        """,
    )
    fun findByIdAndPatientProfileIdWithDocuments(
        @Param("id") id: UUID,
        @Param("patientProfileId") patientProfileId: UUID,
    ): MedicalOpinion?

    @Query(
        """
        SELECT DISTINCT o FROM MedicalOpinion o
        LEFT JOIN FETCH o.linkedDocuments
        WHERE o.patientProfileId = :patientProfileId
          AND LOWER(o.opinionLabel) LIKE :pattern
        ORDER BY o.opinionDate DESC, o.opinionLabel ASC
        """,
    )
    fun findByPatientProfileIdAndLabelPattern(
        @Param("patientProfileId") patientProfileId: UUID,
        @Param("pattern") pattern: String,
    ): List<MedicalOpinion>

    @Query(
        """
        SELECT DISTINCT o FROM MedicalOpinion o
        LEFT JOIN FETCH o.linkedDocuments
        WHERE o.patientProfileId = :patientProfileId
        ORDER BY o.opinionDate DESC, o.opinionLabel ASC
        """,
    )
    fun findByPatientProfileIdWithDocuments(
        @Param("patientProfileId") patientProfileId: UUID,
    ): List<MedicalOpinion>

    @Query(
        """
        SELECT DISTINCT o FROM MedicalOpinion o
        LEFT JOIN FETCH o.linkedDocuments
        WHERE o.patientProfileId = :patientProfileId
          AND o.id IN :ids
        ORDER BY o.opinionDate DESC, o.opinionLabel ASC
        """,
    )
    fun findByPatientProfileIdAndIdInWithDocuments(
        @Param("patientProfileId") patientProfileId: UUID,
        @Param("ids") ids: Collection<UUID>,
    ): List<MedicalOpinion>
}
