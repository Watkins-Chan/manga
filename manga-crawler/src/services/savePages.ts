import mongoose from "mongoose"
import { Page, mongoOp } from "@manga/db"

export async function savePages(
    chapterId: mongoose.Types.ObjectId,
    pages: string[],
    localPaths: string[]
) {
    const lastCrawledAt = new Date()

    await mongoOp("savePages", () =>
        Page.bulkWrite(
            pages.map((img, i) => ({
                updateOne: {
                    filter: {
                        chapterId,
                        pageIndex: i
                    },
                    update: {
                        $set: {
                            imageUrl: img,
                            localPath: localPaths[i],
                            lastCrawledAt
                        },
                        $setOnInsert: {
                            chapterId,
                            pageIndex: i
                        }
                    },
                    upsert: true
                }
            })),
            { ordered: false }
        )
    )
}

/** Đã crawl chapter nhưng không ghi lại ảnh/URL — vẫn đánh dấu page được xác nhận lúc crawl. */
export async function touchChapterPagesLastCrawled(chapterId: mongoose.Types.ObjectId) {
    const lastCrawledAt = new Date()
    await mongoOp("crawl.touchPages", () =>
        Page.updateMany({ chapterId }, { $set: { lastCrawledAt } })
    )
}
