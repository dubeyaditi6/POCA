package com.poca.appointment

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
@RequestMapping("/api/v1/appointments")
class AppointmentController(
    private val appointmentService: AppointmentService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
        @RequestParam(required = false) filter: AppointmentFilter?,
    ): List<AppointmentResponse> = appointmentService.list(email, filter)

    @GetMapping("/upcoming")
    fun upcoming(
        @AuthenticationPrincipal email: String,
    ): List<AppointmentResponse> = appointmentService.upcoming(email)

    @GetMapping("/{id}")
    fun get(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ): AppointmentResponse = appointmentService.get(email, id)

    @PostMapping
    fun create(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: AppointmentRequest,
    ): AppointmentResponse = appointmentService.create(email, request)

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: AppointmentRequest,
    ): AppointmentResponse = appointmentService.update(email, id, request)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        appointmentService.delete(email, id)
    }
}
