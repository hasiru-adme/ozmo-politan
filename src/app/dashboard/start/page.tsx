"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createCustomProject } from "@/app/actions/project";

type Plan = "full" | "6" | "12" | "24";

export default function StartProjectPage() {
  return (
    <Suspense>
      <StartProjectForm />
    </Suspense>
  );
}

function StartProjectForm() {
  const router = useRouter();
  const requested = useSearchParams().get("plan");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [plan, setPlan] = useState<Plan>(
    requested === "1" || requested === "full" ? "full" : requested === "6" || requested === "24" ? requested : "12"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await createCustomProject({
        name,
        description,
        budget: budget ? Number(budget) : undefined,
        plan,
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Start a custom project</h1>
      <p className="mt-2 text-sm text-muted">
        Tell us what you need. We&apos;ll review it and send a tailored quote.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Project name"
          required
          className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What do you want built? Features, goals, timeline..."
          required
          rows={6}
          className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm"
        />
        <input
          type="number"
          min={0}
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          placeholder="Estimated budget in AUD (optional)"
          className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm"
        />

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
            Preferred payment plan
          </p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {(["full", "6", "12", "24"] as Plan[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlan(p)}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  plan === p ? "bg-ink text-white" : "bg-black/[0.05] text-muted"
                }`}
              >
                {p === "full" ? "Pay in full" : `${p} months`}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-ink px-5 py-3.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {loading ? "Sending..." : "Send request"}
        </button>
      </form>
    </div>
  );
}