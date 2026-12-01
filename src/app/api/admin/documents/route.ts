import { NextRequest, NextResponse } from "next/server";
import { getAdminOrNull } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { putObject, deleteObject } from "@/lib/storage";
import { randomUUID } from "crypto";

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

/** file.type is client-supplied, so also check the real file signature (magic bytes). */
function contentMatchesType(mime: string, buf: Buffer): boolean {
  const starts = (...bytes: number[]) => bytes.every((b, i) => buf[i] === b);
  switch (mime) {
    case "application/pdf":
      return buf.subarray(0, 5).toString("latin1") === "%PDF-";
    case "image/png":
      return starts(0x89, 0x50, 0x4e, 0x47);
    case "image/jpeg":
      return starts(0xff, 0xd8, 0xff);
    case "image/webp":
      return buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP";
    case "text/plain":
    case "text/csv":
      return !buf.subarray(0, 8000).includes(0); // no binary data in "text"
    default:
      // docx / xlsx / pptx are ZIP containers
      return starts(0x50, 0x4b, 0x03, 0x04);
  }
}

// Display name only (never used to build a path)
function safeDisplayName(name: string) {
  return name.replace(/[\\/\u0000-\u001f"]/g, "_").slice(0, 150) || "file";
}

export async function POST(req: NextRequest) {
  const admin = await getAdminOrNull();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  const projectId = formData?.get("projectId");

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

  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!contentMatchesType(file.type, buffer)) {
    return NextResponse.json({ error: "File content does not match its type" }, { status: 400 });
  }

  const storagePath = `${project.id}/${randomUUID()}${ext}`; // user text never touches the path
  await putObject(storagePath, buffer, file.type);

  let document;
  try {
    document = await prisma.document.create({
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
  } catch (err) {
    // Don't leave an orphan object if the DB write failed
    await deleteObject(storagePath).catch(() => {});
    throw err;
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "DOCUMENT_UPLOADED",
      targetType: "Document",
      targetId: document.id,
      metadata: { projectId: project.id, fileName: document.fileName },
    },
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

  await prisma.document.delete({ where: { id } });
  await deleteObject(doc.storagePath).catch((err) =>
    console.error("Failed to delete object", doc.storagePath, err)
  );

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "DOCUMENT_DELETED",
      targetType: "Document",
      targetId: id,
      metadata: { projectId: doc.projectId, fileName: doc.fileName },
    },
  });

  return NextResponse.json({ success: true });
}
