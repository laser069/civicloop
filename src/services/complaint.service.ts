"use client";
import { ApiError, apiRequest, poll, type Unsubscribe } from "../lib/api";
import type {
  Complaint,
  ComplaintCategory,
  ComplaintEvent,
  ComplaintLocation,
} from "../types/complaint";
import type { DepartmentId, UserProfile } from "../types/user";
import type { WorkUpdate } from "../types/work-update";

export interface CreateComplaintDraftInput {
  title: string;
  description: string;
  category: ComplaintCategory;
  location: ComplaintLocation;
}

export interface SubmitComplaintInput {
  complaintId: string;
  imagePaths: string[];
}

export interface AssignComplaintInput {
  complaintId: string;
  workerId: string;
  workerInstructions?: string;
}

export interface RejectComplaintInput {
  complaintId: string;
  reason: string;
}

export interface RequestReworkInput {
  complaintId: string;
  reason: string;
}

interface StatusResult {
  complaintId: string;
  status: string;
}

export function createComplaintDraft(
  input: CreateComplaintDraftInput
): Promise<{ complaintId: string }> {
  return apiRequest("POST", "/complaints", input);
}

export function submitComplaint(
  input: SubmitComplaintInput
): Promise<StatusResult> {
  return apiRequest("POST", `/complaints/${input.complaintId}/submit`, {
    imagePaths: input.imagePaths,
  });
}

export function assignComplaint(
  input: AssignComplaintInput
): Promise<StatusResult> {
  return apiRequest("POST", `/complaints/${input.complaintId}/assign`, {
    workerId: input.workerId,
    workerInstructions: input.workerInstructions,
  });
}

export function rejectComplaint(
  input: RejectComplaintInput
): Promise<StatusResult> {
  return apiRequest("POST", `/complaints/${input.complaintId}/reject`, {
    reason: input.reason,
  });
}

export function approveWork(complaintId: string): Promise<StatusResult> {
  return apiRequest("POST", `/complaints/${complaintId}/approve`, {});
}

export function requestRework(
  input: RequestReworkInput
): Promise<StatusResult> {
  return apiRequest("POST", `/complaints/${input.complaintId}/rework`, {
    reason: input.reason,
  });
}

// The API scopes this list by the signed-in user's role:
// citizen = own complaints, coordinator = own department, worker = assigned.
function subscribeScopedComplaints(
  onData: (complaints: Complaint[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return poll(() => apiRequest<Complaint[]>("GET", "/complaints"), onData, onError);
}

export function subscribeCitizenComplaints(
  _citizenId: string,
  onData: (complaints: Complaint[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return subscribeScopedComplaints(onData, onError);
}

export function subscribeDepartmentComplaints(
  _departmentId: DepartmentId,
  onData: (complaints: Complaint[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return subscribeScopedComplaints(onData, onError);
}

export function subscribeDepartmentWorkers(
  departmentId: DepartmentId,
  onData: (workers: UserProfile[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return poll(
    () =>
      apiRequest<UserProfile[]>("GET", `/departments/${departmentId}/workers`),
    onData,
    onError
  );
}

export function subscribeComplaint(
  complaintId: string,
  onData: (complaint: Complaint | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return poll(
    async () => {
      try {
        return await apiRequest<Complaint>("GET", `/complaints/${complaintId}`);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
    onData,
    onError
  );
}

export function subscribeComplaintEvents(
  complaintId: string,
  onData: (events: ComplaintEvent[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return poll(
    () => apiRequest<ComplaintEvent[]>("GET", `/complaints/${complaintId}/events`),
    onData,
    onError
  );
}

export function subscribeWorkUpdates(
  complaintId: string,
  onData: (updates: WorkUpdate[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return poll(
    () =>
      apiRequest<WorkUpdate[]>("GET", `/complaints/${complaintId}/work-updates`),
    onData,
    onError
  );
}

export function formatFunctionError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Request failed. Please try again.";
}
