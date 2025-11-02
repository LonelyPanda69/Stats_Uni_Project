import express from "express";
import axios from "axios";
import NodeCache from "node-cache";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 }); // 1 hour

const NEWS_API_KEY = process.env.NEWS_API_KEY;

async function fetchNews(pageSize = 12) {
    try {
        if (!NEWS_API_KEY) {
            throw new Error("NEWS_API_KEY is not defined in .env");
        }

        console.log("[NEWS] Fetching sports news...");
        const url = `https://newsapi.org/v2/top-headlines?category=sports&apiKey=${NEWS_API_KEY}`;
        
        const response = await axios.get(url);
        
        console.log("[NEWS] Success! Got", response.data.articles?.length || 0, "articles");

        if (!response.data.articles) {
            return [];
        }

        return response.data.articles.map(article => ({
            title: article.title,
            description: article.description,
            url: article.url,
            source: article.source?.name || "Unknown",
            image: article.urlToImage,
            publishedAt: article.publishedAt
        }));
    } catch (error) {
        console.error("[NEWS] Error:", error.message);
        if (error.response) {
            console.error("[NEWS] Status:", error.response.status);
            console.error("[NEWS] Data:", error.response.data);
        }
        throw error;
    }
}

router.get('/', async (req, res) => {
    try {
        console.log("[NEWS] API endpoint called");
        
        const articles = await fetchNews(12);
        
        console.log("[NEWS] Returning", articles.length, "articles");
        
        res.json({ articles });
    } catch (err) {
        console.error("[NEWS] Route error:", err.message);
        res.status(500).json({ 
            error: 'Failed to fetch news',
            message: err.message 
        });
    }
});

export default router;