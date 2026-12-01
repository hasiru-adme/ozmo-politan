import { adminStorage } from "./firebase-admin";

/**
 * Private document storage on Firebase Storage (server-side only, via Admin SDK).
 * Objects are never public: every download goes through the authenticated API route.
 * DB `storagePath` stays "<projectId>/<uuid>.<ext>" (same as before), object name = "documents/" + storagePath.
 */

// <projectId (cuid)>/<uuid>.<ext>  - rejects anything with "..", extra slashes, etc.
const STORAGE_PATH_RE = /^[A-Za-z0-9_-]+\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;

function fileFor(storagePath: string) {
  if (!STORAGE_PATH_RE.test(storagePath)) throw new Error("Invalid storage path");
  return adminStorage.bucket().file(`documents/${storagePath}`);
}

export async function putObject(storagePath: string, data: Buffer, contentType: string) {
  await fileFor(storagePath).save(data, {
    contentType,
    resumable: false, // small files (<=10MB): single request
    metadata: { cacheControl: "private, no-store" },
  });
}

/** Returns null if the object does not exist. */
export async function getObject(storagePath: string): Promise<Buffer | null> {
  try {
    const [buf] = await fileFor(storagePath).download();
    return buf;
  } catch (err) {
    if ((err as { code?: number }).code === 404) return null;
    throw err;
  }
}

export async function deleteObject(storagePath: string) {
  await fileFor(storagePath).delete({ ignoreNotFound: true });
}

/** Best effort: logs failures instead of throwing (used after the DB rows are already gone). */
export async function deleteObjects(storagePaths: string[]) {
  await Promise.all(
    storagePaths.map((p) =>
      deleteObject(p).catch((err) => console.error("Failed to delete object", p, err))
    )
  );
}
