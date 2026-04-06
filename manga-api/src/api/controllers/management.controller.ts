import { Manga, Chapter, Page, ChapterJob, User } from "@manga/db"
import { createUserAccount } from "../services/auth.service.js"
import mongoose, { type PipelineStage } from "mongoose"
import fs from "fs-extra"
import path from "node:path"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads")
const execFileAsync = promisify(execFile)
const MAX_ZIP_BYTES = 20 * 1024 * 1024
const MAX_ZIP_IMAGE_COUNT = 400

function slugifySegment(value: string) {
    return String(value)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
}

function isObjectId(value: string) {
    return mongoose.isValidObjectId(value)
}

function escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function parseMultipartFormData(bodyBuffer: Buffer, contentType: string) {
    const boundaryMatch = contentType.match(/boundary=([^;]+)/i)
    if (!boundaryMatch) {
        throw new Error("Missing multipart boundary")
    }

    const boundary = `--${boundaryMatch[1]}`
    const parts = bodyBuffer.toString("latin1").split(boundary).slice(1, -1)
    const fields: Record<string, string> = {}
    const files: Record<string, { filename: string; contentType: string; buffer: Buffer }> = {}

    for (const rawPart of parts) {
        const trimmed = rawPart.replace(/^\r\n/, "").replace(/\r\n$/, "")
        const headerEnd = trimmed.indexOf("\r\n\r\n")
        if (headerEnd === -1) continue

        const headerText = trimmed.slice(0, headerEnd)
        const bodyText = trimmed.slice(headerEnd + 4)
        const nameMatch = headerText.match(/name="([^"]+)"/i)
        if (!nameMatch) continue

        const fieldName = nameMatch[1]
        const filenameMatch = headerText.match(/filename="([^"]*)"/i)
        const contentTypeMatch = headerText.match(/content-type:\s*([^\r\n]+)/i)
        const bodyPartBuffer = Buffer.from(bodyText, "latin1")

        if (filenameMatch && filenameMatch[1]) {
            files[fieldName] = {
                filename: filenameMatch[1],
                contentType: contentTypeMatch?.[1]?.trim() || "application/octet-stream",
                buffer: bodyPartBuffer
            }
        } else {
            fields[fieldName] = bodyPartBuffer.toString("utf8")
        }
    }

    return { fields, files }
}

function getChapterPayload(req: any) {
    const contentType = String(req.headers["content-type"] || "")

    if (contentType.startsWith("multipart/form-data") && Buffer.isBuffer(req.body)) {
        const { fields, files } = parseMultipartFormData(req.body, contentType)
        return {
            title: fields.title,
            number: fields.number,
            releaseDate: fields.releaseDate,
            pages: [],
            zipFileBuffer: files.zipFile?.buffer,
            zipFileName: files.zipFile?.filename
        }
    }

    return {
        ...(req.body || {}),
        zipFileBuffer: undefined,
        zipFileName: undefined
    }
}

function getExtFromDataUrl(dataUrl: string) {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/)
    const mime = match?.[1] || "image/jpeg"

    switch (mime) {
        case "image/png":
            return "png"
        case "image/webp":
            return "webp"
        case "image/gif":
            return "gif"
        case "image/jpg":
        case "image/jpeg":
        default:
            return "jpg"
    }
}

async function persistChapterPages(manga: any, chapter: any, pages: any[]) {
    const chapterDir = path.join(UPLOAD_ROOT, "chapters", slugifySegment(manga.slug || String(manga._id)), String(chapter._id))
    await fs.ensureDir(chapterDir)

    const persistedPages = []
    const lastCrawledAt = new Date()

    for (let index = 0; index < pages.length; index += 1) {
        const page = pages[index]
        const rawUrl = page?.url || page?.localPath || ""

        if (typeof rawUrl === "string" && rawUrl.startsWith("data:image/")) {
            const ext = getExtFromDataUrl(rawUrl)
            const base64 = rawUrl.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "")
            const filename = `page-${String(index + 1).padStart(3, "0")}.${ext}`
            const filePath = path.join(chapterDir, filename)
            await fs.writeFile(filePath, Buffer.from(base64, "base64"))
            persistedPages.push({
                chapterId: chapter._id,
                pageIndex: index,
                imageUrl: `/uploads/chapters/${slugifySegment(manga.slug || String(manga._id))}/${chapter._id}/${filename}`,
                localPath: `/uploads/chapters/${slugifySegment(manga.slug || String(manga._id))}/${chapter._id}/${filename}`,
                lastCrawledAt
            })
            continue
        }

        persistedPages.push({
            chapterId: chapter._id,
            pageIndex: index,
            imageUrl: rawUrl,
            localPath: rawUrl,
            lastCrawledAt
        })
    }

    return persistedPages
}

