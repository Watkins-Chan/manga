import { useState, useMemo } from "react";
import { Header } from "@/components/Header";
import { MangaCard } from "@/components/MangaCard";
import { LayoutGrid, List, SlidersHorizontal, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useMangaCatalogPage } from "@/queries/useCatalog";
import { useGenres } from "@/queries/useGenres";
import { MangaGridSkeleton, MangaListSkeleton, PageMessage } from "@/components/LoadingState";

const sortOptions = [
  { label: "Phổ biến", value: "popular" },
  { label: "Lượt xem", value: "views" },
  { label: "Yeu thich", value: "likes" },
  { label: "Theo doi", value: "followers" },
  { label: "A-Z", value: "az" },
  { label: "Moi them", value: "newest" },
];

const statusOptions = ["Ongoing", "Completed", "Hiatus", "Cancelled"];

const statusLabels: Record<string, string> = {
  Ongoing: "Đang ra", Completed: "Hoàn thành", Hiatus: "Tạm ngưng", Cancelled: "Đã hủy"
};

const Explore = () => {
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [excludeGenres, setExcludeGenres] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [sort, setSort] = useState("popular");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;
  const apiSort = sort === "popular" ? "views" : sort;
  const { data, isLoading, error, isFetching } = useMangaCatalogPage({
    page: currentPage,
    limit: itemsPerPage,
    genre: selectedGenres[0] || null,
    status: selectedStatus,
    sort: apiSort,
  });
  const { data: genres = [] } = useGenres();

  const toggleGenre = (g: string) => {
    setSelectedGenres(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);
    setExcludeGenres(prev => prev.filter(x => x !== g));
    setCurrentPage(1);
  };

  const toggleExcludeGenre = (g: string) => {
    setExcludeGenres(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);
    setSelectedGenres(prev => prev.filter(x => x !== g));
    setCurrentPage(1);
  };

  const activeFilterCount = [selectedGenres.length > 0, excludeGenres.length > 0, selectedStatus].filter(Boolean).length;

  const clearFilters = () => {
    setSelectedGenres([]);
    setExcludeGenres([]);
    setSelectedStatus(null);
    setCurrentPage(1);
  };

  const filtered = useMemo(() => {
    let list = data?.items || [];
    if (excludeGenres.length > 0) list = list.filter(m => !excludeGenres.some(g => m.genres.includes(g)));
    if (selectedGenres.length > 1) list = list.filter(m => selectedGenres.slice(1).every(g => m.genres.includes(g)));
    return list;
  }, [data?.items, excludeGenres, selectedGenres]);

  const Pill = ({ label, active, onClick, variant = "default" }: { label: string; active: boolean; onClick: () => void; variant?: "default" | "exclude" }) => (
    <button
      onClick={onClick}
      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
        active
          ? variant === "exclude" ? "bg-destructive/15 text-destructive" : "bg-primary text-primary-foreground"
          : "bg-secondary text-muted-foreground hover:text-foreground"
      }`}
    >
      {variant === "exclude" && active ? `✕ ${label}` : label}
    </button>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold font-display tracking-tight">Khám phá</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${showFilters ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Bộ lọc {activeFilterCount > 0 && `(${activeFilterCount})`}
            </button>
            <div className="flex rounded-lg bg-secondary p-0.5">
              <button onClick={() => setViewMode("grid")} className={`rounded-md p-1.5 ${viewMode === "grid" ? "bg-accent text-foreground" : "text-muted-foreground"}`}>
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setViewMode("list")} className={`rounded-md p-1.5 ${viewMode === "list" ? "bg-accent text-foreground" : "text-muted-foreground"}`}>
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className="mb-6 space-y-3 rounded-xl bg-card p-4 animate-fade-in">
            <FilterSection label="Thể loại">
              {genres.map(g => (
                <Pill key={g} label={g} active={selectedGenres.includes(g)} onClick={() => toggleGenre(g)} />
              ))}
            </FilterSection>
            <FilterSection label="Loại trừ">
              {genres.map(g => (
                <Pill key={g} label={g} active={excludeGenres.includes(g)} onClick={() => toggleExcludeGenre(g)} variant="exclude" />
              ))}
            </FilterSection>
            <FilterSection label="Trạng thái">
              <Pill label="Tất cả" active={!selectedStatus} onClick={() => setSelectedStatus(null)} />
              {statusOptions.map(s => (
                <Pill key={s} label={statusLabels[s] || s} active={s === selectedStatus} onClick={() => setSelectedStatus(s === selectedStatus ? null : s)} />
              ))}
            </FilterSection>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-muted-foreground mr-1">Sắp xếp:</span>
                {sortOptions.map(opt => (
                  <button key={opt.value} onClick={() => setSort(opt.value)} className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${sort === opt.value ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-destructive hover:underline">
                  <X className="h-3 w-3" /> Xóa bộ lọc
                </button>
              )}
            </div>
          </div>
        )}

        {(() => {
          const totalPages = Math.ceil((data?.total || 0) / itemsPerPage);
          const startIdx = (currentPage - 1) * itemsPerPage;
          const paged = filtered;

          return (
            <>
              <p className="mb-4 text-xs text-muted-foreground">
                {filtered.length} kết quả · Trang {currentPage}/{totalPages || 1}
              </p>

              {(isLoading || isFetching) && (viewMode === "grid" ? <MangaGridSkeleton count={itemsPerPage} /> : <MangaListSkeleton count={8} />)}

              {error && (
                <PageMessage message="Không tải được danh sách truyện." tone="error" />
              )}

              {!error && !isLoading && !isFetching && viewMode === "grid" ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {paged.map((m, i) => (
                    <MangaCard key={m.id} manga={m} index={startIdx + i} />
                  ))}
                </div>
              ) : !error && !isLoading && !isFetching ? (
                <div className="space-y-2">
                  {paged.map((m, i) => (
                    <MangaCard key={m.id} manga={m} index={startIdx + i} variant="horizontal" />
                  ))}
                </div>
              ) : null}

              {!error && !isLoading && !isFetching && filtered.length === 0 && (
                <div className="py-20 text-center">
                  <PageMessage message="Không tìm thấy truyện nào phù hợp." />
                  <button onClick={clearFilters} className="mt-3 text-sm text-primary hover:underline">Xóa bộ lọc</button>
                </div>
              )}

              {totalPages > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-1">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                    .reduce<(number | "ellipsis")[]>((acc, p, idx, arr) => {
                      if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("ellipsis");
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, idx) =>
                      p === "ellipsis" ? (
                        <span key={`e-${idx}`} className="px-2 text-xs text-muted-foreground">…</span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => setCurrentPage(p as number)}
                          className={`min-w-[2rem] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            currentPage === p
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground"
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </nav>
              )}
            </>
          );
        })()}
      </main>
    </div>
  );
};

const FilterSection = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-start gap-1.5">
    <span className="text-xs font-medium text-muted-foreground w-16 shrink-0 pt-1">{label}</span>
    <div className="flex flex-wrap gap-1.5 flex-1">{children}</div>
  </div>
);

export default Explore;
