package com.poca.journey

import com.poca.appointment.AppointmentService
import com.poca.document.DocumentType
import com.poca.document.MedicalDocumentRepository
import com.poca.medication.MedicationService
import com.poca.opinion.MedicalOpinionRepository
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import com.poca.timeline.ManualTimelineEventRepository
import com.poca.timeline.ManualTimelineEventType
import com.poca.timeline.TimelineAssembler
import com.poca.timeline.TimelineEventCategory
import com.poca.timeline.TimelineEventResponse
import com.poca.user.UserRepository
import org.springframework.stereotype.Service
import java.time.Instant
import java.time.ZoneOffset
import java.util.UUID

@Service
class JourneySummaryService(
    private val patientProfileService: PatientProfileService,
    private val userRepository: UserRepository,
    private val specialistRepository: SpecialistRepository,
    private val medicationService: MedicationService,
    private val timelineAssembler: TimelineAssembler,
    private val manualTimelineEventRepository: ManualTimelineEventRepository,
    private val medicalDocumentRepository: MedicalDocumentRepository,
    private val medicalOpinionRepository: MedicalOpinionRepository,
    private val appointmentService: AppointmentService,
) {
    fun generate(email: String): JourneySummaryResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        val user =
            userRepository.findByEmailIgnoreCase(email)
                ?: throw com.poca.common.UnauthorizedException("Authentication required")

        val generatedAt = Instant.now()
        val timeline = timelineAssembler.assemble(profileId)
        val documents =
            medicalDocumentRepository.searchByPatientProfileId(profileId, null, null, null, null)
        val opinions = medicalOpinionRepository.findByPatientProfileIdOrderByOpinionDateDescOpinionLabelAsc(profileId)
        val manualEvents = manualTimelineEventRepository.findByPatientProfileIdOrderByEventDateAscTitleAsc(profileId)
        val specialists = specialistRepository.findByPatientProfileIdOrderByFullNameAsc(profileId)
        val medications = medicationService.list(email, com.poca.medication.MedicationFilter.ACTIVE, null)
        val appointments = appointmentService.upcoming(email)

        val imagingTypes = setOf(DocumentType.CT_REPORT, DocumentType.MRI_REPORT, DocumentType.PET_REPORT)

        return JourneySummaryResponse(
            generatedAt = generatedAt,
            disclaimer = DISCLAIMER,
            patientProfile =
                JourneyPatientProfileSection(
                    accountEmail = user.email,
                    accountHolderType = user.accountHolderType.name,
                    profileId = profileId.toString(),
                ),
            diagnosesAndConditions =
                manualEvents
                    .filter { it.eventType == ManualTimelineEventType.DIAGNOSIS }
                    .map {
                        JourneyDiagnosisEntry(
                            title = it.title,
                            eventDate = it.eventDate,
                            description = it.description,
                        )
                    },
            careTeam =
                specialists.map {
                    JourneyCareTeamMember(
                        fullName = it.fullName,
                        specialty = it.specialty,
                        organization = it.organization,
                        phoneNumber = it.phoneNumber,
                        email = it.email,
                    )
                },
            activeMedications =
                medications.map {
                    JourneyMedicationEntry(
                        medicationName = it.medicationName,
                        dosage = "${it.dosage} ${it.unit}",
                        frequency = it.frequency,
                        startDate = it.startDate,
                        purpose = it.purpose,
                        specialistName = it.specialist?.fullName,
                    )
                },
            treatmentAndProcedureHistory = treatmentHistory(timeline),
            recentImagingDocuments =
                documents
                    .filter { it.documentType in imagingTypes }
                    .sortedByDescending { it.dateOfService ?: it.createdAt.atZone(ZoneOffset.UTC).toLocalDate() }
                    .take(RECENT_IMAGING_LIMIT)
                    .map { it.toDocumentEntry() },
            recentMedicalDocuments =
                documents
                    .filter { it.documentType !in imagingTypes }
                    .sortedByDescending { it.createdAt }
                    .take(RECENT_DOCUMENT_LIMIT)
                    .map { it.toDocumentEntry() },
            medicalOpinions =
                opinions.map {
                    JourneyOpinionEntry(
                        opinionLabel = it.opinionLabel,
                        opinionDate = it.opinionDate,
                        organization = it.organization,
                        summary = it.summary,
                        recommendedTreatment = it.recommendedTreatment,
                    )
                },
            upcomingAppointments =
                appointments.map {
                    JourneyAppointmentEntry(
                        title = it.title,
                        appointmentDate = it.appointmentDate,
                        startTime = it.startTime,
                        appointmentType = it.appointmentType,
                        location = it.location,
                        specialistName = it.specialist?.fullName,
                    )
                },
            openQuestionsAndFollowUp = openQuestionsAndFollowUp(opinions, appointments),
        )
    }

    private fun treatmentHistory(timeline: List<TimelineEventResponse>): List<JourneyHistoryEntry> {
        val treatmentManualTypes =
            setOf(
                ManualTimelineEventType.SURGERY,
                ManualTimelineEventType.TREATMENT,
                ManualTimelineEventType.PROCEDURE,
                ManualTimelineEventType.HOSPITALIZATION,
            )

        return timeline
            .filter { event ->
                event.category == TimelineEventCategory.MEDICATION ||
                    (event.category == TimelineEventCategory.MANUAL && event.manualEventType in treatmentManualTypes)
            }.map {
                JourneyHistoryEntry(
                    eventDate = it.eventDate,
                    title = it.title,
                    summary = it.summary,
                )
            }
    }

    private fun openQuestionsAndFollowUp(
        opinions: List<com.poca.opinion.MedicalOpinion>,
        appointments: List<com.poca.appointment.AppointmentResponse>,
    ): List<JourneyFollowUpEntry> {
        val entries = mutableListOf<JourneyFollowUpEntry>()

        opinions.forEach { opinion ->
            opinion.questionsRaised?.trim()?.takeIf { it.isNotEmpty() }?.let {
                entries.add(
                    JourneyFollowUpEntry(
                        source = "Medical opinion · ${opinion.opinionLabel}",
                        itemType = "QUESTION",
                        text = it,
                    ),
                )
            }
            opinion.followUpActions?.trim()?.takeIf { it.isNotEmpty() }?.let {
                entries.add(
                    JourneyFollowUpEntry(
                        source = "Medical opinion · ${opinion.opinionLabel}",
                        itemType = "FOLLOW_UP",
                        text = it,
                    ),
                )
            }
        }

        appointments.forEach { appointment ->
            appointment.questionsToAsk?.trim()?.takeIf { it.isNotEmpty() }?.let {
                entries.add(
                    JourneyFollowUpEntry(
                        source = "Upcoming appointment · ${appointment.title}",
                        itemType = "QUESTION",
                        text = it,
                    ),
                )
            }
            appointment.followUpInstructions?.trim()?.takeIf { it.isNotEmpty() }?.let {
                entries.add(
                    JourneyFollowUpEntry(
                        source = "Upcoming appointment · ${appointment.title}",
                        itemType = "FOLLOW_UP",
                        text = it,
                    ),
                )
            }
        }

        return entries
    }

    private fun com.poca.document.MedicalDocument.toDocumentEntry() =
        JourneyDocumentEntry(
            displayName = displayName,
            documentType = documentType.name,
            dateOfService = dateOfService,
            facility = facility,
            uploadedAt = createdAt,
        )

    companion object {
        const val DISCLAIMER =
            "This summary was organized by the patient or caregiver using POCA. " +
                "It is not an official medical record, does not replace clinical documentation, " +
                "and does not constitute medical advice."

        private const val RECENT_IMAGING_LIMIT = 6
        private const val RECENT_DOCUMENT_LIMIT = 8
    }
}

