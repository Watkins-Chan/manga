import { Header } from "@/components/Header";
import { MangaCard } from "@/components/MangaCard";
import { useBookshelf } from "@/hooks/useBookshelf";
import { User, BookOpen, Heart, Star, Clock, Settings, Edit } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useCatalogMangas } from "@/queries/useCatalog";

const Profile = () => {
  const { bookshelf, history } = useBookshelf();
  const { data: mangaList = [] } = useCatalogMangas();
  const favorites = mangaList.filter(m => bookshelf.includes(m.slug) || bookshelf.includes(m.id));
  const recentlyRead = history.slice(0, 8).map(h => mangaList.find(m => m.slug === h.mangaId || m.id === h.mangaId)).filter(Boolean);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-3xl">
        {/* Profile header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 rounded-2xl accent-gradient flex items-center justify-center text-2xl font-bold text-primary-foreground shrink-0">
              <User className="h-8 w-8" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold font-display">MangaReader</h1>
                <Link to="/me/settings" className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground transition-colors">
                  <Settings className="h-4 w-4" />
                </Link>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">@mangareader · Tham gia từ 2024</p>
              <p className="mt-2 text-xs text-muted-foreground max-w-md">
                Yêu thích manga và manhwa. Luôn tìm kiếm những bộ truyện mới thú vị! 📚
              </p>
              <div className="mt-3 flex items-center gap-5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> <strong className="text-foreground">{bookshelf.length}</strong> đang đọc</span>
                <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> <strong className="text-foreground">{favorites.length}</strong> yêu thích</span>
                <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5" /> <strong className="text-foreground">0</strong> đánh giá</span>
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div className="mt-5 flex gap-2">
            <Link to="/library" className="flex items-center gap-1.5 rounded-lg bg-card border border-border px-3 py-2 text-xs font-medium hover:bg-card-hover transition-colors">
              <BookOpen className="h-3.5 w-3.5 text-muted-foreground" /> Thư viện
            </Link>
            <Link to="/me/history" className="flex items-center gap-1.5 rounded-lg bg-card border border-border px-3 py-2 text-xs font-medium hover:bg-card-hover transition-colors">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Lịch sử
            </Link>
            <Link to="/me/bookmarks" className="flex items-center gap-1.5 rounded-lg bg-card border border-border px-3 py-2 text-xs font-medium hover:bg-card-hover transition-colors">
              <Star className="h-3.5 w-3.5 text-muted-foreground" /> Bookmarks
            </Link>
          </div>
        </motion.div>

        {/* Recently Read */}
        {recentlyRead.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-base font-bold font-display">Đọc gần đây</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {recentlyRead.slice(0, 4).map((m, i) => m && (
                <MangaCard key={m._id} manga={m} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* Favorites */}
        <section>
          <h2 className="mb-3 text-base font-bold font-display">Yêu thích</h2>
          {favorites.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {favorites.map((m, i) => (
                <MangaCard key={m._id} manga={m} index={i} />
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground py-8 text-center">Chưa có truyện yêu thích nào.</p>
          )}
        </section>
      </main>
    </div>
  );
};

export default Profile;
