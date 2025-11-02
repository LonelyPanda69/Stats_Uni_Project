// NewsCard.jsx - Component for displaying a single news article
import { Link } from "react-router-dom";

export default function NewsCard({ article }) {
  // Extract data from article
  const {
    title,
    description,
    urlToImage,
    url,
    publishedAt,
    source
  } = article;

  // Format the date
  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    
    return Math.floor(seconds) + " seconds ago";
  };

  return (
    <a 
      href={url} 
      target="_blank" 
      rel="noopener noreferrer"
      style={{ 
        textDecoration: "none", 
        color: "inherit",
        display: "block"
      }}
    >
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 10,
          overflow: "hidden",
          background: "#141414",
          cursor: "pointer",
          transition: "all 120ms ease",
          marginBottom: 16
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "#1b1b1b";
          e.currentTarget.style.borderColor = "#3a3a3a";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#141414";
          e.currentTarget.style.borderColor = "#2a2a2a";
        }}
      >
        {/* Image */}
        {urlToImage && (
          <div
            style={{
              width: "100%",
              height: 200,
              backgroundImage: `url(${urlToImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}

        {/* Content */}
        <div style={{ padding: 16 }}>
          {/* Source and time */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
              fontSize: 12,
              opacity: 0.7,
            }}
          >
            <span style={{ fontWeight: 600 }}>{source?.name || "Unknown"}</span>
            <span>{timeAgo(publishedAt)}</span>
          </div>

          {/* Title */}
          <h4
            style={{
              margin: "0 0 8px 0",
              fontSize: 16,
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            {title}
          </h4>

          {/* Description */}
          {description && (
            <p
              style={{
                margin: 0,
                fontSize: 14,
                opacity: 0.8,
                lineHeight: 1.5,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {description}
            </p>
          )}
        </div>
      </div>
    </a>
  );
}