package com.poca.medication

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
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class MedicationServiceTest {
    @Mock
    private lateinit var medicationRepository: MedicationRepository

    @Mock
    private lateinit var specialistRepository: SpecialistRepository

    @Mock
    private lateinit var patientProfileService: PatientProfileService

    @InjectMocks
    private lateinit var medicationService: MedicationService

    private val profileId = UUID.randomUUID()
    private val medicationId = UUID.randomUUID()

    @Test
    fun `create saves medication for current profile`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicationRepository.save(any())).thenAnswer { invocation ->
            val medication = invocation.arguments[0] as Medication
            Medication(
                id = medicationId,
                patientProfileId = medication.patientProfileId,
                medicationName = medication.medicationName,
                dosage = medication.dosage,
                unit = medication.unit,
                frequency = medication.frequency,
                startDate = medication.startDate,
                status = medication.status,
            )
        }

        val response =
            medicationService.create(
                "user@example.com",
                MedicationRequest(
                    medicationName = "Tamoxifen",
                    dosage = "20",
                    unit = "mg",
                    frequency = "Once daily",
                    startDate = LocalDate.of(2026, 1, 15),
                ),
            )

        assertEquals("Tamoxifen", response.medicationName)
        assertEquals(MedicationStatus.ACTIVE, response.status)
        verify(medicationRepository).save(any())
    }

    @Test
    fun `create rejects end date before start date`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)

        assertThrows(BadRequestException::class.java) {
            medicationService.create(
                "user@example.com",
                MedicationRequest(
                    medicationName = "Tamoxifen",
                    dosage = "20",
                    unit = "mg",
                    frequency = "Once daily",
                    startDate = LocalDate.of(2026, 6, 1),
                    endDate = LocalDate.of(2026, 5, 1),
                ),
            )
        }

        verify(medicationRepository, never()).save(any())
    }

    @Test
    fun `create rejects specialist from another profile`() {
        val specialistId = UUID.randomUUID()

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(specialistRepository.findByIdAndPatientProfileId(specialistId, profileId)).thenReturn(null)

        assertThrows(NotFoundException::class.java) {
            medicationService.create(
                "user@example.com",
                MedicationRequest(
                    medicationName = "Tamoxifen",
                    dosage = "20",
                    unit = "mg",
                    frequency = "Once daily",
                    startDate = LocalDate.of(2026, 1, 15),
                    specialistId = specialistId,
                ),
            )
        }
    }

    @Test
    fun `delete removes owned medication`() {
        val medication =
            Medication(
                id = medicationId,
                patientProfileId = profileId,
                medicationName = "Tamoxifen",
                dosage = "20",
                unit = "mg",
                frequency = "Once daily",
                startDate = LocalDate.of(2026, 1, 15),
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicationRepository.findByIdAndPatientProfileId(medicationId, profileId)).thenReturn(medication)

        medicationService.delete("user@example.com", medicationId)

        verify(medicationRepository).delete(medication)
    }
}
