import { Header } from "@/components/Header";
import { useBookshelf } from "@/hooks/useBookshelf";
import { Clock, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCatalogMangas } from "@/queries/useCatalog";

const History = () => {
  const { history } = useBookshelf();
  const { data: mangaList = [] } = useCatalogMangas();

  const entries = history.map(h => ({
    ...h,
    manga: mangaList.find(m => m.slug === h.mangaId || m.id === h.mangaId),
  })).filter(h => h.manga);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-3xl">
        <div className="mb-6 flex items-center gap-2.5">
          <Clock className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Lịch sử đọc</h1>
        </div>

        {entries.length > 0 ? (
          <div className="space-y-1.5">
            {entries.map((entry, i) => (
              <motion.div
                key={`${entry.mangaId}-${entry.chapterNumber}-${entry.timestamp}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
                className="flex items-center gap-3 rounded-xl bg-card p-3 border border-border"
              >
                <Link to={`/manga/${entry.manga!.slug}`}>
                  <img src={entry.manga!.cover} alt={entry.manga!.title} className="h-14 w-10 rounded-lg object-cover shrink-0" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/manga/${entry.manga!.slug}`} className="font-semibold text-[13px] truncate block hover:text-primary transition-colors">
                    {entry.manga!.title}
                  </Link>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Chapter {entry.chapterNumber} · {new Date(entry.timestamp).toLocaleDateString("vi-VN")}
                  </p>
                </div>
                <Link
                  to={`/manga/${entry.manga!.slug}/read/${entry.chapterId || entry.chapterNumber}`}
                  className="shrink-0 flex items-center gap-1 rounded-lg bg-primary/10 text-primary px-2.5 py-1.5 text-[11px] font-medium hover:bg-primary/20 transition-colors"
                >
                  <BookOpen className="h-3 w-3" /> Tiếp tục
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Clock className="h-10 w-10 text-muted-foreground mb-3" />
            <h2 className="text-lg font-bold mb-1">Chưa có lịch sử</h2>
            <p className="text-xs text-muted-foreground">Bắt đầu đọc manga để xem lịch sử tại đây.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default History;
