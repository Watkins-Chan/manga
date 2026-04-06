function readPositiveNumberEnv(name: string, fallback: number) {
    const raw = process.env[name]
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : fallback
}

function readNonNegativeNumberEnv(name: string, fallback: number) {
    const raw = process.env[name]
    const value = Number(raw)
    return Number.isFinite(value) && value >= 0 ? value : fallback
}

/** false nếu "0" | "false" | "no" | "off" (không phân biệt hoa thường). */
function readBoolEnv(name: string, defaultTrue: boolean) {
    const raw = process.env[name]
    if (raw === undefined || raw === "") {
        return defaultTrue
    }
    const v = raw.trim().toLowerCase()
    if (["0", "false", "no", "off"].includes(v)) {
        return false
    }
    if (["1", "true", "yes", "on"].includes(v)) {
        return true
    }
    return defaultTrue
}

export const env = {
    baseUrl: "https://mollymax.co.uk",
    startListUrl: process.env.START_LIST_URL || "https://mollymax.co.uk/truyen-moi-nhat/trang-1",
    maxPages: readPositiveNumberEnv("MAX_PAGES", 200),
    mangaConcurrency: readPositiveNumberEnv("CRAWL_CONCURRENCY", 5),
    chapterConcurrency: readPositiveNumberEnv("CHAPTER_CONCURRENCY", 5),
    chapterPerMangaLimit: readNonNegativeNumberEnv("CHAPTER_PER_MANGA_LIMIT", 3),
    imageConcurrency: readPositiveNumberEnv("IMAGE_CONCURRENCY", 10),
    longChapterPageThreshold: readPositiveNumberEnv("LONG_CHAPTER_PAGE_THRESHOLD", 40),
    longChapterImageConcurrency: readPositiveNumberEnv("LONG_CHAPTER_IMAGE_CONCURRENCY", 6),
    timeoutMs: readPositiveNumberEnv("TIMEOUT_MS", 30000),
    imageRetryCount: readPositiveNumberEnv("IMAGE_RETRY_COUNT", 3),
    adaptivePenaltyStepMs: readPositiveNumberEnv("ADAPTIVE_PENALTY_STEP_MS", 200),
    adaptivePenaltyMaxMs: readPositiveNumberEnv("ADAPTIVE_PENALTY_MAX_MS", 2000),
    adaptivePenaltyRecoverMs: readPositiveNumberEnv("ADAPTIVE_PENALTY_RECOVER_MS", 50),
    outputDir: process.env.OUTPUT_DIR || "output",
    targetMangaUrl: process.env.TARGET_MANGA_URL || "",
    /**
     * true: tải ảnh chapter vào thư mục dự án (images/...). Mặc định false — chỉ lưu imageUrl vào DB.
     */
    crawlDownloadImages: readBoolEnv("CRAWL_DOWNLOAD_IMAGES", false),
    /**
     * true: ghi/đọc crawl-results.json và checkpoint-*.json trong OUTPUT_DIR. Mặc định false.
     */
    crawlSaveOutputJson: readBoolEnv("CRAWL_SAVE_OUTPUT_JSON", false)
};