import { useId } from "react";

type PocaBrandProps = {
  variant?: "light" | "dark";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
};

function PocaBlueGradient({ id, soft = false }: { id: string; soft?: boolean }) {
  return (
    <linearGradient id={id} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
      <stop stopColor="#bfdbfe" />
      <stop offset="1" stopColor={soft ? "#60a5fa" : "#3b82f6"} />
    </linearGradient>
  );
}

function TeddyBearFigure() {
  return (
    <g>
      <ellipse cx="24" cy="36.5" rx="11.5" ry="8.5" fill="#E8C9A8" />
      <ellipse cx="24" cy="37.5" rx="7" ry="5.5" fill="#F2DAC2" />
      <ellipse cx="11.5" cy="34" rx="4.2" ry="5.5" fill="#E8C9A8" />
      <ellipse cx="36.5" cy="34" rx="4.2" ry="5.5" fill="#E8C9A8" />
      <circle cx="24" cy="21" r="13.5" fill="#F5E0C8" />
      <circle cx="13.5" cy="13" r="5.2" fill="#F5E0C8" />
      <circle cx="34.5" cy="13" r="5.2" fill="#F5E0C8" />
      <circle cx="13.5" cy="13.5" r="2.8" fill="#EECDB0" />
      <circle cx="34.5" cy="13.5" r="2.8" fill="#EECDB0" />
      <ellipse cx="24" cy="24.5" rx="6.2" ry="5.2" fill="#EFD5BC" />
      <circle cx="18.8" cy="20.2" r="1.7" fill="#5C4033" />
      <circle cx="29.2" cy="20.2" r="1.7" fill="#5C4033" />
      <circle cx="19.3" cy="19.7" r="0.55" fill="white" />
      <circle cx="29.7" cy="19.7" r="0.55" fill="white" />
      <ellipse cx="24" cy="24.2" rx="1.8" ry="1.4" fill="#6B4A3A" />
      <path
        d="M24 25.6C22.4 27.2 20.2 27.3 18.8 26.1"
        stroke="#8B6348"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M24 25.6C25.6 27.2 27.8 27.3 29.2 26.1"
        stroke="#8B6348"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="15.5" cy="23.5" r="2" fill="#F4A4A4" opacity="0.35" />
      <circle cx="32.5" cy="23.5" r="2" fill="#F4A4A4" opacity="0.35" />
    </g>
  );
}

function ComfortBear({ facing }: { facing: "left" | "right" }) {
  const dir = facing === "right" ? 1 : -1;
  const eyeOffset = 3.5 * dir;

  return (
    <g>
      <ellipse cx="0" cy="14" rx="10.5" ry="8" fill="#E8C9A8" />
      <ellipse cx="0" cy="15" rx="6.5" ry="4.8" fill="#F2DAC2" />
      <ellipse
        cx={7 * dir}
        cy="10"
        rx="3.4"
        ry="4.5"
        fill="#E8C9A8"
        transform={`rotate(${-28 * dir} ${7 * dir} 10)`}
      />
      <circle cx="0" cy="-2" r="10.5" fill="#F5E0C8" />
      <circle cx={-7 * dir} cy="-9" r="4.2" fill="#F5E0C8" />
      <circle cx={6.5 * dir} cy="-9.5" r="4" fill="#F5E0C8" />
      <circle cx={-7 * dir} cy="-8.5" r="2.2" fill="#EECDB0" />
      <circle cx={6.5 * dir} cy="-9" r="2.1" fill="#EECDB0" />
      <ellipse cx={dir * 1.2} cy="1.5" rx="4.6" ry="3.8" fill="#EFD5BC" />
      <circle cx={eyeOffset} cy="-2.5" r="1.25" fill="#5C4033" />
      <circle cx={-eyeOffset} cy="-2.5" r="1.25" fill="#5C4033" />
      <circle cx={eyeOffset + 0.3 * dir} cy="-2.85" r="0.38" fill="white" />
      <circle cx={-eyeOffset + 0.3 * dir} cy="-2.85" r="0.38" fill="white" />
      <ellipse cx={dir * 1.2} cy="1.1" rx="1.2" ry="0.95" fill="#6B4A3A" />
      <path
        d={`M${-2.2 * dir} 2.8Q${1.2 * dir} 4.2 ${4.6 * dir} 2.8`}
        stroke="#8B6348"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={5.5 * dir} cy="-0.5" r="1.4" fill="#F4A4A4" opacity="0.25" />
    </g>
  );
}

