import express from "express"
import { getMangas, getManga, getTrending, getTopRated, getLatestUpdates, getRelated, getAutocomplete } from "../controllers/manga.controller.js"

const router = express.Router()

router.get("/mangas", getMangas)
router.get("/mangas-autocomplete", getAutocomplete)
router.get("/mangas-trending", getTrending)
router.get("/mangas-top-rate", getTopRated)
router.get("/latest-updates", getLatestUpdates)
router.get("/mangas/:slug/related", getRelated)

router.get("/mangas/:slug", getManga)

export default router