"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { useToast } from "@/components/Toast";
import { Card, EmptyState, StatusBadge, formatDate, inputClass, label } from "@/components/admin/ui";

type Status = "NEW" | "CONTACTED" | "ARCHIVED";

type Submission = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: Status;
  marketingConsent: boolean;
  createdAt: string;
};

const FILTERS = ["ALL", "NEW", "CONTACTED", "ARCHIVED"] as const;

export default function ContactList({ submissions }: { submissions: Submission[] }) {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const countOf = (f: (typeof FILTERS)[number]) =>
    f === "ALL" ? submissions.length : submissions.filter((s) => s.status === f).length;

  const filtered = submissions.filter((s) => filter === "ALL" || s.status === filter);

  async function updateStatus(id: string, status: Status) {
    setPendingId(id);
    try {
      const res = await fetch(`/api/admin/contacts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      toast(`Marked as ${label(status).toLowerCase()}`);
      router.refresh();
    } catch {
      toast("Failed to update status", "error");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              filter === f
                ? "border-charcoal bg-charcoal text-white"
                : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {label(f)} <span className="opacity-60">{countOf(f)}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No submissions" hint="Nothing matches this filter." />
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{s.name}</p>
                    <StatusBadge status={s.status} />
                    {s.marketingConsent && (
                      <span className="rounded-full bg-green px-2 py-0.5 text-[10px] font-semibold text-green-ink">Marketing OK</span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    {s.email && (
                      <a href={`mailto:${s.email}`} className="inline-flex items-center gap-1 hover:text-ink hover:underline">
                        <Mail size={13} /> {s.email}
                      </a>
                    )}
                    {s.phone && (
                      <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1 hover:text-ink hover:underline">
                        <Phone size={13} /> {s.phone}
                      </a>
                    )}
                  </div>
                </div>

                <select
                  value={s.status}
                  disabled={pendingId === s.id}
                  onChange={(e) => updateStatus(s.id, e.target.value as Status)}
                  aria-label={`Status for ${s.name}`}
                  className={`${inputClass} !w-auto !py-1.5 text-xs`}
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-ink/80">{s.message}</p>
              <p className="mt-3 text-xs text-muted">{formatDate(s.createdAt, true)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