function TeddyBearIcon({ className = "h-10 w-10" }: { className?: string }) {
  const gradId = useId();

  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <PocaBlueGradient id={gradId} />
      </defs>

      <rect width="48" height="48" rx="14" fill={`url(#${gradId})`} />
      <TeddyBearFigure />
    </svg>
  );
}

export function PocaMark({ className = "h-10 w-10" }: { className?: string }) {
  return <TeddyBearIcon className={className} />;
}

export function PocaBrand({ variant = "dark", showTagline = true, size = "md" }: PocaBrandProps) {
  const titleSize =
    size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-2xl";
  const taglineSize = size === "lg" ? "text-sm" : "text-xs";
  const markSize = size === "lg" ? "h-12 w-12" : size === "sm" ? "h-9 w-9" : "h-10 w-10";

  return (
    <div className="flex items-center gap-3">
      <PocaMark className={`${markSize} shrink-0`} />
      <div>
        <p
          className={`${titleSize} font-bold tracking-tight ${
            variant === "light" ? "text-white" : "text-poca-900"
          }`}
        >
          POCA
        </p>
        {showTagline && (
          <p
            className={`${taglineSize} ${
              variant === "light" ? "text-blue-100/90" : "text-slate-500"
            }`}
          >
            Personal Oncology Care Assistant
          </p>
        )}
      </div>
    </div>
  );
}

export function FeatureIcon({ icon, className = "h-5 w-5" }: { icon: string; className?: string }) {
  const props = { className, fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 1.8 };

  switch (icon) {
    case "documents":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6M7 4h7l5 5v11a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z" />
        </svg>
      );
    case "medications":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12l4-4 4 4M12 8v8M7 20h10a2 2 0 002-2v-5l-4-4H9L5 13v5a2 2 0 002 2z" />
        </svg>
      );
    case "specialists":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 11a4 4 0 10-8 0M6 20v-1a4 4 0 014-4h4a4 4 0 014 4v1" />
        </svg>
      );
    case "appointments":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V5m8 2V5M5 11h14M7 5h10a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2z" />
        </svg>
      );
    case "opinions":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5M7 20l2-2h8a2 2 0 002-2V6a2 2 0 00-2-2H7a2 2 0 00-2 2v12z" />
        </svg>
      );
    case "timeline":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h10M4 17h14" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h10M4 17h14" />
        </svg>
      );
  }
}

export function PocaBearHero({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <ComfortBearsIllustration
      className={`${className} animate-float motion-reduce:animate-none drop-shadow-md`}
    />
  );
}

function ComfortBearsIllustration({ className = "h-28 w-auto" }: { className?: string }) {
  const gradId = useId();

  return (
    <svg
      className={className}
      viewBox="0 0 52 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <PocaBlueGradient id={gradId} soft />
      </defs>

      <rect width="52" height="36" rx="10" fill={`url(#${gradId})`} />

      <g transform="translate(26, 14)">
        <g transform="translate(-8.5, 0)">
          <ComfortBear facing="right" />
        </g>
        <g transform="translate(8.5, 0)">
          <ComfortBear facing="left" />
        </g>
        <ellipse cx="0" cy="1" rx="2.8" ry="3.8" fill="#EED2B6" opacity="0.35" />
      </g>
    </svg>
  );
}
