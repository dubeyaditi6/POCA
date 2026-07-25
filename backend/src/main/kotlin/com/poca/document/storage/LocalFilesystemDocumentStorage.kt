package com.poca.document.storage

import com.poca.common.BadRequestException
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.stereotype.Service
import java.io.InputStream
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardCopyOption
import java.util.UUID

@Service
@ConditionalOnProperty(name = ["poca.documents.storage.type"], havingValue = "local", matchIfMissing = true)
class LocalFilesystemDocumentStorage(
    @Value("\${poca.documents.storage.local.base-path}") private val basePath: String,
    private val storageKeyValidator: StorageKeyValidator,
) : DocumentStorage {
    private val rootPath: Path by lazy {
        val path = Path.of(basePath).toAbsolutePath().normalize()
        Files.createDirectories(path)
        path
    }

    override fun store(request: DocumentStoreRequest): String {
        val storageKey =
            StorageKeyGenerator.generate(
                patientProfileId = request.patientProfileId,
                documentId = request.documentId,
                extension = request.extension,
            )

        val targetPath = resolveStoragePath(storageKey)
        Files.createDirectories(targetPath.parent)
        request.inputStream.use { input ->
            Files.copy(input, targetPath, StandardCopyOption.REPLACE_EXISTING)
        }

        return storageKey
    }

    override fun load(storageKey: String): StoredDocument {
        val targetPath = resolveStoragePath(storageKey)
        if (!Files.exists(targetPath) || !Files.isRegularFile(targetPath)) {
            throw BadRequestException("Stored document file is missing")
        }

        return StoredDocument(
            inputStream = Files.newInputStream(targetPath),
            contentType = Files.probeContentType(targetPath) ?: "application/octet-stream",
            sizeBytes = Files.size(targetPath),
        )
    }

    override fun delete(storageKey: String) {
        val targetPath = resolveStoragePath(storageKey)
        Files.deleteIfExists(targetPath)
    }

    private fun resolveStoragePath(storageKey: String): Path {
        storageKeyValidator.validate(storageKey)
        val resolved = rootPath.resolve(storageKey).normalize()
        if (!resolved.startsWith(rootPath)) {
            throw BadRequestException("Invalid storage key")
        }
        return resolved
    }
}

object StorageKeyGenerator {
    private val allowedExtensions = setOf("pdf", "png", "jpg", "jpeg")

    fun generate(
        patientProfileId: UUID,
        documentId: UUID,
        extension: String,
    ): String {
        val safeExtension = extension.lowercase().removePrefix(".")
        if (safeExtension !in allowedExtensions) {
            throw BadRequestException("Unsupported file extension")
        }

        return "$patientProfileId/$documentId.$safeExtension"
    }
}

@Service
class StorageKeyValidator {
    fun validate(storageKey: String) {
        if (storageKey.isBlank()) {
            throw BadRequestException("Storage key is required")
        }

        if (storageKey.contains("..") || storageKey.contains('\\') || storageKey.startsWith("/")) {
            throw BadRequestException("Invalid storage key")
        }

        val segments = storageKey.split("/")
        if (segments.size != 2) {
            throw BadRequestException("Invalid storage key")
        }

        segments.forEach { segment ->
            if (segment.isBlank() || segment == "." || segment == "..") {
                throw BadRequestException("Invalid storage key")
            }
        }
    }
}
