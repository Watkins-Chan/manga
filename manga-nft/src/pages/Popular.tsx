import { useState } from "react";
import { Header } from "@/components/Header";
import { MangaCard } from "@/components/MangaCard";
import { Flame } from "lucide-react";
import { useMangaCatalogPage } from "@/queries/useCatalog";
import { useMangasTrending } from "@/queries/useMangas";
import { MangaGridSkeleton, PageMessage } from "@/components/LoadingState";

const tabs = [
  { label: "Hôm nay", value: "today" },
  { label: "Tuần này", value: "week" },
  { label: "Tháng này", value: "month" },
  { label: "Mọi thời đại", value: "all" },
];

const Popular = () => {
  const [tab, setTab] = useState("today");
  const { data: catalogData = { items: [] }, isLoading: isCatalogLoading, error: catalogError } = useMangaCatalogPage({
    page: 1,
    limit: 48,
    sort: tab === "week" ? "followers" : tab === "month" ? "likes" : "views",
  });
  const { data: trending = [], isLoading: isTrendingLoading, error: trendingError } = useMangasTrending();
  const catalog = catalogData.items;

  const sorted = (() => {
    if (tab === "today") return trending.length > 0 ? trending : [...catalog].sort((a, b) => b.views - a.views);
    if (tab === "week") return [...catalog].sort((a, b) => b.followers - a.followers);
    if (tab === "month") return [...catalog].sort((a, b) => b.likes - a.likes);
    return [...catalog].sort((a, b) => b.views - a.views);
  })();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16">
        <div className="mb-6 flex items-center gap-2.5">
          <Flame className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Phổ biến</h1>
        </div>

        <div className="mb-6 flex gap-1.5">
          {tabs.map(t => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === t.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(isCatalogLoading || isTrendingLoading) && <MangaGridSkeleton />}
        {(catalogError || trendingError) && <PageMessage message="Không tải được danh sách phổ biến." tone="error" />}
        {!catalogError && !trendingError && sorted.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {sorted.map((m, i) => (
              <MangaCard key={m._id} manga={m} index={i} />
            ))}
          </div>
        )}
        {!isCatalogLoading && !isTrendingLoading && !catalogError && !trendingError && sorted.length === 0 && (
          <PageMessage message="Chưa có dữ liệu phổ biến." />
        )}
      </main>
    </div>
  );
};

export default Popular;
