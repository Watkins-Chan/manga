import { Manga, mongoOp } from "@manga/db"

function normalizeGenres(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return []
    }
    const out: string[] = []
    const seen = new Set<string>()
    for (const g of value) {
        if (typeof g !== "string") {
            continue
        }
        const t = g.trim()
        if (!t || seen.has(t)) {
            continue
        }
        seen.add(t)
        out.push(t)
    }
    return out
}

/**
 * Genres từ crawl: nếu site trả về danh sách → cập nhật theo site;
 * nếu parse rỗng → giữ genres đang có trong DB (không ghi đè thành []).
 */
function resolveGenresForSave(
    crawled: unknown,
    existing: string[] | undefined
): string[] {
    const fromCrawl = normalizeGenres(crawled)
    if (fromCrawl.length > 0) {
        return fromCrawl
    }
    return normalizeGenres(existing)
}

export async function saveManga(manga: Record<string, unknown>) {
    return mongoOp("saveManga", async () => {
        const slug = manga.slug
        if (typeof slug !== "string" || !slug.trim()) {
            throw new Error("saveManga: missing slug")
        }

        const existing = await Manga.findOne({ slug })
            .select("genres")
            .lean<{ genres?: string[] } | null>()

        const {
            chapters: _chapters,
            totalChapters: _totalChapters,
            url: _url,
            genres: crawledGenresField,
            ...rest
        } = manga

        const genres = resolveGenresForSave(crawledGenresField, existing?.genres)
        const lastCrawledAt = new Date()

        return Manga.findOneAndUpdate(
            { slug },
            { $set: { ...rest, genres, lastCrawledAt } },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        )
    })
}
