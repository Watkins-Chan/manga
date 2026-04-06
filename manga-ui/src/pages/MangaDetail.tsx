import { useParams, Link } from "react-router-dom";
import { formatViews } from "@/lib/display";
import { Header } from "@/components/Header";
import { ChapterList } from "@/components/ChapterList";
import { MangaCard } from "@/components/MangaCard";
import { useBookshelf } from "@/hooks/useBookshelf";
import { motion } from "framer-motion";
import { Star, Eye, BookOpen, Heart, Check, Users, Bookmark, Share2, Clock, Tag } from "lucide-react";
import { useManga } from "@/queries/useManga";
import { MangaDetailSkeleton } from "@/components/LoadingState";

const MangaDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { data: manga, isLoading, error } = useManga(id || "");
  const { toggle, isFollowing } = useBookshelf();
  const related = manga?.related ?? [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <MangaDetailSkeleton />
      </div>
    );
  }

  if (error || !manga) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center pt-32">
          <p className="text-muted-foreground">
            {error ? "Không tải được chi tiết truyện." : "Truyện không tồn tại."}
          </p>
        </div>
      </div>
    );
  }

  const following = isFollowing(manga.slug);

  const statusLabel = manga.status === "Ongoing" ? "Đang ra" : manga.status === "Completed" ? "Hoàn thành" : "Tạm ngưng";
  const statusColor = manga.status === "Ongoing" ? "text-success" : manga.status === "Completed" ? "text-primary" : "text-warning";
  const firstChapter = manga.chapters[manga.chapters.length - 1] || manga.chapters[0];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-14 pb-24 md:pb-16">
        {/* Hero Banner */}
        <div className="relative h-48 overflow-hidden md:h-64">
          <img src={manga.cover} alt="" className="h-full w-full object-cover opacity-20 blur-3xl scale-125" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 to-background" />
        </div>

        <div className="container mx-auto px-4 -mt-28 relative">
          <div className="flex flex-col gap-6 md:flex-row">
            {/* Cover */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="shrink-0 md:sticky md:top-20 md:self-start"
            >
              <img src={manga.cover} alt={manga.title} className="w-40 rounded-xl shadow-2xl shadow-background/80 md:w-56" />
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex-1 min-w-0"
            >
              <div className={`inline-block text-xs font-semibold ${statusColor} mb-2`}>
                ● {statusLabel}
              </div>
              <h1 className="text-2xl font-bold tracking-tight font-display md:text-4xl" style={{ lineHeight: 1.1 }}>
                {manga.title}
              </h1>
              {manga.altTitles.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">{manga.altTitles.join(" · ")}</p>
              )}

              <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-muted-foreground max-w-md">
                <p>Tác giả: <span className="text-foreground font-medium">{manga.author}</span></p>
                <p>Họa sĩ: <span className="text-foreground font-medium">{manga.artist}</span></p>
                <p>Loại: <span className="text-foreground font-medium">{manga.type}</span></p>
                <p>Năm: <span className="text-foreground font-medium">{manga.year}</span></p>
                <p>NXB: <span className="text-foreground font-medium">{manga.publisher}</span></p>
                <p>Đối tượng: <span className="text-foreground font-medium">{manga.demographic}</span></p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-warning" /> <strong className="text-foreground">{manga.rating || "-"}</strong></span>
                <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {formatViews(manga.views)}</span>
                <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {manga.chapters.length} chương</span>
                <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {formatViews(manga.followers)} theo dõi</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {manga.genres.map(g => (
                  <Link key={g} to={`/genres?selected=${g}`} className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground hover:bg-accent transition-colors">{g}</Link>
                ))}
              </div>
              {manga.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {manga.tags.map(t => (
                    <span key={t} className="flex items-center gap-0.5 rounded bg-accent/50 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      <Tag className="h-2.5 w-2.5" />{t}
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-5 text-sm leading-relaxed text-muted-foreground max-w-2xl">{manga.description}</p>

              {/* Actions */}
              <div className="mt-6 flex flex-wrap gap-2">
                {firstChapter && (
                  <Link
                    to={`/manga/${manga.slug}/read/${firstChapter.id}`}
                    className="inline-flex items-center gap-2 rounded-lg accent-gradient px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-all"
                  >
                    <BookOpen className="h-4 w-4" /> Đọc ngay
                  </Link>
                )}
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => toggle(manga.slug)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                    following ? "bg-primary/15 text-primary border border-primary/30" : "bg-secondary text-secondary-foreground hover:bg-accent"
                  }`}
                >
                  {following ? <><Check className="h-4 w-4" /> Đang theo dõi</> : <><Heart className="h-4 w-4" /> Theo dõi</>}
                </motion.button>
                <button className="inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-2.5 text-sm text-secondary-foreground hover:bg-accent transition-colors">
                  <Bookmark className="h-4 w-4" />
                </button>
                <button className="inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-2.5 text-sm text-secondary-foreground hover:bg-accent transition-colors">
                  <Share2 className="h-4 w-4" />
                </button>
              </div>

              {/* Chapter list */}
              <div className="mt-10">
                <h2 className="mb-3 text-base font-bold font-display">Danh sách chương</h2>
                <div className="rounded-xl bg-card border border-border overflow-hidden">
                  <ChapterList mangaId={manga.slug} chapters={manga.chapters} />
                </div>
              </div>

              {/* Reviews — API thật sẽ thay thế sau */}
              <div className="mt-10">
                <h2 className="mb-3 text-base font-bold font-display">Đánh giá</h2>
                <div className="rounded-xl bg-card border border-border p-4 text-sm text-muted-foreground">
                  Chưa có đánh giá từ cộng đồng. Tính năng đánh giá gắn tài khoản sẽ được bật trong bản cập nhật sau.
                </div>
              </div>

              {/* Related (cùng payload GET /mangas/:slug) */}
              {related.length > 0 && (
                <div className="mt-10">
                  <h2 className="mb-3 text-base font-bold font-display">Truyện liên quan</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {related.map((m, i) => (
                      <MangaCard key={m.slug} manga={m} index={i} />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MangaDetail;
