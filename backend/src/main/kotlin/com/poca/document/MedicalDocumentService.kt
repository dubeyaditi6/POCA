package com.poca.document

import com.poca.common.NotFoundException
import com.poca.document.storage.DocumentFileValidator
import com.poca.document.storage.DocumentStorage
import com.poca.document.storage.DocumentStoreRequest
import com.poca.patient.PatientProfileService
import com.poca.specialist.SpecialistRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.core.io.InputStreamResource
import org.springframework.http.ContentDisposition
import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.multipart.MultipartFile
import java.time.LocalDate
import java.util.UUID

@Service
class MedicalDocumentService(
    private val medicalDocumentRepository: MedicalDocumentRepository,
    private val portalConnectionRepository: PatientPortalConnectionRepository,
    private val specialistRepository: SpecialistRepository,
    private val patientProfileService: PatientProfileService,
    private val documentStorage: DocumentStorage,
    private val documentFileValidator: DocumentFileValidator,
) {
    fun list(
        email: String,
        documentType: DocumentType?,
        facility: String?,
        tag: String?,
        search: String?,
    ): List<MedicalDocumentResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)

        val documents =
            medicalDocumentRepository.searchByPatientProfileId(
                patientProfileId = profileId,
                documentType = documentType,
                facilityPattern = facility?.trim()?.takeIf { it.isNotEmpty() }?.let { "%${it.lowercase()}%" },
                tagPattern = tag?.trim()?.takeIf { it.isNotEmpty() }?.let { "%${it.lowercase()}%" },
                searchPattern = search?.trim()?.takeIf { it.isNotEmpty() }?.let { "%${it.lowercase()}%" },
            )

        return documents.map { toResponse(it) }
    }

    fun get(
        email: String,
        id: UUID,
    ): MedicalDocumentResponse = toResponse(findOwned(email, id))

    @Transactional
    fun upload(
        email: String,
        file: MultipartFile,
        request: MedicalDocumentUploadRequest,
    ): MedicalDocumentResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        documentFileValidator.validate(file)

        val documentId = UUID.randomUUID()
        val extension = documentFileValidator.extensionFor(file)
        val mimeType = documentFileValidator.mimeTypeFor(file)

        val storageKey =
            documentStorage.store(
                DocumentStoreRequest(
                    patientProfileId = profileId,
                    documentId = documentId,
                    extension = extension,
                    contentType = mimeType,
                    inputStream = file.inputStream,
                    sizeBytes = file.size,
                ),
            )

        val document =
            medicalDocumentRepository.save(
                MedicalDocument(
                    id = documentId,
                    patientProfileId = profileId,
                    specialistId = resolveSpecialistId(profileId, request.specialistId),
                    portalConnectionId = resolvePortalConnectionId(profileId, request.portalConnectionId),
                    displayName = request.displayName.trim(),
                    documentType = request.documentType,
                    dateOfService = request.dateOfService,
                    facility = request.facility?.trim()?.takeIf { it.isNotEmpty() },
                    notes = request.notes?.trim()?.takeIf { it.isNotEmpty() },
                    originalFilename = sanitizeOriginalFilename(file.originalFilename),
                    mimeType = mimeType,
                    fileSizeBytes = file.size,
                    storageKey = storageKey,
                    tags = normalizeTags(request.tags).toMutableSet(),
                ),
            )

        return toResponse(document)
    }

    @Transactional
    fun updateMetadata(
        email: String,
        id: UUID,
        request: MedicalDocumentMetadataRequest,
    ): MedicalDocumentResponse {
        val document = findOwned(email, id)

        document.specialistId = resolveSpecialistId(document.patientProfileId, request.specialistId)
        document.portalConnectionId = resolvePortalConnectionId(document.patientProfileId, request.portalConnectionId)
        document.displayName = request.displayName.trim()
        document.documentType = request.documentType
        document.dateOfService = request.dateOfService
        document.facility = request.facility?.trim()?.takeIf { it.isNotEmpty() }
        document.notes = request.notes?.trim()?.takeIf { it.isNotEmpty() }
        document.tags = normalizeTags(request.tags).toMutableSet()

        return toResponse(medicalDocumentRepository.save(document))
    }

    @Transactional
    fun delete(
        email: String,
        id: UUID,
    ) {
        val document = findOwned(email, id)
        medicalDocumentRepository.delete(document)
        documentStorage.delete(document.storageKey)
    }

    fun download(
        email: String,
        id: UUID,
        inline: Boolean,
    ): ResponseEntity<InputStreamResource> {
        val document = findOwned(email, id)
        val stored = documentStorage.load(document.storageKey)

        val disposition =
            ContentDisposition
                .builder(if (inline) "inline" else "attachment")
                .filename(document.originalFilename)
                .build()

        return ResponseEntity
            .ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .contentType(MediaType.parseMediaType(document.mimeType))
            .contentLength(document.fileSizeBytes)
            .body(InputStreamResource(stored.inputStream))
    }

    private fun findOwned(
        email: String,
        id: UUID,
    ): MedicalDocument {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return medicalDocumentRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Document not found")
    }

    private fun resolveSpecialistId(
        profileId: UUID,
        specialistId: UUID?,
    ): UUID? {
        if (specialistId == null) return null

        specialistRepository.findByIdAndPatientProfileId(specialistId, profileId)
            ?: throw NotFoundException("Specialist not found")

        return specialistId
    }

    private fun resolvePortalConnectionId(
        profileId: UUID,
        portalConnectionId: UUID?,
    ): UUID? {
        if (portalConnectionId == null) return null

        portalConnectionRepository.findByIdAndPatientProfileId(portalConnectionId, profileId)
            ?: throw NotFoundException("Portal connection not found")

        return portalConnectionId
    }

    private fun sanitizeOriginalFilename(filename: String?): String {
        val raw = filename?.substringAfterLast('/')?.substringAfterLast('\\')?.trim().orEmpty()
        val cleaned = raw.replace(Regex("[^A-Za-z0-9._ -]"), "_").take(512)
        return cleaned.ifBlank { "upload" }
    }

    private fun normalizeTags(tags: List<String>): List<String> =
        tags
            .map { it.trim().lowercase() }
            .filter { it.isNotEmpty() }
            .distinct()
            .take(20)

    private fun toResponse(document: MedicalDocument): MedicalDocumentResponse {
        val specialist =
            document.specialistId?.let { specialistId ->
                specialistRepository.findByIdAndPatientProfileId(specialistId, document.patientProfileId)?.let {
                    LinkedSpecialistResponse(
                        id = it.id.toString(),
                        fullName = it.fullName,
                        specialty = it.specialty,
                    )
                }
            }

        val portalConnection =
            document.portalConnectionId?.let { connectionId ->
                portalConnectionRepository.findByIdAndPatientProfileId(connectionId, document.patientProfileId)?.let {
                    PortalConnectionSummaryResponse(
                        id = it.id.toString(),
                        portalName = it.portalName,
                        portalUrl = it.portalUrl,
                        uploadUrl = it.uploadUrl,
                    )
                }
            }

        return MedicalDocumentResponse(
            id = document.id.toString(),
            displayName = document.displayName,
            documentType = document.documentType,
            dateOfService = document.dateOfService,
            facility = document.facility,
            specialist = specialist,
            notes = document.notes,
            tags = document.tags.sorted(),
            originalFilename = document.originalFilename,
            mimeType = document.mimeType,
            fileSizeBytes = document.fileSizeBytes,
            storageKey = document.storageKey,
            portalConnection = portalConnection,
            createdAt = document.createdAt.toString(),
            updatedAt = document.updatedAt.toString(),
        )
    }
}

