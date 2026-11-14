"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import PaymentPlanForm from "./PaymentPlanForm";
import DocumentsSection from "./DocumentsSection";
import PaymentsSection from "./PaymentsSection";
import type { Milestone, ProjectData } from "./types";
import { Card, StatusBadge, btnGhost, btnIcon, btnPrimary, formatDate, formatMoney, inputClass, label } from "@/components/admin/ui";

const STATUSES = ["DISCOVERY", "DESIGN", "DEVELOPMENT", "TESTING", "LAUNCHED", "COMPLETED"];

async function errorOf(res: Response, fallback: string) {
  const data = await res.json().catch(() => null);
  return typeof data?.error === "string" ? data.error : fallback;
}

export default function ProjectRow({ project }: { project: ProjectData }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [status, setStatus] = useState(project.status);
  const [totalValue, setTotalValue] = useState(project.totalValue);
  const [expectedLaunch, setExpectedLaunch] = useState(project.expectedLaunch?.slice(0, 10) ?? "");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [newMilestone, setNewMilestone] = useState("");
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [editingMilestoneTitle, setEditingMilestoneTitle] = useState("");

  const doneCount = project.milestones.filter((m) => m.completed).length;
  const total = project.milestones.length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  async function toggleMilestone(m: Milestone) {
    try {
      const res = await fetch(`/api/admin/milestones/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !m.completed }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      toast("Failed to update milestone", "error");
    }
  }

  async function addMilestone() {
    if (!newMilestone.trim()) return;
    try {
      const res = await fetch("/api/admin/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, title: newMilestone }),
      });
      if (!res.ok) throw new Error(await errorOf(res, "Failed to add milestone"));
      setNewMilestone("");
      toast("Milestone added");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : "Failed to add milestone", "error");
    }
  }

  async function saveMilestoneTitle(id: string) {
    if (!editingMilestoneTitle.trim()) return;
    try {
      const res = await fetch(`/api/admin/milestones/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editingMilestoneTitle }),
      });
      if (!res.ok) throw new Error();
      setEditingMilestoneId(null);
      toast("Milestone renamed");
      router.refresh();
    } catch {
      toast("Failed to rename milestone", "error");
    }
  }

  async function deleteMilestone(id: string) {
    if (!confirm("Delete this milestone?")) return;
    try {
      const res = await fetch(`/api/admin/milestones/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast("Milestone deleted");
      router.refresh();
    } catch {
      toast("Failed to delete milestone", "error");
    }
  }

  async function saveEdit() {
    const value = parseFloat(totalValue);
    if (!name.trim() || !Number.isFinite(value) || value < 0) {
      toast("Enter a name and a valid value", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          status,
          totalValue: value,
          expectedLaunch: expectedLaunch || null,
        }),
      });
      if (!res.ok) throw new Error(await errorOf(res, "Failed to update project"));
      setEditing(false);
      toast("Project updated");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : "Failed to update project", "error");
    } finally {
      setLoading(false);
    }
  }

  function cancelEdit() {
    setName(project.name);
    setDescription(project.description ?? "");
    setStatus(project.status);
    setTotalValue(project.totalValue);
    setExpectedLaunch(project.expectedLaunch?.slice(0, 10) ?? "");
    setEditing(false);
  }

  async function deleteProject() {
    if (!confirm(`Delete "${project.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await errorOf(res, "Failed to delete project"));
      toast("Project deleted");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : "Failed to delete project", "error");
      setDeleting(false);
    }
  }

  return (
    <Card className={`transition-opacity ${deleting ? "pointer-events-none opacity-40" : ""}`}>
      {/* ---------- collapsed header ---------- */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-left transition hover:bg-sand/40 sm:p-5"
      >
        <ChevronRight size={18} className={`shrink-0 text-muted transition-transform ${open ? "rotate-90" : ""}`} />

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{project.name}</p>
          <p className="truncate text-xs text-muted">
            {project.client.name || project.client.email} · Ref {project.id.slice(-6).toUpperCase()} ·{" "}
            {formatDate(project.createdAt)}
          </p>
        </div>

        <div className="hidden w-28 shrink-0 md:block" title={`${doneCount} of ${total} milestones done`}>
          <div className="h-1.5 overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full bg-accent-deep" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-muted">
            {doneCount}/{total} milestones
          </p>
        </div>

        <StatusBadge status={project.status} />
        <span className="hidden w-24 shrink-0 text-right text-sm font-medium tabular-nums sm:block">
          {formatMoney(project.totalValue)}
        </span>
      </button>

      {/* ---------- expanded body ---------- */}
      {open && (
        <div className="space-y-6 border-t border-line p-4 sm:p-5">
          {/* details / edit */}
          {editing ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-muted">Name</span>
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-muted">Description</span>
                <textarea className={`${inputClass} resize-none`} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>
              <label>
                <span className="mb-1 block text-xs font-medium text-muted">Status</span>
                <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="mb-1 block text-xs font-medium text-muted">Total value (AUD)</span>
                <input type="number" step="0.01" min="0" className={inputClass} value={totalValue} onChange={(e) => setTotalValue(e.target.value)} />
              </label>
              <label>
                <span className="mb-1 block text-xs font-medium text-muted">Expected launch</span>
                <input type="date" className={inputClass} value={expectedLaunch} onChange={(e) => setExpectedLaunch(e.target.value)} />
              </label>
              <div className="flex items-end justify-end gap-2 sm:col-span-2">
                <button onClick={cancelEdit} className={btnGhost}>
                  Cancel
                </button>
                <button onClick={saveEdit} disabled={loading} className={btnPrimary}>
                  {loading ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 text-sm">
                {project.description ? (
                  <p className="whitespace-pre-wrap break-words text-ink/80">{project.description}</p>
                ) : (
                  <p className="text-muted">No description.</p>
                )}
                {project.expectedLaunch && (
                  <p className="mt-2 text-xs text-muted">Expected launch: {formatDate(project.expectedLaunch)}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditing(true)} className={btnGhost}>
                  <Pencil size={14} /> Edit
                </button>
                <button onClick={deleteProject} className={`${btnGhost} !text-red-ink hover:!bg-red`}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          )}

          {/* milestones */}
          <section>
            <h3 className="mb-2 text-sm font-semibold">
              Milestones <span className="font-normal text-muted">({doneCount}/{total})</span>
            </h3>

            <ul className="mb-3 flex flex-col gap-1">
              {project.milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-sand/50">
                  <button
                    onClick={() => toggleMilestone(m)}
                    aria-label={m.completed ? `Mark "${m.title}" as not done` : `Mark "${m.title}" as done`}
                    aria-pressed={m.completed}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                      m.completed ? "border-green-ink/40 bg-green text-green-ink" : "border-line bg-surface text-transparent hover:border-ink/30"
                    }`}
                  >
                    <Check size={14} />
                  </button>

                  {editingMilestoneId === m.id ? (
                    <>
                      <input
                        autoFocus
                        value={editingMilestoneTitle}
                        onChange={(e) => setEditingMilestoneTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveMilestoneTitle(m.id);
                          if (e.key === "Escape") setEditingMilestoneId(null);
                        }}
                        className={`${inputClass} flex-1 !py-1.5`}
                      />
                      <button onClick={() => saveMilestoneTitle(m.id)} className={`${btnGhost} !px-2.5 !py-1.5 text-xs`}>
                        Save
                      </button>
                      <button onClick={() => setEditingMilestoneId(null)} className="px-1 text-xs text-muted hover:text-ink">
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span className={`flex-1 text-sm ${m.completed ? "text-muted line-through" : ""}`}>{m.title}</span>
                      <button
                        onClick={() => {
                          setEditingMilestoneId(m.id);
                          setEditingMilestoneTitle(m.title);
                        }}
                        className={btnIcon}
                        aria-label={`Rename "${m.title}"`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => deleteMilestone(m.id)} className={`${btnIcon} hover:!text-red-ink`} aria-label={`Delete "${m.title}"`}>
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </li>
              ))}
              {total === 0 && <li className="text-sm text-muted">No milestones yet.</li>}
            </ul>

            <div className="flex gap-2">
              <input
                placeholder="New milestone name"
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addMilestone()}
                maxLength={150}
                className={inputClass}
              />
              <button onClick={addMilestone} className={btnGhost}>
                <Plus size={14} /> Add
              </button>
            </div>
          </section>

          <DocumentsSection projectId={project.id} documents={project.documents} />

          {project.billing && <PaymentsSection billing={project.billing} />}

          {!project.paymentPlan && <PaymentPlanForm projectId={project.id} totalValue={project.totalValue} />}
        </div>
      )}
    </Card>
  );
}
