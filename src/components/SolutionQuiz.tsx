"use client";

import { useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";

const questions = [
  { q: "What’s slowing you down most?", options: ["Slow replies", "Too much manual work", "Not enough customers"] },
  { q: "What kind of business do you run?", options: ["Cleaning", "Trades / Home services", "Retail / Hospitality", "Other"] },
  { q: "Do you have a website now?", options: ["Yes, and it works well", "Yes, but it needs work", "No"] },
];

// First answer decides the recommendation
const results: Record<string, string> = {
  "Slow replies": "Auto Replies & Enquiry Follow-up",
  "Too much manual work": "Booking & Workflow Automation",
  "Not enough customers": "A Website Built to Win Enquiries",
};

const option = "rounded-full border border-neutral-300 px-5 py-3 text-sm font-semibold hover:border-neutral-900 hover:bg-neutral-900 hover:text-white";
const field = "w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm";

export default function SolutionQuiz() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [hpField, setHpField] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const [error, setError] = useState("");
  const step = answers.length;
  const done = step === questions.length;
  // "No website" matters more than the other answers
  const result = answers[2] === "No" ? results["Not enough customers"] : results[answers[0]];

  const open = () => {
    setAnswers([]);
    setStatus("idle");
    setError("");
    dialog.current?.showModal();
  };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError("");
    try {
      const message = [...questions.map(({ q }, i) => `${q} ${answers[i]}`), `Suggested: ${result}`].join("\n");
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone: "", message, hpField }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong");
      }
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("idle");
    }
  }

  return (
    <div className="mt-10 flex justify-center">
      <button type="button" onClick={open} className="inline-flex items-center bg-[#f5b800] text-neutral-900 min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center">
        Find your solution – 1 minute test <ChevronRight size={16} />
      </button>

      <dialog ref={dialog} aria-label="Find your solution" data-lenis-prevent className="m-auto w-[min(92vw,520px)] rounded-3xl bg-white p-6 text-neutral-900 backdrop:bg-black/70 sm:p-8">
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="ml-auto block">
          <X size={22} />
        </button>

        {!done ? (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
              Question {step + 1} of {questions.length}
            </p>
            <h3 className="mt-3 text-2xl font-bold">{questions[step].q}</h3>
            <div className="mt-6 flex flex-col gap-3">
              {questions[step].options.map((o) => (
                <button key={o} type="button" onClick={() => setAnswers([...answers, o])} className={option}>
                  {o}
                </button>
              ))}
            </div>
            {step > 0 && (
              <button type="button" onClick={() => setAnswers(answers.slice(0, -1))} className="mt-5 text-sm underline">
                Back
              </button>
            )}
          </div>
        ) : (
          <div className="text-center">
            <p className="text-sm text-neutral-500">A good starting point for you:</p>
            <h3 className="mt-2 text-2xl font-bold">{result}</h3>

            {status === "sent" ? (
              <p role="status" className="mt-6">Thanks! We’ve received your answers and will be in touch.</p>
            ) : (
              <form onSubmit={send} className="mt-6 space-y-3">
                <p className="text-sm text-neutral-600">Want us to talk it through? Leave your details.</p>
                <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hpField} onChange={(e) => setHpField(e.target.value)} />
                <input className={field} placeholder="Your name" aria-label="Your name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                <input className={field} type="email" placeholder="Email" aria-label="Email" required maxLength={150} value={email} onChange={(e) => setEmail(e.target.value)} />
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={status === "loading"} className="w-full bg-neutral-900 text-white disabled:opacity-70 inline-flex min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold items-center justify-center">
                  {status === "loading" ? "Sending..." : "Book a free call"}
                </button>
                <p className="text-xs text-neutral-500">
                  By sending this you agree to our <a href="/privacy" className="underline">Privacy Policy</a>.
                </p>
              </form>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
