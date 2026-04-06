import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Giá trị cho `<input type="date">` (YYYY-MM-DD). Thiếu hoặc không hợp lệ → hôm nay. */
export function toDateInputValue(value: unknown): string {
  const today = () => new Date().toISOString().split("T")[0];
  if (value == null || value === "") return today();
  const d = value instanceof Date ? value : new Date(value as string | number);
  if (!Number.isFinite(d.getTime())) return today();
  return d.toISOString().split("T")[0];
}

export function formatSafeLocaleDate(value: unknown, empty = "—"): string {
  if (value == null || value === "") return empty;
  const d = value instanceof Date ? value : new Date(value as string | number);
  if (!Number.isFinite(d.getTime())) return empty;
  return d.toLocaleDateString();
}

export function formatSafeLocaleDateTime(value: unknown, empty = "—"): string {
  if (value == null || value === "") return empty;
  const d = value instanceof Date ? value : new Date(value as string | number);
  if (!Number.isFinite(d.getTime())) return empty;
  return d.toLocaleString();
}

/** Số chương để sort: ưu tiên parse từ tiêu đề (Chương 1172.5), sau đó field number. */
export function adminChapterNumericSortKey(row: { number?: number | string | null; title: string }): number {
  const folded = (row.title || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const fromTitle =
    folded.match(/chuong\s*([0-9]+(?:\.[0-9]+)?)/i) ||
    folded.match(/chapter\s*([0-9]+(?:\.[0-9]+)?)/i) ||
    folded.match(/ch\.?\s*([0-9]+(?:\.[0-9]+)?)/i) ||
    folded.match(/([0-9]+(?:\.[0-9]+)?)/);
  if (fromTitle) {
    const n = Number(fromTitle[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  const fromField = Number(row.number);
  if (Number.isFinite(fromField) && fromField > 0) return fromField;
  return 0;
}
