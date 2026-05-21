import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { 
  BookOpen, MessageSquare, TrendingUp, Clock,
  HelpCircle, Star, ChevronRight, Plus, Search,
  ThumbsUp, MessageCircle, Eye, Pin, Lock,
  ArrowLeft, Filter
} from 'lucide-react';
import { API } from '../../config';

function Forums() {
  const { categorySlug, postId } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [currentCategory, setCurrentCategory] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('recent');

  useEffect(() => {
    if (postId) {
      // View single post
    } else if (categorySlug) {
      fetchCategory(categorySlug);
    } else {
      fetchCategories();
    }
  }, [categorySlug, postId]);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API.URL}/api/forums/categories`, {
        credentials: 'include'
      });
      const data = await response.json();
      setCategories(data.categories || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategory = async (slug) => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API.URL}/api/forums/categories/${slug}?sortBy=${sortBy}`,
        { credentials: 'include' }
      );
      const data = await response.json();
      setCurrentCategory(data.category);
      setPosts(data.posts || []);
    } catch (err) {
      console.error('Error fetching category:', err);
    } finally {
      setLoading(false);
    }
  };

  // Category list view
  if (!categorySlug) {
    return (
      <div style={styles.container}>
        <header style={styles.header}>
          <Link to="/community" style={styles.backLink}>← Community</Link>
          <div style={styles.headerRow}>
            <h1 style={styles.title}>Forums</h1>
            <button 
              style={styles.newPostButton}
              onClick={() => navigate('/community/forums/new')}
            >
              <Plus size={18} />
              New Post
            </button>
          </div>
        </header>

        {loading ? (
          <div style={styles.loadingContainer}>
            <div style={styles.spinner}></div>
          </div>
        ) : (
          <div style={styles.categoriesList}>
            {categories.map(category => (
              <Link 
                key={category._id}
                to={`/community/forums/c/${category.slug}`}
                style={styles.categoryCard}
              >
                <div style={styles.categoryIcon}>{category.icon || '💬'}</div>
                <div style={styles.categoryInfo}>
                  <h3 style={styles.categoryName}>{category.name}</h3>
                  <p style={styles.categoryDescription}>{category.description}</p>
                  <div style={styles.categoryStats}>
                    <span>{category.stats?.postCount || 0} posts</span>
                    <span>•</span>
                    <span>{category.stats?.replyCount || 0} replies</span>
                  </div>
                </div>
                <ChevronRight size={20} color="#888" />
              </Link>
            ))}
          </div>
        )}

        {/* Quick Links */}
        <div style={styles.quickLinks}>
          <Link to="/community/forums/bookmarks" style={styles.quickLink}>
            <Star size={18} />
            My Bookmarks
          </Link>
          <Link to="/community/forums/my-posts" style={styles.quickLink}>
            <MessageSquare size={18} />
            My Posts
          </Link>
        </div>
      </div>
    );
  }

  // Category posts view
  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/community/forums" style={styles.backLink}>
          <ArrowLeft size={16} /> Forums
        </Link>
        <div style={styles.headerRow}>
          <div>
            <h1 style={styles.title}>
              {currentCategory?.icon} {currentCategory?.name || 'Loading...'}
            </h1>
            {currentCategory?.description && (
              <p style={styles.categoryDesc}>{currentCategory.description}</p>
            )}
          </div>
          <button 
            style={styles.newPostButton}
            onClick={() => navigate(`/community/forums/new?category=${categorySlug}`)}
          >
            <Plus size={18} />
            New Post
          </button>
        </div>
      </header>

      {/* Sort Options */}
      <div style={styles.sortBar}>
        <span style={styles.sortLabel}>Sort by:</span>
        <div style={styles.sortOptions}>
          {[
            { id: 'recent', label: 'Recent', icon: Clock },
            { id: 'popular', label: 'Popular', icon: TrendingUp },
            { id: 'unanswered', label: 'Unanswered', icon: HelpCircle }
          ].map(option => (
            <button
              key={option.id}
              style={{
                ...styles.sortButton,
                ...(sortBy === option.id && styles.sortButtonActive)
              }}
              onClick={() => {
                setSortBy(option.id);
                fetchCategory(categorySlug);
              }}
            >
              <option.icon size={14} />
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
        </div>
      ) : posts.length === 0 ? (
        <div style={styles.emptyState}>
          <MessageSquare size={48} color="#888" />
          <h3>No posts yet</h3>
          <p>Be the first to start a discussion</p>
        </div>
      ) : (
        <div style={styles.postsList}>
          {posts.map(post => (
            <Link 
              key={post._id}
              to={`/community/forums/post/${post._id}`}
              style={styles.postCard}
            >
              <div style={styles.postMeta}>
                {post.isPinned && (
                  <span style={styles.pinnedBadge}>
                    <Pin size={12} /> Pinned
                  </span>
                )}
                {post.isLocked && (
                  <span style={styles.lockedBadge}>
                    <Lock size={12} /> Locked
                  </span>
                )}
                <span style={styles.postType}>{post.postType}</span>
              </div>
              <h3 style={styles.postTitle}>{post.title}</h3>
              <div style={styles.postAuthor}>
                {post.authorProfileId?.avatar ? (
                  <img 
                    src={post.authorProfileId.avatar} 
                    alt="" 
                    style={styles.authorAvatar} 
                  />
                ) : (
                  <div style={styles.authorAvatarPlaceholder}>
                    {post.authorProfileId?.displayName?.charAt(0) || '?'}
                  </div>
                )}
                <span style={styles.authorName}>
                  {post.authorProfileId?.displayName || 'Unknown'}
                </span>
                <span style={styles.postTime}>
                  {formatRelativeTime(post.createdAt)}
                </span>
              </div>
              <div style={styles.postStats}>
                <span style={styles.postStat}>
                  <ThumbsUp size={14} /> {post.upvotes || 0}
                </span>
                <span style={styles.postStat}>
                  <MessageCircle size={14} /> {post.replyCount || 0}
                </span>
                <span style={styles.postStat}>
                  <Eye size={14} /> {post.viewCount || 0}
                </span>
              </div>
              {post.tags?.length > 0 && (
                <div style={styles.postTags}>
                  {post.tags.slice(0, 3).map(tag => (
                    <span key={tag} style={styles.tag}>{tag}</span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)'
  },
  header: {
    padding: '20px',
    borderBottom: '1px solid var(--color-border)'
  },
  backLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem',
    marginBottom: '8px'
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: 0
  },
  categoryDesc: {
    fontSize: '0.9rem',
    color: '#888',
    margin: '4px 0 0 0'
  },
  newPostButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    padding: '60px 0'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid rgba(207, 181, 59, 0.3)',
    borderTopColor: '#cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  categoriesList: {
    padding: '16px 20px'
  },
  categoryCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    marginBottom: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border)',
    transition: 'all 0.2s'
  },
  categoryIcon: {
    fontSize: '2rem',
    width: '48px',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '12px'
  },
  categoryInfo: {
    flex: 1
  },
  categoryName: {
    fontSize: '1.05rem',
    fontWeight: '600',
    margin: 0
  },
  categoryDescription: {
    fontSize: '0.85rem',
    color: '#888',
    margin: '4px 0 8px 0'
  },
  categoryStats: {
    display: 'flex',
    gap: '8px',
    fontSize: '0.8rem',
    color: '#666'
  },
  quickLinks: {
    padding: '0 20px 20px',
    display: 'flex',
    gap: '12px'
  },
  quickLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    borderRadius: '10px',
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem'
  },
  sortBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 20px',
    borderBottom: '1px solid var(--color-border)'
  },
  sortLabel: {
    fontSize: '0.85rem',
    color: '#888'
  },
  sortOptions: {
    display: 'flex',
    gap: '8px'
  },
  sortButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 12px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '6px',
    color: '#888',
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  sortButtonActive: {
    background: 'rgba(207, 181, 59, 0.15)',
    borderColor: 'rgba(207, 181, 59, 0.3)',
    color: '#cfb53b'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#888'
  },
  postsList: {
    padding: '16px 20px'
  },
  postCard: {
    display: 'block',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '16px',
    marginBottom: '12px',
    textDecoration: 'none',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border)'
  },
  postMeta: {
    display: 'flex',
    gap: '8px',
    marginBottom: '8px'
  },
  pinnedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 8px',
    background: 'rgba(207, 181, 59, 0.2)',
    borderRadius: '4px',
    fontSize: '0.7rem',
    color: '#cfb53b'
  },
  lockedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 8px',
    background: 'rgba(234, 67, 53, 0.2)',
    borderRadius: '4px',
    fontSize: '0.7rem',
    color: '#ea4335'
  },
  postType: {
    padding: '2px 8px',
    background: 'rgba(66, 133, 244, 0.2)',
    borderRadius: '4px',
    fontSize: '0.7rem',
    color: '#4285f4',
    textTransform: 'capitalize'
  },
  postTitle: {
    fontSize: '1.05rem',
    fontWeight: '600',
    margin: '0 0 10px 0',
    lineHeight: 1.3
  },
  postAuthor: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '10px'
  },
  authorAvatar: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  authorAvatarPlaceholder: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    background: 'rgba(207, 181, 59, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.7rem',
    color: '#cfb53b'
  },
  authorName: {
    fontSize: '0.85rem',
    color: '#aaa'
  },
  postTime: {
    fontSize: '0.8rem',
    color: '#666'
  },
  postStats: {
    display: 'flex',
    gap: '16px',
    marginBottom: '10px'
  },
  postStat: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.8rem',
    color: '#888'
  },
  postTags: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap'
  },
  tag: {
    padding: '2px 8px',
    background: 'var(--color-surface)',
    borderRadius: '4px',
    fontSize: '0.75rem',
    color: '#888'
  }
};

export default Forums;

