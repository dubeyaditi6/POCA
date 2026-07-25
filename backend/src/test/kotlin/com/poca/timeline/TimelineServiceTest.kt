package com.poca.timeline

import com.poca.appointment.AppointmentRepository
import com.poca.common.BadRequestException
import com.poca.document.MedicalDocumentRepository
import com.poca.medication.MedicationRepository
import com.poca.opinion.MedicalOpinionRepository
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.InjectMocks
import org.mockito.Mock
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import java.time.LocalDate
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class TimelineServiceTest {
    @Mock
    private lateinit var timelineAssembler: TimelineAssembler

    @Mock
    private lateinit var manualTimelineEventRepository: ManualTimelineEventRepository

    @Mock
    private lateinit var appointmentRepository: AppointmentRepository

    @Mock
    private lateinit var medicalDocumentRepository: MedicalDocumentRepository

    @Mock
    private lateinit var medicationRepository: MedicationRepository

    @Mock
    private lateinit var medicalOpinionRepository: MedicalOpinionRepository

    @Mock
    private lateinit var specialistRepository: SpecialistRepository

    @Mock
    private lateinit var patientProfileService: PatientProfileService

    @InjectMocks
    private lateinit var timelineService: TimelineService

    private val profileId = UUID.randomUUID()
    private val eventId = UUID.randomUUID()

    @Test
    fun `createManualEvent saves event for profile`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(manualTimelineEventRepository.save(org.mockito.kotlin.any())).thenAnswer { invocation ->
            val event = invocation.arguments[0] as ManualTimelineEvent
            ManualTimelineEvent(
                id = eventId,
                patientProfileId = event.patientProfileId,
                eventType = event.eventType,
                title = event.title,
                eventDate = event.eventDate,
            )
        }

        val response =
            timelineService.createManualEvent(
                "user@example.com",
                ManualTimelineEventRequest(
                    eventType = ManualTimelineEventType.SURGERY,
                    title = "Lumpectomy",
                    eventDate = LocalDate.of(2026, 2, 10),
                ),
            )

        assert(response.title == "Lumpectomy")
        verify(manualTimelineEventRepository).save(org.mockito.kotlin.any())
    }

    @Test
    fun `createManualEvent rejects invalid date range`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)

        assertThrows(BadRequestException::class.java) {
            timelineService.createManualEvent(
                "user@example.com",
                ManualTimelineEventRequest(
                    eventType = ManualTimelineEventType.TREATMENT,
                    title = "Chemo cycle 1",
                    eventDate = LocalDate.of(2026, 5, 1),
                    endDate = LocalDate.of(2026, 4, 1),
                ),
            )
        }
    }
}
