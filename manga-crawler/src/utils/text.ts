export function cleanText(value?: string | null): string {
    return (value || "").replace(/\s+/g, " ").trim();
}

export function parseNumber(text?: string | null): number | undefined {
    if (!text) return undefined;
    const normalized = text.replace(/\./g, "").replace(/,/g, "").trim();
    const match = normalized.match(/\d+/);
    if (!match) return undefined;
    const value = Number(match[0]);
    return Number.isFinite(value) ? value : undefined;
}

export function toAbsoluteUrl(url: string | undefined, base: string): string {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return new URL(url, base).toString();
}

/** ASCII fold so "Chương" / "CHƯƠNG" match chuong-style patterns */
function foldChapterLabel(text: string): string {
    return cleanText(text)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
}

export function parseChapterNumber(text?: string | null): number | undefined {
    if (!text) return undefined;
    const normalized = foldChapterLabel(text);
    const match = normalized.match(/chapter\s*([0-9]+(?:\.[0-9]+)?)/i) || normalized.match(/chuong\s*([0-9]+(?:\.[0-9]+)?)/i) || normalized.match(/ch\.?\s*([0-9]+(?:\.[0-9]+)?)/i)
    if (!match) return undefined;
    const value = Number(match[1]);
    return Number.isFinite(value) ? value : undefined;
}