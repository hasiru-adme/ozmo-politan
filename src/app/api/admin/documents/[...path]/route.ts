import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getObject } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { path: pathParts } = await params;
  const storagePath = pathParts.join("/");

  const doc = await prisma.document.findFirst({
    where: { storagePath },
    include: { project: { select: { clientId: true } } },
  });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Client can only access documents from their own project; admin can access all
  if (user.role !== "ADMIN" && doc.project.clientId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // storagePath comes from the DB row; storage.ts also validates its format.
  let buffer: Buffer | null;
  try {
    buffer = await getObject(doc.storagePath);
  } catch (err) {
    console.error("Storage read failed", err);
    return NextResponse.json({ error: "Could not read file" }, { status: 502 });
  }
  if (!buffer) return NextResponse.json({ error: "File missing" }, { status: 404 });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": doc.mimeType,
      // attachment + nosniff + sandbox => uploaded files can never run script on our origin
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
}
