import { useMemo, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Search,
  ShieldCheck,
  Sun,
  Ticket,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { RoleBadge } from "@/components/common/RoleBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ROUTES, STORAGE_KEYS } from "@/constants";
import { useAuthContext } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/user";
import { getInitials } from "@/utils/formatters";

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  end?: boolean;
}

function getNavItems(role: UserRole): NavItem[] {
  const items: NavItem[] = [
    {
      label: "Overview",
      to: ROUTES.DASHBOARD,
      icon: LayoutDashboard,
      roles: ["admin", "agent", "employee"],
    },
    {
      label:
        role === "admin" ? "All Tickets" : role === "agent" ? "Assigned Tickets" : "My Tickets",
      to: ROUTES.TICKETS,
      icon: Ticket,
      roles: ["admin", "agent", "employee"],
      end: true,
    },
    {
      label: "Create Ticket",
      to: ROUTES.CREATE_TICKET,
      icon: PlusCircle,
      roles: ["admin", "agent", "employee"],
    },
    {
      label: "User Management",
      to: ROUTES.USERS,
      icon: Users,
      roles: ["admin"],
    },
    {
      label: "Profile",
      to: ROUTES.PROFILE,
      icon: UserIcon,
      roles: ["admin", "agent", "employee"],
    },
  ];

  return items.filter((item) => item.roles.includes(role));
}

function getBreadcrumbs(pathname: string): Array<{ label: string; to?: string }> {
  if (pathname === ROUTES.DASHBOARD) return [{ label: "Overview" }];
  if (pathname === ROUTES.TICKETS) return [{ label: "Tickets" }];
  if (pathname === ROUTES.CREATE_TICKET) {
    return [{ label: "Tickets", to: ROUTES.TICKETS }, { label: "Create Ticket" }];
  }
  if (pathname.startsWith("/tickets/")) {
    return [{ label: "Tickets", to: ROUTES.TICKETS }, { label: "Ticket Details" }];
  }
  if (pathname === ROUTES.USERS) return [{ label: "User Management" }];
  if (pathname === ROUTES.PROFILE) return [{ label: "Profile & Settings" }];
  return [{ label: "OpsDesk" }];
}

export function DashboardLayout() {
  const { user, logout } = useAuthContext();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === "true"
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  const navItems = useMemo(() => (user ? getNavItems(user.role) : []), [user]);
  const breadcrumbs = useMemo(() => getBreadcrumbs(location.pathname), [location.pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(next));
      return next;
    });
  };

  const handleQuickSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = quickSearch.trim();
    if (!query) {
      navigate(ROUTES.TICKETS);
      return;
    }
    navigate(`${ROUTES.TICKETS}?search=${encodeURIComponent(query)}`);
  };

  const handleLogout = () => {
    logout("You have been signed out.");
    navigate(ROUTES.LOGIN, { replace: true });
  };

  if (!user) return null;

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-2.5 py-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-primary/12 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
                isCollapsed && "justify-center px-2"
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-border bg-surface transition-[width] duration-200 shrink-0",
          collapsed ? "w-[68px]" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-border px-3",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link
            to={ROUTES.DASHBOARD}
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            {!collapsed ? (
              <span className="text-base font-semibold tracking-tight">OpsDesk</span>
            ) : null}
          </Link>
          {!collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          ) : null}
        </div>

        {renderNavLinks(collapsed)}

        {collapsed ? (
          <div className="flex justify-center border-t border-border p-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="border-t border-border p-3">
            <div className="flex items-center gap-2.5 rounded-lg bg-muted/40 p-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                {getInitials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{user.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="mt-2 w-full justify-start text-muted-foreground hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        )}
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-surface shadow-xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <Link
                  to={ROUTES.DASHBOARD}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-base font-semibold tracking-tight">OpsDesk</span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              {renderNavLinks(false, () => setMobileOpen(false))}
              <div className="border-t border-border p-3">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-medium text-foreground truncate">{user.name}</span>
                  <RoleBadge role={user.role} />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full justify-start text-destructive hover:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              {breadcrumbs.map((crumb, index) => (
                <div key={crumb.label} className="flex items-center gap-1.5 min-w-0">
                  {index > 0 ? (
                    <span className="text-muted-foreground" aria-hidden="true">
                      /
                    </span>
                  ) : null}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="text-muted-foreground hover:text-foreground transition-colors truncate"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-foreground truncate">{crumb.label}</span>
                  )}
                </div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <form onSubmit={handleQuickSearch} className="hidden md:block relative w-60">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search tickets..."
                aria-label="Quick ticket search"
                className="h-8 pl-8 text-xs bg-background"
              />
            </form>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="h-8 w-8"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open user menu"
                  className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-2.5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden sm:inline text-xs font-medium text-foreground max-w-[120px] truncate">
                    {user.name}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground truncate">
                        {user.name}
                      </span>
                      <RoleBadge role={user.role} />
                    </div>
                    <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate(ROUTES.PROFILE)}>
                  <UserIcon className="h-4 w-4" />
                  Profile & Settings
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate(ROUTES.CREATE_TICKET)}>
                  <PlusCircle className="h-4 w-4" />
                  Create Ticket
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={handleLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
