import mongoose from "mongoose"

const KINDS = ["genre", "tag", "author", "artist", "publisher"] as const

export type TaxonomyKind = (typeof KINDS)[number]

const TaxonomySchema = new mongoose.Schema(
    {
        kind: {
            type: String,
            required: true,
            enum: KINDS,
            index: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        nameNormalized: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        }
    },
    { timestamps: true }
)

TaxonomySchema.index({ kind: 1, nameNormalized: 1 }, { unique: true })

TaxonomySchema.pre("validate", function () {
    this.nameNormalized = String(this.name || "")
        .trim()
        .toLowerCase()
})

export default mongoose.model("Taxonomy", TaxonomySchema)
