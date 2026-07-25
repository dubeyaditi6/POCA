package com.poca.document

import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.util.UUID

@RestController
@RequestMapping("/api/v1/documents")
class MedicalDocumentController(
    private val medicalDocumentService: MedicalDocumentService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
        @RequestParam(required = false) documentType: DocumentType?,
        @RequestParam(required = false) facility: String?,
        @RequestParam(required = false) tag: String?,
        @RequestParam(required = false) search: String?,
    ): List<MedicalDocumentResponse> = medicalDocumentService.list(email, documentType, facility, tag, search)

    @GetMapping("/{id}")
    fun get(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ): MedicalDocumentResponse = medicalDocumentService.get(email, id)

    @PostMapping(consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun upload(
        @AuthenticationPrincipal email: String,
        @RequestPart("file") file: MultipartFile,
        @Valid @RequestPart("metadata") metadata: MedicalDocumentUploadRequest,
    ): MedicalDocumentResponse = medicalDocumentService.upload(email, file, metadata)

    @PutMapping("/{id}")
    fun updateMetadata(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: MedicalDocumentMetadataRequest,
    ): MedicalDocumentResponse = medicalDocumentService.updateMetadata(email, id, request)

    @GetMapping("/{id}/download")
    fun download(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @RequestParam(defaultValue = "false") inline: Boolean,
    ) = medicalDocumentService.download(email, id, inline)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        medicalDocumentService.delete(email, id)
    }
}

@RestController
@RequestMapping("/api/v1/portal-connections")
class PatientPortalConnectionController(
    private val portalConnectionService: PatientPortalConnectionService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
    ): List<PortalConnectionResponse> = portalConnectionService.list(email)

    @GetMapping("/{id}")
    fun get(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ): PortalConnectionResponse = portalConnectionService.get(email, id)

    @PostMapping
    fun create(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: PortalConnectionRequest,
    ): PortalConnectionResponse = portalConnectionService.create(email, request)

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: PortalConnectionRequest,
    ): PortalConnectionResponse = portalConnectionService.update(email, id, request)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        portalConnectionService.delete(email, id)
    }
}
