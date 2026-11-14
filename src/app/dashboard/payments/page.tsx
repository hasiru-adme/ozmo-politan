import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { loadBilling, fmtMoney, fmtDate, type ProjectBilling } from "@/lib/billing";

const STATE_BADGE: Record<ProjectBilling["state"], { text: string; cls: string }> = {
  OVERDUE: { text: "Overdue", cls: "bg-red-500 text-white" },
  ACTIVE: { text: "In progress", cls: "bg-gold-light text-gold-dark" },
  PAID: { text: "Fully paid", cls: "bg-sage/20 text-sage-dark" },
  NO_PLAN: { text: "Quote pending", cls: "bg-gray-100 text-gray-600" },
};

function Tile({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "red" | "green";
}) {
  const toneCls =
    tone === "red"
      ? "border-red-300 bg-red-50"
      : tone === "green"
        ? "border-sage-light bg-sage/10"
        : "border-sage-light bg-white";
  const valueCls = tone === "red" ? "text-red-600" : "";
  return (
    <div className={`rounded-xl border p-4 ${toneCls}`}>
      <p className="text-xs text-sage-dark">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${valueCls}`}>{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${tone === "red" ? "text-red-500" : "text-sage-dark"}`}>{sub}</p>}
    </div>
  );
}

function ProjectCard({ p }: { p: ProjectBilling }) {
  const badge = STATE_BADGE[p.state];
  const isOverdue = p.state === "OVERDUE";
  const pct = p.total > 0 ? Math.min(100, Math.round((p.paid / p.total) * 100)) : 0;

  return (
    <Link
      href={`/dashboard/payments/${p.id}`}
      className={`block rounded-2xl border p-5 transition hover:shadow-md ${
        isOverdue ? "border-red-300 bg-red-50/70" : "border-sage-light bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold truncate">{p.name}</h2>
          <p className="text-xs text-sage-dark mt-0.5">
            Purchased {fmtDate(p.createdAt)} · Ref {p.ref}
          </p>
        </div>
        <span className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-medium ${badge.cls}`}>
          {badge.text}
        </span>
      </div>

      {p.hasPlan && p.total > 0 && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-sage-dark mb-1.5">
            <span>
              Paid {fmtMoney(p.currency, p.paid)} of {fmtMoney(p.currency, p.total)}
            </span>
            <span>{pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-sage-light overflow-hidden">
            <div
              className={`h-full ${isOverdue ? "bg-red-500" : "bg-sage-dark"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {isOverdue && (
        <p className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-600">
          ⚠ {p.overdueCount} overdue payment{p.overdueCount > 1 ? "s" : ""} ·{" "}
          {fmtMoney(p.currency, p.overdueAmount)}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-black/[0.03] p-3">
          <p className="text-xs text-sage-dark">Previous payment</p>
          {p.previous ? (
            <>
              <p className="mt-1 font-medium">{fmtMoney(p.previous.currency, p.previous.amount)}</p>
              <p className="text-xs text-sage-dark">{fmtDate(p.previous.date)}</p>
            </>
          ) : (
            <p className="mt-1 text-xs text-sage-dark">No payments yet</p>
          )}
        </div>

        <div className={`rounded-lg p-3 ${p.next?.overdue ? "bg-red-100" : "bg-black/[0.03]"}`}>
          <p className={`text-xs ${p.next?.overdue ? "text-red-600" : "text-sage-dark"}`}>Next payment</p>
          {p.state === "NO_PLAN" ? (
            <p className="mt-1 text-xs text-sage-dark">Waiting for your quote</p>
          ) : p.next ? (
            <>
              <p className={`mt-1 font-medium ${p.next.overdue ? "text-red-600" : ""}`}>
                {fmtMoney(p.next.currency, p.next.amount)}
              </p>
              <p className={`text-xs ${p.next.overdue ? "text-red-500 font-medium" : "text-sage-dark"}`}>
                {p.next.overdue ? "Overdue since " : "Due "}
                {fmtDate(p.next.dueDate)}
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-sage-dark">✓ All paid</p>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs font-medium text-gold-dark">View details →</p>
    </Link>
  );
}

export default async function PaymentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const projects = await loadBilling(user.id);

  // Overdue first, then soonest due date, fully paid / no plan last
  const rank = (p: ProjectBilling) => (p.state === "OVERDUE" ? 0 : p.state === "ACTIVE" ? 1 : p.state === "NO_PLAN" ? 2 : 3);
  const sorted = [...projects].sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    const da = a.next ? new Date(a.next.dueDate).getTime() : Infinity;
    const db = b.next ? new Date(b.next.dueDate).getTime() : Infinity;
    return da - db;
  });

  // ---- Overview numbers (all projects) ----
  const currency = projects.find((p) => p.hasPlan)?.currency ?? "AUD";
  const totalPaid = projects.reduce(
    (s, p) => s + p.payments.filter((x) => x.status === "COMPLETED").reduce((a, x) => a + x.amount, 0),
    0
  );
  const outstanding = projects.reduce((s, p) => s + p.outstanding, 0);
  const overdueAmount = projects.reduce((s, p) => s + p.overdueAmount, 0);
  const overdueCount = projects.reduce((s, p) => s + p.overdueCount, 0);

  const upcoming = projects
    .filter((p) => p.next)
    .map((p) => ({ project: p, inst: p.next! }))
    .sort((a, b) => new Date(a.inst.dueDate).getTime() - new Date(b.inst.dueDate).getTime())[0];

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-2xl font-semibold mb-6">Payments</h1>

      {projects.length === 0 ? (
        <div className="p-8 rounded-xl bg-sage-light/40 text-center text-sage-dark">
          No projects yet.{" "}
          <a href="/#packages" className="underline">
            Choose a package
          </a>{" "}
          or{" "}
          <a href="/dashboard/start" className="underline">
            request a custom project
          </a>
          .
        </div>
      ) : (
        <>
          {/* Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            <Tile label="Total paid" value={fmtMoney(currency, totalPaid)} tone="green" />
            <Tile label="Outstanding" value={fmtMoney(currency, outstanding)} sub="Remaining on all packages" />
            <Tile
              label="Overdue"
              value={overdueCount > 0 ? fmtMoney(currency, overdueAmount) : "Nothing overdue"}
              sub={overdueCount > 0 ? `${overdueCount} payment${overdueCount > 1 ? "s" : ""} past due` : undefined}
              tone={overdueCount > 0 ? "red" : "default"}
            />
            <Tile
              label="Next payment"
              value={upcoming ? fmtMoney(upcoming.inst.currency, upcoming.inst.amount) : "None"}
              sub={
                upcoming
                  ? `${upcoming.inst.overdue ? "Overdue since " : "Due "}${fmtDate(upcoming.inst.dueDate)} · ${upcoming.project.name}`
                  : "You're all caught up"
              }
              tone={upcoming?.inst.overdue ? "red" : "default"}
            />
          </div>

          {/* Package / project cards */}
          <h2 className="text-sm font-medium text-sage-dark mb-3">
            Your packages ({projects.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sorted.map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
