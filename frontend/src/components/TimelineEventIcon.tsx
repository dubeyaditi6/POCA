import type { ManualTimelineEventType, TimelineEventCategory } from "../api/timeline";

type TimelineEventIconProps = {
  category: TimelineEventCategory;
  manualEventType?: ManualTimelineEventType | null;
  className?: string;
};

const CATEGORY_STYLES: Record<TimelineEventCategory, string> = {
  APPOINTMENT: "bg-sky-50 text-sky-700 ring-sky-100",
  DOCUMENT: "bg-violet-50 text-violet-700 ring-violet-100",
  MEDICATION: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  OPINION: "bg-amber-50 text-amber-700 ring-amber-100",
  MANUAL: "bg-rose-50 text-rose-700 ring-rose-100",
};

const MANUAL_STYLES: Partial<Record<ManualTimelineEventType, string>> = {
  DIAGNOSIS: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100",
  SURGERY: "bg-rose-50 text-rose-700 ring-rose-100",
  HOSPITALIZATION: "bg-orange-50 text-orange-700 ring-orange-100",
  TREATMENT: "bg-teal-50 text-teal-700 ring-teal-100",
  PROCEDURE: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  MILESTONE: "bg-yellow-50 text-yellow-700 ring-yellow-100",
};

function iconForCategory(category: TimelineEventCategory, manualEventType?: ManualTimelineEventType | null) {
  const props = {
    className: "h-5 w-5",
    fill: "none" as const,
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 1.8,
  };

  if (category === "MANUAL" && manualEventType) {
    switch (manualEventType) {
      case "DIAGNOSIS":
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case "SURGERY":
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4 1z" />
          </svg>
        );
      case "HOSPITALIZATION":
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" />
          </svg>
        );
      case "TREATMENT":
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12l4-4 4 4M12 8v8" />
          </svg>
        );
      case "PROCEDURE":
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        );
      case "MILESTONE":
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 17l-4.5 2.4.86-5.01L5 10.9l5.03-.73L12 5.5l1.97 4.67 5.03.73-3.36 3.49.86 5.01z" />
          </svg>
        );
      default:
        break;
    }
  }

  switch (category) {
    case "APPOINTMENT":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V5m8 2V5M5 11h14M7 5h10a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2z" />
        </svg>
      );
    case "DOCUMENT":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6M7 4h7l5 5v11a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z" />
        </svg>
      );
    case "MEDICATION":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12l4-4 4 4M12 8v8M7 20h10a2 2 0 002-2v-5l-4-4H9L5 13v5a2 2 0 002 2z" />
        </svg>
      );
    case "OPINION":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5M7 20l2-2h8a2 2 0 002-2V6a2 2 0 00-2-2H7a2 2 0 00-2 2v12z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
  }
}

export function TimelineEventIcon({ category, manualEventType, className = "" }: TimelineEventIconProps) {
  const style =
    category === "MANUAL" && manualEventType
      ? MANUAL_STYLES[manualEventType] ?? CATEGORY_STYLES.MANUAL
      : CATEGORY_STYLES[category];

  return (
    <span
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${style} ${className}`}
      aria-hidden="true"
    >
      {iconForCategory(category, manualEventType)}
    </span>
  );
}

export function categoryLabel(category: TimelineEventCategory): string {
  switch (category) {
    case "APPOINTMENT":
      return "Appointment";
    case "DOCUMENT":
      return "Document";
    case "MEDICATION":
      return "Medication";
    case "OPINION":
      return "Opinion";
    case "MANUAL":
      return "Manual";
    default:
      return category;
  }
}

export function manualEventTypeLabel(type: ManualTimelineEventType): string {
  switch (type) {
    case "DIAGNOSIS":
      return "Diagnosis";
    case "SURGERY":
      return "Surgery";
    case "HOSPITALIZATION":
      return "Hospitalization";
    case "TREATMENT":
      return "Treatment";
    case "PROCEDURE":
      return "Procedure";
    case "MILESTONE":
      return "Milestone";
    default:
      return "Other";
  }
}
