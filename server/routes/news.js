import express from "express";
import axios from "axios";
import NodeCache from "node-cache";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 }); // 1 hour

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const RAPID_API_KEY = process.env.RAPID_API_KEY || process.env.X_RAPIDAPI_KEY;

// ============================================
// SHARED UTILITIES
// ============================================

async function getOpenGraph(targetUrl) {
    const ckey = `og:${targetUrl}`;
    const hit = cache.get(ckey);
    if (hit) return hit;

    try {
        const normalizedUrl = String(targetUrl)
            .replace(/^https:\/\/www\.formula1\.com\/+/, "https://www.formula1.com/")
            .replace(/^https:\/\/www\.autosport\.com\/+/, "https://www.autosport.com/");

        const resp = await axios.get(normalizedUrl, {
            headers: {
                "User-Agent": "StatNerdsBot/1.0",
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

        const image = meta(["og:image"]) || meta(["twitter:image", "twitter:image:src"]);
        const description = meta(["og:description"]) || meta(["description", "twitter:description"]);
        const publishedAt = meta(["article:published_time", "og:updated_time", "article:modified_time"]) ||
                          meta(["date", "publish_date", "pubdate", "DC.date"]) || "";

        const og = { image, description, publishedAt: publishedAt || null };
        cache.set(ckey, og, 6 * 3600);
        return og;
    } catch (e) {
        return { image: "", description: "", publishedAt: null };
    }
}

// ============================================
// GENERIC NEWS (NewsAPI)
// ============================================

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

    const endpoint = q ? "everything" : "top-headlines";
    const url = `https://newsapi.org/v2/${endpoint}?${params.toString()}&apiKey=${NEWS_API_KEY}`;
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

export async function fetchAflNews({ pageSize = 5 } = {}) {
  if (!NEWS_API_KEY) throw new Error("NEWS_API_KEY is not defined in .env");

  const key = `newsapi:afl:${pageSize}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const params = new URLSearchParams();
  params.set(
    "q",
    '"AFL" OR "Australian Football League" OR "Aussie Rules"'
    + ' -crime -violence -court -trial -law -politics -election -health'
  );
  params.set("pageSize", String(pageSize * 3));
  params.set("language", "en");
  params.set("sortBy", "publishedAt");
  params.set(
    "domains",
    "afl.com.au,foxsports.com.au,theroar.com.au,abc.net.au"
  );

  const url = `https://newsapi.org/v2/everything?${params.toString()}&apiKey=${NEWS_API_KEY}`;
  const response = await axios.get(url, { validateStatus: () => true });

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`newsapi everything HTTP ${response.status}`);
  }

  const AFL_KEYWORDS = [
    "afl",
    "australian football",
    "aussie rules",
    "premiership",
    "round",
    "ladder",
    "finals",
    "grand final",
    "brownlow",
  ];

  const articles = (response.data?.articles || [])
    .filter((a) => {
      const text = `${a.title} ${a.description || ""}`.toLowerCase();
      return AFL_KEYWORDS.some((k) => text.includes(k));
    })
    .slice(0, pageSize)
    .map((article) => ({
      title: article.title,
      description: article.description,
      url: article.url,
      source: article.source?.name || "Unknown",
      image: article.urlToImage,
      publishedAt: article.publishedAt,
    }));

  cache.set(key, articles, 1800);
  return articles;
}



// ============================================
// NBA NEWS (ESPN RSS)
// ============================================

async function fetchESPNNBARSS() {
    const key = `espn_nba_rss`;
    const cached = cache.get(key);
    if (cached) return cached;

    const url = "https://www.espn.com/espn/rss/nba/news";

    try {
        const res = await axios.get(url, {
            headers: {
                "User-Agent": "StatNerdsBot/1.0",
                Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
            },
            timeout: 8000,
            responseType: "text",
            validateStatus: () => true,
        });

        if (res.status < 200 || res.status >= 300) {
            throw new Error(`ESPN RSS HTTP ${res.status}`);
        }

        const xml = String(res.data || "");
        const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

        const pick = (block, patterns) => {
            for (const p of patterns) {
                const m = block.match(p);
                if (m && m[1]) return m[1].trim();
            }
            return "";
        };

        const unescape = (s = "") =>
            s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
             .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

        const stripTags = (s = "") => s.replace(/<[^>]+>/g, "").trim();

        let articles = items.slice(0, 20).map((block) => {
            const title = unescape(pick(block, [
                /<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i,
                /<title>([\s\S]*?)<\/title>/i,
            ]));
            const link = unescape(pick(block, [
                /<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/i,
                /<link>([\s\S]*?)<\/link>/i,
                /<guid[^>]*>([\s\S]*?)<\/guid>/i,
            ]));
            const pubDate = pick(block, [/<pubDate>([\s\S]*?)<\/pubDate>/i]);
            const descRaw = pick(block, [
                /<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i,
                /<description>([\s\S]*?)<\/description>/i,
            ]);
            const description = stripTags(unescape(descRaw));
            const image = pick(block, [
                /<media:content[^>]*url=["']([^"']+)["'][^>]*>/i,
                /<enclosure[^>]*url=["']([^"']+)["'][^>]*>/i,
                /<media:thumbnail[^>]*url=["']([^"']+)["'][^>]*>/i,
            ]);

            return {
                title,
                description,
                url: link,
                source: "ESPN",
                image: image || "",
                publishedAt: pubDate || null,
            };
        });

        // Enrich top 8 articles with Open Graph images
        console.log("[NEWS] Enriching NBA articles with images...");
        const top8 = articles.slice(0, 8);
        const enriched = await Promise.all(
            top8.map(async (article) => {
                if (!article.image && article.url) {
                    const og = await getOpenGraph(article.url);
                    return {
                        ...article,
                        image: og.image || "https://a.espncdn.com/combiner/i?img=/redesign/assets/img/icons/ESPN-icon-basketball.png&w=800&h=450&scale=crop&cquality=80&location=origin"
                    };
                }
                return {
                    ...article,
                    image: article.image || "https://a.espncdn.com/combiner/i?img=/redesign/assets/img/icons/ESPN-icon-basketball.png&w=800&h=450&scale=crop&cquality=80&location=origin"
                };
            })
        );

        const remaining = articles.slice(8).map(a => ({
            ...a,
            image: a.image || "https://a.espncdn.com/combiner/i?img=/redesign/assets/img/icons/ESPN-icon-basketball.png&w=800&h=450&scale=crop&cquality=80&location=origin"
        }));

        articles = [...enriched, ...remaining];

        console.log("[NEWS] Enriched", enriched.length, "NBA articles");
        cache.set(key, articles);
        return articles;
    } catch (e) {
        console.error("[NEWS] ESPN NBA RSS error:", e.message);
        return [];
    }
}

// ============================================
// F1 NEWS (RapidAPI)
// ============================================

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

    // Enrich top articles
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

// ============================================
// F1 NEWS (Autosport RSS)
// ============================================

async function fetchAutosportRSS() {
    const key = `f1rss:autosport`;
    const cached = cache.get(key);
    if (cached) return cached;

    const url = "https://www.autosport.com/rss/f1/news/";
    const res = await axios.get(url, {
        headers: {
            "User-Agent": "StatNerdsBot/1.0",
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
    const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

    const pick = (block, patterns) => {
        for (const p of patterns) {
            const m = block.match(p);
            if (m && m[1]) return m[1].trim();
        }
        return "";
    };

    const unescape = (s = "") =>
        s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
         .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

    const stripTags = (s = "") => s.replace(/<[^>]+>/g, "").trim();

    let articles = items.slice(0, 30).map((block) => {
        const title = unescape(pick(block, [
            /<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i,
            /<title>([\s\S]*?)<\/title>/i,
        ]));
        const link = unescape(pick(block, [
            /<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/i,
            /<link>([\s\S]*?)<\/link>/i,
            /<guid[^>]*>([\s\S]*?)<\/guid>/i,
        ]));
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

        const urlNorm = link.replace(/^https:\/\/www\.autosport\.com\/+/, "https://www.autosport.com/");

        return {
            title,
            description,
            url: urlNorm,
            source: "Autosport",
            image: image || "",
            publishedAt: pubDate || null,
        };
    });

    // Enrich top items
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

// ============================================
// ROUTES
// ============================================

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

// NBA-specific endpoint
router.get("/nba", async (_req, res) => {
    try {
        console.log("[NEWS] Fetching NBA news from ESPN RSS...");
        let articles = await fetchESPNNBARSS();

        // Fallback to NewsAPI
        if (!articles || articles.length === 0) {
            console.log("[NEWS] ESPN RSS returned no articles, trying NewsAPI...");
            try {
                articles = await fetchNews({ pageSize: 10, q: "NBA" });
            } catch (e) {
                console.warn("[NEWS] NewsAPI fallback failed:", e.message);
            }
        }

        console.log("[NEWS] Returning", articles?.length || 0, "NBA articles");
        res.json({ articles: articles || [] });
    } catch (err) {
        console.error("[NEWS] NBA route error:", err.message);
        res.status(500).json({
            error: 'Failed to fetch NBA news',
            message: err.message
        });
    }
});

// F1-specific endpoint
router.get("/f1", async (_req, res) => {
    try {
        console.log("[NEWS] Fetching F1 news...");
        let articles = [];

        // Try Autosport RSS first
        try {
            articles = await fetchAutosportRSS();
        } catch (e) {
            console.warn("[NEWS] Autosport RSS failed:", e.message);
        }

        // Fallback to RapidAPI
        if (!Array.isArray(articles) || articles.length === 0) {
            try {
                articles = await fetchF1News();
            } catch (e) {
                console.warn("[NEWS] RapidAPI fallback failed:", e.message);
            }
        }

        console.log("[NEWS] Returning", articles?.length || 0, "F1 articles");
        res.json({ articles: articles || [] });
    } catch (err) {
        console.error("[NEWS] F1 route error:", err.message);
        res.status(500).json({
            error: 'Failed to fetch F1 news',
            message: err.message
        });
    }
});

router.get("/afl", async (req, res) => {
    try {
        const pageSize = Number(req.query.pageSize) || 5;
        const articles = await fetchAflNews({ pageSize });
        res.json({ news: articles });
    } catch (err) {
        console.error("AFL news error: ", err.message);
        res.status(500).json({ error: "Failed to fetch AFL news" });
    }
});

export default router;