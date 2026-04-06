import mongoose from "mongoose"

const PageSchema = new mongoose.Schema(
    {
        chapterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Chapter",
            index: true
        },

        pageIndex: Number,

        imageUrl: String,

        localPath: String,

        /** Lần crawl/ghi page gần nhất (hệ thống). */
        lastCrawledAt: Date
    },
    { timestamps: true }
)

PageSchema.index({ chapterId: 1, pageIndex: 1 }, { unique: true })

export default mongoose.model("Page", PageSchema)
