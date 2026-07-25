import type { ReactNode } from "react";
import type { JourneySummary } from "../api/journeySummary";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDocumentType(type: string) {
  return type.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
}

function accountTypeLabel(type: string) {
  if (type === "CAREGIVER") return "Caregiver";
  if (type === "PATIENT") return "Patient";
  return type;
}

function EmptyLine() {
  return <p className="journey-empty">None recorded.</p>;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="journey-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

type JourneySummaryDocumentProps = {
  summary: JourneySummary;
};

export function JourneySummaryDocument({ summary }: JourneySummaryDocumentProps) {
  return (
    <article id="journey-summary-document" className="journey-document">
      <header className="journey-document-header">
        <p className="journey-kicker">POCA · Patient Journey Summary</p>
        <h1>Patient-organized care summary</h1>
        <p className="journey-generated">Generated on {formatDateTime(summary.generatedAt)}</p>
        <p className="journey-disclaimer">{summary.disclaimer}</p>
      </header>

      <Section title="Patient profile">
        <dl className="journey-dl">
          <div>
            <dt>Account email</dt>
            <dd>{summary.patientProfile.accountEmail}</dd>
          </div>
          <div>
            <dt>Account type</dt>
            <dd>{accountTypeLabel(summary.patientProfile.accountHolderType)}</dd>
          </div>
        </dl>
      </Section>

      <Section title="Diagnosis and conditions (patient-entered)">
        {summary.diagnosesAndConditions.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.diagnosesAndConditions.map((entry) => (
              <li key={`${entry.eventDate}-${entry.title}`}>
                <p className="journey-item-title">
                  {formatDate(entry.eventDate)} · {entry.title}
                </p>
                {entry.description && <p className="journey-item-body">{entry.description}</p>}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Care team">
        {summary.careTeam.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.careTeam.map((member) => (
              <li key={`${member.fullName}-${member.specialty}`}>
                <p className="journey-item-title">
                  {member.fullName} · {member.specialty}
                  {member.organization ? ` · ${member.organization}` : ""}
                </p>
                {(member.phoneNumber || member.email) && (
                  <p className="journey-item-body">
                    {[member.phoneNumber, member.email].filter(Boolean).join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Active medications">
        {summary.activeMedications.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.activeMedications.map((medication) => (
              <li key={`${medication.medicationName}-${medication.startDate}`}>
                <p className="journey-item-title">
                  {medication.medicationName} · {medication.dosage} · {medication.frequency}
                </p>
                {medication.purpose && <p className="journey-item-body">Purpose: {medication.purpose}</p>}
                {medication.specialistName && (
                  <p className="journey-item-body">Prescriber: {medication.specialistName}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Treatment and procedure history">
        {summary.treatmentAndProcedureHistory.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.treatmentAndProcedureHistory.map((entry) => (
              <li key={`${entry.eventDate}-${entry.title}`}>
                <p className="journey-item-title">
                  {formatDate(entry.eventDate)} · {entry.title}
                </p>
                <p className="journey-item-body">{entry.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Recent imaging documents">
        {summary.recentImagingDocuments.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.recentImagingDocuments.map((document) => (
              <li key={`${document.displayName}-${document.uploadedAt}`}>
                <p className="journey-item-title">
                  {document.displayName} · {formatDocumentType(document.documentType)}
                </p>
                <p className="journey-item-body">
                  {document.dateOfService ? `Date of service ${formatDate(document.dateOfService)}` : "Date of service not recorded"}
                  {document.facility ? ` · ${document.facility}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Recent medical documents">
        {summary.recentMedicalDocuments.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.recentMedicalDocuments.map((document) => (
              <li key={`${document.displayName}-${document.uploadedAt}`}>
                <p className="journey-item-title">
                  {document.displayName} · {formatDocumentType(document.documentType)}
                </p>
                <p className="journey-item-body">
                  Uploaded {formatDateTime(document.uploadedAt)}
                  {document.facility ? ` · ${document.facility}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Medical opinions and recommendations">
        {summary.medicalOpinions.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.medicalOpinions.map((opinion) => (
              <li key={`${opinion.opinionDate}-${opinion.opinionLabel}`}>
                <p className="journey-item-title">
                  {formatDate(opinion.opinionDate)} · {opinion.opinionLabel}
                  {opinion.organization ? ` · ${opinion.organization}` : ""}
                </p>
                {opinion.summary && <p className="journey-item-body">Summary: {opinion.summary}</p>}
                {opinion.recommendedTreatment && (
                  <p className="journey-item-body">Recommended treatment: {opinion.recommendedTreatment}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Upcoming appointments">
        {summary.upcomingAppointments.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.upcomingAppointments.map((appointment) => (
              <li key={`${appointment.appointmentDate}-${appointment.title}`}>
                <p className="journey-item-title">
                  {formatDate(appointment.appointmentDate)} · {appointment.startTime.slice(0, 5)} · {appointment.title}
                </p>
                <p className="journey-item-body">
                  {appointment.appointmentType}
                  {appointment.specialistName ? ` · ${appointment.specialistName}` : ""}
                  {appointment.location ? ` · ${appointment.location}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Open questions and follow-up actions">
        {summary.openQuestionsAndFollowUp.length === 0 ? (
          <EmptyLine />
        ) : (
          <ul className="journey-list">
            {summary.openQuestionsAndFollowUp.map((item, index) => (
              <li key={`${item.source}-${index}`}>
                <p className="journey-item-title">
                  {item.source} · {item.itemType === "QUESTION" ? "Question" : "Follow-up"}
                </p>
                <p className="journey-item-body whitespace-pre-wrap">{item.text}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <footer className="journey-footer">
        <p>{summary.disclaimer}</p>
      </footer>
    </article>
  );
}
