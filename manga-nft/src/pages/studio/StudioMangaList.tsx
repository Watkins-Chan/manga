import { Header } from "@/components/Header";
import { Plus, Search, Edit, Trash2, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useRole } from "@/contexts/RoleContext";
import { useStudioMangas, useStudioMangaMutations } from "@/queries/useManagement";
import { PageMessage } from "@/components/LoadingState";
import { toast } from "@/components/ui/sonner";

const StudioMangaList = () => {
  const [query, setQuery] = useState("");
  const { token } = useRole();
  const { data, isLoading, error } = useStudioMangas(token, query);
  const { deleteManga } = useStudioMangaMutations(token);

  const handleDelete = async (id: string) => {
    try {
      await deleteManga.mutateAsync(id);
      toast.success("Đã xóa truyện.");
    } catch (error: any) {
      toast.error(error.message || "Không thể xóa truyện.");
    }
  };
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold font-display">Manga của tôi</h1>
            <Link
              to="/studio/manga/create"
              className="flex items-center gap-2 rounded-xl accent-gradient px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <Plus className="h-4 w-4" /> Tạo mới
            </Link>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm manga..."
              className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
            />
          </div>

          {error ? (
            <PageMessage message="Không tải được danh sách truyện." tone="error" />
          ) : isLoading ? (
            <PageMessage message="Đang tải truyện..." />
          ) : (
          <div className="space-y-2">
            {data?.items.map((m) => (
              <div key={m._id} className="flex items-center gap-4 rounded-xl bg-card border border-border p-4 hover:bg-card-hover transition-colors">
                <img src={m.cover} alt={m.title} className="h-16 w-12 rounded-lg object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold truncate">{m.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{m.chapterCount} chapters · {m.status}</p>
                  <p className="text-xs text-muted-foreground">{m.views} lượt xem</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link to={`/studio/manga/${m.slug}/chapters`} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors" title="Chapters">
                    <Eye className="h-4 w-4" />
                  </Link>
                  <Link to={`/studio/manga/${m.slug}/edit`} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors" title="Chỉnh sửa">
                    <Edit className="h-4 w-4" />
                  </Link>
                  <button onClick={() => handleDelete(m._id)} className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors" title="Xóa">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default StudioMangaList;
