package com.poca.document.storage

import java.io.InputStream
import java.util.UUID

/**
 * Storage abstraction for medical document binaries.
 * Swap implementations via `poca.documents.storage.type` (local today, S3 later).
 */
interface DocumentStorage {
    fun store(request: DocumentStoreRequest): String

    fun load(storageKey: String): StoredDocument

    fun delete(storageKey: String)
}

data class DocumentStoreRequest(
    val patientProfileId: UUID,
    val documentId: UUID,
    val extension: String,
    val contentType: String,
    val inputStream: InputStream,
    val sizeBytes: Long,
)

data class StoredDocument(
    val inputStream: InputStream,
    val contentType: String,
    val sizeBytes: Long,
)
