import mongoose from "mongoose"

const ChapterSchema = new mongoose.Schema(
    {
        mangaId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Manga",
            index: true
        },

        title: String,

        number: Number,

        /** Crawl: URL duy nhất từ nguồn. Studio có thể không có — index sparse. */
        url: { type: String, sparse: true },

        pageCount: Number,

        /** Chuỗi ngày cập nhật trên web (vd: "2 ngày trước", "8 tháng trước"). */
        sourceUpdatedLabel: String,

        /** Lần crawl chapter gần nhất (hệ thống). */
        lastCrawledAt: Date
    },
    { timestamps: true }
)

ChapterSchema.index({ mangaId: 1, number: 1 }, { unique: true })
ChapterSchema.index({ url: 1 }, { unique: true, sparse: true })

export default mongoose.model("Chapter", ChapterSchema)
