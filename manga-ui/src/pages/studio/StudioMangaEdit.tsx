import { Header } from "@/components/Header";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ArrowLeft, Save, Upload, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useRole } from "@/contexts/RoleContext";
import { useStudioMangas, useStudioMangaMutations } from "@/queries/useManagement";
import { toast } from "@/components/ui/sonner";

const StudioMangaEdit = () => {
  const { id } = useParams();
  const isCreate = !id;
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminContext = location.pathname.startsWith("/admin");
  const mangaListPath = isAdminContext ? "/admin/manga" : "/studio/manga";
  const { token } = useRole();
  const { data } = useStudioMangas(token);
  const { createManga, updateManga } = useStudioMangaMutations(token);
  const current = useMemo(() => data?.items.find((item) => item.slug === id || item._id === id), [data?.items, id]);
  const [title, setTitle] = useState(current?.title || "");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState(current?.status || "Ongoing");
  const [type, setType] = useState("manga");
  const [cover, setCover] = useState(current?.cover || "");
  const [author, setAuthor] = useState(current?.author || "");
  const [genres, setGenres] = useState<string[]>([]);

  useEffect(() => {
    if (current) {
      setTitle(current.title || "");
      setStatus(current.status || "Ongoing");
      setCover(current.cover || "");
      setAuthor(current.author || "");
      setDescription(current.description || "");
      setGenres(Array.isArray(current.genres) ? [...current.genres] : []);
    }
  }, [current]);

  const toggleGenre = (genre: string) => {
    setGenres((prev) => (prev.includes(genre) ? prev.filter((item) => item !== genre) : [...prev, genre]));
  };

  const handleSubmit = async () => {
    const payload = {
      title,
      description,
      status,
      cover,
      author,
      genres,
    };

    try {
      if (isCreate) {
        await createManga.mutateAsync(payload);
        toast.success("Đã tạo manga.");
      } else if (current?._id) {
        await updateManga.mutateAsync({ id: current._id, payload });
        toast.success("Đã cập nhật manga.");
      }

      navigate(mangaListPath);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Không thể lưu truyện.");
    }
  };

  const form = (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <Link to={mangaListPath} className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-2xl font-bold font-display">{isCreate ? "Tạo manga mới" : "Chỉnh sửa manga"}</h1>
          </div>

          <div className="space-y-5">
            {/* Cover upload */}
            <div className="flex gap-5">
              <div className="w-32 h-44 rounded-xl bg-card border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-primary/50 cursor-pointer transition-colors shrink-0">
                <Upload className="h-6 w-6 mb-1" />
                <span className="text-[10px]">Upload Cover</span>
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Cover URL</label>
                  <input value={cover} onChange={e => setCover(e.target.value)} className="w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Tiêu đề</label>
                  <input value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Tác giả</label>
                  <input value={author} onChange={e => setAuthor(e.target.value)} className="w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Loại</label>
                    <select value={type} onChange={e => setType(e.target.value)} className="w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors">
                      <option value="manga">Manga</option>
                      <option value="manhwa">Manhwa</option>
                      <option value="manhua">Manhua</option>
                      <option value="comic">Comic</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Trạng thái</label>
                    <select value={status} onChange={e => setStatus(e.target.value)} className="w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors">
                      <option value="Ongoing">Đang tiến hành</option>
                      <option value="Completed">Hoàn thành</option>
                      <option value="Hiatus">Tạm ngưng</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Mô tả</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} className="w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors resize-none" />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Thể loại</label>
              <div className="flex flex-wrap gap-2">
                {["Action", "Fantasy", "Adventure", "Romance", "Comedy", "Drama"].map(g => (
                  <button key={g} onClick={() => toggleGenre(g)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${genres.includes(g) ? "bg-primary text-primary-foreground" : "bg-accent hover:bg-primary hover:text-primary-foreground"}`}>{g}</button>
                ))}
                <button className="rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary transition-colors">
                  <Plus className="h-3 w-3 inline mr-1" />Thêm
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button onClick={handleSubmit} className="flex items-center gap-2 rounded-xl accent-gradient px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity">
                <Save className="h-4 w-4" /> {isCreate ? "Tạo manga" : "Lưu thay đổi"}
              </button>
              <Link to={mangaListPath} className="rounded-xl bg-card border border-border px-6 py-2.5 text-sm font-medium hover:bg-card-hover transition-colors">
                Hủy
              </Link>
            </div>
          </div>
        </motion.div>
  );

  if (isAdminContext) {
    return (
      <AdminLayout>
        <div className="max-w-3xl">{form}</div>
      </AdminLayout>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-3xl">{form}</main>
    </div>
  );
};

export default StudioMangaEdit;
