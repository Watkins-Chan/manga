import pLimit from "p-limit";
import fs from "fs-extra";
import { env } from "../config/env.js";
import { crawlChapterDetail, crawlMangaDetail } from "../crawler/mollymax.js";
import type { FullMangaResult, MangaListItem } from "../crawler/types.js";
import { readJsonIfExists, removeOutputFile, saveJson } from "../utils/file.js";

import { downloadImage } from "../utils/downloadImage.js";
import { saveManga } from "./saveManga.js";
import { saveChapter, touchChapterCrawlMeta } from "./saveChapter.js";
import { savePages, touchChapterPagesLastCrawled } from "./savePages.js";
import { Chapter, Page, mongoOp } from "@manga/db";

type CrawlStore = {
    crawledMangaUrls: string[];
    results: FullMangaResult[];
};

type RuntimeMetrics = {
    mangasCompleted: number;
    chaptersSkipped: number;
    chaptersCrawled: number;
    pagesReused: number;
    pagesDownloaded: number;
    /** Chỉ lưu URL nguồn (mặc định không tải file; bật tải bằng CRAWL_DOWNLOAD_IMAGES=1). */
    pagesRemoteOnly: number;
};

type CrawlMetrics = RuntimeMetrics & {
    totalElapsedMs: number;
    averagePagesPerSecond: number;
};

const STORE_FILE = "crawl-results.json";

type MangaCheckpoint = {
    mangaUrl: string;
    mangaTitle: string;
    slug: string;
    totalChapters: number;
    completedChapters: number;
    updatedAt: string;
    chapters: Array<{
        url: string;
        title: string;
        status: "completed" | "skipped";
        pageCount: number;
    }>;
};

function sanitizeFileName(value: string) {
    return value.replace(/[^a-zA-Z0-9-_]/g, "-");
}

function getCheckpointFileName(slug: string) {
    return `checkpoint-${sanitizeFileName(slug)}.json`;
}

async function saveMangaCheckpoint(checkpoint: MangaCheckpoint) {
    await saveJson(getCheckpointFileName(checkpoint.slug), checkpoint);
}

function nowMs() {
    return Date.now();
}

function formatDuration(startMs: number) {
    return `${Date.now() - startMs}ms`;
}

/** Ưu tiên nhãn từ danh sách chương, fallback trang chi tiết chương. */
function mergeSourceUpdatedLabel(list?: string, detail?: string): string | undefined {
    const fromList = list?.trim()
    if (fromList) {
        return fromList
    }
    const fromDetail = detail?.trim()
    return fromDetail || undefined
}

function getImageConcurrencyForChapter(pageCount: number) {
    if (pageCount >= env.longChapterPageThreshold) {
        return Math.min(env.imageConcurrency, env.longChapterImageConcurrency);
    }

    return env.imageConcurrency;
}

