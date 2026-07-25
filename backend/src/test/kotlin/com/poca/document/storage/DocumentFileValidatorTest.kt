package com.poca.document.storage

import com.poca.common.BadRequestException
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockMultipartFile

class DocumentFileValidatorTest {
    private val validator = DocumentFileValidator(maxFileSizeBytes = 1024 * 1024)

    @Test
    fun `accepts valid pdf file`() {
        val file =
            MockMultipartFile(
                "file",
                "report.pdf",
                "application/pdf",
                "%PDF-1.4\n".toByteArray(),
            )

        validator.validate(file)
        assertEquals("pdf", validator.extensionFor(file))
    }

    @Test
    fun `rejects unsupported mime type`() {
        val file =
            MockMultipartFile(
                "file",
                "notes.txt",
                "text/plain",
                "hello".toByteArray(),
            )

        assertThrows(BadRequestException::class.java) {
            validator.validate(file)
        }
    }

    @Test
    fun `rejects mismatched magic bytes`() {
        val file =
            MockMultipartFile(
                "file",
                "fake.pdf",
                "application/pdf",
                "not-a-pdf".toByteArray(),
            )

        assertThrows(BadRequestException::class.java) {
            validator.validate(file)
        }
    }
}
