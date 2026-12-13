import axiosClient from "@/services/api/axiosClient";
import type { ApiResponse } from "@/types/api";
import type { DashboardStats } from "@/types/dashboard";

export const dashboardService = {
  async getStats(signal?: AbortSignal): Promise<DashboardStats> {
    const { data } = await axiosClient.get<ApiResponse<DashboardStats>>("/dashboard/stats", {
      signal,
    });
    return data.data;
  },
};
