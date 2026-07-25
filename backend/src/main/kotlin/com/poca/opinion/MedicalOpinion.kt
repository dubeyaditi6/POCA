package com.poca.opinion

import jakarta.persistence.CascadeType
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.Id
import jakarta.persistence.OneToMany
import jakarta.persistence.PrePersist
import jakarta.persistence.PreUpdate
import jakarta.persistence.Table
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "medical_opinions")
class MedicalOpinion(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "specialist_id")
    var specialistId: UUID? = null,
    @Column(name = "opinion_label", nullable = false)
    var opinionLabel: String,
    @Column(name = "opinion_date", nullable = false)
    var opinionDate: LocalDate,
    @Column
    var organization: String? = null,
    @Column
    var summary: String? = null,
    @Column(name = "recommended_treatment")
    var recommendedTreatment: String? = null,
    @Column(name = "supporting_reasoning")
    var supportingReasoning: String? = null,
    @Column(name = "risks_concerns")
    var risksConcerns: String? = null,
    @Column(name = "questions_raised")
    var questionsRaised: String? = null,
    @Column(name = "follow_up_actions")
    var followUpActions: String? = null,
    @OneToMany(mappedBy = "opinion", cascade = [CascadeType.ALL], orphanRemoval = true, fetch = FetchType.LAZY)
    var linkedDocuments: MutableList<OpinionLinkedDocument> = mutableListOf(),
    @Column(name = "created_at", nullable = false, updatable = false)
    var createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false)
    var updatedAt: Instant = Instant.now(),
) {
    @PrePersist
    fun onCreate() {
        val now = Instant.now()
        createdAt = now
        updatedAt = now
    }

    @PreUpdate
    fun onUpdate() {
        updatedAt = Instant.now()
    }
}
