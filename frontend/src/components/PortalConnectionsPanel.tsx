import { FormEvent, useState } from "react";
import {
  createPortalConnection,
  deletePortalConnection,
  type PortalConnection,
  type PortalConnectionInput,
  updatePortalConnection,
} from "../api/portalConnections";

type PortalConnectionsPanelProps = {
  connections: PortalConnection[];
  onChanged: () => Promise<void>;
};

function emptyForm(): PortalConnectionInput {
  return {
    portalName: "",
    portalUrl: "",
    uploadUrl: "",
    description: "",
    notes: "",
  };
}

export function PortalConnectionsPanel({ connections, onChanged }: PortalConnectionsPanelProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<PortalConnection | null>(null);
  const [form, setForm] = useState<PortalConnectionInput>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setIsFormOpen(true);
    setError(null);
  }

  function openEdit(connection: PortalConnection) {
    setEditing(connection);
    setForm({
      portalName: connection.portalName,
      portalUrl: connection.portalUrl,
      uploadUrl: connection.uploadUrl ?? "",
      description: connection.description ?? "",
      notes: connection.notes ?? "",
    });
    setIsFormOpen(true);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const payload: PortalConnectionInput = {
      portalName: form.portalName.trim(),
      portalUrl: form.portalUrl.trim(),
      uploadUrl: form.uploadUrl?.trim() || undefined,
      description: form.description?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
    };

    try {
      if (editing) {
        await updatePortalConnection(editing.id, payload);
      } else {
        await createPortalConnection(payload);
      }
      setIsFormOpen(false);
      await onChanged();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save portal connection");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(connection: PortalConnection) {
    setIsSubmitting(true);
    setError(null);

    try {
      await deletePortalConnection(connection.id);
      await onChanged();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete portal connection");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="surface-card p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Patient portals</h2>
          <p className="mt-1 text-sm text-slate-600">
            Save links to external patient portals for quick uploads elsewhere when needed.
          </p>
        </div>
        <button className="btn-secondary shrink-0" type="button" onClick={openCreate}>
          Add portal
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {isFormOpen && (
        <form className="mt-4 space-y-3 rounded-xl border border-slate-200 p-4" onSubmit={(event) => void handleSubmit(event)}>
          <input
            className="input-field"
            placeholder="Portal name (MyChart, Epic, etc.)"
            value={form.portalName}
            onChange={(event) => setForm((current) => ({ ...current, portalName: event.target.value }))}
            disabled={isSubmitting}
          />
          <input
            className="input-field"
            placeholder="Portal home URL"
            value={form.portalUrl}
            onChange={(event) => setForm((current) => ({ ...current, portalUrl: event.target.value }))}
            disabled={isSubmitting}
          />
          <input
            className="input-field"
            placeholder="Upload page URL (optional)"
            value={form.uploadUrl ?? ""}
            onChange={(event) => setForm((current) => ({ ...current, uploadUrl: event.target.value }))}
            disabled={isSubmitting}
          />
          <textarea
            className="input-field min-h-20 resize-y"
            placeholder="Description or login instructions"
            value={form.description ?? ""}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            disabled={isSubmitting}
          />
          <div className="flex gap-2">
            <button className="btn-primary sm:w-auto" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : editing ? "Save portal" : "Add portal"}
            </button>
            <button className="btn-secondary" type="button" onClick={() => setIsFormOpen(false)} disabled={isSubmitting}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-3">
        {connections.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-600">
            No patient portals saved yet. Add MyChart or other portal links to open them quickly when you need to upload
            documents elsewhere.
          </p>
        ) : (
          connections.map((connection) => (
            <article key={connection.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">{connection.portalName}</h3>
                  {connection.description && <p className="mt-1 text-sm text-slate-600">{connection.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      className="inline-flex rounded-full bg-poca-50 px-3 py-1 text-xs font-semibold text-poca-800 hover:bg-poca-100"
                      href={connection.portalUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open portal
                    </a>
                    {connection.uploadUrl && (
                      <a
                        className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                        href={connection.uploadUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Upload elsewhere
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button className="btn-secondary" type="button" onClick={() => openEdit(connection)}>
                    Edit
                  </button>
                  <button
                    className="btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
                    type="button"
                    onClick={() => void handleDelete(connection)}
                    disabled={isSubmitting}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
