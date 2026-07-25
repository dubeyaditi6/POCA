package com.poca.document.storage

import com.poca.common.BadRequestException
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.web.multipart.MultipartFile

@Service
class DocumentFileValidator(
    @Value("\${poca.documents.max-file-size-bytes}") private val maxFileSizeBytes: Long,
) {
    private val allowedMimeTypes =
        mapOf(
            "application/pdf" to "pdf",
            "image/png" to "png",
            "image/jpeg" to "jpg",
        )

    fun validate(file: MultipartFile) {
        if (file.isEmpty) {
            throw BadRequestException("File is required")
        }

        if (file.size > maxFileSizeBytes) {
            throw BadRequestException("File exceeds the maximum allowed size")
        }

        val declaredType = file.contentType?.lowercase()?.substringBefore(';')?.trim()
        val extension = declaredType?.let { allowedMimeTypes[it] }
            ?: throw BadRequestException("Unsupported file type. Upload PDF, PNG, or JPEG files only")

        validateMagicBytes(file.bytes, extension)
    }

    fun extensionFor(file: MultipartFile): String {
        val declaredType = file.contentType?.lowercase()?.substringBefore(';')?.trim()
        return allowedMimeTypes[declaredType]
            ?: throw BadRequestException("Unsupported file type. Upload PDF, PNG, or JPEG files only")
    }

    fun mimeTypeFor(file: MultipartFile): String {
        val declaredType = file.contentType?.lowercase()?.substringBefore(';')?.trim()
        return declaredType?.takeIf { allowedMimeTypes.containsKey(it) }
            ?: throw BadRequestException("Unsupported file type. Upload PDF, PNG, or JPEG files only")
    }

    private fun validateMagicBytes(
        bytes: ByteArray,
        extension: String,
    ) {
        if (bytes.isEmpty()) {
            throw BadRequestException("File is empty")
        }

        val valid =
            when (extension) {
                "pdf" -> bytes.size >= 4 && bytes[0] == '%'.code.toByte() && bytes[1] == 'P'.code.toByte()
                "png" ->
                    bytes.size >= 8 &&
                        bytes[0] == 0x89.toByte() &&
                        bytes[1] == 'P'.code.toByte() &&
                        bytes[2] == 'N'.code.toByte() &&
                        bytes[3] == 'G'.code.toByte()
                "jpg" ->
                    bytes.size >= 3 &&
                        bytes[0] == 0xFF.toByte() &&
                        bytes[1] == 0xD8.toByte() &&
                        bytes[2] == 0xFF.toByte()
                else -> false
            }

        if (!valid) {
            throw BadRequestException("File content does not match the declared file type")
        }
    }
}
