import { AdminLayout } from "@/layouts/AdminLayout";
import { Search, Shield, Ban, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useRole } from "@/contexts/RoleContext";
import { useAdminUserMutations, useAdminUsers } from "@/queries/useManagement";
import { PageMessage } from "@/components/LoadingState";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatSafeLocaleDate } from "@/lib/utils";

const roleBadge = (role: string) => {
  const styles: Record<string, string> = {
    admin: "bg-destructive/10 text-destructive",
    moderator: "bg-warning/10 text-warning",
    creator: "bg-success/10 text-success",
    user: "bg-primary/10 text-primary",
  };
  return styles[role] || styles.user;
};

const AdminUsers = () => {
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("user");
  const { token } = useRole();
  const { data, isLoading, error } = useAdminUsers(token, query);
  const { updateUser, createUser } = useAdminUserMutations(token);

  const handleRoleChange = async (id: string, role: string) => {
    try {
      await updateUser.mutateAsync({ id, payload: { role } });
      toast.success("Đã cập nhật vai trò.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể cập nhật vai trò.");
    }
  };

  const handleBanToggle = async (id: string, isBanned: boolean) => {
    try {
      await updateUser.mutateAsync({ id, payload: { isBanned: !isBanned } });
      toast.success(!isBanned ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể cập nhật người dùng.");
    }
  };

  const handleCreateUser = async () => {
    try {
      await createUser.mutateAsync({
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      toast.success("Đã tạo tài khoản.");
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("user");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thể tạo tài khoản.");
    }
  };

  const items = data?.items ?? [];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <h1 className="text-2xl font-bold font-display">Quản lý người dùng</h1>
          <Button
            type="button"
            className="rounded-xl accent-gradient text-primary-foreground shrink-0"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Tạo tài khoản
          </Button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên, email, vai trò…"
            className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
          />
        </div>

        {error ? (
          <PageMessage message="Không tải được danh sách người dùng." tone="error" />
        ) : isLoading ? (
          <PageMessage message="Đang tải…" />
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-card">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Người dùng</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden md:table-cell">
                      Email
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Vai trò</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden lg:table-cell">
                      Tham gia
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((u) => (
                    <tr
                      key={u.id}
                      className={`border-b border-border last:border-0 hover:bg-accent/30 transition-colors ${
                        u.isBanned ? "opacity-60" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center text-xs font-bold shrink-0">
                            {u.name?.[0] ?? "?"}
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium">{u.name}</span>
                            {u.isBanned && (
                              <span className="ml-2 text-[10px] uppercase text-destructive font-semibold">Đã khóa</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground hidden md:table-cell">{u.email}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          disabled={updateUser.isPending}
                          className={`text-xs px-2 py-0.5 rounded-full font-medium bg-transparent border-0 cursor-pointer ${roleBadge(u.role)}`}
                        >
                          <option value="user">user</option>
                          <option value="creator">creator</option>
                          <option value="moderator">moderator</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell">
                        {formatSafeLocaleDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <span className="p-1.5 text-muted-foreground" title="Đổi vai trò ở cột Role">
                            <Shield className="h-3.5 w-3.5" />
                          </span>
                          <button
                            type="button"
                            onClick={() => handleBanToggle(u.id, !!u.isBanned)}
                            disabled={updateUser.isPending}
                            className={`p-1.5 rounded-lg transition-colors ${
                              u.isBanned
                                ? "hover:bg-success/10 text-success"
                                : "hover:bg-destructive/10 text-destructive"
                            }`}
                            title={u.isBanned ? "Mở khóa" : "Khóa tài khoản"}
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Sheet open={createOpen} onOpenChange={setCreateOpen}>
          <SheetContent className="w-full sm:max-w-md flex flex-col">
            <SheetHeader>
              <SheetTitle>Tạo tài khoản mới</SheetTitle>
              <SheetDescription>
                Người dùng có thể đăng nhập bằng email và mật khẩu. Mật khẩu tối thiểu 6 ký tự.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-4 flex-1">
              <div className="space-y-2">
                <Label htmlFor="admin-new-name">Tên hiển thị</Label>
                <Input
                  id="admin-new-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  autoComplete="name"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-new-email">Email</Label>
                <Input
                  id="admin-new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@example.com"
                  autoComplete="off"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-new-password">Mật khẩu</Label>
                <Input
                  id="admin-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label>Vai trò</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">user</SelectItem>
                    <SelectItem value="creator">creator</SelectItem>
                    <SelectItem value="moderator">moderator</SelectItem>
                    <SelectItem value="admin">admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 pt-6 border-t border-border mt-auto">
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={() => setCreateOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="button"
                className="flex-1 rounded-xl accent-gradient text-primary-foreground"
                disabled={
                  createUser.isPending || !newName.trim() || !newEmail.trim() || newPassword.length < 6
                }
                onClick={handleCreateUser}
              >
                {createUser.isPending ? "Đang tạo…" : "Tạo tài khoản"}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminUsers;
