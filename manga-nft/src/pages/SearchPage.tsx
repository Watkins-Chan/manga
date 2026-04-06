import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { MangaCard } from "@/components/MangaCard";
import { trendingSearches } from "@/lib/display";
import { Search, TrendingUp, Clock, X } from "lucide-react";
import { useMangaCatalogPage } from "@/queries/useCatalog";
import { useGenres } from "@/queries/useGenres";
import { useDebounce } from "@/hooks/useDebounce";
import { MangaGridSkeleton, PageMessage } from "@/components/LoadingState";

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [filterGenre, setFilterGenre] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 350);
  const { data, isLoading, error, isFetching } = useMangaCatalogPage({
    page: 1,
    limit: 48,
    query: debouncedQuery.trim() || undefined,
    genre: filterGenre,
    sort: "views",
  });
  const { data: genres = [] } = useGenres();
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("recent-searches") || "[]"); } catch { return []; }
  });

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setQuery(q);
  }, [searchParams]);

  const addToRecent = (term: string) => {
    const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, 8);
    setRecentSearches(updated);
    localStorage.setItem("recent-searches", JSON.stringify(updated));
  };

  const results = useMemo(() => {
    if (!query.trim() && !filterGenre) return [];
    return data?.items || [];
  }, [data?.items, filterGenre, query]);

  const showSuggestions = !query.trim() && !filterGenre;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-3xl">
        <h1 className="text-2xl font-bold font-display tracking-tight mb-5">Tìm kiếm</h1>

        <div className="mb-5 flex items-center gap-2.5 rounded-xl bg-card border border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              if (e.target.value.trim().length >= 2) addToRecent(e.target.value.trim());
            }}
            placeholder="Tìm theo tên, tác giả, thể loại, tag..."
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
            autoFocus
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mb-5 flex flex-wrap gap-1.5">
          <button onClick={() => setFilterGenre(null)} className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${!filterGenre ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
            Tất cả
          </button>
          {genres.map(g => (
            <button key={g} onClick={() => setFilterGenre(g === filterGenre ? null : g)} className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${g === filterGenre ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
              {g}
            </button>
          ))}
        </div>

        {showSuggestions ? (
          <div className="space-y-6">
            {recentSearches.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-2">
                  <Clock className="h-3.5 w-3.5" /> Tìm kiếm gần đây
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {recentSearches.map(s => (
                    <button key={s} onClick={() => setQuery(s)} className="rounded-lg bg-card border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-2">
                <TrendingUp className="h-3.5 w-3.5" /> Đang thịnh hành
              </p>
              <div className="flex flex-wrap gap-1.5">
                {trendingSearches.map(s => (
                  <button key={s} onClick={() => setQuery(s)} className="rounded-lg bg-secondary px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : error ? (
          <PageMessage message="Không tải được kết quả tìm kiếm." tone="error" />
        ) : results.length > 0 ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground">{results.length} kết quả</p>
            {(isLoading || isFetching) ? (
              <MangaGridSkeleton count={8} />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {results.map((m, i) => (
                  <MangaCard key={m._id} manga={m} index={i} />
                ))}
              </div>
            )}
          </>
        ) : (
          <PageMessage message={`Không tìm thấy kết quả cho "${query}"`} />
        )}
      </main>
    </div>
  );
};

export default SearchPage;
