package com.poca.medication

import com.poca.common.BadRequestException
import com.poca.common.NotFoundException
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.util.UUID

@Service
class MedicationService(
    private val medicationRepository: MedicationRepository,
    private val specialistRepository: SpecialistRepository,
    private val patientProfileService: PatientProfileService,
) {
    fun list(
        email: String,
        filter: MedicationFilter?,
        name: String?,
    ): List<MedicationResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val statuses = statusesForFilter(filter ?: MedicationFilter.ACTIVE)
        val namePattern = name?.trim()?.takeIf { it.isNotEmpty() }?.let { "%${it.lowercase()}%" }

        val medications =
            if (namePattern == null) {
                medicationRepository.findByPatientProfileIdAndStatusInOrderByMedicationNameAsc(profileId, statuses)
            } else {
                medicationRepository.findByPatientProfileIdAndStatusInAndNamePattern(profileId, statuses, namePattern)
            }

        return medications.map { toResponse(it) }
    }

    fun get(
        email: String,
        id: UUID,
    ): MedicationResponse = toResponse(findOwned(email, id))

    @Transactional
    fun create(
        email: String,
        request: MedicationRequest,
    ): MedicationResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        validateDates(request.startDate, request.endDate)

        val medication =
            medicationRepository.save(
                Medication(
                    patientProfileId = profileId,
                    specialistId = resolveSpecialistId(profileId, request.specialistId),
                    medicationName = request.medicationName.trim(),
                    dosage = request.dosage.trim(),
                    unit = request.unit.trim(),
                    frequency = request.frequency.trim(),
                    instructions = request.instructions?.trim()?.takeIf { it.isNotEmpty() },
                    startDate = request.startDate,
                    endDate = request.endDate,
                    status = request.status ?: MedicationStatus.ACTIVE,
                    purpose = request.purpose?.trim()?.takeIf { it.isNotEmpty() },
                    sideEffectsNotes = request.sideEffectsNotes?.trim()?.takeIf { it.isNotEmpty() },
                ),
            )

        return toResponse(medication)
    }

    @Transactional
    fun update(
        email: String,
        id: UUID,
        request: MedicationRequest,
    ): MedicationResponse {
        val medication = findOwned(email, id)
        validateDates(request.startDate, request.endDate)

        medication.specialistId = resolveSpecialistId(medication.patientProfileId, request.specialistId)
        medication.medicationName = request.medicationName.trim()
        medication.dosage = request.dosage.trim()
        medication.unit = request.unit.trim()
        medication.frequency = request.frequency.trim()
        medication.instructions = request.instructions?.trim()?.takeIf { it.isNotEmpty() }
        medication.startDate = request.startDate
        medication.endDate = request.endDate
        medication.status = request.status ?: medication.status
        medication.purpose = request.purpose?.trim()?.takeIf { it.isNotEmpty() }
        medication.sideEffectsNotes = request.sideEffectsNotes?.trim()?.takeIf { it.isNotEmpty() }

        return toResponse(medicationRepository.save(medication))
    }

    @Transactional
    fun delete(
        email: String,
        id: UUID,
    ) {
        medicationRepository.delete(findOwned(email, id))
    }

    private fun statusesForFilter(filter: MedicationFilter): List<MedicationStatus> =
        when (filter) {
            MedicationFilter.ACTIVE -> listOf(MedicationStatus.ACTIVE, MedicationStatus.PAUSED)
            MedicationFilter.PAST -> listOf(MedicationStatus.COMPLETED)
        }

    private fun findOwned(
        email: String,
        id: UUID,
    ): Medication {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return medicationRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Medication not found")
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

    private fun validateDates(
        startDate: LocalDate,
        endDate: LocalDate?,
    ) {
        if (endDate != null && endDate.isBefore(startDate)) {
            throw BadRequestException("End date must be on or after start date")
        }
    }

    private fun toResponse(medication: Medication): MedicationResponse {
        val specialist =
            medication.specialistId?.let { specialistId ->
                specialistRepository.findByIdAndPatientProfileId(specialistId, medication.patientProfileId)?.let {
                    LinkedSpecialistResponse(
                        id = it.id.toString(),
                        fullName = it.fullName,
                        specialty = it.specialty,
                    )
                }
            }

        return MedicationResponse(
            id = medication.id.toString(),
            medicationName = medication.medicationName,
            dosage = medication.dosage,
            unit = medication.unit,
            frequency = medication.frequency,
            instructions = medication.instructions,
            specialist = specialist,
            startDate = medication.startDate,
            endDate = medication.endDate,
            status = medication.status,
            purpose = medication.purpose,
            sideEffectsNotes = medication.sideEffectsNotes,
            createdAt = medication.createdAt.toString(),
            updatedAt = medication.updatedAt.toString(),
        )
    }
}

data class MedicationRequest(
    @field:NotBlank(message = "Medication name is required")
    @field:Size(max = 255, message = "Medication name must be at most 255 characters")
    val medicationName: String,
    @field:NotBlank(message = "Dosage is required")
    @field:Size(max = 100, message = "Dosage must be at most 100 characters")
    val dosage: String,
    @field:NotBlank(message = "Unit is required")
    @field:Size(max = 50, message = "Unit must be at most 50 characters")
    val unit: String,
    @field:NotBlank(message = "Frequency is required")
    @field:Size(max = 100, message = "Frequency must be at most 100 characters")
    val frequency: String,
    val instructions: String? = null,
    val specialistId: UUID? = null,
    @field:NotNull(message = "Start date is required")
    val startDate: LocalDate,
    val endDate: LocalDate? = null,
    val status: MedicationStatus? = null,
    val purpose: String? = null,
    val sideEffectsNotes: String? = null,
)

data class LinkedSpecialistResponse(
    val id: String,
    val fullName: String,
    val specialty: String,
)

data class MedicationResponse(
    val id: String,
    val medicationName: String,
    val dosage: String,
    val unit: String,
    val frequency: String,
    val instructions: String?,
    val specialist: LinkedSpecialistResponse?,
    val startDate: LocalDate,
    val endDate: LocalDate?,
    val status: MedicationStatus,
    val purpose: String?,
    val sideEffectsNotes: String?,
    val createdAt: String,
    val updatedAt: String,
)
