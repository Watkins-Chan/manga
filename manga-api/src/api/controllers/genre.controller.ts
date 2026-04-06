import { Manga, Taxonomy } from "@manga/db"

export async function getGenres(req: any, res: any) {
    const [fromManga, catalogRows] = await Promise.all([
        Manga.distinct("genres"),
        Taxonomy.find({ kind: "genre" }).select("name").lean()
    ])

    const set = new Set<string>()

    for (const g of fromManga) {
        if (g != null && String(g).trim()) {
            set.add(String(g).trim())
        }
    }

    for (const row of catalogRows) {
        if (row.name?.trim()) {
            set.add(row.name.trim())
        }
    }

    res.json(Array.from(set).sort((a, b) => a.localeCompare(b, "vi", { sensitivity: "base" })))
}