import { useEffect, useState } from "react";
import { FilterX, Search, ShieldAlert, UserCheck, UserX, Users as UsersIcon } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { PaginationControls } from "@/components/common/PaginationControls";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { USER_ROLE_OPTIONS } from "@/constants";
import { useAuthContext } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api/apiError";
import type { User, UserRole } from "@/types/user";
import { formatDate, getInitials } from "@/utils/formatters";
import { useUpdateUserStatusMutation, useUsersList } from "../hooks/useUsers";

export function UsersPage() {
  const { user: currentUser } = useAuthContext();
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [activeFilter, setActiveFilter] = useState<"true" | "false" | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [targetUser, setTargetUser] = useState<User | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== debouncedSearch) {
        setDebouncedSearch(searchInput);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const usersQuery = useUsersList({
    page,
    limit: 10,
    role: roleFilter,
    isActive: activeFilter,
    search: debouncedSearch,
  });

  const statusMutation = useUpdateUserStatusMutation();

  const hasActiveFilters = Boolean(debouncedSearch || roleFilter || activeFilter);

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRoleFilter("");
    setActiveFilter("");
    setPage(1);
  };

  const handleConfirmToggle = async () => {
    if (!targetUser) return;
    const nextIsActive = !targetUser.isActive;
    try {
      await statusMutation.mutateAsync({
        userId: targetUser._id,
        payload: { isActive: nextIsActive },
      });
      toast.success(`${targetUser.name} has been ${nextIsActive ? "activated" : "deactivated"}`);
      setTargetUser(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update user status"));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="View directory accounts, filter by role or status, and activate or deactivate access."
      />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search users by name or email..."
              aria-label="Search users"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              value={roleFilter || "all"}
              onValueChange={(value) => {
                setRoleFilter(value === "all" ? "" : (value as UserRole));
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by role">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {USER_ROLE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={activeFilter || "all"}
              onValueChange={(value) => {
                setActiveFilter(value === "all" ? "" : (value as "true" | "false"));
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by account status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center md:col-span-2">
            {hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters} className="w-full">
                <FilterX className="h-4 w-4" />
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {usersQuery.isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 rounded-lg" />
          ))}
        </Card>
      ) : usersQuery.isError ? (
        <ErrorState
          title="Unable to load users"
          message={getErrorMessage(usersQuery.error)}
          onRetry={() => usersQuery.refetch()}
        />
      ) : (usersQuery.data?.users.length ?? 0) === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={hasActiveFilters ? "No matching users" : "No users found"}
          description={
            hasActiveFilters
              ? "Try adjusting your search or role filters."
              : "Registered accounts will appear here."
          }
          action={
            hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersQuery.data?.users.map((account) => {
                  const isSelf = account._id === currentUser?._id;
                  return (
                    <TableRow key={account._id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                            {getInitials(account.name)}
                          </span>
                          <div>
                            <p className="font-medium text-foreground">
                              {account.name}
                              {isSelf ? (
                                <span className="ml-2 text-xs text-muted-foreground">(You)</span>
                              ) : null}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {account.email}
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={account.role} />
                      </TableCell>
                      <TableCell>
                        <Badge variant={account.isActive ? "success" : "danger"}>
                          {account.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatDate(account.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {isSelf ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            Protected
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant={account.isActive ? "outline" : "default"}
                            onClick={() => setTargetUser(account)}
                          >
                            {account.isActive ? (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                Activate
                              </>
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y divide-border md:hidden">
            {usersQuery.data?.users.map((account) => {
              const isSelf = account._id === currentUser?._id;
              return (
                <div key={account._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{account.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{account.email}</p>
                    </div>
                    <Badge variant={account.isActive ? "success" : "danger"}>
                      {account.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <RoleBadge role={account.role} />
                      <span className="text-xs text-muted-foreground tabular-nums">
                        Joined {formatDate(account.createdAt)}
                      </span>
                    </div>
                    {!isSelf ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={account.isActive ? "outline" : "default"}
                        onClick={() => setTargetUser(account)}
                      >
                        {account.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {usersQuery.data?.pagination ? (
            <PaginationControls
              pagination={usersQuery.data.pagination}
              isFetching={usersQuery.isFetching}
              onPageChange={setPage}
            />
          ) : null}
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(targetUser)}
        onOpenChange={(open) => {
          if (!open) setTargetUser(null);
        }}
        title={targetUser?.isActive ? "Deactivate User Account" : "Activate User Account"}
        description={
          targetUser?.isActive
            ? `Deactivating ${targetUser.name} (${targetUser.email}) immediately blocks them from signing in or accessing active sessions.`
            : `Reactivate ${targetUser?.name ?? ""} (${targetUser?.email ?? ""}) so they can access OpsDesk again?`
        }
        confirmLabel={targetUser?.isActive ? "Deactivate Account" : "Activate Account"}
        variant={targetUser?.isActive ? "destructive" : "default"}
        isLoading={statusMutation.isPending}
        onConfirm={handleConfirmToggle}
      />
    </div>
  );
}
