package com.poca.opinion

import com.poca.common.BadRequestException
import com.poca.common.NotFoundException
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.util.UUID

@Service
class MedicalOpinionService(
    private val medicalOpinionRepository: MedicalOpinionRepository,
    private val specialistRepository: SpecialistRepository,
    private val patientProfileService: PatientProfileService,
) {
    fun list(
        email: String,
        label: String?,
    ): List<MedicalOpinionResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val labelPattern = label?.trim()?.takeIf { it.isNotEmpty() }?.let { "%${it.lowercase()}%" }

        val opinions =
            if (labelPattern == null) {
                medicalOpinionRepository.findByPatientProfileIdOrderByOpinionDateDescOpinionLabelAsc(profileId)
            } else {
                medicalOpinionRepository.findByPatientProfileIdAndLabelPattern(profileId, labelPattern)
            }

        return opinions.map { toResponse(it, includeDocuments = false) }
    }

    fun get(
        email: String,
        id: UUID,
    ): MedicalOpinionResponse = toResponse(findOwnedWithDocuments(email, id), includeDocuments = true)

    @Transactional
    fun create(
        email: String,
        request: MedicalOpinionRequest,
    ): MedicalOpinionResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)

        val opinion =
            MedicalOpinion(
                patientProfileId = profileId,
                specialistId = resolveSpecialistId(profileId, request.specialistId),
                opinionLabel = request.opinionLabel.trim(),
                opinionDate = request.opinionDate,
                organization = request.organization?.trim()?.takeIf { it.isNotEmpty() },
                summary = request.summary?.trim()?.takeIf { it.isNotEmpty() },
                recommendedTreatment = request.recommendedTreatment?.trim()?.takeIf { it.isNotEmpty() },
                supportingReasoning = request.supportingReasoning?.trim()?.takeIf { it.isNotEmpty() },
                risksConcerns = request.risksConcerns?.trim()?.takeIf { it.isNotEmpty() },
                questionsRaised = request.questionsRaised?.trim()?.takeIf { it.isNotEmpty() },
                followUpActions = request.followUpActions?.trim()?.takeIf { it.isNotEmpty() },
            )

        replaceLinkedDocuments(opinion, request.linkedDocuments)

        return toResponse(medicalOpinionRepository.save(opinion), includeDocuments = true)
    }

    @Transactional
    fun update(
        email: String,
        id: UUID,
        request: MedicalOpinionRequest,
    ): MedicalOpinionResponse {
        val opinion = findOwnedWithDocuments(email, id)

        opinion.specialistId = resolveSpecialistId(opinion.patientProfileId, request.specialistId)
        opinion.opinionLabel = request.opinionLabel.trim()
        opinion.opinionDate = request.opinionDate
        opinion.organization = request.organization?.trim()?.takeIf { it.isNotEmpty() }
        opinion.summary = request.summary?.trim()?.takeIf { it.isNotEmpty() }
        opinion.recommendedTreatment = request.recommendedTreatment?.trim()?.takeIf { it.isNotEmpty() }
        opinion.supportingReasoning = request.supportingReasoning?.trim()?.takeIf { it.isNotEmpty() }
        opinion.risksConcerns = request.risksConcerns?.trim()?.takeIf { it.isNotEmpty() }
        opinion.questionsRaised = request.questionsRaised?.trim()?.takeIf { it.isNotEmpty() }
        opinion.followUpActions = request.followUpActions?.trim()?.takeIf { it.isNotEmpty() }

        replaceLinkedDocuments(opinion, request.linkedDocuments)

        return toResponse(medicalOpinionRepository.save(opinion), includeDocuments = true)
    }

    @Transactional
    fun delete(
        email: String,
        id: UUID,
    ) {
        medicalOpinionRepository.delete(findOwned(email, id))
    }

    fun compare(
        email: String,
        request: OpinionCompareRequest,
    ): OpinionComparisonResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val ids = request.opinionIds.distinct()

        if (ids.size < MIN_COMPARE_COUNT || ids.size > MAX_COMPARE_COUNT) {
            throw BadRequestException("Select between $MIN_COMPARE_COUNT and $MAX_COMPARE_COUNT opinions to compare")
        }

        val opinions = medicalOpinionRepository.findByPatientProfileIdAndIdInWithDocuments(profileId, ids)

        if (opinions.size != ids.size) {
            throw NotFoundException("One or more opinions were not found")
        }

        val ordered =
            ids.mapNotNull { id ->
                opinions.find { it.id == id }
            }

        return OpinionComparisonBuilder.build(ordered.map { toResponse(it, includeDocuments = true) })
    }

    private fun findOwned(
        email: String,
        id: UUID,
    ): MedicalOpinion {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return medicalOpinionRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Medical opinion not found")
    }

    private fun findOwnedWithDocuments(
        email: String,
        id: UUID,
    ): MedicalOpinion {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return medicalOpinionRepository.findByIdAndPatientProfileIdWithDocuments(id, profileId)
            ?: throw NotFoundException("Medical opinion not found")
    }

    private fun resolveSpecialistId(
        profileId: UUID,
        specialistId: UUID?,
    ): UUID? {
        if (specialistId == null) return null

        specialistRepository.findByIdAndPatientProfileId(specialistId, profileId)
            ?: throw NotFoundException("Specialist not found")

        return specialistId
    }

    private fun replaceLinkedDocuments(
        opinion: MedicalOpinion,
        documents: List<LinkedDocumentRequest>,
    ) {
        opinion.linkedDocuments.clear()

        documents.forEach { document ->
            val label = document.documentLabel.trim()
            if (label.isEmpty()) return@forEach

            opinion.linkedDocuments.add(
                OpinionLinkedDocument(
                    opinion = opinion,
                    documentLabel = label,
                    documentUrl = document.documentUrl?.trim()?.takeIf { it.isNotEmpty() },
                    notes = document.notes?.trim()?.takeIf { it.isNotEmpty() },
                ),
            )
        }
    }

    private fun toResponse(
        opinion: MedicalOpinion,
        includeDocuments: Boolean,
    ): MedicalOpinionResponse {
        val specialist =
            opinion.specialistId?.let { specialistId ->
                specialistRepository.findByIdAndPatientProfileId(specialistId, opinion.patientProfileId)?.let {
                    LinkedSpecialistResponse(
                        id = it.id.toString(),
                        fullName = it.fullName,
                        specialty = it.specialty,
                        organization = it.organization,
                    )
                }
            }

        val linkedDocuments =
            if (includeDocuments) {
                opinion.linkedDocuments
                    .sortedBy { it.documentLabel.lowercase() }
                    .map {
                        LinkedDocumentResponse(
                            id = it.id.toString(),
                            documentLabel = it.documentLabel,
                            documentUrl = it.documentUrl,
                            notes = it.notes,
                        )
                    }
            } else {
                emptyList()
            }

        return MedicalOpinionResponse(
            id = opinion.id.toString(),
            opinionLabel = opinion.opinionLabel,
            opinionDate = opinion.opinionDate,
            specialist = specialist,
            organization = opinion.organization,
            summary = opinion.summary,
            recommendedTreatment = opinion.recommendedTreatment,
            supportingReasoning = opinion.supportingReasoning,
            risksConcerns = opinion.risksConcerns,
            questionsRaised = opinion.questionsRaised,
            followUpActions = opinion.followUpActions,
            linkedDocuments = linkedDocuments,
            createdAt = opinion.createdAt.toString(),
            updatedAt = opinion.updatedAt.toString(),
        )
    }

    companion object {
        private const val MIN_COMPARE_COUNT = 2
        private const val MAX_COMPARE_COUNT = 4
    }
}

