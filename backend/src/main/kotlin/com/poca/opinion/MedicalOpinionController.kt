package com.poca.opinion

import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/medical-opinions")
class MedicalOpinionController(
    private val medicalOpinionService: MedicalOpinionService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
        @RequestParam(required = false) label: String?,
    ): List<MedicalOpinionResponse> = medicalOpinionService.list(email, label)

    @GetMapping("/{id}")
    fun get(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ): MedicalOpinionResponse = medicalOpinionService.get(email, id)

    @PostMapping("/compare")
    fun compare(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: OpinionCompareRequest,
    ): OpinionComparisonResponse = medicalOpinionService.compare(email, request)

    @PostMapping
    fun create(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: MedicalOpinionRequest,
    ): MedicalOpinionResponse = medicalOpinionService.create(email, request)

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: MedicalOpinionRequest,
    ): MedicalOpinionResponse = medicalOpinionService.update(email, id, request)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        medicalOpinionService.delete(email, id)
    }
}
