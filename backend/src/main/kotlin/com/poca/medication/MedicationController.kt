package com.poca.medication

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
@RequestMapping("/api/v1/medications")
class MedicationController(
    private val medicationService: MedicationService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
        @RequestParam(required = false) filter: MedicationFilter?,
        @RequestParam(required = false) name: String?,
    ): List<MedicationResponse> = medicationService.list(email, filter, name)

    @GetMapping("/{id}")
    fun get(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ): MedicationResponse = medicationService.get(email, id)

    @PostMapping
    fun create(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: MedicationRequest,
    ): MedicationResponse = medicationService.create(email, request)

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: MedicationRequest,
    ): MedicationResponse = medicationService.update(email, id, request)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        medicationService.delete(email, id)
    }
}
