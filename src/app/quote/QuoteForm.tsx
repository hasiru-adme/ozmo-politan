"use client";

import { useState } from "react";

const PLANS: Record<string, string> = { "1": "Pay in full", "6": "6 months", "12": "12 months", "24": "24 months" };

const SERVICES: Record<string, string> = {
  website: "Website",
  automation: "Booking / Automation",
  ai: "AI solution",
  growth: "Marketing / SEO",
};

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base font-normal";

type Props = { initialPlan?: string; service?: string; source?: string };

export default function QuoteForm({ initialPlan, service, source }: Props) {
  const serviceLabel = SERVICES[service ?? ""];
  const planLabel = PLANS[initialPlan ?? ""];
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();

    const contact = get("contact");
    const isEmail = contact.includes("@");
    if (!isEmail && contact.replace(/\D/g, "").length < 8) {
      setError("Please enter a mobile number or an email address.");
      return;
    }

    const message = [serviceLabel && `Service: ${serviceLabel}`, planLabel && `Preferred plan: ${planLabel}`, get("details")]
      .filter(Boolean)
      .join("\n");

    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: get("name"),
          email: isEmail ? contact : "",
          phone: isEmail ? "" : contact,
          message,
          source,
          hpField: get("hp_field_x9"),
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
        Thanks, we’ve received your request. We reply within 1 business day.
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
        Mobile or email
        <input name="contact" required maxLength={150} className={field} />
      </label>
      <label className="block">
        What should we fix first?
        <textarea name="details" required maxLength={1500} rows={4} className={field} />
      </label>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button disabled={status === "loading"} className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-accent px-6 text-sm font-bold text-ink disabled:opacity-60">
        {status === "loading" ? "Sending..." : "Get my written quote"}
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
