import { useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { MangaCard } from "@/components/MangaCard";
import { genreDescriptions, genreColors } from "@/lib/display";
import { LayoutGrid, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { useGenres } from "@/queries/useGenres";
import { useMangaCatalogPage } from "@/queries/useCatalog";
import { MangaGridSkeleton, PageMessage } from "@/components/LoadingState";

const Genres = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = searchParams.get("selected");
  const { data: genres = [], isLoading: isGenresLoading, error: genresError } = useGenres();
  const { data, isLoading, error } = useMangaCatalogPage({
    page: 1,
    limit: 48,
    genre: selected,
    sort: "views",
  });
  const mangaForGenre = selected ? data?.items || [] : [];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16">
        <div className="mb-6 flex items-center gap-2.5">
          <LayoutGrid className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Thể loại</h1>
        </div>

        {!selected ? (
          genresError ? (
            <PageMessage message="Không tải được danh sách thể loại." tone="error" />
          ) : isGenresLoading ? (
            <MangaGridSkeleton count={8} />
          ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {genres.map((g, i) => (
              <motion.button
                key={g}
                onClick={() => setSearchParams({ selected: g })}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-4 rounded-xl bg-card p-4 text-left transition-all hover:bg-card-hover hover:scale-[1.01] border border-transparent hover:border-border"
              >
                <div
                  className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `hsla(${genreColors[g] || "217 91% 60%"}, 0.15)` }}
                >
                  <span className="text-lg font-bold" style={{ color: `hsl(${genreColors[g] || "217 91% 60%"})` }}>
                    {g.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-sm">{g}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{genreDescriptions[g]}</p>
                </div>
              </motion.button>
            ))}
          </div>
          )
        ) : (
          <>
            <button
              onClick={() => setSearchParams({})}
              className="mb-5 flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Tất cả thể loại
            </button>
            <h2 className="mb-5 text-xl font-bold font-display">{selected}</h2>
            {error ? (
              <PageMessage message="Không tải được truyện theo thể loại." tone="error" />
            ) : isLoading ? (
              <MangaGridSkeleton count={10} />
            ) : mangaForGenre.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {mangaForGenre.map((m, i) => (
                  <MangaCard key={m._id} manga={m} index={i} />
                ))}
              </div>
            ) : (
              <PageMessage message="Chưa có truyện nào trong thể loại này." />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Genres;
