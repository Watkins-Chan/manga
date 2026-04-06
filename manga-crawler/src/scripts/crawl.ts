import "dotenv/config";

import { connectMongo } from "@manga/db";
import { env } from "../config/env.js";
import { crawlMangaDetail } from "../crawler/mollymax.js";
import { crawlAllListPages } from "../services/crawlListAuto.js";
import { crawlFullSite } from "../services/crawlSiteFull.js";

async function main() {
    await connectMongo()
    const targetUrl = process.argv[2] || env.targetMangaUrl

    if (targetUrl) {
        const manga = await crawlMangaDetail(targetUrl)
        await crawlFullSite([
            {
                title: manga.title,
                url: targetUrl,
                cover: manga.cover,
                views: manga.views,
                likes: manga.likes
            }
        ])
        return
    }

    const mangas = await crawlAllListPages()
    await crawlFullSite(mangas.items)
}
main()