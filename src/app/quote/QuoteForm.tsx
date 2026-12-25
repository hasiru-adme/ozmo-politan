"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";

const PLANS = [
  { id: "1", label: "Pay in full" },
  { id: "6", label: "6 months" },
  { id: "12", label: "12 months" },
  { id: "24", label: "24 months" },
];

const SERVICES: Record<string, string> = {
  website: "Website",
  automation: "Booking / Automation",
  ai: "AI solution",
  growth: "Marketing / SEO",
};

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base";

const OPTIONS = [{ id: "", label: "Not sure yet" }, ...PLANS];

function PlanSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Math.max(0, OPTIONS.findIndex((o) => o.id === value));

  function show() {
    setActive(selected);
    setOpen(true);
  }

  function choose(id: string) {
    onChange(id);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Tab" || e.key === "Escape") return setOpen(false);
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
    e.preventDefault();
    if (!open) return show();
    if (e.key === "ArrowDown") setActive((active + 1) % OPTIONS.length);
    else if (e.key === "ArrowUp") setActive((active - 1 + OPTIONS.length) % OPTIONS.length);
    else choose(OPTIONS[active].id);
  }

  return (
    <div>
      <span id="plan-label">Preferred payment plan</span>
      <div className="relative">
        <button
          type="button"
          role="combobox"
          aria-labelledby="plan-label"
          aria-expanded={open}
          aria-controls="plan-list"
          aria-activedescendant={open ? `plan-${active}` : undefined}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
          className={`${field} flex items-center justify-between text-left font-normal`}
        >
          {OPTIONS[selected].label}
          <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <ul id="plan-list" role="listbox" aria-labelledby="plan-label" className="mt-2 rounded-2xl border border-line bg-white p-1.5 shadow-xl">
            {OPTIONS.map((o, i) => (
              <li
                key={o.label}
                id={`plan-${i}`}
                role="option"
                aria-selected={i === selected}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o.id)}
                className={`flex cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-base font-normal ${
                  active === i ? "bg-accent text-ink" : ""
                }`}
              >
                {o.label}
                {i === selected && <Check size={16} aria-hidden="true" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function QuoteForm({ initialPlan, service }: { initialPlan?: string; service?: string }) {
  const serviceLabel = SERVICES[service ?? ""];
  const [plan, setPlan] = useState(PLANS.some((p) => p.id === initialPlan) ? initialPlan! : "");
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setError("");
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const message = [
      `Business: ${get("business")}`,
      `Service: ${serviceLabel ?? "Not specified"}`,
      `Budget (AUD): ${get("budget") || "-"}`,
      `Preferred plan: ${PLANS.find((p) => p.id === plan)?.label ?? "Not sure"}`,
      "",
      get("details"),
    ].join("\n");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: get("name"),
          email: get("email"),
          phone: get("phone"),
          message,
          hpField: get("hp_field_x9"),
          marketingConsent: data.get("marketing") === "on",
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Something went wrong");
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <p role="status" className="mt-8 rounded-2xl border border-line bg-white p-6">
        Thanks, we’ve received your request. We’ll be in touch soon.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4 text-sm font-semibold">
      {serviceLabel && (
        <p className="text-base font-normal">
          Quote for: <strong>{serviceLabel}</strong>
        </p>
      )}
      <input name="hp_field_x9" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label className="block">
        Your name
        <input name="name" required maxLength={100} autoComplete="name" className={field} />
      </label>
      <label className="block">
        Business name
        <input name="business" required maxLength={100} autoComplete="organization" className={field} />
      </label>
      <label className="block">
        Email
        <input name="email" type="email" required maxLength={150} autoComplete="email" className={field} />
      </label>
      <label className="block">
        Phone (optional)
        <input name="phone" type="tel" maxLength={30} autoComplete="tel" className={field} />
      </label>
      <label className="block">
        What do you need?
        <textarea name="details" required minLength={20} maxLength={1500} rows={5} className={field} />
      </label>
      <label className="block">
        Budget in AUD (optional)
        <input name="budget" type="number" min={0} max={10000000} className={field} />
      </label>
      <PlanSelect value={plan} onChange={setPlan} />
      <label className="flex gap-2 font-normal">
        <input name="marketing" type="checkbox" />
        Send me occasional tips and offers (optional)
      </label>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button disabled={status === "loading"} className="w-full bg-ink text-white disabled:opacity-60 inline-flex min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold items-center justify-center">
        {status === "loading" ? "Sending..." : "Send request"}
      </button>
      <p className="text-center font-normal text-muted">
        By sending this you agree to our{" "}
        <a href="/privacy" className="underline">
          Privacy Policy
        </a>
        .
      </p>
    </form>
  );
}