import express from "express";
import axios from "axios";
import NodeCache from "node-cache";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 }); // 1 hour

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const RAPID_API_KEY = process.env.RAPID_API_KEY || process.env.X_RAPIDAPI_KEY;

// Generic sports news via newsapi.org
async function fetchNews({ pageSize = 12, q = "", language = "en" } = {}) {
    if (!NEWS_API_KEY) throw new Error("NEWS_API_KEY is not defined in .env");

    const key = `newsapi:${language}:${pageSize}:${(q || "").toLowerCase()}`;
    const cached = cache.get(key);
    if (cached) return cached;

    const params = new URLSearchParams();
    params.set("category", "sports");
    params.set("pageSize", String(pageSize));
    params.set("language", language);
    if (q && q.trim()) params.set("q", q);

    const url = `https://newsapi.org/v2/top-headlines?${params.toString()}&apiKey=${NEWS_API_KEY}`;
    const response = await axios.get(url, { validateStatus: () => true });
    if (response.status < 200 || response.status >= 300) {
        throw new Error(`newsapi HTTP ${response.status}`);
    }

    const articles = (response.data?.articles || []).map((article) => ({
        title: article.title,
        description: article.description,
        url: article.url,
        source: article.source?.name || "Unknown",
        image: article.urlToImage,
        publishedAt: article.publishedAt,
    }));

    cache.set(key, articles);
    return articles;
}

