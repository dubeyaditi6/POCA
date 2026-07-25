package com.poca.opinion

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
class MedicalOpinionServiceTest {
    @Mock
    private lateinit var medicalOpinionRepository: MedicalOpinionRepository

    @Mock
    private lateinit var specialistRepository: SpecialistRepository

    @Mock
    private lateinit var patientProfileService: PatientProfileService

    @InjectMocks
    private lateinit var medicalOpinionService: MedicalOpinionService

    private val profileId = UUID.randomUUID()
    private val opinionId = UUID.randomUUID()

    @Test
    fun `create saves opinion for current profile`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicalOpinionRepository.save(any())).thenAnswer { invocation ->
            val opinion = invocation.arguments[0] as MedicalOpinion
            MedicalOpinion(
                id = opinionId,
                patientProfileId = opinion.patientProfileId,
                opinionLabel = opinion.opinionLabel,
                opinionDate = opinion.opinionDate,
            )
        }

        val response =
            medicalOpinionService.create(
                "user@example.com",
                MedicalOpinionRequest(
                    opinionLabel = "Second Opinion",
                    opinionDate = LocalDate.of(2026, 3, 15),
                    recommendedTreatment = "Start immunotherapy",
                ),
            )

        assertEquals("Second Opinion", response.opinionLabel)
        verify(medicalOpinionRepository).save(any())
    }

    @Test
    fun `compare rejects fewer than two opinions`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)

        assertThrows(BadRequestException::class.java) {
            medicalOpinionService.compare(
                "user@example.com",
                OpinionCompareRequest(opinionIds = listOf(opinionId)),
            )
        }

        verify(medicalOpinionRepository, never()).findByPatientProfileIdAndIdInWithDocuments(any(), any())
    }

    @Test
    fun `compare rejects missing opinion`() {
        val otherId = UUID.randomUUID()

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicalOpinionRepository.findByPatientProfileIdAndIdInWithDocuments(profileId, listOf(opinionId, otherId)))
            .thenReturn(emptyList())

        assertThrows(NotFoundException::class.java) {
            medicalOpinionService.compare(
                "user@example.com",
                OpinionCompareRequest(opinionIds = listOf(opinionId, otherId)),
            )
        }
    }

    @Test
    fun `delete removes owned opinion`() {
        val opinion =
            MedicalOpinion(
                id = opinionId,
                patientProfileId = profileId,
                opinionLabel = "Mayo Clinic Review",
                opinionDate = LocalDate.of(2026, 2, 1),
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicalOpinionRepository.findByIdAndPatientProfileId(opinionId, profileId)).thenReturn(opinion)

        medicalOpinionService.delete("user@example.com", opinionId)

        verify(medicalOpinionRepository).delete(opinion)
    }
}
