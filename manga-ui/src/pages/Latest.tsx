import { Header } from "@/components/Header";
import { formatViews } from "@/lib/display";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Clock, Eye, BookOpen } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { useLatestUpdates } from "@/queries/useCatalog";
import { LatestListSkeleton, PageMessage } from "@/components/LoadingState";

const Latest = () => {
  const { data: updates = [], isLoading, error } = useLatestUpdates();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16">
        <div className="mb-6 flex items-center gap-2.5">
          <Clock className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Mới cập nhật</h1>
        </div>

        {isLoading && <LatestListSkeleton />}
        {error && <PageMessage message="Không tải được danh sách cập nhật." tone="error" />}

        {!isLoading && !error && <div className="space-y-1.5">
          {updates.map(({ manga, chapter }, i) => (
            <motion.div
              key={`${manga.slug}-${chapter.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.3) }}
            >
              <Link
                to={`/manga/${manga.slug}/read/${chapter.id}`}
                className="flex items-center gap-3 rounded-xl bg-card p-3 transition-colors hover:bg-card-hover group"
              >
                <img src={manga.cover} alt={manga.title} className="h-14 w-10 rounded-lg object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[13px] truncate group-hover:text-primary transition-colors">{manga.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{chapter.title}</p>
                </div>
                <div className="hidden sm:flex flex-col items-end gap-1">
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Eye className="h-3 w-3" /> {formatViews(manga.views)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(chapter.publishedAt), { addSuffix: true, locale: vi })}
                  </span>
                </div>
                <span className="rounded-md bg-primary/10 text-primary px-2 py-1 text-[10px] font-medium shrink-0">
                  <BookOpen className="h-3 w-3 inline mr-0.5" /> Đọc
                </span>
              </Link>
            </motion.div>
          ))}
        </div>}

        {!isLoading && !error && updates.length === 0 && (
          <PageMessage message="Chưa có cập nhật mới." />
        )}
      </main>
    </div>
  );
};

export default Latest;
