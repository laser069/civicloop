"use client";
import { apiRequest, poll, type Unsubscribe } from "../lib/api";
import type { Complaint } from "../types/complaint";

export function subscribeWorkerComplaints(
  _workerId: string,
  onData: (complaints: Complaint[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  return poll(() => apiRequest<Complaint[]>("GET", "/complaints"), onData, onError);
}

export function startWork(
  complaintId: string
): Promise<{ complaintId: string; status: string }> {
  return apiRequest("POST", `/complaints/${complaintId}/start`, {});
}

export function createWorkUpdateDraft(input: {
  complaintId: string;
  description: string;
}): Promise<{ workUpdateId: string }> {
  return apiRequest("POST", `/complaints/${input.complaintId}/work-updates`, {
    description: input.description,
  });
}

export function submitWorkUpdate(input: {
  complaintId: string;
  workUpdateId: string;
  imagePaths: string[];
}): Promise<{ complaintId: string; workUpdateId: string; status: string }> {
  return apiRequest(
    "POST",
    `/complaints/${input.complaintId}/work-updates/${input.workUpdateId}/submit`,
    { imagePaths: input.imagePaths }
  );
}
