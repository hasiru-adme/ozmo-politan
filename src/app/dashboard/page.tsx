import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { loadBilling, fmtMoney, fmtDate, refOf, type ProjectBilling } from "@/lib/billing";

const STAGES = ["DISCOVERY", "DESIGN", "DEVELOPMENT", "TESTING", "LAUNCHED", "COMPLETED"];
const pretty = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

const formatSize = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

function Tile({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "red";
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        tone === "red" ? "border-red-300 bg-red-50" : "border-sage-light bg-white"
      }`}
    >
      <p className="text-xs text-sage-dark">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${tone === "red" ? "text-red-600" : ""}`}>{value}</p>
      {sub && (
        <p className={`mt-0.5 text-xs truncate ${tone === "red" ? "text-red-500" : "text-sage-dark"}`}>{sub}</p>
      )}
    </div>
  );
}

function StageBar({ status }: { status: string }) {
  const idx = Math.max(0, STAGES.indexOf(status));
  return (
    <div>
      <div className="flex gap-1">
        {STAGES.map((s, i) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full ${
              i < idx ? "bg-sage-dark" : i === idx ? "bg-gold" : "bg-sage-light"
            }`}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-sage-dark">
        Stage {idx + 1} of {STAGES.length} · <span className="font-medium">{pretty(status)}</span>
      </p>
    </div>
  );
}

type ProjectData = Awaited<ReturnType<typeof loadProjects>>[number];

async function loadProjects(userId: string) {
  return prisma.project.findMany({
    where: { clientId: userId },
    include: {
      milestones: { orderBy: { order: "asc" } },
      documents: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });
}

function ProjectCard({ project, billing }: { project: ProjectData; billing?: ProjectBilling }) {
  const done = project.milestones.filter((m) => m.completed).length;
  const total = project.milestones.length;
  const progress = total ? Math.round((done / total) * 100) : 0;
  const nextMilestone = project.milestones.find((m) => !m.completed);

  const isOverdue = billing?.state === "OVERDUE";
  const payPct = billing && billing.total > 0 ? Math.min(100, Math.round((billing.paid / billing.total) * 100)) : 0;
  const finished = project.status === "LAUNCHED" || project.status === "COMPLETED";

  return (
    <div
      className={`rounded-2xl border p-5 ${
        isOverdue ? "border-red-300 bg-red-50/60" : "border-sage-light bg-white"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold truncate">{project.name}</h2>
          <p className="text-xs text-sage-dark mt-0.5">
            Started {fmtDate(project.createdAt)} · Ref {refOf(project.id)}
          </p>
        </div>
        <span
          className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-medium ${
            finished ? "bg-sage/20 text-sage-dark" : "bg-gold-light text-gold-dark"
          }`}
        >
          {pretty(project.status)}
        </span>
      </div>

      {/* Stage */}
      <div className="mt-4">
        <StageBar status={project.status} />
      </div>

      {/* Milestones */}
      <div className="mt-5">
        <div className="flex justify-between text-xs text-sage-dark mb-1.5">
          <span>
            Milestones {done}/{total}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-sage-light overflow-hidden">
          <div className="h-full bg-gold rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        {nextMilestone && (
          <p className="mt-2 text-xs text-sage-dark">
            Up next: <span className="font-medium text-black/80">{nextMilestone.title}</span>
          </p>
        )}
        {total > 0 && (
          <details className="mt-2 group">
            <summary className="cursor-pointer text-xs text-gold-dark hover:underline list-none">
              <span className="group-open:hidden">Show all milestones</span>
              <span className="hidden group-open:inline">Hide milestones</span>
            </summary>
            <div className="mt-2 flex flex-col gap-1.5">
              {project.milestones.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-center gap-3 text-sm px-3 py-1.5 rounded-lg ${
                    m.completed ? "bg-sage/15 text-sage-dark" : "bg-gray-50 text-gray-500"
                  }`}
                >
                  <span>{m.completed ? "✓" : "○"}</span>
                  {m.title}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      {/* Payment */}
      <div className="mt-5 pt-4 border-t border-sage-light/70">
        {!billing || !billing.hasPlan ? (
          <p className="text-sm text-sage-dark">Quote pending. We&apos;ll notify you once your payment plan is ready.</p>
        ) : (
          <>
            <div className="flex justify-between text-xs text-sage-dark mb-1.5">
              <span>
                Paid {fmtMoney(billing.currency, billing.paid)} of {fmtMoney(billing.currency, billing.total)}
              </span>
              <span>{payPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-sage-light overflow-hidden">
              <div className={`h-full ${isOverdue ? "bg-red-500" : "bg-sage-dark"}`} style={{ width: `${payPct}%` }} />
            </div>

            {billing.next ? (
              <div className={`mt-3 flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${isOverdue ? "bg-red-100" : "bg-gold-light/40"}`}>
                <div className="min-w-0">
                  <p className={`text-xs ${isOverdue ? "text-red-600" : "text-sage-dark"}`}>
                    {billing.next.overdue ? "Overdue payment" : "Next payment"}
                  </p>
                  <p className={`text-sm font-medium ${isOverdue ? "text-red-600" : ""}`}>
                    {fmtMoney(billing.next.currency, billing.next.amount)}
                    <span className="font-normal text-xs">
                      {" "}
                      · {billing.next.overdue ? "since " : "due "}
                      {fmtDate(billing.next.dueDate)}
                    </span>
                  </p>
                </div>
                <Link
                  href={`/dashboard/payments/${project.id}`}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium text-white ${
                    isOverdue ? "bg-red-500 hover:bg-red-600" : "bg-sage-dark hover:bg-sage-dark/90"
                  }`}
                >
                  Pay now
                </Link>
              </div>
            ) : (
              <p className="mt-3 text-sm text-sage-dark">✓ Fully paid</p>
            )}
          </>
        )}
      </div>

      {/* Documents */}
      {project.documents.length > 0 && (
        <details className="mt-4 group">
          <summary className="cursor-pointer text-xs text-sage-dark list-none flex items-center justify-between">
            <span className="font-medium">Documents ({project.documents.length})</span>
            <span className="text-gold-dark group-open:hidden">Show</span>
            <span className="text-gold-dark hidden group-open:inline">Hide</span>
          </summary>
          <div className="mt-2 flex flex-col gap-1.5">
            {project.documents.map((d) => (
              <a
                key={d.id}
                href={`/api/admin/documents/${d.storagePath}`}
                className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-sm hover:bg-sage-light/40"
              >
                <span className="truncate">📄 {d.fileName}</span>
                <span className="shrink-0 text-xs text-sage-dark">{formatSize(d.fileSize)} ↓</span>
              </a>
            ))}
          </div>
        </details>
      )}

      {project.managerName && (
        <div className="mt-5 rounded-xl border border-sage-light bg-sage-light/30 p-4 text-sm">
          <p className="text-xs text-muted">Your client manager</p>
          <p className="font-semibold">{project.managerName}</p>
          {project.managerEmail && <a href={`mailto:${project.managerEmail}`} className="mr-4 underline">{project.managerEmail}</a>}
          {project.managerPhone && <a href={`tel:${project.managerPhone.replace(/\s/g, "")}`} className="underline">{project.managerPhone}</a>}
        </div>
      )}

      {/* Footer links */}
      <div className="mt-5 flex gap-4 text-xs font-medium text-gold-dark">
        <Link href={`/dashboard/payments/${project.id}`} className="hover:underline">
          Payment details →
        </Link>
        <Link href="/dashboard/tickets" className="hover:underline">
          Get support →
        </Link>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();

  const [projects, billing, openTickets] = await Promise.all([
    loadProjects(user!.id),
    loadBilling(user!.id),
    prisma.supportTicket.count({
      where: { clientId: user!.id, status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
  ]);

  const displayName = user!.name || user!.email;

  if (projects.length === 0) {
    return (
      <div className="p-6">
                <h1 className="text-2xl font-semibold">Welcome, {displayName}</h1>
        <div className="mt-6 p-8 rounded-xl bg-sage-light/40 text-center text-sage-dark">
          <p>No project yet. Get started:</p>
          <div className="mt-4 flex justify-center gap-3">
            <Link href="/dashboard/start" className="rounded-full border border-sage-dark px-5 py-2.5 text-sm font-medium">
              Request a quote
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const billingById = new Map(billing.map((b) => [b.id, b]));

  // Overview numbers
  const activeCount = projects.filter((p) => p.status !== "LAUNCHED" && p.status !== "COMPLETED").length;
  const currency = billing.find((b) => b.hasPlan)?.currency ?? "AUD";
  const outstanding = billing.reduce((s, b) => s + b.outstanding, 0);
  const overdueCount = billing.reduce((s, b) => s + b.overdueCount, 0);
  const overdueAmount = billing.reduce((s, b) => s + b.overdueAmount, 0);
  const upcoming = billing
    .filter((b) => b.next)
    .map((b) => ({ b, inst: b.next! }))
    .sort((x, y) => new Date(x.inst.dueDate).getTime() - new Date(y.inst.dueDate).getTime())[0];

  // Overdue projects first, then newest
  const ordered = [...projects].sort((a, b) => {
    const ao = billingById.get(a.id)?.state === "OVERDUE" ? 0 : 1;
    const bo = billingById.get(b.id)?.state === "OVERDUE" ? 0 : 1;
    return ao - bo;
  });

  return (
    <div className="p-6 max-w-5xl">
      
      <h1 className="text-2xl font-semibold">Welcome, {displayName}</h1>
      <p className="text-sm text-sage-dark mt-1">Here&apos;s where everything stands.</p>

      {overdueCount > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>
            ⚠ You have {overdueCount} overdue payment{overdueCount > 1 ? "s" : ""} totalling{" "}
            <strong>{fmtMoney(currency, overdueAmount)}</strong>.
          </span>
          <Link href="/dashboard/payments" className="rounded-full bg-red-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-600">
            Review &amp; pay
          </Link>
        </div>
      )}

      {/* Overview tiles */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile
          label="Projects"
          value={String(projects.length)}
          sub={`${activeCount} in progress`}
        />
        <Tile
          label="Next payment"
          value={upcoming ? fmtMoney(upcoming.inst.currency, upcoming.inst.amount) : "None due"}
          sub={
            upcoming
              ? `${upcoming.inst.overdue ? "Overdue since " : "Due "}${fmtDate(upcoming.inst.dueDate)}`
              : "You're all caught up"
          }
          tone={upcoming?.inst.overdue ? "red" : "default"}
        />
        <Tile label="Outstanding" value={fmtMoney(currency, outstanding)} sub="Across all projects" />
        <Tile
          label="Open support tickets"
          value={String(openTickets)}
          sub={openTickets === 0 ? "No open requests" : "We're on it"}
        />
      </div>

      {/* Projects */}
      <div className="mt-8 flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium text-sage-dark">Your projects ({projects.length})</h2>
        <Link href="/dashboard/payments" className="text-xs font-medium text-gold-dark hover:underline">
          All payments →
        </Link>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {ordered.map((p) => (
          <ProjectCard key={p.id} project={p} billing={billingById.get(p.id)} />
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/dashboard/start" className="rounded-full border border-sage-light px-5 py-2 text-sm font-medium text-sage-dark hover:bg-sage-light/40">
          Request a quote
        </Link>
      </div>
    </div>
  );
}
