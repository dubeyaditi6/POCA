package com.poca.opinion

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import java.time.LocalDate

class OpinionComparisonBuilderTest {
    @Test
    fun `marks identical recommendations as agree`() {
        val opinions =
            listOf(
                sampleOpinion("1", "First Opinion", recommendedTreatment = "Start chemo"),
                sampleOpinion("2", "Second Opinion", recommendedTreatment = "Start chemo"),
            )

        val comparison = OpinionComparisonBuilder.build(opinions)
        val treatment = comparison.fields.first { it.field == "recommendedTreatment" }

        assertEquals(ComparisonAlignment.AGREE, treatment.alignment)
    }

    @Test
    fun `marks different recommendations as differ`() {
        val opinions =
            listOf(
                sampleOpinion("1", "First Opinion", recommendedTreatment = "Surgery first"),
                sampleOpinion("2", "Second Opinion", recommendedTreatment = "Chemotherapy first"),
            )

        val comparison = OpinionComparisonBuilder.build(opinions)
        val treatment = comparison.fields.first { it.field == "recommendedTreatment" }

        assertEquals(ComparisonAlignment.DIFFER, treatment.alignment)
    }

    @Test
    fun `marks mixed recommendations as partial`() {
        val opinions =
            listOf(
                sampleOpinion("1", "First Opinion", recommendedTreatment = "Surgery first"),
                sampleOpinion("2", "Second Opinion", recommendedTreatment = "Surgery first"),
                sampleOpinion("3", "Third Opinion", recommendedTreatment = "Chemotherapy first"),
            )

        val comparison = OpinionComparisonBuilder.build(opinions)
        val treatment = comparison.fields.first { it.field == "recommendedTreatment" }

        assertEquals(ComparisonAlignment.PARTIAL, treatment.alignment)
    }

    @Test
    fun `marks sparse field values as insufficient`() {
        val opinions =
            listOf(
                sampleOpinion("1", "First Opinion", recommendedTreatment = "Surgery first"),
                sampleOpinion("2", "Second Opinion", recommendedTreatment = null),
            )

        val comparison = OpinionComparisonBuilder.build(opinions)
        val treatment = comparison.fields.first { it.field == "recommendedTreatment" }

        assertEquals(ComparisonAlignment.INSUFFICIENT, treatment.alignment)
    }

    private fun sampleOpinion(
        id: String,
        label: String,
        recommendedTreatment: String? = null,
    ): MedicalOpinionResponse =
        MedicalOpinionResponse(
            id = id,
            opinionLabel = label,
            opinionDate = LocalDate.of(2026, 3, 1),
            specialist = null,
            organization = "City Cancer Center",
            summary = "Summary",
            recommendedTreatment = recommendedTreatment,
            supportingReasoning = null,
            risksConcerns = null,
            questionsRaised = null,
            followUpActions = null,
            linkedDocuments = emptyList(),
            createdAt = "2026-03-01T00:00:00Z",
            updatedAt = "2026-03-01T00:00:00Z",
        )
}
