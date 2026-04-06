import { AdminLayout } from "@/layouts/AdminLayout";
import { Users, BookOpen, Layers, MessageSquare, Star, TrendingUp, Eye, BarChart3 } from "lucide-react";
import { motion } from "framer-motion";
import { useRole } from "@/contexts/RoleContext";
import { useAdminDashboard } from "@/queries/useManagement";
import { formatViews } from "@/lib/display";
import { PageMessage } from "@/components/LoadingState";

const AdminDashboard = () => {
  const { token } = useRole();
  const { data, isLoading, error } = useAdminDashboard(token);
  const stats = [
    { label: "Tổng người dùng", value: String(data?.stats.totalUsers || 0), icon: Users, color: "text-primary" },
    { label: "Tổng truyện", value: String(data?.stats.totalManga || 0), icon: BookOpen, color: "text-success" },
    { label: "Tổng chương", value: String(data?.stats.totalChapters || 0), icon: Layers, color: "text-info" },
    { label: "Tổng bình luận", value: "0", icon: MessageSquare, color: "text-warning" },
    { label: "Tổng đánh giá", value: String(data?.stats.totalReviews || 0), icon: Star, color: "text-destructive" },
    { label: "Tổng lượt xem", value: formatViews(data?.stats.totalViews || 0), icon: Eye, color: "text-primary" },
  ];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold font-display mb-6">Bảng điều khiển</h1>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
          {stats.map(s => (
            <div key={s.label} className="rounded-xl bg-card border border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <s.icon className={`h-4 w-4 ${s.color}`} />
                <span className="text-xs text-muted-foreground">{s.label}</span>
              </div>
              <p className="text-2xl font-bold font-display">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* User growth chart */}
          <section className="rounded-xl bg-card border border-border p-5">
            <h2 className="text-sm font-bold font-display mb-4 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> Tăng trưởng người dùng
            </h2>
            {error ? <PageMessage message="Không tải được bảng điều khiển admin." tone="error" /> : isLoading ? <PageMessage message="Đang tải bảng điều khiển..." /> : (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Tổng người dùng hiện tại: <strong className="text-foreground">{data?.stats.totalUsers || 0}</strong>
              </div>
            )}
          </section>

          {/* Top manga */}
          <section className="rounded-xl bg-card border border-border p-5">
            <h2 className="text-sm font-bold font-display mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-success" /> Top truyện theo lượt xem
            </h2>
            <div className="space-y-3">
              {error ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Không tải được bảng xếp hạng.</p>
              ) : isLoading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Đang tải…</p>
              ) : !data?.topManga?.length ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Chưa có dữ liệu xếp hạng.</p>
              ) : (
                data.topManga.map((m, index) => (
                  <div key={m._id} className="flex items-center gap-3">
                    <span className={`text-sm font-bold w-6 text-center ${index < 3 ? "text-primary" : "text-muted-foreground"}`}>
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{m.title}</p>
                      <p className="text-xs text-muted-foreground">Theo lượt xem</p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">{formatViews(m.views)}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminDashboard;
