import type { PaginationMeta } from "@/types/api";
import type { User, UserRole } from "@/types/user";

export interface UserQueryParams {
  page?: number;
  limit?: number;
  role?: UserRole | "";
  isActive?: "true" | "false" | "";
  search?: string;
}

export interface UserListData {
  users: User[];
  pagination: PaginationMeta;
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
}
