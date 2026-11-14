"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import ProjectRow from "./ProjectRow";
import type { ProjectData } from "./types";
import { EmptyState, inputClass, label } from "@/components/admin/ui";

const STATUSES = ["ALL", "DISCOVERY", "DESIGN", "DEVELOPMENT", "TESTING", "LAUNCHED", "COMPLETED"];

export default function ProjectList({ projects }: { projects: ProjectData[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const q = search.trim().toLowerCase();
  const filtered = projects.filter((p) => {
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.client.name ?? "").toLowerCase().includes(q) ||
      p.client.email.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="mt-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search by client or project name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search projects"
            className={`${inputClass} !pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className={`${inputClass} sm:!w-48`}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All statuses" : label(s)}
            </option>
          ))}
        </select>
      </div>

      <p className="mb-3 text-xs text-muted">
        Showing {filtered.length} of {projects.length}
      </p>

      {filtered.length === 0 ? (
        <EmptyState title="No projects match your filters" />
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((p) => (
            <ProjectRow key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  );
}