data class MedicalDocumentUploadRequest(
    @field:NotBlank(message = "Display name is required")
    @field:Size(max = 255, message = "Display name must be at most 255 characters")
    val displayName: String,
    @field:NotNull(message = "Document type is required")
    val documentType: DocumentType,
    val dateOfService: LocalDate? = null,
    @field:Size(max = 255, message = "Facility must be at most 255 characters")
    val facility: String? = null,
    val specialistId: UUID? = null,
    val notes: String? = null,
    val tags: List<String> = emptyList(),
    val portalConnectionId: UUID? = null,
)

data class MedicalDocumentMetadataRequest(
    @field:NotBlank(message = "Display name is required")
    @field:Size(max = 255, message = "Display name must be at most 255 characters")
    val displayName: String,
    @field:NotNull(message = "Document type is required")
    val documentType: DocumentType,
    val dateOfService: LocalDate? = null,
    @field:Size(max = 255, message = "Facility must be at most 255 characters")
    val facility: String? = null,
    val specialistId: UUID? = null,
    val notes: String? = null,
    val tags: List<String> = emptyList(),
    val portalConnectionId: UUID? = null,
)

data class LinkedSpecialistResponse(
    val id: String,
    val fullName: String,
    val specialty: String,
)

data class PortalConnectionSummaryResponse(
    val id: String,
    val portalName: String,
    val portalUrl: String,
    val uploadUrl: String?,
)

data class MedicalDocumentResponse(
    val id: String,
    val displayName: String,
    val documentType: DocumentType,
    val dateOfService: LocalDate?,
    val facility: String?,
    val specialist: LinkedSpecialistResponse?,
    val notes: String?,
    val tags: List<String>,
    val originalFilename: String,
    val mimeType: String,
    val fileSizeBytes: Long,
    val storageKey: String,
    val portalConnection: PortalConnectionSummaryResponse?,
    val createdAt: String,
    val updatedAt: String,
)
