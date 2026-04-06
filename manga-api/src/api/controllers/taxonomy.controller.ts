import mongoose from "mongoose"
import { Manga, Taxonomy } from "@manga/db"

const VALID_KINDS = ["genre", "tag", "author", "artist", "publisher"] as const

function isValidKind(k: string): k is (typeof VALID_KINDS)[number] {
    return VALID_KINDS.includes(k as (typeof VALID_KINDS)[number])
}

function normalizeName(name: string) {
    return name.trim()
}

function normalizeKey(name: string) {
    return normalizeName(name).toLowerCase()
}

async function usageCountsByKind(kind: string): Promise<Map<string, number>> {
    if (kind === "genre") {
        const rows = await Manga.aggregate([
            { $unwind: { path: "$genres", preserveNullAndEmptyArrays: false } },
            { $group: { _id: "$genres", count: { $sum: 1 } } }
        ])
        return new Map(rows.map((r) => [String(r._id), r.count]))
    }

    if (kind === "tag") {
        const rows = await Manga.aggregate([
            { $match: { tags: { $exists: true, $ne: [] } } },
            { $unwind: "$tags" },
            { $group: { _id: "$tags", count: { $sum: 1 } } }
        ])
        return new Map(rows.map((r) => [String(r._id), r.count]))
    }

    if (kind === "author") {
        const rows = await Manga.aggregate([
            { $match: { author: { $exists: true, $nin: [null, ""] } } },
            { $group: { _id: "$author", count: { $sum: 1 } } }
        ])
        return new Map(rows.map((r) => [String(r._id), r.count]))
    }

    if (kind === "artist") {
        const rows = await Manga.aggregate([
            { $match: { artist: { $exists: true, $nin: [null, ""] } } },
            { $group: { _id: "$artist", count: { $sum: 1 } } }
        ])
        return new Map(rows.map((r) => [String(r._id), r.count]))
    }

    if (kind === "publisher") {
        const rows = await Manga.aggregate([
            { $match: { publisher: { $exists: true, $nin: [null, ""] } } },
            { $group: { _id: "$publisher", count: { $sum: 1 } } }
        ])
        return new Map(rows.map((r) => [String(r._id), r.count]))
    }

    return new Map()
}

async function propagateRename(kind: string, oldName: string, newName: string) {
    if (oldName === newName) {
        return
    }

    if (kind === "genre") {
        await Manga.updateMany(
            { genres: oldName },
            [{ $set: { genres: { $map: { input: "$genres", as: "g", in: { $cond: [{ $eq: ["$$g", oldName] }, newName, "$$g"] } } } } }]
        )
        return
    }

    if (kind === "tag") {
        await Manga.updateMany(
            { tags: oldName },
            [{ $set: { tags: { $map: { input: "$tags", as: "t", in: { $cond: [{ $eq: ["$$t", oldName] }, newName, "$$t"] } } } } }]
        )
        return
    }

    if (kind === "author") {
        await Manga.updateMany({ author: oldName }, { $set: { author: newName } })
        return
    }

    if (kind === "artist") {
        await Manga.updateMany({ artist: oldName }, { $set: { artist: newName } })
        return
    }

    if (kind === "publisher") {
        await Manga.updateMany({ publisher: oldName }, { $set: { publisher: newName } })
    }
}

async function propagateDelete(kind: string, name: string) {
    if (kind === "genre") {
        await Manga.updateMany({ genres: name }, { $pull: { genres: name } })
        return
    }

    if (kind === "tag") {
        await Manga.updateMany({ tags: name }, { $pull: { tags: name } })
        return
    }

    if (kind === "author") {
        await Manga.updateMany({ author: name }, { $set: { author: "Unknown" } })
        return
    }

    if (kind === "artist") {
        await Manga.updateMany({ artist: name }, { $unset: { artist: "" } })
        return
    }

    if (kind === "publisher") {
        await Manga.updateMany({ publisher: name }, { $unset: { publisher: "" } })
    }
}

function serializeItem(row: any, usage: Map<string, number>) {
    return {
        id: String(row._id),
        name: row.name,
        usageCount: usage.get(row.name) ?? 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
    }
}

function serializeImplicitItem(name: string, usage: Map<string, number>) {
    return {
        id: null as null,
        name,
        usageCount: usage.get(name) ?? 0,
        implicit: true as const
    }
}

type TaxonomyListRow =
    | ReturnType<typeof serializeItem>
    | ReturnType<typeof serializeImplicitItem>

export async function listTaxonomies(req: any, res: any) {
    const kind = typeof req.query.type === "string" ? req.query.type.trim() : ""

    if (!isValidKind(kind)) {
        return res.status(400).json({ message: "Invalid or missing type query (genre|tag|author|artist|publisher)" })
    }

    const [rows, usage] = await Promise.all([Taxonomy.find({ kind }).sort({ name: 1 }).lean(), usageCountsByKind(kind)])

    const catalogNames = new Set(rows.map((r) => r.name))
    const items: TaxonomyListRow[] = rows.map((row) => serializeItem(row, usage))

    for (const [name] of usage) {
        if (!catalogNames.has(name)) {
            items.push(serializeImplicitItem(name, usage))
        }
    }

    items.sort((a, b) => String(a.name).localeCompare(String(b.name), "vi", { sensitivity: "base" }))

    res.json({ items })
}

