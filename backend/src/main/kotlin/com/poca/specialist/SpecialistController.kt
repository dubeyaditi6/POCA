package com.poca.specialist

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
@RequestMapping("/api/v1/specialists")
class SpecialistController(
    private val specialistService: SpecialistService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
        @RequestParam(required = false) specialty: String?,
    ): List<SpecialistResponse> = specialistService.list(email, specialty)

    @GetMapping("/{id}")
    fun get(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ): SpecialistResponse = specialistService.get(email, id)

    @PostMapping
    fun create(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: SpecialistRequest,
    ): SpecialistResponse = specialistService.create(email, request)

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: SpecialistRequest,
    ): SpecialistResponse = specialistService.update(email, id, request)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        specialistService.delete(email, id)
    }
}
