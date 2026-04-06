import { Header } from "@/components/Header";
import { BookOpen, Layers, Eye, Users, MessageSquare, Star, Plus, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { useStudioDashboard } from "@/queries/useManagement";
import { formatViews } from "@/lib/display";
import { PageMessage } from "@/components/LoadingState";

const StudioDashboard = () => {
  const { token } = useRole();
  const { data, isLoading, error } = useStudioDashboard(token);
  const stats = [
    { label: "Tổng manga", value: String(data?.stats.totalManga || 0), icon: BookOpen, color: "text-primary" },
    { label: "Tổng chapters", value: String(data?.stats.totalChapters || 0), icon: Layers, color: "text-success" },
    { label: "Lượt xem", value: formatViews(data?.stats.totalViews || 0), icon: Eye, color: "text-info" },
    { label: "Người theo dõi", value: formatViews(data?.stats.totalFollowers || 0), icon: Users, color: "text-warning" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold font-display">Studio Dashboard</h1>
              <p className="text-sm text-muted-foreground mt-1">Quản lý manga và theo dõi hiệu suất</p>
            </div>
            <Link
              to="/studio/manga/create"
              className="flex items-center gap-2 rounded-xl accent-gradient px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <Plus className="h-4 w-4" /> Tạo manga mới
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-card border border-border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                </div>
                <p className="text-2xl font-bold font-display">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Recent manga */}
          <div className="grid md:grid-cols-2 gap-6">
            <section>
              <h2 className="text-base font-bold font-display mb-3 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> Manga của bạn
              </h2>
              {error ? (
                <PageMessage message="Không tải được dữ liệu studio." tone="error" />
              ) : isLoading ? (
                <PageMessage message="Đang tải dữ liệu studio..." />
              ) : (
              <div className="space-y-2">
                {data?.recentManga.map((m) => (
                  <Link
                    key={m._id}
                    to={`/studio/manga/${m.slug}/edit`}
                    className="flex items-center gap-3 rounded-xl bg-card border border-border p-3 hover:bg-card-hover transition-colors"
                  >
                    <img src={m.cover} alt={m.title} className="h-12 w-9 rounded-lg object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{m.title}</p>
                      <p className="text-xs text-muted-foreground">{m.chapterCount} chapters · {m.status}</p>
                    </div>
                    <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                ))}
              </div>
              )}
            </section>

            <section>
              <h2 className="text-base font-bold font-display mb-3 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-warning" /> Bình luận gần đây
              </h2>
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="rounded-xl bg-card border border-border p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center text-[10px] font-bold">U{i}</div>
                      <span className="text-xs font-medium">User{i}</span>
                      <span className="text-[10px] text-muted-foreground">· {i}h trước</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Truyện rất hay, mong ra thêm chapter mới! 🔥</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default StudioDashboard;
