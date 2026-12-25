import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const DEFAULT_MILESTONES = ["Discovery", "Design", "Development", "Testing", "Launch"];

export async function POST(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { clientId, name, description, totalValue, expectedLaunch } = body;

  if (typeof clientId !== "string" || !clientId || typeof name !== "string" || !name.trim() || !totalValue) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  const cleanName = name.trim();
  const value = Number(totalValue);
  if (cleanName.length > 200 || !Number.isFinite(value) || value <= 0 || value > 10_000_000) {
    return NextResponse.json({ error: "Invalid name or value" }, { status: 400 });
  }
  if (description != null && (typeof description !== "string" || description.length > 5000)) {
    return NextResponse.json({ error: "Invalid description" }, { status: 400 });
  }
  let launch: Date | null = null;
  if (expectedLaunch) {
    launch = new Date(expectedLaunch);
    if (Number.isNaN(launch.getTime())) {
      return NextResponse.json({ error: "Invalid launch date" }, { status: 400 });
    }
  }

  // Projects belong to CLIENT accounts only (not admins, not made-up ids)
  const client = await prisma.user.findUnique({ where: { id: clientId }, select: { id: true, role: true } });
  if (!client || client.role !== "CLIENT") {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const project = await prisma.project.create({
    data: {
      clientId: client.id,
      name: cleanName,
      description: description?.trim() || null,
      totalValue: Math.round(value * 100) / 100,
      expectedLaunch: launch,
      milestones: {
        create: DEFAULT_MILESTONES.map((title, i) => ({ title, order: i })),
      },
    },
    include: { milestones: true },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "PROJECT_CREATED",
      targetType: "Project",
      targetId: project.id,
      metadata: { name: cleanName, clientId: client.id },
    },
  });

  return NextResponse.json({ project });
}
