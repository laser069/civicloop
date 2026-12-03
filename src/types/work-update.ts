export type WorkUpdateStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REWORK_REQUESTED";

export type ReviewDecision = "APPROVED" | "REWORK_REQUESTED";

export interface WorkUpdate {
  workUpdateId: string;
  workerId: string;
  description: string;
  status: WorkUpdateStatus;
  imagePaths: string[];
  createdAt: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewDecision: ReviewDecision | null;
  reviewReason: string | null;
}
