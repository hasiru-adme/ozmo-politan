"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { useToast } from "@/components/Toast";
import { Card, btnAccent, btnGhost, btnPrimary, inputClass } from "@/components/admin/ui";

type Client = { id: string; name: string | null; email: string };

export default function ProjectForm({ clients }: { clients: Client[] }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [totalValue, setTotalValue] = useState("");
  const [expectedLaunch, setExpectedLaunch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          name,
          description,
          totalValue: parseFloat(totalValue),
          expectedLaunch: expectedLaunch || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create project");
      }

      setName("");
      setDescription("");
      setTotalValue("");
      setExpectedLaunch("");
      setClientId("");
      setOpen(false);
      toast("Project created");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create project";
      setError(message);
      toast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className={btnAccent}>
        <Plus size={16} /> New project
      </button>
    );
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold">New project</h2>
        <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-muted hover:bg-soft hover:text-ink" aria-label="Close form">
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted">Client</span>
          <select value={clientId} onChange={(e) => setClientId(e.target.value)} required className={inputClass}>
            <option value="">Select a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name ? `${c.name} (${c.email})` : c.email}
              </option>
            ))}
          </select>
        </label>

        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted">Project name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} className={inputClass} />
        </label>

        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted">Description (optional)</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={`${inputClass} resize-none`} />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted">Total value (AUD)</span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={totalValue}
            onChange={(e) => setTotalValue(e.target.value)}
            required
            className={inputClass}
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted">Expected launch (optional)</span>
          <input type="date" value={expectedLaunch} onChange={(e) => setExpectedLaunch(e.target.value)} className={inputClass} />
        </label>

        {error && <p className="text-sm text-red-ink sm:col-span-2">{error}</p>}

        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" onClick={() => setOpen(false)} className={btnGhost}>
            Cancel
          </button>
          <button type="submit" disabled={loading} className={btnPrimary}>
            {loading ? "Creating..." : "Create project"}
          </button>
        </div>
      </form>
    </Card>
  );
}
