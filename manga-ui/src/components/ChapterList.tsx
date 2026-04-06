import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import type { AppChapter } from "@/types/api";
import { sortAppChapters } from "@/lib/manga";
import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";

interface Props {
  mangaId: string;
  chapters: AppChapter[];
}

const EPOCH_MS = 0;

export const ChapterList = ({ mangaId, chapters }: Props) => {
  const [ascending, setAscending] = useState(false);
  const sorted = useMemo(
    () => sortAppChapters(chapters, ascending),
    [chapters, ascending]
  );

  return (
    <div>
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <span className="text-xs text-muted-foreground">{chapters.length} chương</span>
        <button
          onClick={() => setAscending(!ascending)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowUpDown className="h-3 w-3" />
          {ascending ? "Cũ → Mới" : "Mới → Cũ"}
        </button>
      </div>
      <div className="max-h-[min(70vh,720px)] overflow-y-auto overscroll-contain">
        {sorted.map((ch) => (
          <Link
            key={ch.id}
            to={`/manga/${mangaId}/read/${ch.id}`}
            className={`flex items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-accent/50 border-b border-border/30 last:border-0 ${
              ch.read ? "opacity-40" : ""
            }`}
          >
            <div className="flex items-center gap-2.5">
              {!ch.read && (
                <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              )}
              <span className="font-medium text-[13px]">{ch.title}</span>
            </div>
            <span className="text-[11px] text-muted-foreground shrink-0">
              {(() => {
                const t = new Date(ch.publishedAt).getTime();
                if (!Number.isFinite(t) || t <= EPOCH_MS) {
                  return "—";
                }
                return formatDistanceToNow(new Date(ch.publishedAt), { addSuffix: true, locale: vi });
              })()}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
};
