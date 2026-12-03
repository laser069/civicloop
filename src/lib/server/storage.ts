import os from "node:os";
import path from "node:path";

// Serverless filesystems (Vercel / AWS Lambda) are read-only except the OS temp
// dir, so uploads go there. Files in /tmp are not persistent across instances.
const isServerless = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
);

function resolveUploadRoot() {
  const configured = process.env.UPLOAD_DIR;
  if (isServerless) {
    // Only an absolute path can be intentional there; "./uploads" would land in
    // the read-only /var/task bundle.
    return configured && path.isAbsolute(configured)
      ? configured
      : path.join(os.tmpdir(), "civicloop", "uploads");
  }
  return path.resolve(configured || "./uploads");
}

export const UPLOAD_ROOT = path.resolve(resolveUploadRoot());

// Maps a storage-style path ("complaints/...") to an absolute file inside UPLOAD_ROOT.
export function resolveUploadPath(storagePath: string): string {
  const resolved = path.resolve(UPLOAD_ROOT, storagePath);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error("Path escapes upload directory.");
  }
  return resolved;
}
