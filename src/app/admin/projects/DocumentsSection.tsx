"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { FileText, Trash2, Upload } from "lucide-react";
import { useToast } from "@/components/Toast";
import { btnGhost, btnIcon } from "@/components/admin/ui";
import type { ProjectDoc } from "./types";

// Keep in sync with the allow-list in /api/admin/documents
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.docx,.xlsx,.pptx";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsSection({ projectId, documents }: { projectId: string; documents: ProjectDoc[] }) {
  const router = useRouter();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast("File too large (max 10MB)", "error");
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("projectId", projectId);

      const res = await fetch("/api/admin/documents", { method: "POST", body: formData });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Upload failed");
      toast("Document uploaded");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDelete(id: string, fileName: string) {
    if (!confirm(`Delete "${fileName}"?`)) return;
    try {
      const res = await fetch("/api/admin/documents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      toast("Document deleted");
      router.refresh();
    } catch {
      toast("Failed to delete document", "error");
    }
  }

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          Documents <span className="font-normal text-muted">({documents.length})</span>
        </h3>
        <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className={btnGhost}>
          <Upload size={14} /> {uploading ? "Uploading..." : "Upload"}
        </button>
        <input ref={fileInputRef} type="file" accept={ACCEPT} className="hidden" onChange={handleFileSelect} />
      </div>

      {documents.length === 0 ? (
        <p className="text-sm text-muted">No documents uploaded.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {documents.map((d) => (
            <li key={d.id} className="flex items-center gap-2 rounded-lg border border-line bg-sand/40 px-3 py-2 text-sm">
              <FileText size={15} className="shrink-0 text-muted" />
              <a href={d.fileUrl} className="min-w-0 flex-1 truncate hover:underline" title={d.fileName}>
                {d.fileName}
              </a>
              <span className="shrink-0 text-xs text-muted">{formatSize(d.fileSize)}</span>
              <button onClick={() => handleDelete(d.id, d.fileName)} className={`${btnIcon} hover:!text-red-ink`} aria-label={`Delete ${d.fileName}`}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