data class JourneySummaryResponse(
    val generatedAt: Instant,
    val disclaimer: String,
    val patientProfile: JourneyPatientProfileSection,
    val diagnosesAndConditions: List<JourneyDiagnosisEntry>,
    val careTeam: List<JourneyCareTeamMember>,
    val activeMedications: List<JourneyMedicationEntry>,
    val treatmentAndProcedureHistory: List<JourneyHistoryEntry>,
    val recentImagingDocuments: List<JourneyDocumentEntry>,
    val recentMedicalDocuments: List<JourneyDocumentEntry>,
    val medicalOpinions: List<JourneyOpinionEntry>,
    val upcomingAppointments: List<JourneyAppointmentEntry>,
    val openQuestionsAndFollowUp: List<JourneyFollowUpEntry>,
)

data class JourneyPatientProfileSection(
    val accountEmail: String,
    val accountHolderType: String,
    val profileId: String,
)

data class JourneyDiagnosisEntry(
    val title: String,
    val eventDate: java.time.LocalDate,
    val description: String?,
)

data class JourneyCareTeamMember(
    val fullName: String,
    val specialty: String,
    val organization: String?,
    val phoneNumber: String?,
    val email: String?,
)

data class JourneyMedicationEntry(
    val medicationName: String,
    val dosage: String,
    val frequency: String,
    val startDate: java.time.LocalDate,
    val purpose: String?,
    val specialistName: String?,
)

data class JourneyHistoryEntry(
    val eventDate: java.time.LocalDate,
    val title: String,
    val summary: String,
)

data class JourneyDocumentEntry(
    val displayName: String,
    val documentType: String,
    val dateOfService: java.time.LocalDate?,
    val facility: String?,
    val uploadedAt: Instant,
)

data class JourneyOpinionEntry(
    val opinionLabel: String,
    val opinionDate: java.time.LocalDate,
    val organization: String?,
    val summary: String?,
    val recommendedTreatment: String?,
)

data class JourneyAppointmentEntry(
    val title: String,
    val appointmentDate: java.time.LocalDate,
    val startTime: String,
    val appointmentType: String,
    val location: String?,
    val specialistName: String?,
)

data class JourneyFollowUpEntry(
    val source: String,
    val itemType: String,
    val text: String,
)
