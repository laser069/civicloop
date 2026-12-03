import { findOne, WorkUpdateModel, type ServerUser, type WorkUpdate } from "./db";
import { AppError } from "./errors";
import { loadComplaint } from "./helpers";

const ORIGINAL_RE = /^complaints\/([^/]+)\/original\/([^/]+)\/([A-Za-z0-9._-]+)$/;
const WORK_RE = /^complaints\/([^/]+)\/workUpdates\/([^/]+)\/([^/]+)\/([A-Za-z0-9._-]+)$/;
export const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

// Verifies actual file bytes match the declared image type.
export function sniffMime(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    return "image/png";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function authorizeUpload(user: ServerUser, storagePath: string) {
  const original = ORIGINAL_RE.exec(storagePath);
  if (original) {
    const [, complaintId, uidInPath] = original;
    const complaint = await loadComplaint(complaintId);
    if (
      user.role !== "CITIZEN" ||
      uidInPath !== user.uid ||
      complaint.citizenId !== user.uid ||
      complaint.status !== "DRAFT"
    ) {
      throw new AppError("permission-denied", "You cannot upload images for this complaint.");
    }
    return;
  }

  const work = WORK_RE.exec(storagePath);
  if (work) {
    const [, complaintId, workUpdateId, uidInPath] = work;
    const complaint = await loadComplaint(complaintId);
    const workUpdate = await findOne<WorkUpdate>(WorkUpdateModel, {
      complaintId,
      workUpdateId,
    });
    if (
      user.role !== "WORKER" ||
      uidInPath !== user.uid ||
      complaint.assignedWorkerId !== user.uid ||
      complaint.status !== "IN_PROGRESS" ||
      !workUpdate ||
      workUpdate.workerId !== user.uid ||
      workUpdate.status !== "DRAFT"
    ) {
      throw new AppError("permission-denied", "You cannot upload images for this work update.");
    }
    return;
  }

  throw new AppError("invalid-argument", "Invalid upload path.");
}

