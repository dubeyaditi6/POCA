import type { ComparisonAlignment, ComparisonField, OpinionComparison } from "../api/medicalOpinions";

type OpinionComparisonViewProps = {
  comparison: OpinionComparison;
  onClose: () => void;
};

function alignmentLabel(alignment: ComparisonAlignment) {
  if (alignment === "AGREE") return "Agree";
  if (alignment === "DIFFER") return "Differ";
  if (alignment === "PARTIAL") return "Partial overlap";
  return "Not enough detail";
}

function alignmentClass(alignment: ComparisonAlignment) {
  if (alignment === "AGREE") return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (alignment === "DIFFER") return "border-red-200 bg-red-50 text-red-800";
  if (alignment === "PARTIAL") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function OpinionComparisonView({ comparison, onClose }: OpinionComparisonViewProps) {
  const agreeCount = comparison.fields.filter((field) => field.alignment === "AGREE").length;
  const differCount = comparison.fields.filter((field) => field.alignment === "DIFFER").length;
  const partialCount = comparison.fields.filter((field) => field.alignment === "PARTIAL").length;

  return (
    <section className="surface-card p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Side-by-side comparison</h2>
          <p className="mt-1 text-sm text-slate-600">
            Structured comparison based on the details you entered — not AI-generated analysis.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
              {agreeCount} agree
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-800">
              {partialCount} partial
            </span>
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-red-800">
              {differCount} differ
            </span>
          </div>
        </div>
        <button className="btn-secondary shrink-0" type="button" onClick={onClose}>
          Back to list
        </button>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-[180px] border-b border-slate-200 bg-white px-3 py-3 text-left font-semibold text-slate-700">
                Field
              </th>
              {comparison.opinions.map((opinion) => (
                <th
                  key={opinion.id}
                  className="min-w-[220px] border-b border-slate-200 px-3 py-3 text-left font-semibold text-slate-900"
                >
                  <div>{opinion.opinionLabel}</div>
                  <div className="mt-1 text-xs font-normal text-slate-500">
                    {formatDate(opinion.opinionDate)}
                    {opinion.organization ? ` · ${opinion.organization}` : ""}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparison.fields.map((field) => (
              <ComparisonRow key={field.field} field={field} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ComparisonRow({ field }: { field: ComparisonField }) {
  return (
    <tr>
      <th
        scope="row"
        className="sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-4 align-top text-left"
      >
        <div className="font-medium text-slate-900">{field.label}</div>
        <span
          className={`mt-2 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${alignmentClass(field.alignment)}`}
        >
          {alignmentLabel(field.alignment)}
        </span>
      </th>
      {field.values.map((value) => (
        <td key={value.opinionId} className="border-b border-slate-100 px-3 py-4 align-top text-slate-700">
          <p className="whitespace-pre-wrap">{value.value?.trim() ? value.value : "—"}</p>
        </td>
      ))}
    </tr>
  );
}
