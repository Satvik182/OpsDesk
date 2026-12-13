import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  LogOut,
  Mail,
  Moon,
  PanelLeft,
  Shield,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { RoleBadge } from "@/components/common/RoleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ROUTES, STORAGE_KEYS } from "@/constants";
import { useAuthContext } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { formatDateTime, getInitials } from "@/utils/formatters";

export function ProfilePage() {
  const { user, logout } = useAuthContext();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [sidebarCollapsedPref, setSidebarCollapsedPref] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === "true"
  );

  if (!user) return null;

  const updateSidebarPref = (collapsed: boolean) => {
    setSidebarCollapsedPref(collapsed);
    localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(collapsed));
  };

  const handleLogout = () => {
    logout("You have been signed out.");
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Profile & Settings"
        description="Inspect your account credentials and customize your workspace appearance."
      />

      <div className="grid gap-6 md:grid-cols-12">
        <Card className="md:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-base font-semibold text-primary">
                {getInitials(user.name)}
              </div>
              <div>
                <CardTitle>{user.name}</CardTitle>
                <CardDescription>{user.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Separator />
            <dl className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                  Full Name
                </dt>
                <dd className="font-medium text-foreground">{user.name}</dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Email Address
                </dt>
                <dd className="font-medium text-foreground">{user.email}</dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  Assigned Role
                </dt>
                <dd>
                  <RoleBadge role={user.role} />
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Account Status</dt>
                <dd>
                  <Badge variant={user.isActive ? "success" : "danger"}>
                    {user.isActive ? "Active" : "Inactive"}
                  </Badge>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  Member Since
                </dt>
                <dd className="text-foreground tabular-nums">{formatDateTime(user.createdAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="md:col-span-5">
          <CardHeader>
            <CardTitle>Interface Preferences</CardTitle>
            <CardDescription>Preferences are saved locally in your browser.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Theme</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={theme === "dark" ? "default" : "outline"}
                  onClick={() => setTheme("dark")}
                  className="justify-start"
                >
                  <Moon className="h-4 w-4" />
                  Dark
                </Button>
                <Button
                  type="button"
                  variant={theme === "light" ? "default" : "outline"}
                  onClick={() => setTheme("light")}
                  className="justify-start"
                >
                  <Sun className="h-4 w-4" />
                  Light
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Default Sidebar State</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={!sidebarCollapsedPref ? "default" : "outline"}
                  onClick={() => updateSidebarPref(false)}
                  className="justify-start"
                >
                  <PanelLeft className="h-4 w-4" />
                  Expanded
                </Button>
                <Button
                  type="button"
                  variant={sidebarCollapsedPref ? "default" : "outline"}
                  onClick={() => updateSidebarPref(true)}
                  className="justify-start"
                >
                  <PanelLeft className="h-4 w-4" />
                  Compact
                </Button>
              </div>
            </div>

            <Separator />

            <Button type="button" variant="destructive" className="w-full" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign out of OpsDesk
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
