import { useState } from "react";
import { Header } from "@/components/Header";
import { useBookshelf, type LibraryCategory } from "@/hooks/useBookshelf";
import { Library, Compass, BookOpen, Clock, CheckCircle, XCircle, Heart, Pause, Users, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCatalogMangas } from "@/queries/useCatalog";

const categoryTabs: { label: string; value: LibraryCategory | "all"; icon: React.ElementType }[] = [
  { label: "Tất cả", value: "all", icon: Library },
  { label: "Đang đọc", value: "reading", icon: BookOpen },
  { label: "Dự định đọc", value: "plan_to_read", icon: Clock },
  { label: "Hoàn thành", value: "completed", icon: CheckCircle },
  { label: "Tạm dừng", value: "on_hold", icon: Pause },
  { label: "Đã bỏ", value: "dropped", icon: XCircle },
  { label: "Yêu thích", value: "favorites", icon: Heart },
  { label: "Theo dõi", value: "following", icon: Users },
];

const Bookshelf = () => {
  const { bookshelf, getCategory, getLastRead, setCategory } = useBookshelf();
  const [activeTab, setActiveTab] = useState<LibraryCategory | "all">("all");
  const { data: mangaList = [] } = useCatalogMangas();

  const followedManga = mangaList.filter(m => bookshelf.includes(m.slug) || bookshelf.includes(m.id));
  const filtered = activeTab === "all"
    ? followedManga
    : followedManga.filter(m => getCategory(m.slug) === activeTab);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16">
        <h1 className="text-2xl font-bold font-display tracking-tight mb-5">Thư viện</h1>

        <div className="mb-6 flex flex-wrap gap-1.5">
          {categoryTabs.map(t => (
            <button
              key={t.value}
              onClick={() => setActiveTab(t.value)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === t.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
              {t.value !== "all" && (
                <span className="text-[10px] opacity-60">
                  {followedManga.filter(m => getCategory(m.slug) === (t.value as LibraryCategory)).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="space-y-2">
            {filtered.map((manga) => {
              const lastRead = getLastRead(manga.slug);
              const category = getCategory(manga.slug);
              return (
                <div key={manga._id} className="flex items-center gap-3 rounded-xl bg-card p-3 border border-border">
                  <Link to={`/manga/${manga.slug}`}>
                    <img src={manga.cover} alt={manga.title} className="h-20 w-14 rounded-lg object-cover shrink-0" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/manga/${manga.slug}`} className="font-semibold text-sm hover:text-primary transition-colors truncate block">{manga.title}</Link>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                      <select
                        value={category}
                        onChange={e => setCategory(manga.slug, e.target.value as LibraryCategory)}
                        className="bg-secondary border-none rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground outline-none cursor-pointer"
                      >
                        {categoryTabs.filter(t => t.value !== "all").map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-[10px] text-muted-foreground">
                      {lastRead && <span>Đọc đến: Ch. {lastRead.chapterNumber}</span>}
                      <span>Mới nhất: Ch. {manga.chapters[0]?.number}</span>
                    </div>
                  </div>
                  <Link
                    to={`/manga/${manga.slug}/read/${lastRead?.chapterId || manga.chapters[0]?.id}`}
                    className="shrink-0 flex items-center gap-1 rounded-lg bg-primary/10 text-primary px-2.5 py-1.5 text-[11px] font-medium hover:bg-primary/20 transition-colors"
                  >
                    <BookOpen className="h-3 w-3" /> Tiếp tục
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-card border border-border">
              <Library className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-bold mb-1.5">Thư viện trống</h2>
            <p className="text-sm text-muted-foreground max-w-sm mb-5">
              Bắt đầu khám phá và thêm manga vào thư viện của bạn.
            </p>
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 rounded-lg accent-gradient px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <Compass className="h-4 w-4" /> Khám phá ngay
            </Link>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Bookshelf;
