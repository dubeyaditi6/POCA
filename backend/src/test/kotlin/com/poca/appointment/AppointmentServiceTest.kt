package com.poca.appointment

import com.poca.common.BadRequestException
import com.poca.common.NotFoundException
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.InjectMocks
import org.mockito.Mock
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.any
import org.mockito.kotlin.never
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class AppointmentServiceTest {
    @Mock
    private lateinit var appointmentRepository: AppointmentRepository

    @Mock
    private lateinit var specialistRepository: SpecialistRepository

    @Mock
    private lateinit var patientProfileService: PatientProfileService

    @InjectMocks
    private lateinit var appointmentService: AppointmentService

    private val profileId = UUID.randomUUID()
    private val appointmentId = UUID.randomUUID()

    @Test
    fun `create saves appointment for current profile`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(appointmentRepository.save(any())).thenAnswer { invocation ->
            val appointment = invocation.arguments[0] as Appointment
            Appointment(
                id = appointmentId,
                patientProfileId = appointment.patientProfileId,
                title = appointment.title,
                appointmentDate = appointment.appointmentDate,
                startTime = appointment.startTime,
                appointmentType = appointment.appointmentType,
                status = appointment.status,
            )
        }

        val response =
            appointmentService.create(
                "user@example.com",
                AppointmentRequest(
                    title = "Oncology follow-up",
                    appointmentDate = LocalDate.of(2026, 8, 1),
                    startTime = LocalTime.of(10, 0),
                    appointmentType = "Follow-up",
                ),
            )

        assertEquals("Oncology follow-up", response.title)
        assertEquals(AppointmentStatus.SCHEDULED, response.status)
        verify(appointmentRepository).save(any())
    }

    @Test
    fun `create rejects end time before start time`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)

        assertThrows(BadRequestException::class.java) {
            appointmentService.create(
                "user@example.com",
                AppointmentRequest(
                    title = "Consult",
                    appointmentDate = LocalDate.of(2026, 8, 1),
                    startTime = LocalTime.of(14, 0),
                    endTime = LocalTime.of(13, 0),
                    appointmentType = "Consultation",
                ),
            )
        }

        verify(appointmentRepository, never()).save(any())
    }

    @Test
    fun `create rejects specialist from another profile`() {
        val specialistId = UUID.randomUUID()

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(specialistRepository.findByIdAndPatientProfileId(specialistId, profileId)).thenReturn(null)

        assertThrows(NotFoundException::class.java) {
            appointmentService.create(
                "user@example.com",
                AppointmentRequest(
                    title = "Consult",
                    appointmentDate = LocalDate.of(2026, 8, 1),
                    startTime = LocalTime.of(10, 0),
                    appointmentType = "Consultation",
                    specialistId = specialistId,
                ),
            )
        }
    }

    @Test
    fun `delete removes owned appointment`() {
        val appointment =
            Appointment(
                id = appointmentId,
                patientProfileId = profileId,
                title = "Labs",
                appointmentDate = LocalDate.of(2026, 8, 1),
                startTime = LocalTime.of(9, 0),
                appointmentType = "Lab work",
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(appointmentRepository.findByIdAndPatientProfileId(appointmentId, profileId)).thenReturn(appointment)

        appointmentService.delete("user@example.com", appointmentId)

        verify(appointmentRepository).delete(appointment)
    }
}
