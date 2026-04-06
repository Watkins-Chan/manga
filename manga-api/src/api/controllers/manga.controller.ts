import { listMangas, getMangaDetail, topRated, trending, latestUpdates, getRelatedMangas, autocompleteMangas } from "../services/manga.service.js"

export async function getMangas(req: any, res: any) {

    const page = Number(req.query.page || 1)
    const limit = Number(req.query.limit || 24)
    const q = typeof req.query.q === "string" ? req.query.q.trim() : undefined
    const genre = typeof req.query.genre === "string" ? req.query.genre.trim() : undefined
    const status = typeof req.query.status === "string" ? req.query.status.trim() : undefined
    const sort = typeof req.query.sort === "string" ? req.query.sort.trim() : undefined

    const data = await listMangas({
        page,
        limit,
        q,
        genre,
        status,
        sort
    })

    res.json({
        page,
        limit,
        total: data.total,
        items: data.items
    })

}

export async function getTopRated(req: any, res: any) {
    const data = await topRated()
    res.json({ data })
}

export async function getTrending(req: any, res: any) {
    const data = await trending()
    res.json({ data })
}

export async function getLatestUpdates(req: any, res: any) {
    const limit = Number(req.query.limit || 18)
    const data = await latestUpdates(limit)
    res.json({ data })
}

export async function getRelated(req: any, res: any) {
    const slug = req.params.slug
    const limit = Number(req.query.limit || 4)
    const data = await getRelatedMangas(slug, limit)
    res.json({ data })
}

export async function getAutocomplete(req: any, res: any) {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : ""
    const limit = Number(req.query.limit || 8)
    const data = await autocompleteMangas(q, limit)
    res.json({ data })
}

export async function getManga(req: any, res: any) {
    const slug = req.params.slug
    const skipRelated = req.query.related === "0" || req.query.related === "false"
    const relatedLimit = Math.min(Math.max(Number(req.query.relatedLimit || 4) || 4, 0), 24)

    const data = await getMangaDetail(slug)

    if (!data) {
        return res.status(404).json({
            message: "Manga not found"
        })
    }

    const related = skipRelated ? [] : await getRelatedMangas(slug, relatedLimit)

    res.json({
        ...data.manga.toObject(),
        chapters: data.chapters,
        related
    })
}