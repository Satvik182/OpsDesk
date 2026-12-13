import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ROUTES } from "@/constants";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { ProfilePage } from "@/features/profile/pages/ProfilePage";
import { CreateTicketPage } from "@/features/tickets/pages/CreateTicketPage";
import { TicketDetailPage } from "@/features/tickets/pages/TicketDetailPage";
import { TicketsPage } from "@/features/tickets/pages/TicketsPage";
import { UsersPage } from "@/features/users/pages/UsersPage";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { ProtectedRoute, PublicOnlyRoute } from "./ProtectedRoute";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.TICKETS} element={<TicketsPage />} />
            <Route path={ROUTES.CREATE_TICKET} element={<CreateTicketPage />} />
            <Route path={ROUTES.TICKET_DETAIL} element={<TicketDetailPage />} />
            <Route path={ROUTES.PROFILE} element={<ProfilePage />} />

            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route path={ROUTES.USERS} element={<UsersPage />} />
            </Route>
          </Route>
        </Route>

        <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.DASHBOARD} replace />} />
        <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
