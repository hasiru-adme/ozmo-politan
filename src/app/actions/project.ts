"use server";

import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { categories } from "@/lib/packagesData";
import { rateLimit } from "@/lib/rate-limit";

const GST_RATE = 0.1; // GST charge nokaranawanam 0 karanna

type PlanId = "full" | "6" | "12" | "24";
const PLANS: PlanId[] = ["full", "6", "12", "24"];

// ---------- 1. Standard package: project + plan + installments ----------
export async function createProjectAndPlan(info: {
  category: string;
  package: string;
  plan: PlanId;
}) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const rl = await rateLimit("project-create", user.id, 10, 60 * 60); // 10 / hour / user
  if (!rl.ok) throw new Error("Too many requests. Please try again later.");
  if (!info || typeof info !== "object") throw new Error("Invalid request");

  const cat = categories.find((c) => c.id === info.category);
  const pkg = cat?.packages.find((p) => p.id === info.package);
  if (!cat || !pkg) throw new Error("Invalid package");
  if (!PLANS.includes(info.plan)) throw new Error("Invalid plan");

  const totalCents = Math.round(pkg.price * (1 + GST_RATE) * 100);
  const months = info.plan === "full" ? 1 : Number(info.plan);
  const perCents = Math.ceil(totalCents / months);
  const lastCents = totalCents - perCents * (months - 1);

  const now = new Date();
  const installments = Array.from({ length: months }, (_, i) => {
    const due = new Date(now);
    due.setMonth(due.getMonth() + i);
    const cents = i === months - 1 ? lastCents : perCents;
    return {
      installmentNumber: i + 1,
      amount: (cents / 100).toFixed(2),
      currency: "AUD",
      dueDate: due,
    };
  });

  const total = (totalCents / 100).toFixed(2);

  // Same package bought again => "#2", "#3"... so each purchase is easy to tell apart
  const baseName = `${pkg.name} (${cat.label})`;
  const sameCount = await prisma.project.count({
    where: { clientId: user.id, name: { startsWith: baseName } },
  });
  const projectName = sameCount > 0 ? `${baseName} #${sameCount + 1}` : baseName;

  const project = await prisma.project.create({
    data: {
      clientId: user.id,
      name: projectName,
      description: `Standard package. Plan: ${
        info.plan === "full" ? "Pay in full" : info.plan + " months"
      }. Price incl. GST.`,
      status: "DISCOVERY",
      totalValue: total,
      paymentPlan: {
        create: {
          type: months === 1 ? "FULL" : "INSTALLMENTS",
          totalAmount: total,
          numberOfMonths: months,
          installments: { create: installments },
        },
      },
    },
    include: { paymentPlan: { include: { installments: true } } },
  });

  const first = project.paymentPlan!.installments.find(
    (i) => i.installmentNumber === 1
  )!;

  return { projectId: project.id, firstInstallmentId: first.id };
}

// ---------- 2. Custom project request (admin quote ona) ----------
export async function createCustomProject(input: {
  name: string;
  description: string;
  budget?: number;
  plan: PlanId;
}) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const rl = await rateLimit("project-custom", user.id, 5, 60 * 60); // 5 / hour / user
  if (!rl.ok) throw new Error("Too many requests. Please try again later.");
  if (!input || typeof input.name !== "string" || typeof input.description !== "string") {
    throw new Error("Invalid request");
  }

  const name = input.name.trim();
  const description = input.description.trim();
  if (name.length < 3) throw new Error("Project name is too short");
  if (name.length > 150) throw new Error("Project name is too long");
  if (description.length > 5000) throw new Error("Description is too long");
  if (description.length < 20)
    throw new Error("Please describe your project a bit more");
  if (!PLANS.includes(input.plan)) throw new Error("Invalid plan");

  const planLabel =
    input.plan === "full" ? "Pay in full" : `${input.plan} monthly instalments`;

  const project = await prisma.project.create({
    data: {
      clientId: user.id,
      name,
      description: `${description}\n\nPreferred payment: ${planLabel}`,
      status: "DISCOVERY",
      totalValue:
        typeof input.budget === "number" && Number.isFinite(input.budget) && input.budget! > 0 && input.budget! <= 10_000_000
          ? input.budget!
          : 0,
    },
  });

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "PROJECT_STATUS_CHANGED",
      title: "Custom project request received",
      body: "We'll review your request and send a tailored quote shortly.",
      link: "/dashboard",
    },
  });

  return { id: project.id };
}

// ---------- 3. Custom amount payment (amount + reason) ----------
export async function createCustomPayment(input: {
  projectId: string;
  amount: number;
  reason: string;
}) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const rl = await rateLimit("custom-payment", user.id, 10, 60 * 60); // 10 / hour / user
  if (!rl.ok) throw new Error("Too many requests. Please try again later.");
  if (
    !input ||
    typeof input.reason !== "string" ||
    typeof input.amount !== "number" ||
    typeof input.projectId !== "string"
  ) {
    throw new Error("Invalid request");
  }

  const reason = input.reason.trim();
  if (reason.length < 5) throw new Error("Please add a reason for this payment");
  if (reason.length > 300) throw new Error("Reason is too long");

  const cents = Math.round(input.amount * 100);
  if (!Number.isFinite(cents) || cents < 1000 || cents > 1_000_000) {
    throw new Error("Amount must be between A$10 and A$10,000");
  }

  const project = await prisma.project.findUnique({
    where: { id: input.projectId },
    include: { paymentPlan: true },
  });
  if (!project || project.clientId !== user.id)
    throw new Error("Project not found");

  const amount = (cents / 100).toFixed(2);

  const installment = await prisma.$transaction(async (tx) => {
    let planId = project.paymentPlan?.id;

    if (!planId) {
      const plan = await tx.paymentPlan.create({
        data: {
          projectId: project.id,
          type: "FULL",
          totalAmount: amount,
          numberOfMonths: 1,
        },
      });
      planId = plan.id;
    }

    const count = await tx.paymentInstallment.count({ where: { planId } });
    if (count >= 100) throw new Error("This project has too many payments. Please contact support.");

    // Max 5 custom payments waiting to be paid at the same time (they are marked by the audit log)
    const unpaid = await tx.paymentInstallment.findMany({
      where: { planId, status: { not: "PAID" } },
      select: { id: true },
    });
    if (unpaid.length > 0) {
      const unpaidCustom = await tx.auditLog.count({
        where: { action: "CUSTOM_PAYMENT_CREATED", targetId: { in: unpaid.map((i) => i.id) } },
      });
      if (unpaidCustom >= 5) {
        throw new Error("You already have several custom payments waiting. Please pay or wait for them first.");
      }
    }

    const inst = await tx.paymentInstallment.create({
      data: {
        planId,
        installmentNumber: count + 1,
        amount,
        currency: "AUD",
        dueDate: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CUSTOM_PAYMENT_CREATED",
        targetType: "PaymentInstallment",
        targetId: inst.id,
        metadata: { reason, amount, projectId: project.id },
      },
    });

    return inst;
  });

  return { installmentId: installment.id };
}