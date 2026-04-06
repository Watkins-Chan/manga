import { Manga, Chapter, Page } from "@manga/db"
import type { SortOrder } from "mongoose"

type ListMangasInput = {
    page: number
    limit: number
    q?: string
    genre?: string
    status?: string
    sort?: string
}

function buildSort(sort?: string): Record<string, SortOrder> {
    switch (sort) {
        case "views":
        case "likes":
        case "followers":
            return { [sort]: -1 as SortOrder }
        case "az":
        case "title":
            return { title: 1 as SortOrder }
        case "newest":
        case "latest":
        default:
            return { updatedAt: -1 as SortOrder }
    }
}

function buildFilter({ q, genre, status }: Omit<ListMangasInput, "page" | "limit" | "sort">) {
    const filter: any = {}

    if (q) {
        filter.$or = [
            { title: { $regex: q, $options: "i" } },
            { author: { $regex: q, $options: "i" } },
            { genres: { $regex: q, $options: "i" } },
            { slug: { $regex: q, $options: "i" } }
        ]
    }

    if (genre) {
        filter.genres = genre
    }

    if (status) {
        filter.status = status
    }

    return filter
}

export async function listMangas({ page, limit, q, genre, status, sort }: ListMangasInput) {

    const skip = (page - 1) * limit
    const filter = buildFilter({ q, genre, status })
    const order = buildSort(sort)

    const [items, total] = await Promise.all([

        Manga.find(filter)
            .sort(order)
            .skip(skip)
            .limit(limit)
            .select(
                "title slug cover description genres author status views likes followers lastCrawledAt createdAt updatedAt"
            ),

        Manga.countDocuments(filter)

    ])

    return { items, total }

}


export async function getMangaDetail(slug: string) {

    const manga = await Manga.findOne({ slug })

    if (!manga) return null

    const chapters = await Chapter.find({
        mangaId: manga._id
    })
        .sort({ number: -1, _id: -1 })
        .select("title number createdAt updatedAt sourceUpdatedLabel lastCrawledAt")
        .lean()

    return {
        manga,
        chapters
    }

}

export async function getRelatedMangas(slug: string, limit: number) {
    const manga = await Manga.findOne({ slug }).select("genres")

    if (!manga) {
        return []
    }

    const genres = manga.genres || []

    if (genres.length === 0) {
        return []
    }

    return Manga.find({
        slug: { $ne: slug },
        genres: { $in: genres }
    })
        .sort({ views: -1 })
        .limit(limit)
        .select("title slug cover description genres author status views likes followers")
}

export async function topRated() {
    const mangas = await Manga.find()
        .sort({ likes: -1 })
        .limit(6)
    return mangas
}

export async function latestUpdates(limit: number) {
    const chapters = await Chapter.find()
        .sort({ updatedAt: -1 })
        .limit(limit)
        .lean()

    if (chapters.length === 0) {
        return []
    }

    const mangaIds = chapters.map((chapter) => chapter.mangaId)
    const mangas = await Manga.find({ _id: { $in: mangaIds } })
        .select("title slug cover description genres author status views likes followers")
        .lean()

    const mangaMap = new Map(mangas.map((manga) => [String(manga._id), manga]))

    return chapters
        .map((chapter) => {
            const manga = mangaMap.get(String(chapter.mangaId))

            if (!manga) {
                return null
            }

            return {
                manga,
                chapter: {
                    _id: chapter._id,
                    title: chapter.title,
                    number: chapter.number,
                    createdAt: chapter.createdAt,
                    updatedAt: chapter.updatedAt,
                    sourceUpdatedLabel: chapter.sourceUpdatedLabel ?? null,
                    lastCrawledAt: chapter.lastCrawledAt ?? null
                }
            }
        })
        .filter(Boolean)
}

export async function autocompleteMangas(q: string, limit: number) {
    if (!q.trim()) {
        return []
    }

    return Manga.find({
        $or: [
            { title: { $regex: q, $options: "i" } },
            { author: { $regex: q, $options: "i" } },
            { genres: { $regex: q, $options: "i" } },
            { slug: { $regex: q, $options: "i" } }
        ]
    })
        .sort({ views: -1 })
        .limit(limit)
        .select("title slug cover description genres author status views likes followers")
}

export async function trending() {
    const mangas = await Manga.aggregate([
        {
            $addFields: {
                trendingScore: {
                    $add: [
                        "$views",
                        { $multiply: ["$likes", 50] },
                        { $multiply: ["$followers", 20] }
                    ]
                }
            }
        },
        { $sort: { trendingScore: -1 } },
        { $limit: 6 }
    ])

    return mangas

}

export async function getChapter(chapterId: string) {

    const chapter = await Chapter.findById(chapterId)

    if (!chapter) return null

    const raw = await Page.find({ chapterId }).lean()
    raw.sort((a, b) => {
        const order = (p: (typeof raw)[number]) => {
            if (typeof p.pageIndex === "number") {
                return p.pageIndex
            }
            const legacy = p as { index?: number }
            return typeof legacy.index === "number" ? legacy.index : 0
        }
        return order(a) - order(b)
    })

    return {
        chapter,
        pages: raw
    }

}