import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { useAuthContext } from "@/context/AuthContext";
import { dashboardService } from "../services/dashboardService";

export function useDashboardStats() {
  const { user } = useAuthContext();

  return useQuery({
    queryKey: queryKeys.dashboard.stats(user?.role),
    queryFn: ({ signal }) => dashboardService.getStats(signal),
    enabled: Boolean(user),
  });
}
