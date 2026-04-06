import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, Heart } from "lucide-react";
import type { AppManga } from "@/types/api";
import { formatViews } from "@/lib/display";
import { prefetchMangaDetail } from "@/lib/prefetch";

interface Props {
  manga: AppManga;
  featured?: boolean;
  index?: number;
  variant?: "default" | "compact" | "horizontal";
  showRank?: number;
}

export const MangaCard = ({ manga, featured, index = 0, variant = "default", showRank }: Props) => {
  const handlePrefetch = () => {
    prefetchMangaDetail(manga.slug);
  };

  if (variant === "horizontal") {
    return (
      <Link
        to={`/manga/${manga?.slug}`}
        className="flex items-center gap-3 glass-card rounded-xl p-3 transition-all hover:shadow-lg group"
        onMouseEnter={handlePrefetch}
        onFocus={handlePrefetch}
      >
        {/* {showRank !== undefined && (
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
            showRank <= 3 ? "accent-gradient text-primary-foreground" : "glass text-muted-foreground"
          }`}>
            {showRank}
          </span>
        )} */}
        <img src={manga?.cover} alt={manga?.title} className="h-16 w-11 rounded-lg object-cover shrink-0" loading="lazy" />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{manga?.title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{manga?.author}</p>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {manga?.likes}</span>
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {formatViews(manga?.views)}</span>
            {/* <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {manga.chapters.length}</span> */}
          </div>
        </div>
        <span className={`hidden sm:inline-block shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm ${manga.status === "Ongoing" ? "bg-success/20 text-success border border-success/30" :
          manga.status === "Completed" ? "bg-primary/20 text-primary border border-primary/30" :
            "bg-warning/20 text-warning border border-warning/30"
          }`}>
          {manga.status}
        </span>
      </Link>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", duration: 0.4, bounce: 0, delay: Math.min(index * 0.04, 0.3) }}
    >
      <Link
        to={`/manga/${manga?.slug}`}
        className="group block"
        onMouseEnter={handlePrefetch}
        onFocus={handlePrefetch}
      >
        <div className={`overflow-hidden glass-card transition-all duration-300 hover:shadow-xl ${featured ? "col-span-2 row-span-2" : ""}`}>
          <div className="relative overflow-hidden">
            <img
              src={manga?.cover}
              alt={manga?.title}
              className={`w-full object-cover transition-transform duration-700 group-hover:scale-110 ${featured ? "aspect-[3/4]" : "aspect-[2/3]"}`}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />

            {/* Status badge */}
            {/* ${manga.status === "Ongoing" ? "bg-success/30 text-success border-success/50" :
              manga.status === "Completed" ? "bg-primary/30 text-primary border-primary/50" :
                "bg-warning/30 text-warning border-warning/50"
            } */}
            <div className="absolute top-2 left-2">
              <span className={`rounded-lg px-2 py-1 text-[10px] font-semibold backdrop-blur-md border`}>
                {manga?.status}
              </span>
            </div>

            {/* Type badge */}
            {/* <div className="absolute top-2 right-2">
              <span className="glass rounded-lg px-2 py-1 text-[10px] font-medium text-foreground">
                {manga.type}
              </span>
            </div> */}

            {/* Bottom info overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-2.5">
              <div className="flex items-center gap-2 text-[10px] text-foreground">
                <span className="flex items-center gap-0.5 glass rounded-md px-1.5 py-0.5">
                  <Heart className="h-3 w-3 text-warning" /> {manga?.likes}
                </span>
                <span className="flex items-center gap-0.5 glass rounded-md px-1.5 py-0.5">
                  <Eye className="h-3 w-3" /> {manga?.views}
                </span>
              </div>
            </div>
          </div>

          <div className="p-3 pt-2">
            <h3 className={`font-semibold tracking-tight leading-tight line-clamp-2 group-hover:text-primary transition-colors ${featured ? "text-base" : "text-[13px]"}`}>
              {manga?.title}
            </h3>
            {/* <p className="mt-1 text-[11px] text-muted-foreground truncate">{manga.updatedAt}</p> */}
          </div>
        </div>
      </Link>
    </motion.div>
  );
};
