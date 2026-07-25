package com.poca.specialist

import com.poca.common.NotFoundException
import com.poca.patient.PatientProfileService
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
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class SpecialistServiceTest {
    @Mock
    private lateinit var specialistRepository: SpecialistRepository

    @Mock
    private lateinit var patientProfileService: PatientProfileService

    @InjectMocks
    private lateinit var specialistService: SpecialistService

    private val profileId = UUID.randomUUID()
    private val specialistId = UUID.randomUUID()

    @Test
    fun `create saves specialist for current profile`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(specialistRepository.save(any())).thenAnswer { invocation ->
            val specialist = invocation.arguments[0] as Specialist
            Specialist(
                id = specialistId,
                patientProfileId = specialist.patientProfileId,
                fullName = specialist.fullName,
                specialty = specialist.specialty,
                organization = specialist.organization,
            )
        }

        val response =
            specialistService.create(
                "user@example.com",
                SpecialistRequest(
                    fullName = "Dr. Jane Smith",
                    specialty = "Oncology",
                    organization = "City Hospital",
                ),
            )

        assertEquals(specialistId.toString(), response.id)
        assertEquals("Dr. Jane Smith", response.fullName)
        assertEquals("Oncology", response.specialty)
        verify(specialistRepository).save(any())
    }

    @Test
    fun `delete removes owned specialist`() {
        val specialist =
            Specialist(
                id = specialistId,
                patientProfileId = profileId,
                fullName = "Dr. Jane Smith",
                specialty = "Oncology",
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(specialistRepository.findByIdAndPatientProfileId(specialistId, profileId)).thenReturn(specialist)

        specialistService.delete("user@example.com", specialistId)

        verify(specialistRepository).delete(specialist)
    }

    @Test
    fun `get throws when specialist is not owned`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(specialistRepository.findByIdAndPatientProfileId(specialistId, profileId)).thenReturn(null)

        assertThrows(NotFoundException::class.java) {
            specialistService.get("user@example.com", specialistId)
        }

        verify(specialistRepository, never()).delete(any())
    }

    @Test
    fun `list filters by specialty`() {
        val specialist =
            Specialist(
                id = specialistId,
                patientProfileId = profileId,
                fullName = "Dr. Jane Smith",
                specialty = "Medical Oncology",
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(
            specialistRepository.findByPatientProfileIdAndSpecialtyPattern(profileId, "%onco%"),
        ).thenReturn(listOf(specialist))

        val response = specialistService.list("user@example.com", "onco")

        assertEquals(1, response.size)
        assertEquals("Medical Oncology", response.first().specialty)
    }
}
