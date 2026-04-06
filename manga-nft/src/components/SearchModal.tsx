import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, TrendingUp, Clock, ArrowRight } from "lucide-react";
import { trendingSearches } from "@/lib/display";
import { motion, AnimatePresence } from "framer-motion";
import { useAutocomplete } from "@/queries/useAutocomplete";
import { useDebounce } from "@/hooks/useDebounce";
import { prefetchMangaDetail } from "@/lib/prefetch";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const SearchModal = ({ open, onClose }: Props) => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const debouncedQuery = useDebounce(query, 250);
  const { data: results = [], isLoading, error } = useAutocomplete(debouncedQuery, 8);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (open) onClose();
        else {
          // will be handled by parent
        }
      }
      if (e.key === "Escape" && open) onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const handleSelect = (slug: string) => {
    navigate(`/manga/${slug}`);
    setQuery("");
    onClose();
  };

  const handleSearchPage = () => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
    setQuery("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[250] flex items-start justify-center bg-background/60 backdrop-blur-sm pt-[12vh]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="w-full max-w-xl rounded-2xl bg-card border border-border shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && query && handleSearchPage()}
                placeholder="Tìm truyện, tác giả, thể loại..."
                className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
              />
              {query && (
                <button onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
              <button onClick={onClose} className="text-xs text-muted-foreground bg-secondary rounded px-1.5 py-0.5">
                ESC
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto">
              {results.length > 0 ? (
                <div className="p-2">
                  {results.map((manga) => (
                    <button
                      key={manga._id}
                      onClick={() => handleSelect(manga.slug)}
                      onMouseEnter={() => prefetchMangaDetail(manga.slug)}
                      onFocus={() => prefetchMangaDetail(manga.slug)}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent rounded-lg"
                    >
                      <img src={manga.cover} alt={manga.title} className="h-12 w-9 rounded-md object-cover shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{manga.title}</p>
                        <p className="text-xs text-muted-foreground">{manga.author} · {manga.status}</p>
                      </div>
                      <div className="flex gap-1">
                        {manga.genres.slice(0, 2).map(g => (
                          <span key={g} className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">{g}</span>
                        ))}
                      </div>
                    </button>
                  ))}
                  <button
                    onClick={handleSearchPage}
                    className="flex w-full items-center justify-center gap-2 px-3 py-2.5 text-sm text-primary hover:bg-accent rounded-lg mt-1"
                  >
                    Xem tất cả kết quả <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : error ? (
                <p className="px-4 py-8 text-center text-sm text-destructive">
                  Không tải được gợi ý tìm kiếm.
                </p>
              ) : isLoading ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Đang tìm kiếm...
                </p>
              ) : !query ? (
                <div className="p-4 space-y-4">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2">
                      <TrendingUp className="h-3.5 w-3.5" /> Tìm kiếm phổ biến
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {trendingSearches.map(s => (
                        <button
                          key={s}
                          onClick={() => setQuery(s)}
                          className="rounded-lg bg-secondary px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Không tìm thấy kết quả cho "{query}"
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
