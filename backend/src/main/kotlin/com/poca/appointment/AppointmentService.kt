package com.poca.appointment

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
import java.time.LocalTime
import java.util.UUID

@Service
class AppointmentService(
    private val appointmentRepository: AppointmentRepository,
    private val specialistRepository: SpecialistRepository,
    private val patientProfileService: PatientProfileService,
) {
    fun list(
        email: String,
        filter: AppointmentFilter?,
    ): List<AppointmentResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val appointments =
            when (filter) {
                null, AppointmentFilter.UPCOMING -> upcoming(profileId)
                AppointmentFilter.COMPLETED ->
                    appointmentRepository.findByPatientProfileIdAndStatusOrderByAppointmentDateDescStartTimeDesc(
                        profileId,
                        AppointmentStatus.COMPLETED,
                    )
                AppointmentFilter.CANCELLED ->
                    appointmentRepository.findByPatientProfileIdAndStatusOrderByAppointmentDateDescStartTimeDesc(
                        profileId,
                        AppointmentStatus.CANCELLED,
                    )
            }

        return appointments.map { toResponse(it) }
    }

    fun upcoming(email: String): List<AppointmentResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return upcoming(profileId).map { toResponse(it) }
    }

    fun get(
        email: String,
        id: UUID,
    ): AppointmentResponse = toResponse(findOwned(email, id))

    @Transactional
    fun create(
        email: String,
        request: AppointmentRequest,
    ): AppointmentResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        validateTimes(request.startTime, request.endTime)
        val specialistId = resolveSpecialistId(profileId, request.specialistId)

        val appointment =
            appointmentRepository.save(
                Appointment(
                    patientProfileId = profileId,
                    specialistId = specialistId,
                    title = request.title.trim(),
                    appointmentDate = request.appointmentDate,
                    startTime = request.startTime,
                    endTime = request.endTime,
                    appointmentType = request.appointmentType.trim(),
                    location = request.location?.trim()?.takeIf { it.isNotEmpty() },
                    status = request.status ?: AppointmentStatus.SCHEDULED,
                    preparationNotes = request.preparationNotes?.trim()?.takeIf { it.isNotEmpty() },
                    questionsToAsk = request.questionsToAsk?.trim()?.takeIf { it.isNotEmpty() },
                    appointmentNotes = request.appointmentNotes?.trim()?.takeIf { it.isNotEmpty() },
                    followUpInstructions = request.followUpInstructions?.trim()?.takeIf { it.isNotEmpty() },
                ),
            )

        return toResponse(appointment)
    }

    @Transactional
    fun update(
        email: String,
        id: UUID,
        request: AppointmentRequest,
    ): AppointmentResponse {
        val appointment = findOwned(email, id)
        validateTimes(request.startTime, request.endTime)

        appointment.specialistId = resolveSpecialistId(appointment.patientProfileId, request.specialistId)
        appointment.title = request.title.trim()
        appointment.appointmentDate = request.appointmentDate
        appointment.startTime = request.startTime
        appointment.endTime = request.endTime
        appointment.appointmentType = request.appointmentType.trim()
        appointment.location = request.location?.trim()?.takeIf { it.isNotEmpty() }
        appointment.status = request.status ?: appointment.status
        appointment.preparationNotes = request.preparationNotes?.trim()?.takeIf { it.isNotEmpty() }
        appointment.questionsToAsk = request.questionsToAsk?.trim()?.takeIf { it.isNotEmpty() }
        appointment.appointmentNotes = request.appointmentNotes?.trim()?.takeIf { it.isNotEmpty() }
        appointment.followUpInstructions = request.followUpInstructions?.trim()?.takeIf { it.isNotEmpty() }

        return toResponse(appointmentRepository.save(appointment))
    }

    @Transactional
    fun delete(
        email: String,
        id: UUID,
    ) {
        appointmentRepository.delete(findOwned(email, id))
    }

    private fun upcoming(profileId: UUID): List<Appointment> {
        val now = java.time.LocalDateTime.now()
        return appointmentRepository.findUpcoming(
            profileId,
            AppointmentStatus.SCHEDULED,
            now.toLocalDate(),
            now.toLocalTime(),
        )
    }

    private fun findOwned(
        email: String,
        id: UUID,
    ): Appointment {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return appointmentRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Appointment not found")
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

    private fun validateTimes(
        startTime: LocalTime,
        endTime: LocalTime?,
    ) {
        if (endTime != null && !endTime.isAfter(startTime)) {
            throw BadRequestException("End time must be after start time")
        }
    }

    private fun toResponse(appointment: Appointment): AppointmentResponse {
        val specialist =
            appointment.specialistId?.let { specialistId ->
                specialistRepository.findByIdAndPatientProfileId(specialistId, appointment.patientProfileId)?.let {
                    LinkedSpecialistResponse(
                        id = it.id.toString(),
                        fullName = it.fullName,
                        specialty = it.specialty,
                    )
                }
            }

        return AppointmentResponse(
            id = appointment.id.toString(),
            title = appointment.title,
            appointmentDate = appointment.appointmentDate,
            startTime = appointment.startTime.toString(),
            endTime = appointment.endTime?.toString(),
            appointmentType = appointment.appointmentType,
            specialist = specialist,
            location = appointment.location,
            status = appointment.status,
            preparationNotes = appointment.preparationNotes,
            questionsToAsk = appointment.questionsToAsk,
            appointmentNotes = appointment.appointmentNotes,
            followUpInstructions = appointment.followUpInstructions,
            createdAt = appointment.createdAt.toString(),
            updatedAt = appointment.updatedAt.toString(),
        )
    }
}

data class AppointmentRequest(
    @field:NotBlank(message = "Title is required")
    @field:Size(max = 255, message = "Title must be at most 255 characters")
    val title: String,
    @field:NotNull(message = "Appointment date is required")
    val appointmentDate: LocalDate,
    @field:NotNull(message = "Start time is required")
    val startTime: LocalTime,
    val endTime: LocalTime? = null,
    @field:NotBlank(message = "Appointment type is required")
    @field:Size(max = 100, message = "Appointment type must be at most 100 characters")
    val appointmentType: String,
    val specialistId: UUID? = null,
    @field:Size(max = 255, message = "Location must be at most 255 characters")
    val location: String? = null,
    val status: AppointmentStatus? = null,
    val preparationNotes: String? = null,
    val questionsToAsk: String? = null,
    val appointmentNotes: String? = null,
    val followUpInstructions: String? = null,
)

data class LinkedSpecialistResponse(
    val id: String,
    val fullName: String,
    val specialty: String,
)

data class AppointmentResponse(
    val id: String,
    val title: String,
    val appointmentDate: LocalDate,
    val startTime: String,
    val endTime: String?,
    val appointmentType: String,
    val specialist: LinkedSpecialistResponse?,
    val location: String?,
    val status: AppointmentStatus,
    val preparationNotes: String?,
    val questionsToAsk: String?,
    val appointmentNotes: String?,
    val followUpInstructions: String?,
    val createdAt: String,
    val updatedAt: String,
)
