/**
 * Advanced Service Worker for Heir SEO Site
 * Implements sophisticated caching strategies for optimal performance
 */

const CACHE_VERSION = 'v1.0.0';
const CACHE_NAMES = {
  static: `heir-static-${CACHE_VERSION}`,
  dynamic: `heir-dynamic-${CACHE_VERSION}`,
  images: `heir-images-${CACHE_VERSION}`,
  fonts: `heir-fonts-${CACHE_VERSION}`,
  api: `heir-api-${CACHE_VERSION}`,
};

// Assets to cache immediately on install
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/_next/static/css/',
  '/_next/static/js/',
];

// Cache expiration times (in milliseconds)
const CACHE_EXPIRATION = {
  static: 7 * 24 * 60 * 60 * 1000, // 7 days
  dynamic: 24 * 60 * 60 * 1000, // 24 hours
  images: 30 * 24 * 60 * 60 * 1000, // 30 days
  fonts: 365 * 24 * 60 * 60 * 1000, // 1 year
  api: 60 * 60 * 1000, // 1 hour
};

// Maximum cache entries
const MAX_CACHE_ENTRIES = {
  static: 50,
  dynamic: 100,
  images: 200,
  fonts: 30,
  api: 50,
};

/**
 * Install Event - Cache static assets
 */
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker');
  
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAMES.static);
        
        // Cache the app shell and critical resources
        const criticalAssets = [
          '/',
          '/offline',
          '/manifest.json',
        ];
        
        await cache.addAll(criticalAssets);
        console.log('[SW] Static assets cached');
      } catch (error) {
        console.error('[SW] Failed to cache static assets:', error);
      }
      
      // Force activation of new service worker
      self.skipWaiting();
    })()
  );
});

/**
 * Activate Event - Clean up old caches
 */
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker');
  
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        const validCacheNames = Object.values(CACHE_NAMES);
        
        // Delete old caches
        const deletePromises = cacheNames
          .filter(cacheName => !validCacheNames.includes(cacheName))
          .map(cacheName => {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          });
        
        await Promise.all(deletePromises);
        
        // Clean up entries in existing caches that exceed limits
        await Promise.all([
          cleanupCache(CACHE_NAMES.dynamic, MAX_CACHE_ENTRIES.dynamic),
          cleanupCache(CACHE_NAMES.images, MAX_CACHE_ENTRIES.images),
          cleanupCache(CACHE_NAMES.api, MAX_CACHE_ENTRIES.api),
        ]);
        
        console.log('[SW] Cache cleanup completed');
      } catch (error) {
        console.error('[SW] Cache cleanup failed:', error);
      }
      
      // Take control of all clients
      self.clients.claim();
    })()
  );
});

/**
 * Fetch Event - Implement caching strategies
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Only handle GET requests
  if (request.method !== 'GET') return;
  
  // Skip chrome-extension and other non-http(s) requests
  if (!url.protocol.startsWith('http')) return;
  
  event.respondWith(handleFetch(request));
});

/**
 * Main fetch handler with different strategies for different resource types
 */
async function handleFetch(request) {
  const url = new URL(request.url);
  
  try {
    // API requests - Network first with fallback
    if (url.pathname.startsWith('/api/')) {
      return await networkFirstStrategy(request, CACHE_NAMES.api);
    }
    
    // Images - Cache first
    if (isImageRequest(request)) {
      return await cacheFirstStrategy(request, CACHE_NAMES.images);
    }
    
    // Fonts - Cache first with long expiration
    if (isFontRequest(request)) {
      return await cacheFirstStrategy(request, CACHE_NAMES.fonts);
    }
    
    // Static assets (_next/static) - Cache first
    if (url.pathname.includes('/_next/static/') || url.pathname.includes('/static/')) {
      return await cacheFirstStrategy(request, CACHE_NAMES.static);
    }
    
    // HTML pages - Stale while revalidate
    if (isNavigationRequest(request)) {
      return await staleWhileRevalidateStrategy(request, CACHE_NAMES.dynamic);
    }
    
    // Other resources - Network first
    return await networkFirstStrategy(request, CACHE_NAMES.dynamic);
    
  } catch (error) {
    console.error('[SW] Fetch failed:', error);
    
    // Return offline page for navigation requests
    if (isNavigationRequest(request)) {
      const cache = await caches.open(CACHE_NAMES.static);
      const offlineResponse = await cache.match('/offline');
      return offlineResponse || new Response('Offline', { status: 503 });
    }
    
    // Return placeholder for images
    if (isImageRequest(request)) {
      return createImagePlaceholder();
    }
    
    throw error;
  }
}

/**
 * Network First Strategy
 * Try network first, fallback to cache
 */