async function stageChapterPagesFromZip(
    manga: any,
    chapter: any,
    zipInput: string | Buffer,
    onProgress?: (progress: number, message: string) => void
) {
    const chapterSlug = slugifySegment(manga.slug || String(manga._id))
    const chapterDir = path.join(UPLOAD_ROOT, "chapters", chapterSlug, String(chapter._id))
    const tempRoot = path.join(UPLOAD_ROOT, "tmp", String(chapter._id))
    const zipPath = path.join(tempRoot, "pages.zip")
    const extractDir = path.join(tempRoot, "extracted")
    const stagedDir = path.join(tempRoot, "staged")

    await fs.ensureDir(tempRoot)
    await fs.ensureDir(chapterDir)
    await fs.ensureDir(stagedDir)

    const zipBuffer = Buffer.isBuffer(zipInput)
        ? zipInput
        : Buffer.from(zipInput.replace(/^data:application\/(?:zip|x-zip-compressed);base64,/, ""), "base64")

    if (!zipBuffer.byteLength) {
        throw new Error("ZIP file is empty")
    }

    if (zipBuffer.byteLength > MAX_ZIP_BYTES) {
        throw new Error("ZIP file is too large")
    }

    try {
        onProgress?.(10, "Writing ZIP to temporary storage")
        await fs.writeFile(zipPath, zipBuffer)
        onProgress?.(25, "Extracting ZIP archive")
        await execFileAsync("unzip", ["-o", zipPath, "-d", extractDir])
    } catch {
        await fs.remove(tempRoot)
        throw new Error("ZIP could not be extracted")
    }

    onProgress?.(45, "Scanning extracted files")
    const extractedFiles = (await fs.readdir(extractDir, { recursive: true }))
        .map((entry) => path.join(extractDir, String(entry)))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

    const imageFiles = []
    for (const filePath of extractedFiles) {
        const stat = await fs.stat(filePath)
        if (!stat.isFile()) continue
        if (!/\.(jpg|jpeg|png|webp|gif)$/i.test(filePath)) continue
        imageFiles.push(filePath)
    }

    if (imageFiles.length === 0) {
        await fs.remove(tempRoot)
        throw new Error("ZIP does not contain supported images")
    }

    if (imageFiles.length > MAX_ZIP_IMAGE_COUNT) {
        await fs.remove(tempRoot)
        throw new Error("ZIP contains too many images")
    }

    const persistedPages = []
    const lastCrawledAt = new Date()
    for (let index = 0; index < imageFiles.length; index += 1) {
        const sourcePath = imageFiles[index]
        const ext = path.extname(sourcePath).toLowerCase() || ".jpg"
        const filename = `page-${String(index + 1).padStart(3, "0")}${ext}`
        const stagedPath = path.join(stagedDir, filename)
        await fs.copy(sourcePath, stagedPath)
        onProgress?.(50 + Math.round(((index + 1) / imageFiles.length) * 45), `Saving page ${index + 1}/${imageFiles.length}`)

        persistedPages.push({
            chapterId: chapter._id,
            pageIndex: index,
            imageUrl: `/uploads/chapters/${chapterSlug}/${chapter._id}/${filename}`,
            localPath: `/uploads/chapters/${chapterSlug}/${chapter._id}/${filename}`,
            lastCrawledAt
        })
    }

    return { persistedPages, tempRoot, stagedDir, chapterDir }
}

