import mongoose from "mongoose"

const ChapterJobSchema = new mongoose.Schema({
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    mangaId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Manga",
        required: true,
        index: true
    },
    chapterId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Chapter",
        required: true,
        index: true
    },
    status: {
        type: String,
        enum: ["queued", "processing", "completed", "failed"],
        default: "queued",
        index: true
    },
    progress: {
        type: Number,
        default: 0
    },
    message: {
        type: String,
        default: "Waiting to process ZIP"
    },
    item: {
        id: String,
        number: Number,
        title: String,
        pages: Number,
        date: String,
        views: Number
    },
    error: String,
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 1000 * 60 * 10),
        index: { expires: 0 }
    }
}, { timestamps: true })

export default mongoose.model("ChapterJob", ChapterJobSchema)