export async function crawlFullSite(mangaItems: MangaListItem[]) {
    const runStartedAt = nowMs()
    const metrics: RuntimeMetrics = {
        mangasCompleted: 0,
        chaptersSkipped: 0,
        chaptersCrawled: 0,
        pagesReused: 0,
        pagesDownloaded: 0,
        pagesRemoteOnly: 0
    }

    if (env.crawlDownloadImages) {
        console.log(
            "[crawl] CRAWL_DOWNLOAD_IMAGES=on — tải ảnh vào images/ trong project (tốn dung lượng)."
        )
    }
    if (env.crawlSaveOutputJson) {
        console.log(
            "[crawl] CRAWL_SAVE_OUTPUT_JSON=on — ghi/đọc JSON trong OUTPUT_DIR (checkpoint + crawl-results)."
        )
    }

    const oldStore = (await readJsonIfExists<CrawlStore>(STORE_FILE)) || {
        crawledMangaUrls: [],
        results: []
    };

    const crawledSet = new Set(oldStore.crawledMangaUrls);
    const processedResults: FullMangaResult[] = []

    const mangaLimit = pLimit(env.mangaConcurrency);
    const chapterLimit = pLimit(env.chapterConcurrency);

    const uniquePendingMap = new Map<string, MangaListItem>()
    for (const item of mangaItems) {
        if (!crawledSet.has(item.url) && !uniquePendingMap.has(item.url)) {
            uniquePendingMap.set(item.url, item)
        }
    }

    const pending = Array.from(uniquePendingMap.values())

    console.log(`Pending mangas: ${pending.length}`);

    const resultEntries = await Promise.all(
        pending.map((item) =>
            mangaLimit(async () => {
                try {
                    const mangaStartedAt = nowMs()
                    console.log("Crawling manga:", item.title)

                    const detailStartedAt = nowMs()
                    const manga = await crawlMangaDetail(item.url)
                    console.log(`[manga] detail loaded in ${formatDuration(detailStartedAt)} | ${manga.title}`)
                    const mangaDoc = await saveManga(manga)
                    const chapterLimitCount = env.chapterPerMangaLimit > 0 ? env.chapterPerMangaLimit : manga.chapters.length
                    const targetChapters = manga.chapters.slice(0, chapterLimitCount)
                    const chapterUrls = targetChapters.map((chapter) => chapter.url)
                    const existingChapters = await mongoOp("crawl.existingChapters", () =>
                        Chapter.find({
                            mangaId: mangaDoc._id,
                            url: { $in: chapterUrls }
                        })
                            .select("_id url pageCount")
                            .lean()
                    )
                    const existingChapterIds = existingChapters.map((chapter) => chapter._id)
                    /** Chỉ đếm trang / chapter — tránh load toàn bộ Page của cả manga (có thể hàng trăm nghìn doc). */
                    const pageCounts =
                        existingChapterIds.length > 0
                            ? await mongoOp("crawl.pageCounts", () =>
                                  Page.aggregate<{ _id: unknown; count: number }>([
                                      {
                                          $match: {
                                              chapterId: { $in: existingChapterIds }
                                          }
                                      },
                                      {
                                          $group: {
                                              _id: "$chapterId",
                                              count: { $sum: 1 }
                                          }
                                      }
                                  ])
                              )
                            : []
                    const pageCountByChapterId = new Map(
                        pageCounts.map((entry) => [String(entry._id), entry.count])
                    )
                    const existingChapterMap = new Map(
                        existingChapters.map((chapter) => [chapter.url, chapter])
                    )
                    const checkpointFileName = getCheckpointFileName(manga.slug)
                    const existingCheckpoint = await readJsonIfExists<MangaCheckpoint>(checkpointFileName)
                    const checkpointChapterMap = new Map(
                        (existingCheckpoint?.chapters ?? []).map((chapter) => [chapter.url, chapter])
                    )
                    const checkpoint: MangaCheckpoint = {
                        mangaUrl: item.url,
                        mangaTitle: manga.title,
                        slug: manga.slug,
                        totalChapters: targetChapters.length,
                        completedChapters: existingCheckpoint?.completedChapters ?? 0,
                        updatedAt: new Date().toISOString(),
                        chapters: existingCheckpoint?.chapters ?? []
                    }
                    const updateCheckpoint = async (
                        chapter: typeof targetChapters[number],
                        status: "completed" | "skipped",
                        pageCount: number
                    ) => {
                        const prior = checkpointChapterMap.get(chapter.url)
                        if (!prior) {
                            checkpoint.completedChapters += 1
                            const nextEntry = {
                                url: chapter.url,
                                title: chapter.title,
                                status,
                                pageCount
                            }
                            checkpoint.chapters.push(nextEntry)
                            checkpointChapterMap.set(chapter.url, nextEntry)
                        } else {
                            prior.status = status
                            prior.pageCount = pageCount
                            prior.title = chapter.title
                        }
                        checkpoint.updatedAt = new Date().toISOString()
                        await saveMangaCheckpoint(checkpoint)
                    }

                    console.log(
                        `[manga] ${manga.title} | chapters=${targetChapters.length} | cached=${existingChapters.length}`
                    )

                    const chapterEntries = await Promise.all(
                        targetChapters.map((chapter, chapterIndex) =>
                            chapterLimit(async () => {
                                const chapterStartedAt = nowMs()
                                const existingChapter = existingChapterMap.get(chapter.url)
                                const storedPageCount = existingChapter?._id
                                    ? pageCountByChapterId.get(String(existingChapter._id)) ?? 0
                                    : 0

                                const shouldSkipChapter =
                                    (existingChapter?.pageCount ?? 0) > 0 &&
                                    storedPageCount >= (existingChapter?.pageCount ?? 0)

                                /** Chỉ khi thật sự cần crawl: query Page của đúng một chapter (tái dùng file local). */
                                let existingPageRecords: Array<{ pageIndex?: number; localPath?: string }> = []
                                if (!shouldSkipChapter && existingChapter?._id) {
                                    const rows = await mongoOp("crawl.existingPages", () =>
                                        Page.find({
                                            chapterId: existingChapter._id
                                        })
                                            .select("pageIndex localPath")
                                            .lean()
                                    )
                                    existingPageRecords = rows.map((p) => ({
                                        pageIndex: p.pageIndex ?? undefined,
                                        localPath: p.localPath ?? undefined
                                    }))
                                }

                                if (shouldSkipChapter) {
                                    metrics.chaptersSkipped += 1
                                    console.log(
                                        `[chapter ${chapterIndex + 1}/${targetChapters.length}] skip ${chapter.title} | pages=${existingChapter?.pageCount ?? storedPageCount}`
                                    )
                                    if (existingChapter?._id) {
                                        await touchChapterCrawlMeta(existingChapter._id, {
                                            sourceUpdatedLabel: chapter.updatedAt
                                        })
                                    }
                                    await updateCheckpoint(
                                        chapter,
                                        "skipped",
                                        existingChapter?.pageCount ?? storedPageCount
                                    )
                                    return {
                                        ...chapter,
                                        pages: [],
                                        pageCount: existingChapter?.pageCount ?? storedPageCount
                                    }
                                }

                                console.log(
                                    `[chapter ${chapterIndex + 1}/${targetChapters.length}] crawl ${chapter.title} | stored=${storedPageCount}`
                                )
                                const chapterDetailStartedAt = nowMs()
                                const detail = await crawlChapterDetail(chapter.url)
                                const safeChapter = chapter.title.replace(/[\/\\:*?"<>|]/g, "")

                                let localPaths: string[]

                                if (!env.crawlDownloadImages) {
                                    localPaths = detail.pages.map(() => "")
                                    metrics.pagesRemoteOnly += detail.pages.length
                                } else {
                                    const pageRecordMap = new Map(
                                        existingPageRecords.map((page) => [page.pageIndex ?? -1, page.localPath ?? ""])
                                    )
                                    const chapterImageConcurrency = getImageConcurrencyForChapter(detail.pages.length)
                                    const downloadLimit = pLimit(chapterImageConcurrency)

                                    localPaths = await Promise.all(
                                        detail.pages.map((img, i) =>
                                            downloadLimit(async () => {
                                                const path = `images/${manga.slug}/${safeChapter}/${i}.jpg`
                                                const existingPath = pageRecordMap.get(i)
                                                const reusablePath = existingPath || path
                                                const hasExistingFile = existingPath
                                                    ? await fs.pathExists(existingPath)
                                                    : false

                                                if (!hasExistingFile) {
                                                    await downloadImage(img, reusablePath)
                                                    metrics.pagesDownloaded += 1
                                                } else {
                                                    metrics.pagesReused += 1
                                                }
                                                return reusablePath
                                            })
                                        )
                                    )
                                }

                                const chapterDoc = await saveChapter({
                                    mangaId: mangaDoc._id,
                                    title: chapter.title,
                                    number: chapter.number,
                                    url: chapter.url,
                                    pageCount: detail.pages.length,
                                    sourceUpdatedLabel: mergeSourceUpdatedLabel(
                                        chapter.updatedAt,
                                        detail.updatedAt
                                    )
                                })

                                if (!chapterDoc?._id) {
                                    throw new Error(`saveChapter failed for ${chapter.url}`)
                                }

                                const shouldWritePages =
                                    !env.crawlDownloadImages || storedPageCount < detail.pages.length
                                if (shouldWritePages) {
                                    await savePages(chapterDoc._id, detail.pages, localPaths)
                                } else {
                                    await touchChapterPagesLastCrawled(chapterDoc._id)
                                }

                                const imgNote = env.crawlDownloadImages
                                    ? `image_concurrency=${getImageConcurrencyForChapter(detail.pages.length)}`
                                    : "remote_urls_only"
                                console.log(
                                    `[chapter ${chapterIndex + 1}/${targetChapters.length}] done ${chapter.title} | pages=${detail.pages.length} | ${imgNote} | detail=${formatDuration(chapterDetailStartedAt)} | total=${formatDuration(chapterStartedAt)}`
                                )
                                metrics.chaptersCrawled += 1
                                await updateCheckpoint(chapter, "completed", detail.pages.length)

                                return {
                                    ...chapter,
                                    pages: detail.pages,
                                    pageCount: detail.pages.length
                                }
                            })
                        )
                    )

                    const result = {
                        ...manga,
                        url: item.url,
                        chapters: chapterEntries.filter(Boolean)
                    }
                    metrics.mangasCompleted += 1
                    processedResults.push(result)
                    await removeOutputFile(checkpointFileName)
                    console.log(`[manga] completed ${manga.title} in ${formatDuration(mangaStartedAt)}`)

                    if (processedResults.length % Math.max(env.mangaConcurrency, 5) === 0) {
                        const mergedResults = [...oldStore.results, ...processedResults]
                        const mergedUrls = [
                            ...oldStore.crawledMangaUrls,
                            ...processedResults.map((entry) => entry.url ?? "")
                        ].filter(Boolean)

                        await saveJson(STORE_FILE, {
                            crawledMangaUrls: Array.from(new Set(mergedUrls)),
                            results: mergedResults
                        })
                    }

                    return result
                } catch (err) {
                    console.error("Manga failed:", item.url, err)
                    return null
                }
            })
        )
    )

    const okResults = resultEntries.filter(Boolean) as FullMangaResult[]

    const mergedResults = [...oldStore.results, ...okResults];

    const mergedUrls = [
        ...oldStore.crawledMangaUrls,
        ...okResults.map(item => item.url ?? "")
    ].filter(Boolean);

    await saveJson(STORE_FILE, {
        crawledMangaUrls: Array.from(new Set(mergedUrls)),
        results: mergedResults
    });

    const totalElapsedMs = Date.now() - runStartedAt
    const processedPages = env.crawlDownloadImages
        ? metrics.pagesDownloaded + metrics.pagesReused
        : metrics.pagesRemoteOnly
    const averagePagesPerSecond = processedPages > 0
        ? Number((processedPages / Math.max(totalElapsedMs / 1000, 1)).toFixed(2))
        : 0
    const summary: CrawlMetrics = {
        ...metrics,
        totalElapsedMs,
        averagePagesPerSecond
    }

    console.log(
        `[summary] mangas=${summary.mangasCompleted} | chapters_crawled=${summary.chaptersCrawled} | chapters_skipped=${summary.chaptersSkipped} | pages_downloaded=${summary.pagesDownloaded} | pages_reused=${summary.pagesReused} | pages_remote_only=${summary.pagesRemoteOnly} | pages_per_second=${summary.averagePagesPerSecond} | elapsed=${summary.totalElapsedMs}ms`
    )

    return {
        oldCount: oldStore.results.length,
        newCount: okResults.length,
        totalCount: mergedResults.length,
        results: mergedResults,
        summary
    };
}