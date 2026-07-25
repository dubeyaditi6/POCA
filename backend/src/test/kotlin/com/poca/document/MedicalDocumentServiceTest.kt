package com.poca.document

import com.poca.common.NotFoundException
import com.poca.document.storage.DocumentFileValidator
import com.poca.document.storage.DocumentStorage
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.InjectMocks
import org.mockito.Mock
import org.mockito.junit.jupiter.MockitoExtension
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import java.util.UUID

@ExtendWith(MockitoExtension::class)
class MedicalDocumentServiceTest {
    @Mock
    private lateinit var medicalDocumentRepository: MedicalDocumentRepository

    @Mock
    private lateinit var portalConnectionRepository: PatientPortalConnectionRepository

    @Mock
    private lateinit var specialistRepository: SpecialistRepository

    @Mock
    private lateinit var patientProfileService: PatientProfileService

    @Mock
    private lateinit var documentStorage: DocumentStorage

    @Mock
    private lateinit var documentFileValidator: DocumentFileValidator

    @InjectMocks
    private lateinit var medicalDocumentService: MedicalDocumentService

    private val profileId = UUID.randomUUID()
    private val documentId = UUID.randomUUID()

    @Test
    fun `delete removes owned document and storage object`() {
        val document =
            MedicalDocument(
                id = documentId,
                patientProfileId = profileId,
                displayName = "CT Chest",
                documentType = DocumentType.CT_REPORT,
                originalFilename = "ct.pdf",
                mimeType = "application/pdf",
                fileSizeBytes = 100,
                storageKey = "$profileId/$documentId.pdf",
            )

        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicalDocumentRepository.findByIdAndPatientProfileId(documentId, profileId)).thenReturn(document)

        medicalDocumentService.delete("user@example.com", documentId)

        verify(medicalDocumentRepository).delete(document)
        verify(documentStorage).delete(document.storageKey)
    }

    @Test
    fun `download rejects document from another profile`() {
        whenever(patientProfileService.profileIdForUserEmail("user@example.com")).thenReturn(profileId)
        whenever(medicalDocumentRepository.findByIdAndPatientProfileId(documentId, profileId)).thenReturn(null)

        assertThrows(NotFoundException::class.java) {
            medicalDocumentService.download("user@example.com", documentId, inline = true)
        }
    }
}