//  F1 news via RapidAPI 
async function fetchF1News() {
    if (!RAPID_API_KEY) throw new Error("RAPID_API_KEY is not defined in .env");

    const key = `f1rapid:latest`;
    const cached = cache.get(key);
    if (cached) return cached;

    const url = `https://f1-latest-news.p.rapidapi.com/news/f1`;
    const headers = {
        "x-rapidapi-host": "f1-latest-news.p.rapidapi.com",
        "x-rapidapi-key": RAPID_API_KEY,
    };

    const res = await axios.get(url, { headers, validateStatus: () => true });
    if (res.status < 200 || res.status >= 300) {
        throw new Error(`rapidapi f1 HTTP ${res.status}`);
    }

    const list = Array.isArray(res.data) ? res.data : res.data?.articles || [];
        let articles = list.map((a) => ({
        title: a.title || a.headline || "",
        description: a.description || a.summary || "",
        url: a.link || a.url || "",
        source: a.source || a.publisher || "Unknown",
        image: a.image || a.thumbnail || a.urlToImage || "",
        publishedAt: a.published || a.publishedAt || a.date || null,
    }));

        // Enrich top articles with Open Graph metadata from the article URL
        try {
                const top = articles.slice(0, 8);
                const enriched = await Promise.all(
                    top.map(async (it) => {
                        if (!it?.url) return it;
                        try {
                            const og = await getOpenGraph(it.url);
                            return {
                                ...it,
                                image: it.image || og.image || "",
                                description: it.description || og.description || "",
                                publishedAt: it.publishedAt || og.publishedAt || it.publishedAt || null,
                            };
                        } catch {
                            return it;
                        }
                    })
                );
                articles = enriched.concat(articles.slice(8));
        } catch (e) {
                console.warn("[NEWS] F1 enrich failed:", e.message);
        }

    cache.set(key, articles);
    return articles;
}
// F1 news via Autosport RSS
async function fetchAutosportRSS() {
    const key = `f1rss:autosport`;
    const cached = cache.get(key);
    if (cached) return cached;

    const url = "https://www.autosport.com/rss/f1/news/";
    const res = await axios.get(url, {
        headers: {
            "User-Agent": "StatNerdsBot/1.0 (+https://github.com/MQCOMP3120-2025/group-project-statnerds)",
            Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
        timeout: 8000,
        responseType: "text",
        validateStatus: () => true,
    });
    if (res.status < 200 || res.status >= 300) {
        throw new Error(`autosport rss HTTP ${res.status}`);
    }

    const xml = String(res.data || "");

    // Basic RSS parsing (no external libs)
    const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

    const pick = (block, patterns) => {
        for (const p of patterns) {
            const m = block.match(p);
            if (m && m[1]) return m[1].trim();
        }
        return "";
    };

    const unescape = (s = "") =>
        s
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");

    const stripTags = (s = "") => s.replace(/<[^>]+>/g, "").trim();

    let articles = items.slice(0, 30).map((block) => {
        const title = unescape(
            pick(block, [
                /<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i,
                /<title>([\s\S]*?)<\/title>/i,
            ])
        );
        const link = unescape(
            pick(block, [
                /<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/i,
                /<link>([\s\S]*?)<\/link>/i,
                /<guid[^>]*>([\s\S]*?)<\/guid>/i,
            ])
        );
        const pubDate = pick(block, [/<pubDate>([\s\S]*?)<\/pubDate>/i]);
        const descRaw = pick(block, [
            /<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i,
            /<description>([\s\S]*?)<\/description>/i,
        ]);
        const description = stripTags(unescape(descRaw));
        const image = pick(block, [
            /<media:content[^>]*url=["']([^"']+)["'][^>]*>/i,
            /<enclosure[^>]*url=["']([^"']+)["'][^>]*>/i,
        ]);

        // Normalize double slashes if present
        const urlNorm = link.replace(/^https:\/\/www\.autosport\.com\/+/, "https://www.autosport.com/");

        return {
            title: title,
            description,
            url: urlNorm,
            source: "Autosport",
            image: image || "",
            publishedAt: pubDate || null,
        };
    });

    // Enrich top items with Open Graph if missing image/desc
    try {
        const top = articles.slice(0, 8);
        const enriched = await Promise.all(
            top.map(async (it) => {
                if (!it.url) return it;
                try {
                    const og = await getOpenGraph(it.url);
                    return {
                        ...it,
                        image: it.image || og.image || "",
                        description: it.description || og.description || "",
                        publishedAt: it.publishedAt || og.publishedAt || it.publishedAt || null,
                    };
                } catch {
                    return it;
                }
            })
        );
        articles = enriched.concat(articles.slice(8));
    } catch (e) {
        console.warn("[NEWS] Autosport enrich failed:", e.message);
    }

    cache.set(key, articles);
    return articles;
}

// Generic news endpoint
router.get("/", async (req, res) => {
    try {
        const { q = "", pageSize = "12", lang = "en" } = req.query || {};
        const articles = await fetchNews({
            pageSize: Number(pageSize) || 12,
            q: String(q),
            language: String(lang),
        });
        res.json({ articles });
    } catch (err) {
        console.error("[NEWS] / error:", err.message);
        res.status(500).json({ error: "Failed to fetch news", message: err.message });
    }
});

// F1-only news
router.get("/f1", async (_req, res) => {
    try {
        let articles = [];
        try {
            articles = await fetchAutosportRSS();
        } catch (e) {
            console.warn("[NEWS] Autosport RSS failed:", e.message);
        }
        if (!Array.isArray(articles) || articles.length === 0) {
            try {
                articles = await fetchF1News();
            } catch (e) {
                console.warn("[NEWS] RapidAPI fallback failed:", e.message);
            }
        }
        res.json({ articles });
    } catch (err) {
        console.error("[NEWS] Route error:", err.message);
        res.status(500).json({ 
            error: 'Failed to fetch news',
            message: err.message 
        });
    }
});


async function getOpenGraph(targetUrl) {
    const ckey = `og:${targetUrl}`;
    const hit = cache.get(ckey);
    if (hit) return hit;

    
    const normalizedUrl = String(targetUrl).replace(
        /^https:\/\/www\.formula1\.com\/+/, 
        "https://www.formula1.com/"
    );

    const resp = await axios.get(normalizedUrl, {
        headers: {
            "User-Agent": "StatNerdsBot/1.0 (+https://github.com/MQCOMP3120-2025/group-project-statnerds)",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        timeout: 8000,
        validateStatus: () => true,
    });
    if (resp.status < 200 || resp.status >= 300) throw new Error(`og HTTP ${resp.status}`);

    const html = String(resp.data || "");
    const meta = (propNames) => {
        for (const p of propNames) {
            let m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']+)["'][^>]*>`, "i"));
            if (m && m[1]) return m[1];
            m = html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${p}["'][^>]*>`, "i"));
            if (m && m[1]) return m[1];
        }
        return "";
    };

    const image =
        meta(["og:image"]) ||
        meta(["twitter:image", "twitter:image:src"]);
    const description =
        meta(["og:description"]) ||
        meta(["description", "twitter:description"]); 
    const publishedAt =
        meta(["article:published_time", "og:updated_time", "article:modified_time"]) ||
        meta(["date", "publish_date", "pubdate", "DC.date"]) ||
        "";

    const og = { image, description, publishedAt: publishedAt || null };
    cache.set(ckey, og, 6 * 3600);
    return og;
}

export default router;