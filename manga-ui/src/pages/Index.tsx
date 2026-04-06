import { motion } from "framer-motion";
import { MangaCard } from "@/components/MangaCard";
import { genreColors } from "@/lib/display";
import { Header } from "@/components/Header";
import { ArrowRight, Flame, Star, TrendingUp, BookOpen, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { useMangas, useMangasTopRated, useMangasTrending } from "@/queries/useMangas";
import _map from "lodash/map";
import type { AppManga } from "@/types/api";

const Index = () => {
  const { data, isLoading } = useMangas()
  const { data: mangasTrending, isLoading: isLoadingMangasTrending } = useMangasTrending()
  const { data: mangasTopRated, isLoading: isLoadingMangasTopRated } = useMangasTopRated()
  const mangaTopTrending = mangasTrending?.[0]
  const topGenres = Array.from(new Set(data?.items.flatMap((manga) => manga.genres) || [])).slice(0, 7);
  const isPageLoading = isLoading || isLoadingMangasTrending || isLoadingMangasTopRated;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-14 pb-20 md:pb-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            <img src={mangaTopTrending?.cover} alt="" className="h-full w-full object-cover opacity-15 blur-3xl scale-125" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/50" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/60" />
          </div>
          <div className="container relative mx-auto px-4 py-12 md:py-20">
            <div className="flex flex-col gap-8 md:flex-row md:items-center">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", duration: 0.5, bounce: 0 }}
                className="flex-1"
              >
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-medium text-primary mb-4">
                  <Flame className="h-3 w-3" /> TRENDING NOW
                </div>
                <h1 className="text-3xl font-bold tracking-tight font-display md:text-5xl lg:text-6xl" style={{ lineHeight: 1.1 }}>
                  {mangaTopTrending?.title}
                </h1>
                <p className="mt-3 text-muted-foreground text-sm leading-relaxed max-w-lg line-clamp-3">
                  {mangaTopTrending?.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {_map(mangaTopTrending?.genres, g => (
                    <span key={g} className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">{g}</span>
                  ))}
                  {/* <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{heroManga.type}</span> */}
                </div>
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5 text-warning" /> {mangaTopTrending?.likes}</span>
                  {/* <span>{heroManga.chapters.length} chương</span> */}
                  <span>{mangaTopTrending?.status}</span>
                </div>
                <div className="mt-5 flex gap-2.5">
                  <Link
                    to={`/manga/${mangaTopTrending?.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg accent-gradient px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 active:scale-[0.98]"
                  >
                    <BookOpen className="h-4 w-4" /> Đọc ngay
                  </Link>
                  <Link
                    to={`/manga/${mangaTopTrending?.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-secondary px-5 py-2.5 text-sm font-medium text-secondary-foreground hover:bg-accent transition-colors"
                  >
                    Chi tiết <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", duration: 0.5, bounce: 0, delay: 0.15 }}
                className="flex gap-3 justify-center"
              >
                <Link to={`/manga/${mangaTopTrending?.slug}`} className="group">
                  <img
                    src={mangaTopTrending?.cover}
                    alt={mangaTopTrending?.title}
                    className={`object-cover shadow-2xl shadow-background/50 transition-transform group-hover:scale-[1.03] w-36 md:w-[214px]}`}
                  />
                </Link>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Content Sections */}
        <Section title="Đang thịnh hành" icon={<TrendingUp className="h-4.5 w-4.5" />} link="/popular" items={mangasTrending} />
        <Section title="Đánh giá cao" icon={<Star className="h-4.5 w-4.5" />} link="/rankings" items={mangasTopRated} />

        {/* Top Genres */}
        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold font-display tracking-tight">Thể loại phổ biến</h2>
              <Link to="/genres" className="flex items-center gap-1 text-xs text-primary hover:underline">
                Tất cả <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
              {topGenres.map(g => (
                <Link
                  key={g}
                  to={`/genres?selected=${g}`}
                  className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 transition-all hover:bg-card-hover hover:scale-[1.02] text-center"
                >
                  <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: `hsla(${genreColors[g] || "217 91% 60%"}, 0.15)` }}>
                    <span className="text-sm font-bold" style={{ color: `hsl(${genreColors[g] || "217 91% 60%"})` }}>{g.charAt(0)}</span>
                  </div>
                  <span className="text-xs font-medium">{g}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border py-8 mt-4">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-md accent-gradient flex items-center justify-center">
                  <BookOpen className="h-3 w-3 text-primary-foreground" />
                </div>
                <span className="text-sm font-bold font-display">MangaVault</span>
              </div>
              <p className="text-xs text-muted-foreground">© 2026 MangaVault. Your ultimate reading platform.</p>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <Link to="/browse" className="hover:text-foreground transition-colors">Khám phá</Link>
                <Link to="/genres" className="hover:text-foreground transition-colors">Thể loại</Link>
                <Link to="/community" className="hover:text-foreground transition-colors">Cộng đồng</Link>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

const Section = ({ title, icon, link, items }: { title: string; icon: React.ReactNode; link: string; items?: AppManga[] }) => (
  <section className="py-6">
    <div className="container mx-auto px-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold font-display tracking-tight">{icon} {title}</h2>
        <Link to={link} className="flex items-center gap-1 text-xs text-primary hover:underline">
          Xem tất cả <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {_map(items, (m, i) => (
          <MangaCard key={m?._id} manga={m} index={i} />
        ))}
      </div>
    </div>
  </section>
);

export default Index;
