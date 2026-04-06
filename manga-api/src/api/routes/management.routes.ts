import express from "express"
import {
    createTaxonomy,
    deleteTaxonomy,
    deleteTaxonomyByValue,
    listTaxonomies,
    renameTaxonomyValue,
    updateTaxonomy
} from "../controllers/taxonomy.controller.js"
import { getAdminPresence } from "../controllers/presence.controller.js"
import {
    getAdminDashboard,
    getAdminChapters,
    getAdminMangas,
    getAdminUsers,
    createAdminUser,
    getStudioChapterJob,
    getStudioChapterJobs,
    getStudioChapters,
    updateAdminUser,
    createStudioManga,
    createStudioChapter,
    deleteStudioManga,
    deleteStudioChapter,
    getStudioDashboard,
    getStudioMangas,
    updateStudioChapter,
    updateStudioManga
} from "../controllers/management.controller.js"
import { requireAuth, requireRole } from "../middleware/auth.middleware.js"

const router = express.Router()
const multipartZipBody = express.raw({
    type: (req) => (req.headers["content-type"] || "").startsWith("multipart/form-data"),
    limit: "25mb"
})

router.get("/studio/dashboard", requireAuth, requireRole(["creator", "admin"]), getStudioDashboard)
router.get("/studio/mangas", requireAuth, requireRole(["creator", "admin"]), getStudioMangas)
router.post("/studio/mangas", requireAuth, requireRole(["creator", "admin"]), createStudioManga)
router.put("/studio/mangas/:id", requireAuth, requireRole(["creator", "admin"]), updateStudioManga)
router.delete("/studio/mangas/:id", requireAuth, requireRole(["creator", "admin"]), deleteStudioManga)
router.get("/studio/mangas/:id/chapters", requireAuth, requireRole(["creator", "admin"]), getStudioChapters)
router.get("/studio/chapter-jobs", requireAuth, requireRole(["creator", "admin"]), getStudioChapterJobs)
router.get("/studio/chapter-jobs/:jobId", requireAuth, requireRole(["creator", "admin"]), getStudioChapterJob)
router.post("/studio/mangas/:id/chapters", requireAuth, requireRole(["creator", "admin"]), multipartZipBody, createStudioChapter)
router.put("/studio/mangas/:id/chapters/:chapterId", requireAuth, requireRole(["creator", "admin"]), multipartZipBody, updateStudioChapter)
router.delete("/studio/mangas/:id/chapters/:chapterId", requireAuth, requireRole(["creator", "admin"]), deleteStudioChapter)

router.get("/admin/dashboard", requireAuth, requireRole(["admin"]), getAdminDashboard)
router.get("/admin/presence", requireAuth, requireRole(["admin"]), getAdminPresence)
router.get("/admin/mangas", requireAuth, requireRole(["admin"]), getAdminMangas)
router.get("/admin/chapters", requireAuth, requireRole(["admin"]), getAdminChapters)
router.get("/admin/users", requireAuth, requireRole(["admin"]), getAdminUsers)
router.post("/admin/users", requireAuth, requireRole(["admin"]), createAdminUser)
router.patch("/admin/users/:id", requireAuth, requireRole(["admin"]), updateAdminUser)

router.patch("/admin/taxonomies/rename-value", requireAuth, requireRole(["admin"]), renameTaxonomyValue)
router.post("/admin/taxonomies/delete-by-value", requireAuth, requireRole(["admin"]), deleteTaxonomyByValue)
router.get("/admin/taxonomies", requireAuth, requireRole(["admin"]), listTaxonomies)
router.post("/admin/taxonomies", requireAuth, requireRole(["admin"]), createTaxonomy)
router.patch("/admin/taxonomies/:id", requireAuth, requireRole(["admin"]), updateTaxonomy)
router.delete("/admin/taxonomies/:id", requireAuth, requireRole(["admin"]), deleteTaxonomy)

export default router
