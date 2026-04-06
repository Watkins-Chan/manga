import type { Types } from "mongoose"
import { Chapter, mongoOp } from "@manga/db"

function pickChapterSetPayload(data: Record<string, unknown>) {
    const { url, sourceUpdatedLabel, ...rest } = data
    const lastCrawledAt = new Date()
    const $set: Record<string, unknown> = { ...rest, lastCrawledAt }

    if (typeof sourceUpdatedLabel === "string" && sourceUpdatedLabel.trim()) {
        $set.sourceUpdatedLabel = sourceUpdatedLabel.trim()
    }

    return { url: url as string, $set }
}

export async function saveChapter(data: Record<string, unknown>) {
    const { url, $set } = pickChapterSetPayload(data)
    if (typeof url !== "string" || !url.trim()) {
        throw new Error("saveChapter: url required")
    }

    return mongoOp("saveChapter", () =>
        Chapter.findOneAndUpdate({ url }, { $set }, { upsert: true, returnDocument: "after" })
    )
}

/** Khi skip crawl nội dung nhưng vẫn cần cập nhật nhãn ngày + lastCrawledAt. */
export async function touchChapterCrawlMeta(
    chapterId: Types.ObjectId,
    meta: { sourceUpdatedLabel?: string | null }
) {
    const lastCrawledAt = new Date()
    const $set: Record<string, unknown> = { lastCrawledAt }
    if (typeof meta.sourceUpdatedLabel === "string" && meta.sourceUpdatedLabel.trim()) {
        $set.sourceUpdatedLabel = meta.sourceUpdatedLabel.trim()
    }

    await mongoOp("crawl.touchChapter", () =>
        Chapter.updateOne({ _id: chapterId }, { $set })
    )
}
