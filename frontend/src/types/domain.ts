export type UserRole =
  | "student"
  | "teacher"
  | "university_admin"
  | "organization"
  | "super_admin";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  institutionId: string | null;
  sectionId?: string | null;
  assignedSubjectIds?: string[];
  assignedSectionIds?: string[];
  avatarUrl?: string | null;
  locale?: "fr" | "en" | "ar";
  isVerified?: boolean;
  approvalStatus?: "pending" | "approved" | "rejected";
}

export interface LoginResponse {
  token: string;
  user: User;
  redirectTo: string;
}

export interface RegisterResponse {
  user: User;
  pendingApproval: boolean;
  message: string;
}
