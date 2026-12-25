import type { ReactNode } from "react";

/* ------------------------------------------------------------------ *
 * Shared admin UI primitives. No hooks => usable from server AND client
 * components. All colours come from the @theme tokens in globals.css
 * (each tone is a bg/ink pair, so contrast is fine by construction).
 * ------------------------------------------------------------------ */

export type Tone = "neutral" | "accent" | "blue" | "orange" | "red" | "purple" | "green" | "teal";

const TONE: Record<Tone, string> = {
  neutral: "bg-soft text-muted",
  accent: "bg-accent/25 text-ink",
  blue: "bg-blue text-blue-ink",
  orange: "bg-orange text-orange-ink",
  red: "bg-red text-red-ink",
  purple: "bg-purple text-purple-ink",
  green: "bg-green text-green-ink",
  teal: "bg-teal text-teal-ink",
};

// One source of truth for every status/priority colour in the admin panel
// (previously copy-pasted - and slightly different - in 5 files).
export const STATUS_TONE: Record<string, Tone> = {
  // project
  DISCOVERY: "neutral",
  DESIGN: "blue",
  DEVELOPMENT: "accent",
  TESTING: "orange",
  LAUNCHED: "teal",
  COMPLETED: "green",
  // ticket
  OPEN: "accent",
  IN_PROGRESS: "blue",
  RESOLVED: "green",
  CLOSED: "neutral",
  // priority
  LOW: "neutral",
  MEDIUM: "orange",
  HIGH: "red",
  // contact
  NEW: "accent",
  CONTACTED: "green",
  ARCHIVED: "neutral",
  // payments
  PAID: "green",
  PENDING: "accent",
  OVERDUE: "red",
  FAILED: "red",
  REFUNDED: "neutral",
};

export const label = (s: string) =>
  s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/_/g, " ");

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE[tone]}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{label(status)}</Badge>;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center">
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function StatCard({
  title,
  value,
  hint,
  tone,
}: {
  title: string;
  value: ReactNode;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{title}</p>
        {tone && <span className={`h-2 w-2 rounded-full ${TONE[tone].split(" ")[0]} ring-4 ring-soft`} />}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

/** Table wrapper: rounded card + horizontal scroll on small screens. */
export function TableCard({ children }: { children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">{children}</div>
    </Card>
  );
}

export const th = "px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted";
export const td = "px-4 py-3";

/* ---- form + button class strings (shared by the client components) ---- */

export const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted/60 transition focus:border-accent-deep focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-60";

export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-charcoal px-3.5 py-2 text-sm font-medium text-white transition hover:bg-ink disabled:opacity-60";

export const btnAccent =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-accent-deep hover:text-white disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition hover:bg-soft disabled:opacity-60";

export const btnIcon =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-soft hover:text-ink disabled:opacity-60";

/* ---- deterministic formatting (same output on server and browser) ---- */

const TZ = "Australia/Melbourne"; // business timezone

export function formatDate(d: Date | string, withTime = false) {
  return new Date(d).toLocaleString("en-AU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: TZ,
  });
}

export function formatMoney(n: number | string, currency = "AUD") {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency }).format(Number(n));
}
