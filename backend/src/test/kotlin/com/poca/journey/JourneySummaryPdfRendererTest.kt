package com.poca.journey

import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class JourneySummaryPdfRendererTest {
    private val renderer = JourneySummaryPdfRenderer()

    @Test
    fun `render produces non-empty pdf bytes`() {
        val summary =
            JourneySummaryResponse(
                generatedAt = java.time.Instant.parse("2026-07-24T00:00:00Z"),
                disclaimer = JourneySummaryService.DISCLAIMER,
                patientProfile =
                    JourneyPatientProfileSection(
                        accountEmail = "user@example.com",
                        accountHolderType = "PATIENT",
                        profileId = java.util.UUID.randomUUID().toString(),
                    ),
                diagnosesAndConditions = emptyList(),
                careTeam = emptyList(),
                activeMedications = emptyList(),
                treatmentAndProcedureHistory = emptyList(),
                recentImagingDocuments = emptyList(),
                recentMedicalDocuments = emptyList(),
                medicalOpinions = emptyList(),
                upcomingAppointments = emptyList(),
                openQuestionsAndFollowUp = emptyList(),
            )

        val bytes = renderer.render(summary)

        assertTrue(bytes.isNotEmpty())
        assertTrue(bytes.size > 100)
        assertTrue(String(bytes.copyOfRange(0, 4)) == "%PDF")
    }
}
