import { env } from "../config/env.js";
import { crawlListPage } from "../crawler/mollymax.js";
import type { MangaListItem } from "../crawler/types.js";

export async function crawlAllListPages(startUrl = env.startListUrl) {
    let currentUrl: string | null = startUrl;
    let pageCount = 0;
    const all: MangaListItem[] = [];

    while (currentUrl && pageCount < env.maxPages) {
        pageCount += 1;
        console.log(`Crawling list page ${pageCount}: ${currentUrl}`);

        const result = await crawlListPage(currentUrl);

        console.log(`Found mangas: ${result.items.length}`);
        all.push(...result.items);

        if (!result.hasNext || !result.nextUrl) {
            console.log("Reached last page");
            break;
        }

        currentUrl = result.nextUrl;
    }

    const unique = new Map<string, MangaListItem>();
    for (const item of all) {
        if (!unique.has(item.url)) unique.set(item.url, item);
    }

    return {
        totalPagesCrawled: pageCount,
        totalMangasFound: all.length,
        totalUniqueMangas: unique.size,
        items: Array.from(unique.values())
    };
}