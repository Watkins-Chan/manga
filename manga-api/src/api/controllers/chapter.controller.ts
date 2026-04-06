import { getChapter } from "../services/manga.service.js"
import mongoose from "mongoose"
import { signUploadPath } from "../../lib/uploadUrlSign.js"

function parseTtlSeconds() {
    const n = parseInt(process.env.URL_SIGN_TTL_SECONDS || "3600", 10)
    return Number.isFinite(n) && n >= 60 ? n : 3600
}

function normalizeUploadPath(pathOnly: string): string {
    const p = pathOnly.trim()
    if (p.startsWith("/uploads/")) {
        return p
    }
    if (p.startsWith("uploads/")) {
        return `/${p}`
    }
    return p
}

function toSignedPageUrl(raw: string | undefined | null): string {
    if (raw == null || raw === "") {
        return ""
    }

    const s = String(raw).trim()

    if (/^https?:\/\//i.test(s)) {
        return s
    }

    const pathOnly = normalizeUploadPath(s.split("?")[0])
    if (!pathOnly.startsWith("/uploads/")) {
        return s
    }

    return signUploadPath(pathOnly, parseTtlSeconds())
}

export async function readChapter(req: any, res: any) {
    const chapterId = req.params.id

    if (!mongoose.isValidObjectId(chapterId)) {
        return res.status(400).json({
            message: "Invalid chapter id"
        })
    }

    const data = await getChapter(chapterId)

    if (!data) {
        return res.status(404).json({
            message: "Chapter not found"
        })
    }

    res.json({
        title: data.chapter.title,
        pages: data.pages.map((p) => toSignedPageUrl(p.imageUrl || p.localPath)),
        sourceUpdatedLabel: data.chapter.sourceUpdatedLabel ?? null,
        lastCrawledAt: data.chapter.lastCrawledAt ?? null,
        chapterUpdatedAt: data.chapter.updatedAt ?? null
    })
}