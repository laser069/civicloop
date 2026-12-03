export type UserRole = "CITIZEN" | "COORDINATOR" | "WORKER";

export type DepartmentId =
  | "SANITATION"
  | "ROAD_INFRASTRUCTURE"
  | "DRAINAGE"
  | "WATER_MANAGEMENT";

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: DepartmentId | null;
  isActive: boolean;
  createdAt: string | null;
}

export interface Department {
  name: string;
  code: DepartmentId;
  isActive: boolean;
}
