import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { deleteObjects } from "@/lib/storage";
import { ProjectStatus } from "@prisma/client";

const STATUSES = Object.values(ProjectStatus) as string[];

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Only validated fields are written
  const data: Record<string, unknown> = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 200) {
      return NextResponse.json({ error: "Invalid name" }, { status: 400 });
    }
    data.name = body.name.trim();
  }
  if (body.description !== undefined) {
    if (body.description !== null && (typeof body.description !== "string" || body.description.length > 5000)) {
      return NextResponse.json({ error: "Invalid description" }, { status: 400 });
    }
    data.description = body.description;
  }
  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    data.status = body.status;
  }
  if (body.totalValue !== undefined) {
    const v = Number(body.totalValue);
    if (!Number.isFinite(v) || v < 0 || v > 10_000_000) {
      return NextResponse.json({ error: "Invalid total value" }, { status: 400 });
    }
    data.totalValue = v;
  }
  if (body.expectedLaunch !== undefined) {
    if (body.expectedLaunch === null || body.expectedLaunch === "") {
      data.expectedLaunch = null;
    } else {
      const d = new Date(body.expectedLaunch);
      if (Number.isNaN(d.getTime())) {
        return NextResponse.json({ error: "Invalid launch date" }, { status: 400 });
      }
      data.expectedLaunch = d;
    }
  }

  const exists = await prisma.project.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const project = await prisma.project.update({ where: { id }, data });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "PROJECT_UPDATED",
      targetType: "Project",
      targetId: id,
      metadata: { fields: Object.keys(data) },
    },
  });

  return NextResponse.json({ project });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true, name: true, paymentPlan: { select: { id: true } } },
  });
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Never hard-delete financial history.
  const paymentCount = await prisma.payment.count({ where: { projectId: id } });
  if (project.paymentPlan || paymentCount > 0) {
    return NextResponse.json(
      { error: "This project has a payment plan or payments and can't be deleted. Set its status to COMPLETED instead." },
      { status: 409 }
    );
  }

  const docs = await prisma.document.findMany({ where: { projectId: id }, select: { storagePath: true } });

  // DB first (if it fails, nothing is lost); then remove the stored files
  await prisma.project.delete({ where: { id } });
  await deleteObjects(docs.map((d) => d.storagePath));

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "PROJECT_DELETED",
      targetType: "Project",
      targetId: id,
      metadata: { name: project.name, documentsRemoved: docs.length },
    },
  });

  return NextResponse.json({ success: true });
}
