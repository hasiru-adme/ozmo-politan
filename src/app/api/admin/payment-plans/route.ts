import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { projectId, type, totalAmount, numberOfMonths } = body;

  if (typeof projectId !== "string" || !projectId || !type || totalAmount == null) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (type !== "FULL" && type !== "INSTALLMENTS") {
    return NextResponse.json({ error: "Invalid plan type" }, { status: 400 });
  }
  const total = Number(totalAmount);
  if (!Number.isFinite(total) || total <= 0 || total > 1_000_000) {
    return NextResponse.json({ error: "Invalid total amount" }, { status: 400 });
  }
  const months = type === "FULL" ? 1 : Number(numberOfMonths);
  if (!Number.isInteger(months) || months < 1 || months > 36) {
    return NextResponse.json({ error: "Months must be between 1 and 36" }, { status: 400 });
  }

  // The project must exist
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  // Work in cents so the installments always add up exactly to the total
  const totalCents = Math.round(total * 100);
  const perCents = Math.floor(totalCents / months);
  const lastCents = totalCents - perCents * (months - 1); // last one absorbs the remainder

  const now = new Date();
  const installments = Array.from({ length: months }, (_, i) => {
    const dueDate = new Date(now);
    dueDate.setMonth(dueDate.getMonth() + i);
    return {
      installmentNumber: i + 1,
      amount: ((i === months - 1 ? lastCents : perCents) / 100).toFixed(2),
      dueDate,
    };
  });

  // Custom payment nisa hadunu plan ekak nam, e plan ekatama instalments ekathu karanawa.
  // Serializable: admin clicks dekak ekawara awoth dewani eka fail wenawa.
  let plan;
  try {
    plan = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.paymentPlan.findUnique({
          where: { projectId },
          include: { installments: { select: { id: true, installmentNumber: true } } },
        });
        const data = {
          type,
          totalAmount: (totalCents / 100).toFixed(2),
          numberOfMonths: months,
        };
        const include = { installments: { orderBy: { installmentNumber: "asc" as const } } };

        if (!existing) {
          return tx.paymentPlan.create({
            data: { projectId, ...data, installments: { create: installments } },
            include,
          });
        }

        const customCount = await tx.auditLog.count({
          where: {
            action: "CUSTOM_PAYMENT_CREATED",
            targetId: { in: existing.installments.map((i) => i.id) },
          },
        });
        if (customCount < existing.installments.length) return null; // aththa plan ekak thiyenawa

        const last = Math.max(0, ...existing.installments.map((i) => i.installmentNumber));
        return tx.paymentPlan.update({
          where: { id: existing.id },
          data: {
            ...data,
            installments: {
              create: installments.map((i) => ({ ...i, installmentNumber: last + i.installmentNumber })),
            },
          },
          include,
        });
      },
      { isolationLevel: "Serializable" }
    );
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "P2002" || code === "P2034") {
      return NextResponse.json({ error: "The payment plan was just changed. Please refresh." }, { status: 409 });
    }
    throw err;
  }
  if (!plan) {
    return NextResponse.json({ error: "This project already has a payment plan" }, { status: 409 });
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "PAYMENT_PLAN_CREATED",
      targetType: "PaymentPlan",
      targetId: plan.id,
      metadata: { projectId, type, totalAmount: total, months },
    },
  });

  return NextResponse.json({ plan });
}
