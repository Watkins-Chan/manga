import { AdminLayout } from "@/layouts/AdminLayout";
import { Activity, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { useRole } from "@/contexts/RoleContext";
import { useAdminPresence } from "@/queries/useManagement";
import { PageMessage } from "@/components/LoadingState";
import { Button } from "@/components/ui/button";
import { formatSafeLocaleDateTime } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

const roleBadge = (role: string) => {
  const styles: Record<string, string> = {
    admin: "bg-destructive/10 text-destructive",
    moderator: "bg-warning/10 text-warning",
    creator: "bg-success/10 text-success",
    user: "bg-primary/10 text-primary",
    guest: "bg-muted text-muted-foreground",
  };
  return styles[role] || styles.user;
};

const AdminActivity = () => {
  const { token } = useRole();
  const [minutes, setMinutes] = useState(3);
  const { data, isLoading, error, refetch, isFetching } = useAdminPresence(token, minutes);

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold font-display flex items-center gap-2">
              <Activity className="h-6 w-6 text-primary" />
              Hoạt động trực tuyến
            </h1>
            <p className="text-xs text-muted-foreground mt-1 max-w-xl">
              Hiển thị phiên có tín hiệu gần đây: tài khoản đăng nhập và khách (mỗi trình duyệt một ID ẩn danh trong
              localStorage). Không ghi nội dung bạn gõ trong form.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(minutes)} onValueChange={(v) => setMinutes(Number(v))}>
              <SelectTrigger className="w-[200px] rounded-xl">
                <SelectValue placeholder="Khung thời gian" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">Online trong 2 phút</SelectItem>
                <SelectItem value="3">Online trong 3 phút</SelectItem>
                <SelectItem value="5">Online trong 5 phút</SelectItem>
                <SelectItem value="10">Online trong 10 phút</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl gap-2"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Làm mới
            </Button>
          </div>
        </div>

        {error ? (
          <PageMessage message="Không tải được danh sách hoạt động." tone="error" />
        ) : isLoading ? (
          <PageMessage message="Đang tải…" />
        ) : !data?.items.length ? (
          <PageMessage message="Không có phiên nào (đăng nhập hoặc khách) trong khung thời gian này." />
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-card">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Phiên</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden md:table-cell">
                      Vai trò
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Trang đang mở</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden lg:table-cell">
                      IP
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Cập nhật</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => (
                    <tr
                      key={row.kind === "guest" && row.guestId ? `g-${row.guestId}` : `u-${row.userId}`}
                      className="border-b border-border hover:bg-card-hover/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{row.name}</p>
                        {row.kind === "guest" && row.guestId ? (
                          <p className="text-[11px] text-muted-foreground font-mono">
                            ID: {row.guestId.slice(0, 8)}…
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">{row.email}</p>
                        )}
                        {row.isBanned && (
                          <span className="text-[10px] text-destructive font-medium">Đã khóa</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${roleBadge(row.role)}`}>
                          {row.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <p className="font-mono text-xs text-foreground break-all">{row.path}</p>
                        {row.title ? (
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{row.title}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-xs text-muted-foreground font-mono">
                        {row.ip || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatSafeLocaleDateTime(row.lastSeenAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>
    </AdminLayout>
  );
};

export default AdminActivity;
