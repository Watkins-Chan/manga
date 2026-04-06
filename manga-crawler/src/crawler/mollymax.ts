import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import { getHtml } from "../utils/http.js";
import { cleanText, parseChapterNumber, parseNumber, toAbsoluteUrl } from "../utils/text.js";
import type {
    ChapterDetail,
    MangaDetail,
    MangaListItem
} from "./types.js";

function getInfoValueByLabel($: CheerioAPI, label: string): string {
    let result = "";

    $(".detail-info .list-info .row").each((_, el) => {
        const cols = $(el).find("> .col-6");
        const left = cleanText(cols.eq(0).text()).toLowerCase();
        const right = cleanText(cols.eq(1).text());

        if (left.includes(label.toLowerCase())) {
            result = right;
            return false;
        }
    });

    return result;
}

export async function crawlListPage(url: string) {
    const html = await getHtml(url);
    const $ = cheerio.load(html);

    const items: MangaListItem[] = [];

    $(".list-manga .item-manga").each((_, el) => {
        const title = cleanText($(el).find("figcaption .title span").first().text());

        const href =
            $(el).find("figure > a[href*='/truyen-tranh/']").first().attr("href") ||
            $(el).find("figcaption .title").first().attr("href");

        const cover = $(el).find("img").first().attr("src");

        const infoPs = $(el).find("figure > a .info p");
        const views = parseNumber(infoPs.eq(0).text());
        const likes = parseNumber(infoPs.eq(1).text());

        const latestChapters: { title: string; url: string }[] = [];
        $(el)
            .find("figcaption .mt-2 a[href*='/chuong-']")
            .each((__, chap) => {
                const chapTitle = cleanText($(chap).text());
                const chapHref = $(chap).attr("href");
                if (!chapTitle || !chapHref) return;

                latestChapters.push({
                    title: chapTitle,
                    url: toAbsoluteUrl(chapHref, url)
                });
            });

        if (!title || !href) return;

        items.push({
            title,
            url: toAbsoluteUrl(href, url),
            cover: cover ? toAbsoluteUrl(cover, url) : undefined,
            views,
            likes,
            latestChapters
        });
    });

    const unique = new Map<string, MangaListItem>();
    for (const item of items) {
        if (!unique.has(item.url)) unique.set(item.url, item);
    }

    const nextLi = $(".page-list .pagination .next").first();
    const nextDisabled = nextLi.hasClass("disabled");
    const nextHref = nextDisabled ? "" : nextLi.find("a").attr("href") || "";

    return {
        items: Array.from(unique.values()),
        nextUrl: nextHref ? toAbsoluteUrl(nextHref, url) : null,
        hasNext: !nextDisabled && !!nextHref
    };
}

export async function crawlMangaDetail(url: string): Promise<MangaDetail> {
    const html = await getHtml(url);
    const $ = cheerio.load(html);

    const title =
        cleanText($(".info h1").first().text()) ||
        cleanText($("h1").first().text());

    const slug = url.split("/").filter(Boolean).pop() || "";

    const cover = toAbsoluteUrl(
        $(".detail-image img").attr("src") ||
        $(".detail-info img").attr("src"),
        url
    );

    const description =
        cleanText($(".content .desc").first().text()) ||
        cleanText($(".content").text());

    const genres: string[] = [];
    $(".detail-info .btn-outline-primary[href*='/the-loai/']").each((_, el) => {
        const genre = cleanText($(el).text());
        if (genre && !genres.includes(genre)) genres.push(genre);
    });

    const author = getInfoValueByLabel($, "tác giả");
    const status = getInfoValueByLabel($, "tình trạng");
    const views = parseNumber(getInfoValueByLabel($, "lượt xem"));
    const likes = parseNumber(getInfoValueByLabel($, "lượt thích"));
    const followers = parseNumber(getInfoValueByLabel($, "lượt theo dõi"));

    const chapterLinks = $(".chapts .card .d-flex")
        .toArray()
        .map((el) => {
            const row = $(el);
            const anchor = row.find("a[href*='/chuong-']").first();
            const href = anchor.attr("href");
            const chapterTitle = cleanText(anchor.text());
            const updatedAt = cleanText(row.find("span").last().text());

            if (!href || !chapterTitle) return null;

            return {
                title: chapterTitle,
                number: parseChapterNumber(chapterTitle),
                url: toAbsoluteUrl(href, url),
                updatedAt
            };
        })
        .filter(Boolean) as MangaDetail["chapters"];

    const uniqueChapterMap = new Map<string, MangaDetail["chapters"][number]>();
    for (const chapter of chapterLinks) {
        if (!uniqueChapterMap.has(chapter.url)) {
            uniqueChapterMap.set(chapter.url, chapter);
        }
    }

    const chapters = Array.from(uniqueChapterMap.values());

    return {
        title,
        slug,
        cover,
        description,
        genres,
        author,
        status,
        views,
        likes,
        followers,
        totalChapters: chapters.length,
        chapters
    };
}

export async function crawlChapterDetail(url: string): Promise<ChapterDetail> {
    const html = await getHtml(url);
    const $ = cheerio.load(html);

    const title = cleanText($("h1").first().text());
    const mangaTitle = cleanText($(".breadcrumb_custom li").eq(1).text());
    const chapterTitle = cleanText($(".breadcrumb_custom li").eq(2).text());
    const updatedAt = cleanText($("h1 span").text());

    const navLinks = $(".info .d-flex.justify-content-center a[href*='/chuong-']");
    const prevChapterUrl = toAbsoluteUrl(navLinks.eq(0).attr("href"), url);
    const nextChapterUrl = toAbsoluteUrl(navLinks.eq(1).attr("href"), url);

    const pages = $(".list-image img")
        .toArray()
        .map(el => $(el).attr("src"))
        .filter(Boolean)
        .map(src => toAbsoluteUrl(src, url));

    return {
        title,
        mangaTitle,
        chapterTitle,
        updatedAt,
        prevChapterUrl: prevChapterUrl || undefined,
        nextChapterUrl: nextChapterUrl || undefined,
        pages: [...new Set(pages)]
    };
}