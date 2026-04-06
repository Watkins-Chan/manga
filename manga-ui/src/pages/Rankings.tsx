import { useState } from "react";
import { Header } from "@/components/Header";
import { MangaCard } from "@/components/MangaCard";
import { Trophy, Star, Eye, Users } from "lucide-react";
import { useMangaCatalogPage } from "@/queries/useCatalog";
import { useMangasTopRated, useMangasTrending } from "@/queries/useMangas";
import { MangaListSkeleton, PageMessage } from "@/components/LoadingState";

const tabs = [
  { label: "Đánh giá cao", value: "rating", icon: Star },
  { label: "Xem nhiều", value: "views", icon: Eye },
  { label: "Theo dõi", value: "followers", icon: Users },
  { label: "Tuần", value: "weekly", icon: Trophy },
  { label: "Tháng", value: "monthly", icon: Trophy },
  { label: "Mọi lúc", value: "all", icon: Trophy },
];

const Rankings = () => {
  const [tab, setTab] = useState("rating");
  const { data: catalogData = { items: [] }, isLoading: isCatalogLoading, error: catalogError } = useMangaCatalogPage({
    page: 1,
    limit: 48,
    sort: tab === "followers" ? "followers" : "views",
  });
  const { data: topRated = [], isLoading: isTopRatedLoading, error: topRatedError } = useMangasTopRated();
  const { data: trending = [], isLoading: isTrendingLoading, error: trendingError } = useMangasTrending();
  const catalog = catalogData.items;

  const sorted = (() => {
    switch (tab) {
      case "rating": return topRated.length > 0 ? topRated : [...catalog].sort((a, b) => b.likes - a.likes);
      case "views":
      case "all":
        return [...catalog].sort((a, b) => b.views - a.views);
      case "followers":
        return [...catalog].sort((a, b) => b.followers - a.followers);
      case "weekly":
      case "monthly":
        return trending.length > 0 ? trending : [...catalog].sort((a, b) => b.views - a.views);
      default:
        return catalog;
    }
  })();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16">
        <div className="mb-6 flex items-center gap-2.5">
          <Trophy className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Xếp hạng</h1>
        </div>

        <div className="mb-6 flex flex-wrap gap-1.5">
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

        {(isCatalogLoading || isTopRatedLoading || isTrendingLoading) && <MangaListSkeleton />}
        {(catalogError || topRatedError || trendingError) && <PageMessage message="Không tải được bảng xếp hạng." tone="error" />}
        {!catalogError && !topRatedError && !trendingError && sorted.length > 0 && (
          <div className="space-y-1.5">
            {sorted.map((manga, i) => (
              <MangaCard key={manga._id} manga={manga} index={i} variant="horizontal" showRank={i + 1} />
            ))}
          </div>
        )}
        {!isCatalogLoading && !isTopRatedLoading && !isTrendingLoading && !catalogError && !topRatedError && !trendingError && sorted.length === 0 && (
          <PageMessage message="Chưa có dữ liệu xếp hạng." />
        )}
      </main>
    </div>
  );
};

export default Rankings;
