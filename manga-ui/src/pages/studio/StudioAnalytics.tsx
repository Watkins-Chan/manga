import { Header } from "@/components/Header";
import { BarChart3, TrendingUp, Eye, Users, BookOpen } from "lucide-react";
import { motion } from "framer-motion";

const weeklyData = [
  { day: "T2", views: 1200 }, { day: "T3", views: 1800 }, { day: "T4", views: 2400 },
  { day: "T5", views: 1900 }, { day: "T6", views: 3200 }, { day: "T7", views: 4100 }, { day: "CN", views: 3800 },
];

const topManga = [
  { title: "Solo Leveling", views: "450K", growth: "+12%" },
  { title: "One Piece", views: "380K", growth: "+8%" },
  { title: "Jujutsu Kaisen", views: "290K", growth: "+15%" },
  { title: "Chainsaw Man", views: "210K", growth: "+5%" },
  { title: "Spy x Family", views: "180K", growth: "+22%" },
];

const StudioAnalytics = () => {
  const maxViews = Math.max(...weeklyData.map(d => d.views));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold font-display mb-6">Analytics</h1>

          {/* Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            {[
              { label: "Views tuần này", value: "18.4K", icon: Eye, change: "+12%" },
              { label: "Followers mới", value: "324", icon: Users, change: "+8%" },
              { label: "Chapters mới", value: "7", icon: BookOpen, change: "" },
              { label: "Tăng trưởng", value: "+15%", icon: TrendingUp, change: "" },
            ].map(s => (
              <div key={s.label} className="rounded-xl bg-card border border-border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <s.icon className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                </div>
                <p className="text-xl font-bold font-display">{s.value}</p>
                {s.change && <p className="text-xs text-success mt-1">{s.change}</p>}
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Chart */}
            <section className="rounded-xl bg-card border border-border p-5">
              <h2 className="text-sm font-bold font-display mb-4 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> Lượt xem theo ngày
              </h2>
              <div className="flex items-end gap-2 h-40">
                {weeklyData.map(d => (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t-md bg-primary/20 hover:bg-primary/40 transition-colors relative"
                      style={{ height: `${(d.views / maxViews) * 100}%` }}
                    >
                      <div className="absolute bottom-0 left-0 right-0 rounded-t-md accent-gradient" style={{ height: `${(d.views / maxViews) * 60}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{d.day}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Top manga */}
            <section className="rounded-xl bg-card border border-border p-5">
              <h2 className="text-sm font-bold font-display mb-4 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-success" /> Top manga
              </h2>
              <div className="space-y-3">
                {topManga.map((m, i) => (
                  <div key={m.title} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-5 text-center">{i + 1}</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{m.title}</p>
                      <p className="text-xs text-muted-foreground">{m.views} views</p>
                    </div>
                    <span className="text-xs text-success font-medium">{m.growth}</span>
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

export default StudioAnalytics;
