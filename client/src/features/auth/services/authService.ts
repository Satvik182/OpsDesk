import axiosClient from "@/services/api/axiosClient";
import type { ApiResponse } from "@/types/api";
import type { AuthResponseData, LoginPayload, MeResponseData, RegisterPayload } from "../types";

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponseData> {
    const { data } = await axiosClient.post<ApiResponse<AuthResponseData>>("/auth/login", payload);
    return data.data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponseData> {
    const { data } = await axiosClient.post<ApiResponse<AuthResponseData>>(
      "/auth/register",
      payload
    );
    return data.data;
  },

  async getMe(signal?: AbortSignal): Promise<MeResponseData> {
    const { data } = await axiosClient.get<ApiResponse<MeResponseData>>("/auth/me", { signal });
    return data.data;
  },
};
