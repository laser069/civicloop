import os from "node:os";
import path from "node:path";

export const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_DIR ||
    (process.env.VERCEL ? path.join(os.tmpdir(), "civicloop", "uploads") : "./uploads")
);

// Maps a storage-style path ("complaints/...") to an absolute file inside UPLOAD_ROOT.
export function resolveUploadPath(storagePath: string): string {
  const resolved = path.resolve(UPLOAD_ROOT, storagePath);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error("Path escapes upload directory.");
  }
  return resolved;
}
