package com.poca.journey

import com.lowagie.text.Document
import com.lowagie.text.Font
import com.lowagie.text.FontFactory
import com.lowagie.text.PageSize
import com.lowagie.text.Paragraph
import com.lowagie.text.pdf.PdfWriter
import org.springframework.stereotype.Component
import java.io.ByteArrayOutputStream
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

@Component
class JourneySummaryPdfRenderer {
    fun render(summary: JourneySummaryResponse): ByteArray {
        val output = ByteArrayOutputStream()
        val document = Document(PageSize.LETTER, 48f, 48f, 54f, 54f)
        PdfWriter.getInstance(document, output)
        document.open()

        val titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16f)
        val sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12f)
        val bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10f)
        val mutedFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9f)

        val generatedLabel =
            DateTimeFormatter.ofPattern("MMMM d, yyyy")
                .withZone(ZoneOffset.UTC)
                .format(summary.generatedAt)

        document.add(Paragraph("POCA Patient Journey Summary", titleFont))
        document.add(Paragraph("Generated on $generatedLabel", mutedFont))
        document.add(spacer(bodyFont))
        document.add(Paragraph(summary.disclaimer, mutedFont))
        document.add(spacer(bodyFont))

        addSection(document, "Patient profile", sectionFont, bodyFont) {
            addLine("Account email: ${summary.patientProfile.accountEmail}")
            addLine("Account type: ${summary.patientProfile.accountHolderType}")
        }

        addSection(document, "Diagnosis and conditions (patient-entered)", sectionFont, bodyFont) {
            if (summary.diagnosesAndConditions.isEmpty()) {
                addLine("None recorded.")
            } else {
                summary.diagnosesAndConditions.forEach { entry ->
                    addLine("${formatDate(entry.eventDate)} · ${entry.title}")
                    entry.description?.let { addLine(it) }
                }
            }
        }

        addSection(document, "Care team", sectionFont, bodyFont) {
            if (summary.careTeam.isEmpty()) {
                addLine("None recorded.")
            } else {
                summary.careTeam.forEach { member ->
                    val organization = member.organization?.let { " · $it" } ?: ""
                    addLine("${member.fullName} · ${member.specialty}$organization")
                }
            }
        }

        addSection(document, "Active medications", sectionFont, bodyFont) {
            if (summary.activeMedications.isEmpty()) {
                addLine("None recorded.")
            } else {
                summary.activeMedications.forEach { medication ->
                    addLine("${medication.medicationName} · ${medication.dosage} · ${medication.frequency}")
                    medication.purpose?.let { addLine("Purpose: $it") }
                }
            }
        }

        addSection(document, "Treatment and procedure history", sectionFont, bodyFont) {
            if (summary.treatmentAndProcedureHistory.isEmpty()) {
                addLine("None recorded.")
            } else {
                summary.treatmentAndProcedureHistory.forEach { entry ->
                    addLine("${formatDate(entry.eventDate)} · ${entry.title} · ${entry.summary}")
                }
            }
        }

        addSection(document, "Recent imaging documents", sectionFont, bodyFont) {
            addDocuments(summary.recentImagingDocuments)
        }

        addSection(document, "Recent medical documents", sectionFont, bodyFont) {
            addDocuments(summary.recentMedicalDocuments)
        }

        addSection(document, "Medical opinions", sectionFont, bodyFont) {
            if (summary.medicalOpinions.isEmpty()) {
                addLine("None recorded.")
            } else {
                summary.medicalOpinions.forEach { opinion ->
                    addLine("${formatDate(opinion.opinionDate)} · ${opinion.opinionLabel}")
                    opinion.summary?.let { addLine("Summary: $it") }
                    opinion.recommendedTreatment?.let { addLine("Recommended treatment: $it") }
                }
            }
        }

        addSection(document, "Upcoming appointments", sectionFont, bodyFont) {
            if (summary.upcomingAppointments.isEmpty()) {
                addLine("None scheduled.")
            } else {
                summary.upcomingAppointments.forEach { appointment ->
                    addLine(
                        "${formatDate(appointment.appointmentDate)} · ${appointment.startTime} · " +
                            "${appointment.title} · ${appointment.appointmentType}",
                    )
                }
            }
        }

        addSection(document, "Open questions and follow-up actions", sectionFont, bodyFont) {
            if (summary.openQuestionsAndFollowUp.isEmpty()) {
                addLine("None recorded.")
            } else {
                summary.openQuestionsAndFollowUp.forEach { item ->
                    addLine("${item.source} (${item.itemType.replace('_', ' ').lowercase()})")
                    addLine(item.text)
                }
            }
        }

        document.close()
        return output.toByteArray()
    }

    private fun addSection(
        document: Document,
        title: String,
        sectionFont: Font,
        bodyFont: Font,
        block: SectionBuilder.() -> Unit,
    ) {
        document.add(Paragraph(title, sectionFont))
        SectionBuilder(document, bodyFont).block()
        document.add(spacer(bodyFont))
    }

    private class SectionBuilder(
        private val document: Document,
        private val bodyFont: Font,
    ) {
        fun addLine(text: String) {
            val paragraph = Paragraph(text, bodyFont)
            paragraph.spacingAfter = 4f
            document.add(paragraph)
        }

        fun addDocuments(documents: List<JourneyDocumentEntry>) {
            if (documents.isEmpty()) {
                addLine("None recorded.")
                return
            }

            documents.forEach { entry ->
                val serviceDate = entry.dateOfService?.let { " · Service ${it}" } ?: ""
                addLine("${entry.displayName} · ${entry.documentType.replace('_', ' ')}$serviceDate")
            }
        }
    }

    private fun spacer(font: Font): Paragraph {
        val paragraph = Paragraph(" ", font)
        paragraph.spacingAfter = 8f
        return paragraph
    }

    private fun formatDate(date: java.time.LocalDate): String = date.toString()
}
