package com.poca.journey

import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

@RestController
@RequestMapping("/api/v1/journey-summary")
class JourneySummaryController(
    private val journeySummaryService: JourneySummaryService,
    private val journeySummaryPdfRenderer: JourneySummaryPdfRenderer,
) {
    @GetMapping
    fun getSummary(
        @AuthenticationPrincipal email: String?,
    ): JourneySummaryResponse {
        if (email.isNullOrBlank()) {
            throw com.poca.common.UnauthorizedException("Authentication required")
        }
        return journeySummaryService.generate(email)
    }

    @GetMapping("/export.pdf")
    fun exportPdf(
        @AuthenticationPrincipal email: String?,
    ): ResponseEntity<ByteArray> {
        if (email.isNullOrBlank()) {
            throw com.poca.common.UnauthorizedException("Authentication required")
        }
        val summary = journeySummaryService.generate(email)
        val pdfBytes = journeySummaryPdfRenderer.render(summary)
        val filename =
            "poca-journey-summary-" +
                DateTimeFormatter.ofPattern("yyyy-MM-dd")
                    .withZone(ZoneOffset.UTC)
                    .format(summary.generatedAt) +
                ".pdf"

        return ResponseEntity
            .ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"$filename\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdfBytes)
    }
}
