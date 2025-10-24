import express from "express";
import fetch from "node-fetch";
import NodeCache from "node-cache";
import axios from "axios";
import dotenv from "dotenv";

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 }); // 1 hour
dotenv.config();

const NEWS_API_KEY = process.env.NEWS_API_KEY;

async function fetchNews(pageSize = 10) {
    const sources = "espn,bbc-sport,fox-sports,abc-news";
    const url = `https://newsapi.org/v2/top-headlines?category=sports&apiKey=${NEWS_API_KEY}`;
    const response = await axios.get(url);
    return response.data.articles.map(article => ({
        title: article.title,
        description: article.description,
        url: article.url,
        source: article.source.name,
        image: article.urlToImage,
        publishedAt: article.publishedAt
    }));
}

router.get('/', async (req, res) => {

    try {
        const articles = await fetchNews(12);
        res.json({ articles });
    } catch (err) {
        console.error("Error fetching news: ", err.message);
        res.status(500).json({ error: 'Failed to fetch news' });
    }
})

export default router;