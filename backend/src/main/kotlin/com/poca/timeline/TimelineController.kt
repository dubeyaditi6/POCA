package com.poca.timeline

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
@RequestMapping("/api/v1/timeline")
class TimelineController(
    private val timelineService: TimelineService,
) {
    @GetMapping
    fun list(
        @AuthenticationPrincipal email: String,
        @RequestParam(required = false) category: TimelineEventCategory?,
    ): List<TimelineEventResponse> = timelineService.list(email, category)

    @GetMapping("/events/detail")
    fun getEvent(
        @AuthenticationPrincipal email: String,
        @RequestParam eventKey: String,
    ): TimelineEventDetailResponse = timelineService.getEvent(email, eventKey)

    @PostMapping("/manual-events")
    fun createManualEvent(
        @AuthenticationPrincipal email: String,
        @Valid @RequestBody request: ManualTimelineEventRequest,
    ): TimelineEventDetailResponse = timelineService.createManualEvent(email, request)

    @PutMapping("/manual-events/{id}")
    fun updateManualEvent(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
        @Valid @RequestBody request: ManualTimelineEventRequest,
    ): TimelineEventDetailResponse = timelineService.updateManualEvent(email, id, request)

    @DeleteMapping("/manual-events/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteManualEvent(
        @AuthenticationPrincipal email: String,
        @PathVariable id: UUID,
    ) {
        timelineService.deleteManualEvent(email, id)
    }
}
