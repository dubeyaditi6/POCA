package com.poca.specialist

import com.poca.common.NotFoundException
import com.poca.patient.PatientProfileService
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.util.UUID

@Service
class SpecialistService(
    private val specialistRepository: SpecialistRepository,
    private val patientProfileService: PatientProfileService,
) {
    fun list(
        email: String,
        specialty: String?,
    ): List<SpecialistResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val filter = specialty?.trim()?.takeIf { it.isNotEmpty() }

        val specialists =
            if (filter == null) {
                specialistRepository.findByPatientProfileIdOrderByFullNameAsc(profileId)
            } else {
                specialistRepository.findByPatientProfileIdAndSpecialtyPattern(
                    profileId,
                    "%${filter.lowercase()}%",
                )
            }

        return specialists.map { it.toResponse() }
    }

    fun get(
        email: String,
        id: UUID,
    ): SpecialistResponse = findOwned(email, id).toResponse()

    @Transactional
    fun create(
        email: String,
        request: SpecialistRequest,
    ): SpecialistResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)

        val specialist =
            specialistRepository.save(
                Specialist(
                    patientProfileId = profileId,
                    fullName = request.fullName.trim(),
                    specialty = request.specialty.trim(),
                    organization = request.organization?.trim()?.takeIf { it.isNotEmpty() },
                    phoneNumber = request.phoneNumber?.trim()?.takeIf { it.isNotEmpty() },
                    email = request.email?.trim()?.lowercase()?.takeIf { it.isNotEmpty() },
                    address = request.address?.trim()?.takeIf { it.isNotEmpty() },
                    notes = request.notes?.trim()?.takeIf { it.isNotEmpty() },
                    lastAppointmentDate = request.lastAppointmentDate,
                    nextAppointmentDate = request.nextAppointmentDate,
                ),
            )

        return specialist.toResponse()
    }

    @Transactional
    fun update(
        email: String,
        id: UUID,
        request: SpecialistRequest,
    ): SpecialistResponse {
        val specialist = findOwned(email, id)

        specialist.fullName = request.fullName.trim()
        specialist.specialty = request.specialty.trim()
        specialist.organization = request.organization?.trim()?.takeIf { it.isNotEmpty() }
        specialist.phoneNumber = request.phoneNumber?.trim()?.takeIf { it.isNotEmpty() }
        specialist.email = request.email?.trim()?.lowercase()?.takeIf { it.isNotEmpty() }
        specialist.address = request.address?.trim()?.takeIf { it.isNotEmpty() }
        specialist.notes = request.notes?.trim()?.takeIf { it.isNotEmpty() }
        specialist.lastAppointmentDate = request.lastAppointmentDate
        specialist.nextAppointmentDate = request.nextAppointmentDate

        return specialistRepository.save(specialist).toResponse()
    }

    @Transactional
    fun delete(
        email: String,
        id: UUID,
    ) {
        val specialist = findOwned(email, id)
        specialistRepository.delete(specialist)
    }

    private fun findOwned(
        email: String,
        id: UUID,
    ): Specialist {
        val profileId = patientProfileService.profileIdForUserEmail(email)

        return specialistRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Specialist not found")
    }

    private fun Specialist.toResponse() =
        SpecialistResponse(
            id = id.toString(),
            fullName = fullName,
            specialty = specialty,
            organization = organization,
            phoneNumber = phoneNumber,
            email = email,
            address = address,
            notes = notes,
            lastAppointmentDate = lastAppointmentDate,
            nextAppointmentDate = nextAppointmentDate,
            createdAt = createdAt.toString(),
            updatedAt = updatedAt.toString(),
        )
}

data class SpecialistRequest(
    @field:NotBlank(message = "Full name is required")
    @field:Size(max = 255, message = "Full name must be at most 255 characters")
    val fullName: String,
    @field:NotBlank(message = "Specialty is required")
    @field:Size(max = 255, message = "Specialty must be at most 255 characters")
    val specialty: String,
    @field:Size(max = 255, message = "Organization must be at most 255 characters")
    val organization: String? = null,
    @field:Size(max = 50, message = "Phone number must be at most 50 characters")
    val phoneNumber: String? = null,
    @field:Email(message = "Email must be valid")
    @field:Size(max = 255, message = "Email must be at most 255 characters")
    val email: String? = null,
    val address: String? = null,
    val notes: String? = null,
    val lastAppointmentDate: LocalDate? = null,
    val nextAppointmentDate: LocalDate? = null,
)

data class SpecialistResponse(
    val id: String,
    val fullName: String,
    val specialty: String,
    val organization: String?,
    val phoneNumber: String?,
    val email: String?,
    val address: String?,
    val notes: String?,
    val lastAppointmentDate: LocalDate?,
    val nextAppointmentDate: LocalDate?,
    val createdAt: String,
    val updatedAt: String,
)