async function createChapterJob(ownerId: string, mangaId: string, chapterId: string) {
    return ChapterJob.create({
        ownerId,
        mangaId,
        chapterId,
        status: "queued",
        progress: 0,
        message: "Waiting to process ZIP",
        expiresAt: new Date(Date.now() + 1000 * 60 * 10)
    })
}

async function updateChapterJob(jobId: string, updates: Record<string, unknown>) {
    await ChapterJob.findByIdAndUpdate(jobId, {
        ...updates,
        expiresAt: new Date(Date.now() + 1000 * 60 * 10)
    })
}

async function persistChapterPagesFromZip(
    manga: any,
    chapter: any,
    zipDataUrl: string,
    onProgress?: (progress: number, message: string) => void
) {
    const { persistedPages, tempRoot, stagedDir, chapterDir } = await stageChapterPagesFromZip(manga, chapter, zipDataUrl, onProgress)
    await fs.emptyDir(chapterDir)

    for (const page of persistedPages) {
        const filename = path.basename(page.localPath)
        await fs.move(path.join(stagedDir, filename), path.join(chapterDir, filename), { overwrite: true })
    }

    await fs.remove(tempRoot)
    return persistedPages
}

async function removeStoredPages(chapterId: string) {
    const pages = await Page.find({ chapterId }).lean()

    for (const page of pages) {
        if (typeof page.localPath === "string" && page.localPath.startsWith("/uploads/")) {
            const absolutePath = path.join(UPLOAD_ROOT, page.localPath.replace(/^\/uploads\//, ""))
            await fs.remove(absolutePath)
        }
    }
}

async function ensureUniqueMangaSlug(slug: string, excludeId?: string) {
    const existing = await Manga.findOne(excludeId ? { slug, _id: { $ne: excludeId } } : { slug }).lean()
    if (existing) {
        throw new Error("Manga slug already exists")
    }
}

async function ensureUniqueChapterNumber(mangaId: any, number: number, excludeId?: string) {
    const existing = await Chapter.findOne(
        excludeId
            ? { mangaId, number, _id: { $ne: excludeId } }
            : { mangaId, number }
    ).lean()

    if (existing) {
        throw new Error("Chapter number already exists")
    }
}

function serializeChapterRow(chapter: any, pageCount?: number) {
    const dateRaw = chapter.createdAt ?? chapter.updatedAt
    return {
        id: String(chapter._id),
        number: chapter.number,
        title: chapter.title,
        pages: pageCount || chapter.pageCount || 0,
        date: dateRaw != null ? dateRaw : null,
        views: 0,
        sourceUpdatedLabel: chapter.sourceUpdatedLabel ?? null,
        lastCrawledAt: chapter.lastCrawledAt ?? null
    }
}

export async function getStudioChapterJob(req: any, res: any) {
    if (!isObjectId(req.params.jobId)) {
        return res.status(400).json({ message: "Invalid job id" })
    }

    const job = await ChapterJob.findById(req.params.jobId).lean()

    if (!job || String(job.ownerId) !== req.auth?.id) {
        return res.status(404).json({ message: "Job not found" })
    }

    res.json({
        job: {
            id: String(job._id),
            status: job.status,
            progress: job.progress,
            message: job.message,
            item: job.item,
            error: job.error
        }
    })
}

export async function getStudioChapterJobs(req: any, res: any) {
    const isAdmin = req.auth?.role === "admin"
    const mangaId = typeof req.query.mangaId === "string" ? req.query.mangaId : ""
    const limit = Math.min(Number(req.query.limit) || 10, 20)
    const filter: any = isAdmin ? {} : { ownerId: new mongoose.Types.ObjectId(req.auth.id) }

    if (mangaId) {
        const manga = await resolveStudioManga(mangaId, req.auth)
        if (!manga) {
            return res.status(404).json({ message: "Manga not found" })
        }
        filter.mangaId = manga._id
    }

    const jobs = await ChapterJob.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean()

    res.json({
        items: jobs.map((job) => ({
            id: String(job._id),
            status: job.status,
            progress: job.progress,
            message: job.message,
            item: job.item,
            error: job.error,
            createdAt: job.createdAt
        }))
    })
}

export async function getStudioDashboard(req: any, res: any) {
    const isAdmin = req.auth?.role === "admin"
    const creatorFilter = isAdmin ? {} : { creatorId: new mongoose.Types.ObjectId(req.auth.id) }
    const [totalManga, totalChapters, totalViewsAgg, totalFollowersAgg, recentManga] = await Promise.all([
        Manga.countDocuments(creatorFilter),
        Chapter.aggregate([
            { $lookup: { from: "mangas", localField: "mangaId", foreignField: "_id", as: "manga" } },
            { $unwind: "$manga" },
            { $match: Object.keys(creatorFilter).length ? { "manga.creatorId": new mongoose.Types.ObjectId(req.auth.id) } : {} },
            { $count: "total" }
        ]),
        Manga.aggregate([{ $match: creatorFilter }, { $group: { _id: null, totalViews: { $sum: "$views" } } }]),
        Manga.aggregate([{ $match: creatorFilter }, { $group: { _id: null, totalFollowers: { $sum: "$followers" } } }]),
        Manga.find(creatorFilter)
            .sort({ updatedAt: -1 })
            .limit(5)
            .select("title slug cover status views")
            .lean()
    ])

    const mangaIds = recentManga.map((manga) => manga._id)
    const chapterCounts = await Chapter.aggregate([
        { $match: { mangaId: { $in: mangaIds } } },
        { $group: { _id: "$mangaId", count: { $sum: 1 } } }
    ])

    const chapterCountMap = new Map(chapterCounts.map((item) => [String(item._id), item.count]))

    res.json({
        stats: {
            totalManga,
            totalChapters: totalChapters[0]?.total || 0,
            totalViews: totalViewsAgg[0]?.totalViews || 0,
            totalFollowers: totalFollowersAgg[0]?.totalFollowers || 0
        },
        recentManga: recentManga.map((manga) => ({
            ...manga,
            chapterCount: chapterCountMap.get(String(manga._id)) || 0
        }))
    })
}

export async function getStudioMangas(req: any, res: any) {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : ""
    const isAdmin = req.auth?.role === "admin"
    const baseFilter: any = isAdmin ? {} : { creatorId: new mongoose.Types.ObjectId(req.auth.id) }
    const filter = q ? {
        ...baseFilter,
        $or: [
            { title: { $regex: q, $options: "i" } },
            { author: { $regex: q, $options: "i" } },
            { slug: { $regex: q, $options: "i" } }
        ]
    } : baseFilter

    const mangas = await Manga.find(filter)
        .sort({ updatedAt: -1 })
        .select("title slug cover status views likes followers author description genres")
        .lean()

    const mangaIds = mangas.map((manga) => manga._id)
    const chapterCounts = await Chapter.aggregate([
        { $match: { mangaId: { $in: mangaIds } } },
        { $group: { _id: "$mangaId", count: { $sum: 1 } } }
    ])

    const chapterCountMap = new Map(chapterCounts.map((item) => [String(item._id), item.count]))

    res.json({
        items: mangas.map((manga) => ({
            ...manga,
            chapterCount: chapterCountMap.get(String(manga._id)) || 0
        }))
    })
}

export async function getAdminDashboard(req: any, res: any) {
    const [totalUsers, totalManga, totalChapters, totalViewsAgg, totalReviews] = await Promise.all([
        User.countDocuments(),
        Manga.countDocuments(),
        Chapter.countDocuments(),
        Manga.aggregate([{ $group: { _id: null, totalViews: { $sum: "$views" } } }]),
        Promise.resolve(0)
    ])

    const topManga = await Manga.find()
        .sort({ views: -1 })
        .limit(5)
        .select("title views")
        .lean()

    res.json({
        stats: {
            totalUsers,
            totalManga,
            totalChapters,
            totalReviews,
            totalViews: totalViewsAgg[0]?.totalViews || 0
        },
        topManga
    })
}

export async function getAdminMangas(req: any, res: any) {
    return getStudioMangas(req, res)
}

export async function getAdminChapters(req: any, res: any) {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : ""
    const mangaParam = typeof req.query.manga === "string" ? req.query.manga.trim() : ""
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25))
    const skip = (page - 1) * limit

    const filter: Record<string, unknown> = {}

    if (mangaParam) {
        const mangaDoc = await Manga.findOne({
            $or: [
                { slug: mangaParam },
                ...(isObjectId(mangaParam) ? [{ _id: mangaParam }] : [])
            ]
        })
            .select("_id")
            .lean()

        if (!mangaDoc) {
            return res.json({ page, limit, total: 0, items: [] })
        }

        filter.mangaId = mangaDoc._id
    }

    if (q) {
        const num = Number(q)
        const or: Record<string, unknown>[] = [
            { title: { $regex: escapeRegex(q), $options: "i" } }
        ]

        if (Number.isFinite(num)) {
            or.push({ number: num })
        }

        filter.$or = or
    }

    const matchStages = Object.keys(filter).length ? [{ $match: filter }] : []

    const mangaColl = Manga.collection.collectionName

    const sortAndPagePipeline = [
        ...matchStages,
        { $lookup: { from: mangaColl, localField: "mangaId", foreignField: "_id", as: "_manga" } },
        {
            $addFields: {
                _sortTitle: {
                    $cond: {
                        if: { $eq: [{ $size: { $ifNull: ["$_manga", []] } }, 0] },
                        then: "\uffff",
                        else: {
                            $toLower: {
                                $ifNull: [{ $arrayElemAt: ["$_manga.title", 0] }, ""]
                            }
                        }
                    }
                },
                _sortNum: {
                    $let: {
                        vars: {
                            titleMatch: {
                                $regexFind: {
                                    input: { $toString: { $ifNull: ["$title", ""] } },
                                    regex: "[0-9]+(?:\\.[0-9]+)?"
                                }
                            }
                        },
                        in: {
                            $let: {
                                vars: {
                                    t: {
                                        $convert: {
                                            input: {
                                                $cond: {
                                                    if: { $ne: ["$$titleMatch", null] },
                                                    then: "$$titleMatch.match",
                                                    else: ""
                                                }
                                            },
                                            to: "double",
                                            onError: null,
                                            onNull: null
                                        }
                                    },
                                    n: {
                                        $convert: {
                                            input: "$number",
                                            to: "double",
                                            onError: null,
                                            onNull: null
                                        }
                                    }
                                },
                                in: {
                                    $cond: {
                                        if: { $and: [{ $ne: ["$$t", null] }, { $gt: ["$$t", 0] }] },
                                        then: "$$t",
                                        else: { $ifNull: ["$$n", 0] }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        { $sort: { _sortTitle: 1, _sortNum: 1, _id: 1 } },
        { $skip: skip },
        { $limit: limit }
    ]

    const [countAgg, chapters] = await Promise.all([
        Chapter.aggregate([...matchStages, { $count: "total" }]),
        Chapter.aggregate(sortAndPagePipeline as PipelineStage[])
    ])

    const total = countAgg[0]?.total ?? 0

    const chapterIds = chapters.map((chapter) => chapter._id)
    const pageCounts =
        chapterIds.length === 0
            ? []
            : await Page.aggregate([
                { $match: { chapterId: { $in: chapterIds } } },
                { $group: { _id: "$chapterId", count: { $sum: 1 } } }
            ])

    const pageCountMap = new Map(pageCounts.map((entry) => [String(entry._id), entry.count]))

    res.json({
        page,
        limit,
        total,
        items: chapters.map((chapter) => {
            const m = Array.isArray(chapter._manga) ? chapter._manga[0] : null

            return {
                id: String(chapter._id),
                number: chapter.number,
                title: chapter.title,
                pageCount: pageCountMap.get(String(chapter._id)) ?? chapter.pageCount ?? 0,
                date: chapter.createdAt ?? chapter.updatedAt ?? null,
                manga: m
                    ? {
                        id: String(m._id),
                        title: m.title,
                        slug: m.slug,
                        cover: m.cover
                    }
                    : {
                        id: "",
                        title: "(Truyện không còn tồn tại)",
                        slug: "",
                        cover: ""
                    }
            }
        })
    })
}

export async function getAdminUsers(req: any, res: any) {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : ""
    const filter = q ? {
        $or: [
            { name: { $regex: q, $options: "i" } },
            { email: { $regex: q, $options: "i" } },
            { role: { $regex: q, $options: "i" } }
        ]
    } : {}

    const users = await User.find(filter)
        .sort({ createdAt: -1 })
        .select("name email role createdAt isBanned")
        .lean()

    res.json({
        items: users.map((user) => ({
            id: String(user._id),
            name: user.name,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            isBanned: user.isBanned
        }))
    })
}

export async function createAdminUser(req: any, res: any) {
    const { name, email, password, role } = req.body || {}

    try {
        const user = await createUserAccount({
            name,
            email,
            password,
            role
        })

        res.status(201).json({
            item: {
                id: String(user._id),
                name: user.name,
                email: user.email,
                role: user.role,
                createdAt: user.createdAt,
                isBanned: user.isBanned ?? false
            }
        })
    } catch (error: any) {
        return res.status(400).json({
            message: error?.message || "Could not create user"
        })
    }
}

export async function createStudioManga(req: any, res: any) {
    const { title, description, status, cover, genres, author } = req.body || {}

    if (!title) {
        return res.status(400).json({ message: "Title is required" })
    }

    const slug = String(title)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")

    try {
        await ensureUniqueMangaSlug(slug)
    } catch (error: any) {
        return res.status(400).json({ message: error.message || "Manga slug already exists" })
    }

    const manga = await Manga.create({
        title,
        slug,
        description: description || "",
        status: status || "Ongoing",
        cover: cover || "https://placehold.co/300x450?text=Manga",
        genres: Array.isArray(genres) ? genres : [],
        author: author || "Unknown",
        creatorId: new mongoose.Types.ObjectId(req.auth.id),
        lastCrawledAt: new Date()
    })

    res.status(201).json({ item: manga })
}

export async function updateStudioManga(req: any, res: any) {
    const id = req.params.id
    const isAdmin = req.auth?.role === "admin"
    const filter: any = { _id: id }

    if (!isAdmin) {
        filter.creatorId = new mongoose.Types.ObjectId(req.auth.id)
    }

    const manga = await Manga.findOne(filter)
    if (!manga) {
        return res.status(404).json({ message: "Manga not found" })
    }

    const { title, description, status, cover, genres, author } = req.body || {}

    if (title) {
        const nextSlug = String(title)
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")

        try {
            await ensureUniqueMangaSlug(nextSlug, String(manga._id))
        } catch (error: any) {
            return res.status(400).json({ message: error.message || "Manga slug already exists" })
        }

        manga.title = title
        manga.slug = nextSlug
    }
    if (description !== undefined) manga.description = description
    if (status !== undefined) manga.status = status
    if (cover !== undefined) manga.cover = cover
    if (genres !== undefined) manga.genres = Array.isArray(genres) ? genres : []
    if (author !== undefined) manga.author = author

    manga.lastCrawledAt = new Date()
    await manga.save()

    res.json({ item: manga })
}

export async function deleteStudioManga(req: any, res: any) {
    const id = req.params.id
    const isAdmin = req.auth?.role === "admin"
    const filter: any = { _id: id }

    if (!isAdmin) {
        filter.creatorId = new mongoose.Types.ObjectId(req.auth.id)
    }

    const manga = await Manga.findOneAndDelete(filter)

    if (!manga) {
        return res.status(404).json({ message: "Manga not found" })
    }

    const chapters = await Chapter.find({ mangaId: manga._id }).select("_id").lean()
    for (const chapter of chapters) {
        await removeStoredPages(String(chapter._id))
    }

    await Page.deleteMany({ chapterId: { $in: chapters.map((chapter) => chapter._id) } })
    await Chapter.deleteMany({ mangaId: manga._id })

    res.json({ success: true })
}

export async function updateAdminUser(req: any, res: any) {
    const id = req.params.id
    const { role, isBanned } = req.body || {}
    const user = await User.findById(id)

    if (!user) {
        return res.status(404).json({ message: "User not found" })
    }

    if (role) {
        user.role = role
    }

    if (typeof isBanned === "boolean") {
        user.isBanned = isBanned
    }

    await user.save()

    res.json({
        item: {
            id: String(user._id),
            name: user.name,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            isBanned: user.isBanned
        }
    })
}

async function resolveStudioManga(id: string, auth: any) {
    const isAdmin = auth?.role === "admin"
    const filter: any = {
        $or: [
            ...(isObjectId(id) ? [{ _id: id }] : []),
            { slug: id }
        ]
    }

    if (!isAdmin) {
        filter.creatorId = new mongoose.Types.ObjectId(auth.id)
    }

    return Manga.findOne(filter)
}

export async function getStudioChapters(req: any, res: any) {
    const manga = await resolveStudioManga(req.params.id, req.auth)

    if (!manga) {
        return res.status(404).json({ message: "Manga not found" })
    }

    const chapters = await Chapter.find({ mangaId: manga._id })
        .sort({ number: 1, _id: 1 })
        .lean()

    const chapterIds = chapters.map((chapter) => chapter._id)
    const pageCounts = await Page.aggregate([
        { $match: { chapterId: { $in: chapterIds } } },
        { $group: { _id: "$chapterId", count: { $sum: 1 } } }
    ])

    const pageCountMap = new Map(pageCounts.map((item) => [String(item._id), item.count]))

    res.json({
        manga: {
            id: String(manga._id),
            title: manga.title,
            slug: manga.slug
        },
        items: chapters.map((chapter) => serializeChapterRow(chapter, pageCountMap.get(String(chapter._id))))
    })
}

export async function createStudioChapter(req: any, res: any) {
    const manga = await resolveStudioManga(req.params.id, req.auth)

    if (!manga) {
        return res.status(404).json({ message: "Manga not found" })
    }

    const { title, number, pages, zipFile, zipFileBuffer } = getChapterPayload(req)

    if (!number) {
        return res.status(400).json({ message: "Chapter number is required" })
    }

    try {
        await ensureUniqueChapterNumber(manga._id, Number(number))
    } catch (error: any) {
        return res.status(400).json({ message: error.message || "Chapter number already exists" })
    }

    if (!Array.isArray(pages) && !(typeof zipFile === "string" && zipFile.startsWith("data:application/")) && !Buffer.isBuffer(zipFileBuffer)) {
        return res.status(400).json({ message: "Chapter pages or ZIP file is required" })
    }

    const chapter = await Chapter.create({
        mangaId: manga._id,
        title: title || `Chapter ${number}`,
        number: Number(number),
        pageCount: Array.isArray(pages) ? pages.length : 0,
        lastCrawledAt: new Date()
    })

    if ((typeof zipFile === "string" && zipFile.startsWith("data:application/")) || Buffer.isBuffer(zipFileBuffer)) {
        const job = await createChapterJob(req.auth.id, String(manga._id), String(chapter._id))
        void (async () => {
            try {
                await updateChapterJob(String(job._id), { status: "processing", progress: 5, message: "Preparing chapter" })
                const persistedPages = await persistChapterPagesFromZip(manga, chapter, zipFileBuffer || zipFile, (progress, message) => {
                    void updateChapterJob(String(job._id), { status: "processing", progress, message })
                })
                chapter.pageCount = persistedPages.length
                chapter.lastCrawledAt = new Date()
                await chapter.save()
                await Page.insertMany(persistedPages)
                await updateChapterJob(String(job._id), {
                    status: "completed",
                    progress: 100,
                    message: "ZIP import completed",
                    item: serializeChapterRow(chapter, persistedPages.length)
                })
            } catch (error: any) {
                await Page.deleteMany({ chapterId: chapter._id })
                await Chapter.findByIdAndDelete(chapter._id)
                await updateChapterJob(String(job._id), {
                    status: "failed",
                    progress: 100,
                    message: "ZIP import failed",
                    error: error?.message || "ZIP import failed"
                })
            }
        })()
        return res.status(202).json({ jobId: String(job._id), item: serializeChapterRow(chapter, 0) })
    } else if (Array.isArray(pages) && pages.length > 0) {
        const persistedPages = await persistChapterPages(manga, chapter, pages)
        chapter.pageCount = persistedPages.length
        chapter.lastCrawledAt = new Date()
        await chapter.save()
        await Page.insertMany(persistedPages)
        return res.status(201).json({ item: serializeChapterRow(chapter, persistedPages.length) })
    }

    res.status(201).json({ item: serializeChapterRow(chapter, 0) })
}

export async function updateStudioChapter(req: any, res: any) {
    const manga = await resolveStudioManga(req.params.id, req.auth)

    if (!manga) {
        return res.status(404).json({ message: "Manga not found" })
    }

    const chapter = await Chapter.findOne({ _id: req.params.chapterId, mangaId: manga._id })

    if (!chapter) {
        return res.status(404).json({ message: "Chapter not found" })
    }

    const { title, number, pages, zipFile, zipFileBuffer } = getChapterPayload(req)

    if (number !== undefined) {
        try {
            await ensureUniqueChapterNumber(manga._id, Number(number), String(chapter._id))
        } catch (error: any) {
            return res.status(400).json({ message: error.message || "Chapter number already exists" })
        }
    }

    if (title !== undefined) chapter.title = title
    if (number !== undefined) chapter.number = Number(number)

    if (Array.isArray(pages)) {
        chapter.pageCount = pages.length
    }

    await chapter.save()

    if ((typeof zipFile === "string" && zipFile.startsWith("data:application/")) || Buffer.isBuffer(zipFileBuffer)) {
        const job = await createChapterJob(req.auth.id, String(manga._id), String(chapter._id))
        void (async () => {
            try {
                await updateChapterJob(String(job._id), { status: "processing", progress: 5, message: "Preparing chapter update" })
                const { persistedPages, tempRoot, stagedDir, chapterDir } = await stageChapterPagesFromZip(manga, chapter, zipFileBuffer || zipFile, (progress, message) => {
                    void updateChapterJob(String(job._id), { status: "processing", progress, message })
                })
                await removeStoredPages(String(chapter._id))
                await Page.deleteMany({ chapterId: chapter._id })
                await fs.emptyDir(chapterDir)
                for (const page of persistedPages) {
                    const filename = path.basename(page.localPath)
                    await fs.move(path.join(stagedDir, filename), path.join(chapterDir, filename), { overwrite: true })
                }
                await fs.remove(tempRoot)
                chapter.pageCount = persistedPages.length
                chapter.lastCrawledAt = new Date()
                await chapter.save()
                await Page.insertMany(persistedPages)
                await updateChapterJob(String(job._id), {
                    status: "completed",
                    progress: 100,
                    message: "ZIP update completed",
                    item: serializeChapterRow(chapter, persistedPages.length)
                })
            } catch (error: any) {
                await updateChapterJob(String(job._id), {
                    status: "failed",
                    progress: 100,
                    message: "ZIP update failed",
                    error: error?.message || "ZIP update failed"
                })
            }
        })()
        return res.status(202).json({ jobId: String(job._id), item: serializeChapterRow(chapter, chapter.pageCount ?? undefined) })
    } else if (Array.isArray(pages)) {
        await removeStoredPages(String(chapter._id))
        await Page.deleteMany({ chapterId: chapter._id })
        if (pages.length > 0) {
            const persistedPages = await persistChapterPages(manga, chapter, pages)
            chapter.pageCount = persistedPages.length
            chapter.lastCrawledAt = new Date()
            await chapter.save()
            await Page.insertMany(persistedPages)
            return res.json({ item: serializeChapterRow(chapter, persistedPages.length) })
        }
    }

    res.json({ item: serializeChapterRow(chapter, 0) })
}

export async function deleteStudioChapter(req: any, res: any) {
    const manga = await resolveStudioManga(req.params.id, req.auth)

    if (!manga) {
        return res.status(404).json({ message: "Manga not found" })
    }

    const chapter = await Chapter.findOneAndDelete({ _id: req.params.chapterId, mangaId: manga._id })

    if (!chapter) {
        return res.status(404).json({ message: "Chapter not found" })
    }

    await removeStoredPages(String(chapter._id))
    await Page.deleteMany({ chapterId: chapter._id })

    res.json({ success: true })
}
