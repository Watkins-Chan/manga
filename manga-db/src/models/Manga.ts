import mongoose from "mongoose"

const MangaSchema = new mongoose.Schema({

    creatorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        index: true
    },

    title: String,

    slug: {
        type: String,
        index: true,
        unique: true
    },

    cover: String,

    description: String,

    genres: [String],

    tags: [String],

    author: String,

    artist: String,

    publisher: String,

    status: String,

    views: {
        type: Number,
        default: 0
    },

    likes: {
        type: Number,
        default: 0
    },

    followers: {
        type: Number,
        default: 0
    },

    /** Lần crawl manga gần nhất (hệ thống). */
    lastCrawledAt: Date

}, { timestamps: true })

export default mongoose.model("Manga", MangaSchema)