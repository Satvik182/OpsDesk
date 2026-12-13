import axiosClient from "@/services/api/axiosClient";
import type { ApiResponse } from "@/types/api";
import type { User } from "@/types/user";
import type { UpdateUserStatusPayload, UserListData, UserQueryParams } from "../types";

function cleanUserParams(params: UserQueryParams): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};
  if (params.page) cleaned.page = params.page;
  if (params.limit) cleaned.limit = params.limit;
  if (params.role) cleaned.role = params.role;
  if (params.isActive) cleaned.isActive = params.isActive;
  if (params.search?.trim()) cleaned.search = params.search.trim();
  return cleaned;
}

export const userService = {
  async getUsers(params: UserQueryParams = {}, signal?: AbortSignal): Promise<UserListData> {
    const { data } = await axiosClient.get<ApiResponse<UserListData>>("/users", {
      params: cleanUserParams(params),
      signal,
    });
    return data.data;
  },

  async updateUserStatus(id: string, payload: UpdateUserStatusPayload): Promise<User> {
    const { data } = await axiosClient.patch<ApiResponse<{ user: User }>>(
      `/users/${id}/status`,
      payload
    );
    return data.data.user;
  },
};
