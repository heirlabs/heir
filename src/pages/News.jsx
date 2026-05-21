import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, ExternalLink, Loader } from 'lucide-react';

const News = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMediumArticles();
  }, []);

  const fetchMediumArticles = async () => {
    try {
      setLoading(true);
      
      // Use RSS2JSON service to parse Medium RSS feed
      const response = await fetch(
        'https://api.rss2json.com/v1/api.json?rss_url=https://medium.com/feed/@h3ir'
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch articles');
      }
      
      const data = await response.json();
      
      if (data.status !== 'ok') {
        throw new Error('RSS feed error');
      }
      
      // Process articles to extract image, clean content, etc.
      const processedArticles = data.items.map(article => ({
        title: article.title,
        link: article.link,
        pubDate: new Date(article.pubDate),
        description: cleanDescription(article.description),
        image: extractImageFromContent(article.content),
        categories: article.categories || []
      }));
      
      setArticles(processedArticles);
    } catch (err) {
      console.error('Error fetching Medium articles:', err);
      setError('Failed to load articles. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Clean HTML content and extract a synopsis
  const cleanDescription = (htmlContent) => {
    if (!htmlContent) return '';
    
    // Remove HTML tags and get plain text
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Get first 200 characters as synopsis
    return textContent.substring(0, 200).trim() + '...';
  };

  // Extract first image from article content
  const extractImageFromContent = (content) => {
    if (!content) return null;
    
    const imgRegex = /<img[^>]+src="([^"]+)"/i;
    const match = content.match(imgRegex);
    return match ? match[1] : null;
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const styles = {
    page: {
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'var(--font-sans)',
    },
    gradient: {
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      background: 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(207, 181, 59, 0.15), transparent)'
    },
    header: {
      position: 'relative',
      zIndex: 10,
      padding: '2rem 1.5rem',
      borderBottom: '1px solid var(--color-border)',
      background: 'var(--color-surface)',
      backdropFilter: 'blur(18px)'
    },
    headerContent: {
      maxWidth: '1200px',
      margin: '0 auto',
      textAlign: 'center'
    },
    title: {
      fontSize: '3rem',
      fontWeight: 700,
      color: '#cfb53b',
      marginBottom: '1rem',
      letterSpacing: '-0.02em'
    },
    subtitle: {
      fontSize: '1.2rem',
      color: 'var(--color-text-muted)',
      maxWidth: '600px',
      margin: '0 auto'
    },
    container: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '3rem 1.5rem'
    },
    articleGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
      gap: '2rem',
      marginTop: '2rem'
    },
    articleCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '16px',
      overflow: 'hidden',
      transition: 'all 0.3s ease',
      cursor: 'pointer'
    },
    articleImage: {
      width: '100%',
      height: '200px',
      objectFit: 'cover',
      backgroundColor: 'rgba(207, 181, 59, 0.1)'
    },
    articleContent: {
      padding: '1.5rem'
    },
    articleTitle: {
      fontSize: '1.25rem',
      fontWeight: 600,
      color: 'var(--color-text)',
      marginBottom: '0.75rem',
      lineHeight: '1.4'
    },
    articleDate: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontSize: '0.875rem',
      color: 'var(--color-text-muted)',
      marginBottom: '1rem'
    },
    articleDescription: {
      fontSize: '0.95rem',
      color: 'var(--color-text-muted)',
      lineHeight: '1.6',
      marginBottom: '1.5rem'
    },
    readMore: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      color: '#cfb53b',
      fontSize: '0.9rem',
      fontWeight: 500,
      textDecoration: 'none',
      transition: 'color 0.2s ease'
    },
    loading: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '400px',
      flexDirection: 'column',
      gap: '1rem'
    },
    error: {
      textAlign: 'center',
      color: '#ff6b6b',
      padding: '2rem',
      background: 'rgba(255, 107, 107, 0.1)',
      border: '1px solid rgba(255, 107, 107, 0.2)',
      borderRadius: '12px',
      margin: '2rem 0'
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.gradient} />
      
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <motion.h1 
            style={styles.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            In The News
          </motion.h1>
          <motion.p 
            style={styles.subtitle}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Latest insights and updates from the Heir Protocol team on Medium
          </motion.p>
        </div>
      </header>

      {/* Content */}
      <div style={styles.container}>
        {loading && (
          <div style={styles.loading}>
            <Loader size={32} className="animate-spin" color="#cfb53b" />
            <p>Loading latest articles...</p>
          </div>
        )}

        {error && (
          <div style={styles.error}>
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
            <p>No articles found. Check back later for updates!</p>
          </div>
        )}

        {!loading && !error && articles.length > 0 && (
          <motion.div 
            style={styles.articleGrid}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {articles.map((article, index) => (
              <motion.div
                key={article.link}
                style={styles.articleCard}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ 
                  scale: 1.02, 
                  boxShadow: '0 8px 32px rgba(207, 181, 59, 0.15)' 
                }}
                onClick={() => window.open(article.link, '_blank')}
              >
                {article.image ? (
                  <img 
                    src={article.image} 
                    alt={article.title}
                    style={styles.articleImage}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <div style={{
                    ...styles.articleImage,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '3rem'
                  }}>
                    📰
                  </div>
                )}
                
                <div style={styles.articleContent}>
                  <h3 style={styles.articleTitle}>{article.title}</h3>
                  
                  <div style={styles.articleDate}>
                    <Calendar size={16} />
                    <span>{formatDate(article.pubDate)}</span>
                  </div>
                  
                  <p style={styles.articleDescription}>
                    {article.description}
                  </p>
                  
                  <div 
                    style={styles.readMore}
                    onMouseEnter={(e) => e.target.style.color = '#d4c045'}
                    onMouseLeave={(e) => e.target.style.color = '#cfb53b'}
                  >
                    Read on Medium
                    <ExternalLink size={14} />
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default News;