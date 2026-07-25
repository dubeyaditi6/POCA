package com.poca.document.storage

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.nio.file.Path
import java.util.UUID

class LocalFilesystemDocumentStorageTest {
    @TempDir
    lateinit var tempDir: Path

    @Test
    fun `stores and loads document using safe storage key`() {
        val storage =
            LocalFilesystemDocumentStorage(
                basePath = tempDir.toString(),
                storageKeyValidator = StorageKeyValidator(),
            )

        val profileId = UUID.randomUUID()
        val documentId = UUID.randomUUID()
        val pdfBytes = "%PDF-1.4 test".toByteArray()

        val storageKey =
            storage.store(
                DocumentStoreRequest(
                    patientProfileId = profileId,
                    documentId = documentId,
                    extension = "pdf",
                    contentType = "application/pdf",
                    inputStream = pdfBytes.inputStream(),
                    sizeBytes = pdfBytes.size.toLong(),
                ),
            )

        assertEquals("$profileId/$documentId.pdf", storageKey)

        val loaded = storage.load(storageKey)
        assertEquals(pdfBytes.size.toLong(), loaded.sizeBytes)
        loaded.inputStream.use { stream ->
            assertEquals("%PDF-1.4 test", stream.reader().readText())
        }
    }

    @Test
    fun `rejects path traversal storage keys`() {
        val storage =
            LocalFilesystemDocumentStorage(
                basePath = tempDir.toString(),
                storageKeyValidator = StorageKeyValidator(),
            )

        assertThrows(com.poca.common.BadRequestException::class.java) {
            storage.load("../secrets.txt")
        }
    }
}