export async function createTaxonomy(req: any, res: any) {
    const { kind, name } = req.body || {}

    if (!isValidKind(kind)) {
        return res.status(400).json({ message: "Invalid kind" })
    }

    const clean = normalizeName(typeof name === "string" ? name : "")

    if (!clean) {
        return res.status(400).json({ message: "Name is required" })
    }

    try {
        const doc = await Taxonomy.create({
            kind,
            name: clean
        })

        const usage = await usageCountsByKind(kind)

        res.status(201).json({ item: serializeItem(doc.toObject(), usage) })
    } catch (error: any) {
        if (error?.code === 11000) {
            return res.status(400).json({ message: "This name already exists for this category" })
        }

        throw error
    }
}

export async function updateTaxonomy(req: any, res: any) {
    const id = req.params.id

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid id" })
    }

    const { name } = req.body || {}
    const clean = normalizeName(typeof name === "string" ? name : "")

    if (!clean) {
        return res.status(400).json({ message: "Name is required" })
    }

    const doc = await Taxonomy.findById(id)

    if (!doc) {
        return res.status(404).json({ message: "Not found" })
    }

    const oldName = doc.name
    const kind = doc.kind

    if (normalizeKey(clean) === doc.nameNormalized && clean === oldName) {
        const usage = await usageCountsByKind(kind)
        return res.json({ item: serializeItem(doc.toObject(), usage) })
    }

    doc.name = clean

    try {
        await doc.save()
    } catch (error: any) {
        if (error?.code === 11000) {
            return res.status(400).json({ message: "This name already exists for this category" })
        }

        throw error
    }

    await propagateRename(kind, oldName, clean)

    const usage = await usageCountsByKind(kind)

    res.json({ item: serializeItem(doc.toObject(), usage) })
}

export async function deleteTaxonomy(req: any, res: any) {
    const id = req.params.id

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid id" })
    }

    const doc = await Taxonomy.findByIdAndDelete(id)

    if (!doc) {
        return res.status(404).json({ message: "Not found" })
    }

    await propagateDelete(doc.kind, doc.name)

    res.json({ success: true })
}

/** Đổi tên theo giá trị (có hoặc không có bản ghi Taxonomy — ví dụ thể loại chỉ đang nằm trên manga). */
export async function renameTaxonomyValue(req: any, res: any) {
    const { kind, oldName, newName } = req.body || {}

    if (!isValidKind(kind)) {
        return res.status(400).json({ message: "Invalid kind" })
    }

    const oldN = normalizeName(typeof oldName === "string" ? oldName : "")
    const newN = normalizeName(typeof newName === "string" ? newName : "")

    if (!oldN || !newN) {
        return res.status(400).json({ message: "oldName and newName are required" })
    }

    const doc = await Taxonomy.findOne({ kind, name: oldN })

    if (doc) {
        if (normalizeKey(newN) === doc.nameNormalized && newN === doc.name) {
            const usage = await usageCountsByKind(kind)
            return res.json({ item: serializeItem(doc.toObject(), usage) })
        }

        const prev = doc.name
        doc.name = newN

        try {
            await doc.save()
        } catch (error: any) {
            if (error?.code === 11000) {
                return res.status(400).json({ message: "This name already exists for this category" })
            }

            throw error
        }

        await propagateRename(kind, prev, newN)
        const usage = await usageCountsByKind(kind)
        return res.json({ item: serializeItem(doc.toObject(), usage) })
    }

    if (oldN === newN) {
        const usage = await usageCountsByKind(kind)
        const stillImplicit = !(await Taxonomy.exists({ kind, name: oldN }))
        return res.json({
            item: {
                id: null,
                name: oldN,
                usageCount: usage.get(oldN) ?? 0,
                implicit: stillImplicit
            }
        })
    }

    await propagateRename(kind, oldN, newN)
    const usage = await usageCountsByKind(kind)
    const catalog = await Taxonomy.findOne({ kind, name: newN }).lean()
    if (catalog) {
        return res.json({ item: serializeItem(catalog, usage) })
    }

    return res.json({
        item: {
            id: null,
            name: newN,
            usageCount: usage.get(newN) ?? 0,
            implicit: true
        }
    })
}

/** Xóa theo tên: gỡ khỏi manga; nếu có bản ghi catalog thì xóa luôn. */
export async function deleteTaxonomyByValue(req: any, res: any) {
    const { kind, name } = req.body || {}

    if (!isValidKind(kind)) {
        return res.status(400).json({ message: "Invalid kind" })
    }

    const clean = normalizeName(typeof name === "string" ? name : "")

    if (!clean) {
        return res.status(400).json({ message: "Name is required" })
    }

    await Taxonomy.findOneAndDelete({ kind, name: clean })
    await propagateDelete(kind, clean)

    res.json({ success: true })
}
