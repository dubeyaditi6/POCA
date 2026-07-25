package com.poca.opinion

enum class ComparisonAlignment {
    AGREE,
    DIFFER,
    PARTIAL,
    INSUFFICIENT,
}

enum class ComparableOpinionField(
    val key: String,
    val label: String,
    val extractor: (MedicalOpinionResponse) -> String?,
) {
    SUMMARY("summary", "Summary", { it.summary }),
    RECOMMENDED_TREATMENT("recommendedTreatment", "Recommended treatment or next steps", { it.recommendedTreatment }),
    SUPPORTING_REASONING("supportingReasoning", "Supporting reasoning", { it.supportingReasoning }),
    RISKS_CONCERNS("risksConcerns", "Risks or concerns", { it.risksConcerns }),
    QUESTIONS_RAISED("questionsRaised", "Questions raised", { it.questionsRaised }),
    FOLLOW_UP_ACTIONS("followUpActions", "Follow-up actions", { it.followUpActions }),
}

object OpinionComparisonBuilder {
    fun build(opinions: List<MedicalOpinionResponse>): OpinionComparisonResponse {
        val fields =
            ComparableOpinionField.entries.map { field ->
                buildFieldComparison(field, opinions)
            }

        return OpinionComparisonResponse(
            opinions = opinions,
            fields = fields,
        )
    }

    private fun buildFieldComparison(
        field: ComparableOpinionField,
        opinions: List<MedicalOpinionResponse>,
    ): ComparisonFieldResult {
        val values =
            opinions.map { opinion ->
                ComparisonFieldValue(
                    opinionId = opinion.id,
                    opinionLabel = opinion.opinionLabel,
                    value = field.extractor(opinion),
                )
            }

        val nonBlank =
            values.mapNotNull { item ->
                val normalized = normalize(item.value)
                if (normalized == null) null else item to normalized
            }

        val alignment =
            when {
                nonBlank.size < 2 -> ComparisonAlignment.INSUFFICIENT
                nonBlank.map { it.second }.distinct().size == 1 -> ComparisonAlignment.AGREE
                nonBlank.map { it.second }.distinct().size == nonBlank.size -> ComparisonAlignment.DIFFER
                else -> ComparisonAlignment.PARTIAL
            }

        return ComparisonFieldResult(
            field = field.key,
            label = field.label,
            alignment = alignment,
            values = values,
        )
    }

    private fun normalize(value: String?): String? {
        val trimmed = value?.trim()?.takeIf { it.isNotEmpty() } ?: return null
        return trimmed.lowercase().replace(Regex("\\s+"), " ")
    }
}

data class ComparisonFieldValue(
    val opinionId: String,
    val opinionLabel: String,
    val value: String?,
)

data class ComparisonFieldResult(
    val field: String,
    val label: String,
    val alignment: ComparisonAlignment,
    val values: List<ComparisonFieldValue>,
)

data class OpinionComparisonResponse(
    val opinions: List<MedicalOpinionResponse>,
    val fields: List<ComparisonFieldResult>,
)
