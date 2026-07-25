package com.poca.timeline

import com.poca.appointment.Appointment
import com.poca.appointment.AppointmentRepository
import com.poca.document.MedicalDocumentRepository
import com.poca.medication.MedicationRepository
import com.poca.medication.MedicationStatus
import com.poca.opinion.MedicalOpinionRepository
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
class TimelineAssemblerTest {
    @Mock
    private lateinit var appointmentRepository: AppointmentRepository

    @Mock
    private lateinit var medicalDocumentRepository: MedicalDocumentRepository

    @Mock
    private lateinit var medicationRepository: MedicationRepository

    @Mock
    private lateinit var medicalOpinionRepository: MedicalOpinionRepository

    @Mock
    private lateinit var manualTimelineEventRepository: ManualTimelineEventRepository

    @InjectMocks
    private lateinit var timelineAssembler: TimelineAssembler

    private val profileId = UUID.randomUUID()

    @Test
    fun `assembles events from multiple sources in chronological order`() {
        val appointmentId = UUID.randomUUID()
        val manualId = UUID.randomUUID()

        whenever(appointmentRepository.findByPatientProfileIdOrderByAppointmentDateAscStartTimeAsc(profileId))
            .thenReturn(
                listOf(
                    Appointment(
                        id = appointmentId,
                        patientProfileId = profileId,
                        title = "Oncology follow-up",
                        appointmentDate = LocalDate.of(2026, 4, 1),
                        startTime = java.time.LocalTime.of(10, 0),
                        appointmentType = "Follow-up",
                    ),
                ),
            )
        whenever(medicalDocumentRepository.searchByPatientProfileId(profileId, null, null, null, null)).thenReturn(emptyList())
        whenever(
            medicationRepository.findByPatientProfileIdAndStatusInOrderByMedicationNameAsc(
                profileId,
                com.poca.medication.MedicationStatus.entries,
            ),
        ).thenReturn(emptyList())
        whenever(medicalOpinionRepository.findByPatientProfileIdOrderByOpinionDateDescOpinionLabelAsc(profileId))
            .thenReturn(emptyList())
        whenever(manualTimelineEventRepository.findByPatientProfileIdOrderByEventDateAscTitleAsc(profileId))
            .thenReturn(
                listOf(
                    ManualTimelineEvent(
                        id = manualId,
                        patientProfileId = profileId,
                        eventType = ManualTimelineEventType.DIAGNOSIS,
                        title = "Breast cancer diagnosis",
                        eventDate = LocalDate.of(2026, 1, 15),
                    ),
                ),
            )

        val events = timelineAssembler.assemble(profileId)

        assertEquals(2, events.size)
        assertEquals("manual:$manualId", events[0].eventKey)
        assertEquals("appointment:$appointmentId", events[1].eventKey)
        assertTrue(events[0].eventDate.isBefore(events[1].eventDate))
    }
}
