// One-off: copy existing local files (./uploads/<projectId>/<uuid>.<ext>) into Firebase Storage.
// Usage:  npx tsx src/scripts/migrate-uploads.ts            (dry run)
//         npx tsx src/scripts/migrate-uploads.ts --apply    (really upload)
// Run it where the ./uploads folder lives (your server / backup copy), with the same env vars.
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import path from "path";
import { readFile } from "fs/promises";
import { prisma } from "../lib/prisma";
import { putObject, getObject } from "../lib/storage";

const APPLY = process.argv.includes("--apply");
const UPLOAD_DIR = path.join(process.cwd(), "uploads");

async function main() {
  const docs = await prisma.document.findMany({ orderBy: { createdAt: "asc" } });
  let ok = 0, skipped = 0, missing = 0, failed = 0;

  for (const doc of docs) {
    try {
      if (await getObject(doc.storagePath)) { skipped++; continue; } // already in bucket
      const full = path.resolve(UPLOAD_DIR, doc.storagePath);
      if (!full.startsWith(UPLOAD_DIR + path.sep)) { failed++; console.error("Bad path", doc.id); continue; }

      let data: Buffer;
      try { data = await readFile(full); } catch { missing++; console.warn("Missing local file:", doc.storagePath); continue; }

      if (APPLY) await putObject(doc.storagePath, data, doc.mimeType);
      ok++;
      console.log(`${APPLY ? "uploaded" : "would upload"}: ${doc.storagePath} (${data.length} bytes)`);
    } catch (err) {
      failed++;
      console.error("Failed:", doc.id, err);
    }
  }

  console.log(`\nDone. ${APPLY ? "uploaded" : "to upload"}=${ok} already-in-bucket=${skipped} missing-local=${missing} failed=${failed}`);
  if (!APPLY) console.log("Dry run only. Re-run with --apply to upload.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => process.exit(0));
