import { DragEvent, useRef, useState } from "react";
import {
  ACCEPTED_FILE_TYPES,
  MAX_UPLOAD_BYTES,
  type MedicalDocumentMetadataInput,
} from "../api/documents";
import type { PortalConnection } from "../api/portalConnections";
import type { Specialist } from "../api/specialists";
import { DocumentMetadataForm } from "./DocumentMetadataForm";

type DocumentUploadPanelProps = {
  specialists: Specialist[];
  portalConnections: PortalConnection[];
  isSubmitting: boolean;
  onUpload: (file: File, metadata: MedicalDocumentMetadataInput) => Promise<void>;
  onCancel: () => void;
};

function validateSelectedFile(file: File): string | null {
  const allowedTypes = Object.keys(ACCEPTED_FILE_TYPES);
  if (!allowedTypes.includes(file.type)) {
    return "Upload a PDF, PNG, or JPEG file.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return "File exceeds the 25 MB limit.";
  }
  return null;
}

export function DocumentUploadPanel({
  specialists,
  portalConnections,
  isSubmitting,
  onUpload,
  onCancel,
}: DocumentUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(file: File | null) {
    if (!file) return;
    const error = validateSelectedFile(file);
    setFileError(error);
    setSelectedFile(error ? null : file);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files.item(0));
  }

  async function handleMetadataSubmit(metadata: MedicalDocumentMetadataInput) {
    if (!selectedFile) {
      setFileError("Choose a file to upload.");
      return;
    }

    await onUpload(selectedFile, metadata);
  }

  return (
    <div className="surface-card p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Upload document</h2>
          <p className="mt-1 text-sm text-slate-600">PDF, PNG, or JPEG up to 25 MB.</p>
        </div>
        <button className="btn-secondary" type="button" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
      </div>

      <div
        className={`rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          isDragging ? "border-poca-400 bg-poca-50" : "border-slate-200 bg-slate-50/70"
        }`}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <p className="text-sm font-medium text-slate-900">
          {selectedFile ? selectedFile.name : "Drag and drop a medical document here"}
        </p>
        <p className="mt-1 text-sm text-slate-500">or</p>
        <button
          className="btn-secondary mt-4"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isSubmitting}
        >
          Browse files
        </button>
        <input
          ref={inputRef}
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className="hidden"
          type="file"
          onChange={(event) => handleFile(event.target.files?.item(0) ?? null)}
        />
        {selectedFile && (
          <p className="mt-3 text-xs text-slate-500">
            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · {selectedFile.type}
          </p>
        )}
        {fileError && <p className="mt-3 text-sm text-red-700">{fileError}</p>}
      </div>

      <div className="mt-6 border-t border-slate-100 pt-6">
        <DocumentMetadataForm
          specialists={specialists}
          portalConnections={portalConnections}
          isSubmitting={isSubmitting}
          submitLabel="Upload document"
          onSubmit={handleMetadataSubmit}
        />
      </div>
    </div>
  );
}
