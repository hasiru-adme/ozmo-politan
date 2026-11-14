"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { categories } from "@/lib/packagesData";
import { createProjectAndPlan } from "@/app/actions/project";
import PayInstallmentButton from "@/components/PayInstallmentButton";

type Choice = {
  category: string;
  package: string;
  plan: "full" | "6" | "12" | "24";
};

export default function CheckoutPage() {
  const router = useRouter();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [installmentId, setInstallmentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const raw = localStorage.getItem("selectedPackage");
    if (raw) setChoice(JSON.parse(raw));
  }, []);

  if (!choice) {
    return (
      <div className="mx-auto max-w-xl p-6 text-sm text-muted">
        No package selected.{" "}
        <a href="/#packages" className="underline">
          Choose a package
        </a>
      </div>
    );
  }

  const cat = categories.find((c) => c.id === choice.category);
  const pkg = cat?.packages.find((p) => p.id === choice.package);
  if (!cat || !pkg) return null;

  async function start() {
    if (!choice) return;
    setLoading(true);
    setError("");
    try {
      const res = await createProjectAndPlan(choice);
      localStorage.removeItem("selectedPackage");
      setInstallmentId(res.firstInstallmentId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Review & pay</h1>

      <div className="mt-6 rounded-2xl border border-black/10 p-5">
        <p className="text-sm text-muted">{cat.label}</p>
        <p className="text-lg font-semibold">{pkg.name}</p>
        <p className="mt-2 text-sm">
          Price: A${pkg.price.toLocaleString("en-AU")} + GST
        </p>
        <p className="text-sm text-muted">
          Plan:{" "}
          {choice.plan === "full"
            ? "Pay in full"
            : `${choice.plan} monthly instalments`}
        </p>
      </div>

      {!installmentId ? (
        <>
          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
          <button
            onClick={start}
            disabled={loading}
            className="mt-6 w-full rounded-full bg-ink px-5 py-3.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? "Preparing..." : "Continue to payment"}
          </button>
          <p className="mt-3 text-center text-xs text-muted">
            Need changes to the scope?{" "}
            <a href="/dashboard/start" className="underline">
              Request a custom quote
            </a>
          </p>
        </>
      ) : (
        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold">
            {choice.plan === "full" ? "Pay now" : "Pay your first instalment"}
          </p>
          <PayInstallmentButton installmentId={installmentId} />
          <button
            onClick={() => router.push("/dashboard/payments")}
            className="mt-4 text-xs text-muted underline"
          >
            Pay later from my Payments page
          </button>
        </div>
      )}
    </div>
  );
}