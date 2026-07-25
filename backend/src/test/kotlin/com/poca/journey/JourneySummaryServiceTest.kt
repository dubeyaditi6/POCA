package com.poca.journey

import com.poca.appointment.AppointmentService
import com.poca.medication.MedicationService
import com.poca.patient.PatientProfileService
import com.poca.timeline.TimelineAssembler
import com.poca.user.UserRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.InjectMocks
import org.mockito.Mock
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.whenever
import java.time.LocalDate
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class JourneySummaryServiceTest {
    @Mock private lateinit var patientProfileService: PatientProfileService
    @Mock private lateinit var userRepository: UserRepository
    @Mock private lateinit var specialistRepository: com.poca.specialist.SpecialistRepository
    @Mock private lateinit var medicationService: MedicationService
    @Mock private lateinit var timelineAssembler: TimelineAssembler
    @Mock private lateinit var manualTimelineEventRepository: com.poca.timeline.ManualTimelineEventRepository
    @Mock private lateinit var medicalDocumentRepository: com.poca.document.MedicalDocumentRepository
    @Mock private lateinit var medicalOpinionRepository: com.poca.opinion.MedicalOpinionRepository
    @Mock private lateinit var appointmentService: AppointmentService

    @InjectMocks private lateinit var journeySummaryService: JourneySummaryService

    private val profileId = UUID.randomUUID()

    @Test
    fun `generate returns disclaimer and empty sections when no data exists`() {
        val user =
            com.poca.user.User(
                email = "user@example.com",
                passwordHash = "hash",
                accountHolderType = com.poca.user.AccountHolderType.PATIENT,
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(user)
        whenever(specialistRepository.findByPatientProfileIdOrderByFullNameAsc(profileId)).thenReturn(emptyList())
        whenever(medicationService.list("user@example.com", com.poca.medication.MedicationFilter.ACTIVE, null))
            .thenReturn(emptyList())
        whenever(timelineAssembler.assemble(profileId)).thenReturn(emptyList())
        whenever(manualTimelineEventRepository.findByPatientProfileIdOrderByEventDateAscTitleAsc(profileId))
            .thenReturn(emptyList())
        whenever(medicalDocumentRepository.searchByPatientProfileId(profileId, null, null, null, null))
            .thenReturn(emptyList())
        whenever(medicalOpinionRepository.findByPatientProfileIdOrderByOpinionDateDescOpinionLabelAsc(profileId))
            .thenReturn(emptyList())
        whenever(appointmentService.upcoming("user@example.com")).thenReturn(emptyList())

        val summary = journeySummaryService.generate("user@example.com")

        assertEquals(JourneySummaryService.DISCLAIMER, summary.disclaimer)
        assertEquals("user@example.com", summary.patientProfile.accountEmail)
        assertTrue(summary.diagnosesAndConditions.isEmpty())
        assertTrue(summary.openQuestionsAndFollowUp.isEmpty())
    }
}
