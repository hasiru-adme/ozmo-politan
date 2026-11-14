import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import PayButton from "./PayButton";
import PendingChoiceRedirect from "@/components/PendingChoiceRedirect";

const fmtDate = (d: Date, withYear = true) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });

export default async function DashboardPage() {
  const user = await getCurrentUser();

  const project = await prisma.project.findFirst({
    where: { clientId: user!.id },
    include: {
      milestones: { orderBy: { order: "asc" } },
      paymentPlan: {
        include: { installments: { orderBy: { installmentNumber: "asc" } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!project) {
    return (
      <div className="p-6">
        <PendingChoiceRedirect />
        <h1 className="text-2xl font-semibold">
          Welcome, {user!.name || user!.email}
        </h1>
        <div className="mt-6 p-8 rounded-xl bg-sage-light/40 text-center text-sage-dark">
          <p>No project yet. Get started:</p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href="/#packages"
              className="rounded-full bg-sage-dark px-5 py-2.5 text-sm font-medium text-white"
            >
              Choose a package
            </Link>
            <Link
              href="/dashboard/start"
              className="rounded-full border border-sage-dark px-5 py-2.5 text-sm font-medium"
            >
              Custom project
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const completedCount = project.milestones.filter((m) => m.completed).length;
  const progress = project.milestones.length
    ? Math.round((completedCount / project.milestones.length) * 100)
    : 0;

  const plan = project.paymentPlan;
  const installments = plan?.installments ?? [];

  // Total = installments okkoma ekathuwa (custom payments ekka), nisa 100% wadi wenne naha
  const totalAmount = installments.reduce((s, i) => s + Number(i.amount), 0);
  const paidTotal = installments
    .filter((i) => i.status === "PAID")
    .reduce((s, i) => s + Number(i.amount), 0);
  const paidPercent = totalAmount > 0 ? Math.min(100, (paidTotal / totalAmount) * 100) : 0;

  const nextDue = installments.find((i) => i.status !== "PAID");
  const currency = installments[0]?.currency ?? "AUD";

  return (
    <div className="p-6 max-w-2xl">
      <PendingChoiceRedirect />

      <h1 className="text-2xl font-semibold">
        Welcome, {user!.name || user!.email}
      </h1>

      {/* Project card */}
      <div className="mt-6 p-6 rounded-xl bg-white border border-sage-light">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-medium text-lg">{project.name}</h2>
          <span className="text-xs px-2.5 py-1 rounded-full bg-gold-light text-gold-dark font-medium">
            {project.status}
          </span>
        </div>

        <div className="mt-5">
          <div className="flex justify-between text-xs text-sage-dark mb-1">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-sage-light overflow-hidden">
            <div
              className="h-full bg-gold rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          {project.milestones.map((m) => (
            <div
              key={m.id}
              className={`flex items-center gap-3 text-sm px-3 py-2 rounded-lg ${
                m.completed
                  ? "bg-sage/15 text-sage-dark"
                  : "bg-gray-50 text-gray-500"
              }`}
            >
              <span>{m.completed ? "✓" : "○"}</span>
              {m.title}
            </div>
          ))}
        </div>
      </div>

      {/* Payment card */}
      {plan ? (
        <div className="mt-4 p-6 rounded-xl bg-white border border-sage-light">
          <h3 className="font-medium text-lg mb-4">Payment</h3>

          <div className="flex justify-between text-sm mb-1">
            <span className="text-sage-dark">Total Project Value</span>
            <span className="font-medium">
              {currency} {totalAmount.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-sm mb-4">
            <span className="text-sage-dark">Paid</span>
            <span className="font-medium text-sage-dark">
              {currency} {paidTotal.toFixed(2)}
            </span>
          </div>

          <div className="h-2 rounded-full bg-sage-light overflow-hidden mb-5">
            <div
              className="h-full bg-sage-dark"
              style={{ width: `${paidPercent}%` }}
            />
          </div>

          {nextDue ? (
            <div className="bg-gold-light/40 rounded-lg px-4 py-3">
              <p className="text-xs text-sage-dark">Next payment</p>
              <p className="font-medium">
                {nextDue.currency} {Number(nextDue.amount).toFixed(2)} — due{" "}
                {fmtDate(nextDue.dueDate)}
              </p>
              <div className="mt-3 max-w-xs">
                <PayButton installmentId={nextDue.id} />
              </div>
            </div>
          ) : (
            <div className="text-center text-sm text-sage-dark py-2">
              ✓ Fully paid
            </div>
          )}

          <div className="mt-4 flex flex-col gap-1.5">
            {installments.map((i) => (
              <div
                key={i.id}
                className="flex justify-between text-xs text-sage-dark px-1"
              >
                <span>Installment {i.installmentNumber}</span>
                <span className={i.status === "PAID" ? "font-medium" : ""}>
                  {i.status === "PAID" ? "✓ Paid" : fmtDate(i.dueDate, false)}
                </span>
              </div>
            ))}
          </div>

          <Link
            href="/dashboard/payments"
            className="mt-4 block text-xs text-sage-dark underline"
          >
            View all payments / make a custom payment
          </Link>
        </div>
      ) : (
        <div className="mt-4 p-6 rounded-xl bg-white border border-sage-light text-sm text-sage-dark">
          Quote pending. We&apos;ll notify you once your payment plan is ready.
        </div>
      )}
    </div>
  );
}