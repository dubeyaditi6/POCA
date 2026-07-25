package com.poca.document

import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.PrePersist
import jakarta.persistence.PreUpdate
import jakarta.persistence.Table
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

enum class DocumentType {
    CT_REPORT,
    MRI_REPORT,
    PET_REPORT,
    PATHOLOGY_REPORT,
    ROUTINE_LAB_WORK,
    DOCTORS_NOTE,
    DISCHARGE_SUMMARY,
    INSURANCE,
    OTHER,
}

@Entity
@Table(name = "medical_documents")
class MedicalDocument(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(name = "patient_profile_id", nullable = false)
    val patientProfileId: UUID,
    @Column(name = "specialist_id")
    var specialistId: UUID? = null,
    @Column(name = "portal_connection_id")
    var portalConnectionId: UUID? = null,
    @Column(name = "display_name", nullable = false)
    var displayName: String,
    @Enumerated(EnumType.STRING)
    @Column(name = "document_type", nullable = false, length = 50)
    var documentType: DocumentType,
    @Column(name = "date_of_service")
    var dateOfService: LocalDate? = null,
    @Column
    var facility: String? = null,
    @Column
    var notes: String? = null,
    @Column(name = "original_filename", nullable = false)
    var originalFilename: String,
    @Column(name = "mime_type", nullable = false)
    var mimeType: String,
    @Column(name = "file_size_bytes", nullable = false)
    var fileSizeBytes: Long,
    @Column(name = "storage_key", nullable = false)
    var storageKey: String,
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "medical_document_tags", joinColumns = [JoinColumn(name = "document_id")])
    @Column(name = "tag")
    var tags: MutableSet<String> = mutableSetOf(),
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
