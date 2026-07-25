package com.poca.timeline

import com.poca.appointment.AppointmentRepository
import com.poca.common.BadRequestException
import com.poca.common.NotFoundException
import com.poca.document.MedicalDocumentRepository
import com.poca.medication.MedicationRepository
import com.poca.medication.MedicationStatus
import com.poca.opinion.MedicalOpinionRepository
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.time.ZoneOffset
import java.util.UUID

@Service
class TimelineService(
    private val timelineAssembler: TimelineAssembler,
    private val manualTimelineEventRepository: ManualTimelineEventRepository,
    private val appointmentRepository: AppointmentRepository,
    private val medicalDocumentRepository: MedicalDocumentRepository,
    private val medicationRepository: MedicationRepository,
    private val medicalOpinionRepository: MedicalOpinionRepository,
    private val specialistRepository: SpecialistRepository,
    private val patientProfileService: PatientProfileService,
) {
    fun list(
        email: String,
        category: TimelineEventCategory?,
    ): List<TimelineEventResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val events = timelineAssembler.assemble(profileId)
        return category?.let { filter -> events.filter { it.category == filter } } ?: events
    }

    fun getEvent(
        email: String,
        eventKey: String,
    ): TimelineEventDetailResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val parsed = parseEventKey(eventKey)

        return when (parsed.sourceType) {
            TimelineSourceType.MANUAL -> buildManualDetail(findManualEvent(profileId, parsed.resourceId))
            TimelineSourceType.APPOINTMENT -> buildAppointmentDetail(findAppointment(profileId, parsed.resourceId))
            TimelineSourceType.DOCUMENT -> buildDocumentDetail(findDocument(profileId, parsed.resourceId))
            TimelineSourceType.MEDICATION -> buildMedicationDetail(findMedication(profileId, parsed.resourceId), parsed.variant)
            TimelineSourceType.OPINION -> buildOpinionDetail(findOpinion(profileId, parsed.resourceId))
        }
    }

    @Transactional
    fun createManualEvent(
        email: String,
        request: ManualTimelineEventRequest,
    ): TimelineEventDetailResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        validateDates(request.eventDate, request.endDate)

        val event =
            manualTimelineEventRepository.save(
                ManualTimelineEvent(
                    patientProfileId = profileId,
                    specialistId = resolveSpecialistId(profileId, request.specialistId),
                    eventType = request.eventType,
                    title = request.title.trim(),
                    eventDate = request.eventDate,
                    endDate = request.endDate,
                    description = request.description?.trim()?.takeIf { it.isNotEmpty() },
                    location = request.location?.trim()?.takeIf { it.isNotEmpty() },
                ),
            )

        return buildManualDetail(event)
    }

    @Transactional
    fun updateManualEvent(
        email: String,
        id: UUID,
        request: ManualTimelineEventRequest,
    ): TimelineEventDetailResponse {
        val event = findManualEventById(email, id)
        validateDates(request.eventDate, request.endDate)

        event.specialistId = resolveSpecialistId(event.patientProfileId, request.specialistId)
        event.eventType = request.eventType
        event.title = request.title.trim()
        event.eventDate = request.eventDate
        event.endDate = request.endDate
        event.description = request.description?.trim()?.takeIf { it.isNotEmpty() }
        event.location = request.location?.trim()?.takeIf { it.isNotEmpty() }

        return buildManualDetail(manualTimelineEventRepository.save(event))
    }

    @Transactional
    fun deleteManualEvent(
        email: String,
        id: UUID,
    ) {
        manualTimelineEventRepository.delete(findManualEventById(email, id))
    }

    private fun findManualEventById(
        email: String,
        id: UUID,
    ): ManualTimelineEvent {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return findManualEvent(profileId, id)
    }

    private fun findManualEvent(
        profileId: UUID,
        id: UUID,
    ): ManualTimelineEvent =
        manualTimelineEventRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Timeline event not found")

    private fun findAppointment(
        profileId: UUID,
        id: UUID,
    ) = appointmentRepository.findByIdAndPatientProfileId(id, profileId)
        ?: throw NotFoundException("Timeline event not found")

    private fun findDocument(
        profileId: UUID,
        id: UUID,
    ) = medicalDocumentRepository.findByIdAndPatientProfileId(id, profileId)
        ?: throw NotFoundException("Timeline event not found")

    private fun findMedication(
        profileId: UUID,
        id: UUID,
    ) = medicationRepository.findByIdAndPatientProfileId(id, profileId)
        ?: throw NotFoundException("Timeline event not found")

    private fun findOpinion(
        profileId: UUID,
        id: UUID,
    ) = medicalOpinionRepository.findByIdAndPatientProfileId(id, profileId)
        ?: throw NotFoundException("Timeline event not found")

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
            throw BadRequestException("End date must be on or after event date")
        }
    }

    private fun parseEventKey(eventKey: String): ParsedEventKey {
        val parts = eventKey.split(":")
        return when {
            parts.size == 2 && parts[0] == "manual" ->
                ParsedEventKey(TimelineSourceType.MANUAL, UUID.fromString(parts[1]), null)
            parts.size == 2 && parts[0] == "appointment" ->
                ParsedEventKey(TimelineSourceType.APPOINTMENT, UUID.fromString(parts[1]), null)
            parts.size == 2 && parts[0] == "document" ->
                ParsedEventKey(TimelineSourceType.DOCUMENT, UUID.fromString(parts[1]), null)
            parts.size == 2 && parts[0] == "opinion" ->
                ParsedEventKey(TimelineSourceType.OPINION, UUID.fromString(parts[1]), null)
            parts.size == 3 && parts[0] == "medication" && parts[1] in setOf("start", "end") ->
                ParsedEventKey(TimelineSourceType.MEDICATION, UUID.fromString(parts[2]), parts[1])
            else -> throw NotFoundException("Timeline event not found")
        }
    }

    private fun buildManualDetail(event: ManualTimelineEvent): TimelineEventDetailResponse {
        val specialist = linkedSpecialist(event.patientProfileId, event.specialistId)
        return TimelineEventDetailResponse(
            eventKey = "manual:${event.id}",
            category = TimelineEventCategory.MANUAL,
            title = event.title,
            summary = manualEventTypeSummary(event.eventType),
            eventDate = event.eventDate,
            endDate = event.endDate,
            sourceType = TimelineSourceType.MANUAL,
            sourceId = event.id.toString(),
            sourcePath = "/timeline",
            manualEventType = event.eventType,
            details =
                listOfNotNull(
                    detail("Event type", manualEventTypeSummary(event.eventType)),
                    detail("Date", event.eventDate.toString()),
                    event.endDate?.let { detail("End date", it.toString()) },
                    specialist?.let { detail("Specialist", "${it.fullName} · ${it.specialty}") },
                    event.location?.let { detail("Location", it) },
                    event.description?.let { detail("Description", it) },
                ),
        )
    }

    private fun buildAppointmentDetail(appointment: com.poca.appointment.Appointment): TimelineEventDetailResponse {
        val specialist = linkedSpecialist(appointment.patientProfileId, appointment.specialistId)
        return TimelineEventDetailResponse(
            eventKey = "appointment:${appointment.id}",
            category = TimelineEventCategory.APPOINTMENT,
            title = appointment.title,
            summary = appointment.appointmentType,
            eventDate = appointment.appointmentDate,
            endDate = null,
            sourceType = TimelineSourceType.APPOINTMENT,
            sourceId = appointment.id.toString(),
            sourcePath = "/appointments",
            manualEventType = null,
            details =
                listOfNotNull(
                    detail("Type", appointment.appointmentType),
                    detail("Status", appointment.status.name),
                    detail("Date", appointment.appointmentDate.toString()),
                    detail("Start time", appointment.startTime.toString()),
                    appointment.endTime?.let { detail("End time", it.toString()) },
                    appointment.location?.let { detail("Location", it) },
                    specialist?.let { detail("Specialist", "${it.fullName} · ${it.specialty}") },
                    appointment.preparationNotes?.let { detail("Preparation notes", it) },
                    appointment.appointmentNotes?.let { detail("Appointment notes", it) },
                ),
        )
    }

    private fun buildDocumentDetail(document: com.poca.document.MedicalDocument): TimelineEventDetailResponse {
        val eventDate = document.dateOfService ?: document.createdAt.atZone(ZoneOffset.UTC).toLocalDate()
        return TimelineEventDetailResponse(
            eventKey = "document:${document.id}",
            category = TimelineEventCategory.DOCUMENT,
            title = document.displayName,
            summary = document.documentType.name,
            eventDate = eventDate,
            endDate = null,
            sourceType = TimelineSourceType.DOCUMENT,
            sourceId = document.id.toString(),
            sourcePath = "/documents",
            manualEventType = null,
            details =
                listOfNotNull(
                    detail("Document type", document.documentType.name),
                    document.dateOfService?.let { detail("Date of service", it.toString()) },
                    document.facility?.let { detail("Facility", it) },
                    detail("Original filename", document.originalFilename),
                    document.notes?.let { detail("Notes", it) },
                ),
        )
    }

    private fun buildMedicationDetail(
        medication: com.poca.medication.Medication,
        variant: String?,
    ): TimelineEventDetailResponse {
        val isEnd = variant == "end"
        val endDate =
            medication.endDate ?: if (medication.status == MedicationStatus.COMPLETED) {
                medication.updatedAt.atZone(ZoneOffset.UTC).toLocalDate()
            } else {
                null
            }
        val eventDate = if (isEnd) endDate ?: medication.startDate else medication.startDate

        return TimelineEventDetailResponse(
            eventKey = "medication:${if (isEnd) "end" else "start"}:${medication.id}",
            category = TimelineEventCategory.MEDICATION,
            title = if (isEnd) "Ended ${medication.medicationName}" else "Started ${medication.medicationName}",
            summary = "${medication.dosage} ${medication.unit} · ${medication.frequency}",
            eventDate = eventDate,
            endDate = medication.endDate,
            sourceType = TimelineSourceType.MEDICATION,
            sourceId = medication.id.toString(),
            sourcePath = "/medications",
            manualEventType = null,
            details =
                listOfNotNull(
                    detail("Medication", medication.medicationName),
                    detail("Dosage", "${medication.dosage} ${medication.unit}"),
                    detail("Frequency", medication.frequency),
                    detail("Status", medication.status.name),
                    detail("Start date", medication.startDate.toString()),
                    endDate?.let { detail("End date", it.toString()) },
                    medication.purpose?.let { detail("Purpose", it) },
                ),
        )
    }

    private fun buildOpinionDetail(opinion: com.poca.opinion.MedicalOpinion): TimelineEventDetailResponse =
        TimelineEventDetailResponse(
            eventKey = "opinion:${opinion.id}",
            category = TimelineEventCategory.OPINION,
            title = opinion.opinionLabel,
            summary = opinion.organization ?: "Medical opinion",
            eventDate = opinion.opinionDate,
            endDate = null,
            sourceType = TimelineSourceType.OPINION,
            sourceId = opinion.id.toString(),
            sourcePath = "/opinions",
            manualEventType = null,
            details =
                listOfNotNull(
                    opinion.organization?.let { detail("Organization", it) },
                    opinion.summary?.let { detail("Summary", it) },
                    opinion.recommendedTreatment?.let { detail("Recommended treatment", it) },
                    opinion.followUpActions?.let { detail("Follow-up actions", it) },
                ),
        )

    private fun linkedSpecialist(
        profileId: UUID,
        specialistId: UUID?,
    ): LinkedSpecialistResponse? =
        specialistId?.let { id ->
            specialistRepository.findByIdAndPatientProfileId(id, profileId)?.let {
                LinkedSpecialistResponse(it.fullName, it.specialty)
            }
        }

    private fun detail(
        label: String,
        value: String,
    ) = TimelineDetailField(label, value)

    private fun manualEventTypeSummary(type: ManualTimelineEventType): String =
        when (type) {
            ManualTimelineEventType.DIAGNOSIS -> "Diagnosis"
            ManualTimelineEventType.SURGERY -> "Surgery"
            ManualTimelineEventType.HOSPITALIZATION -> "Hospitalization"
            ManualTimelineEventType.TREATMENT -> "Treatment"
            ManualTimelineEventType.PROCEDURE -> "Procedure"
            ManualTimelineEventType.MILESTONE -> "Milestone"
            ManualTimelineEventType.OTHER -> "Other"
        }

    private data class ParsedEventKey(
        val sourceType: TimelineSourceType,
        val resourceId: UUID,
        val variant: String?,
    )
}

data class ManualTimelineEventRequest(
    @field:NotNull(message = "Event type is required")
    val eventType: ManualTimelineEventType,
    @field:NotBlank(message = "Title is required")
    @field:Size(max = 255, message = "Title must be at most 255 characters")
    val title: String,
    @field:NotNull(message = "Event date is required")
    val eventDate: LocalDate,
    val endDate: LocalDate? = null,
    val description: String? = null,
    @field:Size(max = 255, message = "Location must be at most 255 characters")
    val location: String? = null,
    val specialistId: UUID? = null,
)

data class TimelineDetailField(
    val label: String,
    val value: String,
)

data class LinkedSpecialistResponse(
    val fullName: String,
    val specialty: String,
)

data class TimelineEventDetailResponse(
    val eventKey: String,
    val category: TimelineEventCategory,
    val title: String,
    val summary: String,
    val eventDate: LocalDate,
    val endDate: LocalDate?,
    val sourceType: TimelineSourceType?,
    val sourceId: String?,
    val sourcePath: String?,
    val manualEventType: ManualTimelineEventType?,
    val details: List<TimelineDetailField>,
)