async function networkFirstStrategy(request, cacheName, timeout = 3000) {
  const cache = await caches.open(cacheName);
  
  try {
    // Race between network request and timeout
    const networkResponse = await Promise.race([
      fetch(request),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Network timeout')), timeout)
      ),
    ]);
    
    if (networkResponse.ok) {
      // Clone response before putting in cache
      const responseClone = networkResponse.clone();
      await cache.put(request, responseClone);
      await cleanupCache(cacheName, MAX_CACHE_ENTRIES.dynamic);
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] Network failed, trying cache:', error.message);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    throw error;
  }
}

/**
 * Cache First Strategy
 * Try cache first, fallback to network
 */
async function cacheFirstStrategy(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse && !isCacheExpired(cachedResponse, cacheName)) {
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const responseClone = networkResponse.clone();
      await cache.put(request, responseClone);
      await cleanupCache(cacheName, getCacheLimit(cacheName));
    }
    
    return networkResponse;
  } catch (error) {
    if (cachedResponse) {
      console.log('[SW] Network failed, returning stale cache');
      return cachedResponse;
    }
    throw error;
  }
}

/**
 * Stale While Revalidate Strategy
 * Return cached version immediately, update cache in background
 */
async function staleWhileRevalidateStrategy(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  // Fetch in background to update cache
  const fetchPromise = fetch(request)
    .then(networkResponse => {
      if (networkResponse.ok) {
        const responseClone = networkResponse.clone();
        cache.put(request, responseClone);
        cleanupCache(cacheName, MAX_CACHE_ENTRIES.dynamic);
      }
      return networkResponse;
    })
    .catch(error => {
      console.log('[SW] Background fetch failed:', error.message);
    });
  
  // Return cached response immediately if available
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // If no cached response, wait for network
  return await fetchPromise;
}

/**
 * Utility Functions
 */

function isImageRequest(request) {
  return /\.(jpg|jpeg|png|gif|webp|avif|svg)$/i.test(request.url);
}

function isFontRequest(request) {
  return /\.(woff|woff2|ttf|eot)$/i.test(request.url) || 
         request.url.includes('fonts.googleapis.com') ||
         request.url.includes('fonts.gstatic.com');
}

function isNavigationRequest(request) {
  return request.mode === 'navigate' || 
         (request.method === 'GET' && request.headers.get('accept').includes('text/html'));
}

function getCacheLimit(cacheName) {
  const limits = {
    [CACHE_NAMES.static]: MAX_CACHE_ENTRIES.static,
    [CACHE_NAMES.dynamic]: MAX_CACHE_ENTRIES.dynamic,
    [CACHE_NAMES.images]: MAX_CACHE_ENTRIES.images,
    [CACHE_NAMES.fonts]: MAX_CACHE_ENTRIES.fonts,
    [CACHE_NAMES.api]: MAX_CACHE_ENTRIES.api,
  };
  return limits[cacheName] || MAX_CACHE_ENTRIES.dynamic;
}

function isCacheExpired(response, cacheName) {
  const cacheDate = new Date(response.headers.get('date') || Date.now());
  const expirationTime = CACHE_EXPIRATION[cacheName.split('-')[1]] || CACHE_EXPIRATION.dynamic;
  return Date.now() - cacheDate.getTime() > expirationTime;
}

async function cleanupCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    
    if (keys.length > maxEntries) {
      const keysToDelete = keys.slice(0, keys.length - maxEntries);
      await Promise.all(keysToDelete.map(key => cache.delete(key)));
      console.log(`[SW] Cleaned up ${keysToDelete.length} entries from ${cacheName}`);
    }
  } catch (error) {
    console.error(`[SW] Cache cleanup failed for ${cacheName}:`, error);
  }
}

function createImagePlaceholder() {
  const svg = `
    <svg width="400" height="300" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
      <rect width="400" height="300" fill="#f3f4f6"/>
      <text x="200" y="150" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="16">
        Image not available
      </text>
    </svg>
  `;
  
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'no-cache',
    },
  });
}

/**
 * Background Sync for offline actions
 */
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  // Implement any background sync logic here
  // For example: sync form submissions, analytics, etc.
  console.log('[SW] Performing background sync');
}

/**
 * Push notification handling
 */
self.addEventListener('push', (event) => {
  if (!event.data) return;
  
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    tag: data.tag || 'default',
    data: data.data || {},
    actions: data.actions || [],
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

/**
 * Notification click handling
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  const urlToOpen = event.notification.data?.url || '/';
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window' })
      .then(clients => {
        // Check if there is already a window/tab open with the target URL
        for (const client of clients) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        
        // If not, open a new window/tab
        if (self.clients.openWindow) {
          return self.clients.openWindow(urlToOpen);
        }
      })
  );
});

console.log('[SW] Service worker script loaded');