data class LinkedDocumentRequest(
    @field:NotBlank(message = "Document label is required")
    @field:Size(max = 255, message = "Document label must be at most 255 characters")
    val documentLabel: String,
    @field:Size(max = 2048, message = "Document URL must be at most 2048 characters")
    val documentUrl: String? = null,
    val notes: String? = null,
)

data class MedicalOpinionRequest(
    @field:NotBlank(message = "Opinion label is required")
    @field:Size(max = 255, message = "Opinion label must be at most 255 characters")
    val opinionLabel: String,
    @field:NotNull(message = "Opinion date is required")
    val opinionDate: LocalDate,
    val specialistId: UUID? = null,
    @field:Size(max = 255, message = "Organization must be at most 255 characters")
    val organization: String? = null,
    val summary: String? = null,
    val recommendedTreatment: String? = null,
    val supportingReasoning: String? = null,
    val risksConcerns: String? = null,
    val questionsRaised: String? = null,
    val followUpActions: String? = null,
    @field:Valid
    val linkedDocuments: List<LinkedDocumentRequest> = emptyList(),
)

data class OpinionCompareRequest(
    @field:NotEmpty(message = "At least two opinion IDs are required")
    val opinionIds: List<UUID>,
)

data class LinkedSpecialistResponse(
    val id: String,
    val fullName: String,
    val specialty: String,
    val organization: String?,
)

data class LinkedDocumentResponse(
    val id: String,
    val documentLabel: String,
    val documentUrl: String?,
    val notes: String?,
)

data class MedicalOpinionResponse(
    val id: String,
    val opinionLabel: String,
    val opinionDate: LocalDate,
    val specialist: LinkedSpecialistResponse?,
    val organization: String?,
    val summary: String?,
    val recommendedTreatment: String?,
    val supportingReasoning: String?,
    val risksConcerns: String?,
    val questionsRaised: String?,
    val followUpActions: String?,
    val linkedDocuments: List<LinkedDocumentResponse>,
    val createdAt: String,
    val updatedAt: String,
)
