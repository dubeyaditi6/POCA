package com.poca.timeline

import com.poca.appointment.Appointment
import com.poca.appointment.AppointmentRepository
import com.poca.document.MedicalDocument
import com.poca.document.MedicalDocumentRepository
import com.poca.medication.Medication
import com.poca.medication.MedicationRepository
import com.poca.medication.MedicationStatus
import com.poca.opinion.MedicalOpinion
import com.poca.opinion.MedicalOpinionRepository
import org.springframework.stereotype.Component
import java.time.LocalDate
import java.time.ZoneOffset
import java.util.UUID

@Component
class TimelineAssembler(
    private val appointmentRepository: AppointmentRepository,
    private val medicalDocumentRepository: MedicalDocumentRepository,
    private val medicationRepository: MedicationRepository,
    private val medicalOpinionRepository: MedicalOpinionRepository,
    private val manualTimelineEventRepository: ManualTimelineEventRepository,
) {
    fun assemble(profileId: UUID): List<TimelineEventResponse> {
        val events = mutableListOf<TimelineEventResponse>()

        appointmentRepository.findByPatientProfileIdOrderByAppointmentDateAscStartTimeAsc(profileId).forEach {
            events.add(it.toTimelineEvent())
        }

        medicalDocumentRepository.searchByPatientProfileId(profileId, null, null, null, null).forEach {
            events.add(it.toTimelineEvent())
        }

        medicationRepository.findByPatientProfileIdAndStatusInOrderByMedicationNameAsc(
            profileId,
            MedicationStatus.entries,
        ).forEach { medication ->
            events.add(medication.toStartTimelineEvent())
            medication.toEndTimelineEvent()?.let(events::add)
        }

        medicalOpinionRepository.findByPatientProfileIdOrderByOpinionDateDescOpinionLabelAsc(profileId).forEach {
            events.add(it.toTimelineEvent())
        }

        manualTimelineEventRepository.findByPatientProfileIdOrderByEventDateAscTitleAsc(profileId).forEach {
            events.add(it.toTimelineEvent())
        }

        return events.sortedWith(compareBy<TimelineEventResponse> { it.eventDate }.thenBy { it.title.lowercase() })
    }

    private fun Appointment.toTimelineEvent(): TimelineEventResponse {
        val specialistSuffix = specialistId?.let { " · Specialist linked" } ?: ""
        return TimelineEventResponse(
            eventKey = eventKey(TimelineSourceType.APPOINTMENT, id),
            category = TimelineEventCategory.APPOINTMENT,
            title = title,
            summary = "${appointmentType} · ${status.name.lowercase().replaceFirstChar { it.titlecase() }}$specialistSuffix",
            eventDate = appointmentDate,
            endDate = null,
            sourceType = TimelineSourceType.APPOINTMENT,
            sourceId = id.toString(),
            sourcePath = "/appointments",
            manualEventType = null,
        )
    }

    private fun MedicalDocument.toTimelineEvent(): TimelineEventResponse {
        val eventDate = dateOfService ?: createdAt.atZone(ZoneOffset.UTC).toLocalDate()
        return TimelineEventResponse(
            eventKey = eventKey(TimelineSourceType.DOCUMENT, id),
            category = TimelineEventCategory.DOCUMENT,
            title = displayName,
            summary = documentType.name.replace('_', ' ').lowercase().replaceFirstChar { it.titlecase() },
            eventDate = eventDate,
            endDate = null,
            sourceType = TimelineSourceType.DOCUMENT,
            sourceId = id.toString(),
            sourcePath = "/documents",
            manualEventType = null,
        )
    }

    private fun Medication.toStartTimelineEvent(): TimelineEventResponse =
        TimelineEventResponse(
            eventKey = "${TimelineSourceType.MEDICATION.name.lowercase()}:start:$id",
            category = TimelineEventCategory.MEDICATION,
            title = "Started $medicationName",
            summary = "$dosage $unit · $frequency",
            eventDate = startDate,
            endDate = null,
            sourceType = TimelineSourceType.MEDICATION,
            sourceId = id.toString(),
            sourcePath = "/medications",
            manualEventType = null,
        )

    private fun Medication.toEndTimelineEvent(): TimelineEventResponse? {
        val end = endDate ?: if (status == MedicationStatus.COMPLETED) updatedAt.atZone(ZoneOffset.UTC).toLocalDate() else null
        if (end == null) return null

        return TimelineEventResponse(
            eventKey = "${TimelineSourceType.MEDICATION.name.lowercase()}:end:$id",
            category = TimelineEventCategory.MEDICATION,
            title = "Ended $medicationName",
            summary = status.name.lowercase().replaceFirstChar { it.titlecase() },
            eventDate = end,
            endDate = null,
            sourceType = TimelineSourceType.MEDICATION,
            sourceId = id.toString(),
            sourcePath = "/medications",
            manualEventType = null,
        )
    }

    private fun MedicalOpinion.toTimelineEvent(): TimelineEventResponse =
        TimelineEventResponse(
            eventKey = eventKey(TimelineSourceType.OPINION, id),
            category = TimelineEventCategory.OPINION,
            title = opinionLabel,
            summary = organization?.let { "Opinion from $it" } ?: "Medical opinion recorded",
            eventDate = opinionDate,
            endDate = null,
            sourceType = TimelineSourceType.OPINION,
            sourceId = id.toString(),
            sourcePath = "/opinions",
            manualEventType = null,
        )

    private fun ManualTimelineEvent.toTimelineEvent(): TimelineEventResponse =
        TimelineEventResponse(
            eventKey = eventKey(TimelineSourceType.MANUAL, id),
            category = TimelineEventCategory.MANUAL,
            title = title,
            summary = manualEventTypeSummary(eventType),
            eventDate = eventDate,
            endDate = endDate,
            sourceType = TimelineSourceType.MANUAL,
            sourceId = id.toString(),
            sourcePath = "/timeline",
            manualEventType = eventType,
        )

    private fun eventKey(
        sourceType: TimelineSourceType,
        id: UUID,
    ): String = "${sourceType.name.lowercase()}:$id"

    private fun manualEventTypeSummary(type: ManualTimelineEventType): String =
        when (type) {
            ManualTimelineEventType.DIAGNOSIS -> "Diagnosis"
            ManualTimelineEventType.SURGERY -> "Surgery"
            ManualTimelineEventType.HOSPITALIZATION -> "Hospitalization"
            ManualTimelineEventType.TREATMENT -> "Treatment"
            ManualTimelineEventType.PROCEDURE -> "Procedure"
            ManualTimelineEventType.MILESTONE -> "Milestone"
            ManualTimelineEventType.OTHER -> "Manual event"
        }
}

data class TimelineEventResponse(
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
)
