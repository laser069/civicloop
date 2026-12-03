"use client";
import type { ReactNode } from "react";
import type { Complaint } from "../../types/complaint";
import { EmptyState } from "../common/EmptyState";
import { ComplaintCard } from "./ComplaintCard";

interface ComplaintListProps {
  complaints: Complaint[];
  basePath: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
}

export function ComplaintList({
  complaints,
  basePath,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: ComplaintListProps) {
  if (complaints.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="space-y-3">
      {complaints.map((complaint) => (
        <ComplaintCard
          key={complaint.complaintId}
          complaint={complaint}
          to={`${basePath}/${complaint.complaintId}`}
        />
      ))}
    </div>
  );
}
