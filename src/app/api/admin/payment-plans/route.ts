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

  // The project must exist and must not already have a plan (projectId is unique on PaymentPlan)
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, paymentPlan: { select: { id: true } } },
  });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  if (project.paymentPlan) {
    return NextResponse.json({ error: "This project already has a payment plan" }, { status: 409 });
  }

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

  let plan;
  try {
    plan = await prisma.paymentPlan.create({
      data: {
        projectId,
        type,
        totalAmount: (totalCents / 100).toFixed(2),
        numberOfMonths: months,
        installments: { create: installments },
      },
      include: { installments: { orderBy: { installmentNumber: "asc" } } },
    });
  } catch (err) {
    // Two admins clicking at the same time: the unique constraint catches the second one
    if ((err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "This project already has a payment plan" }, { status: 409 });
    }
    throw err;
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
