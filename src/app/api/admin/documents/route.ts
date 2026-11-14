import { NextRequest, NextResponse } from "next/server";
import { getAdminOrNull } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_SIZE = 10 * 1024 * 1024;

// Allow-list: mime type -> the ONLY extension we ever store. Filename ext from the user is ignored.
const ALLOWED: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "text/plain": ".txt",
  "text/csv": ".csv",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
};

// Display name only (never used to build a path)
function safeDisplayName(name: string) {
  return name.replace(/[\\/\u0000-\u001f"]/g, "_").slice(0, 150) || "file";
}

export async function POST(req: NextRequest) {
  const admin = await getAdminOrNull();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData();
  const file = formData.get("file");
  const projectId = formData.get("projectId");

  if (!(file instanceof File) || typeof projectId !== "string" || !projectId) {
    return NextResponse.json({ error: "Missing file or projectId" }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File must be between 1 byte and 10MB" }, { status: 400 });
  }
  const ext = ALLOWED[file.type];
  if (!ext) {
    return NextResponse.json({ error: "File type not allowed" }, { status: 400 });
  }

  // projectId must be a real project from the DB => it can't contain "../" etc.
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const projectDir = path.join(UPLOAD_DIR, project.id);
  await mkdir(projectDir, { recursive: true });

  const storedName = `${randomUUID()}${ext}`; // user-controlled text never touches the path
  const storagePath = `${project.id}/${storedName}`;
  await writeFile(path.join(projectDir, storedName), Buffer.from(await file.arrayBuffer()));

  const document = await prisma.document.create({
    data: {
      projectId: project.id,
      uploadedById: admin.id,
      fileName: safeDisplayName(file.name),
      fileUrl: `/api/admin/documents/${storagePath}`,
      storagePath,
      fileSize: file.size,
      mimeType: file.type,
    },
  });

  await prisma.auditLog.create({
    data: { actorId: admin.id, action: "DOCUMENT_UPLOADED", targetType: "Document", targetId: document.id },
  });

  return NextResponse.json({ document });
}

export async function DELETE(req: NextRequest) {
  const admin = await getAdminOrNull();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : null;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const full = path.resolve(UPLOAD_DIR, doc.storagePath);
  if (full.startsWith(UPLOAD_DIR + path.sep)) {
    await unlink(full).catch(() => {});
  }
  await prisma.document.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
