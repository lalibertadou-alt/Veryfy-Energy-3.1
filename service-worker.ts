/// <reference lib="webworker" />

// This explicit declaration helps in environments where tsconfig isn't configured for service workers.
declare let self: ServiceWorkerGlobalScope;

const CACHE_NAME = 'verify-energy-dynamic-cache-v1';

// Install event - the service worker is installed
self.addEventListener('install', (event) => {
  // Skip waiting to ensure the new service worker activates immediately.
  event.waitUntil(self.skipWaiting());
  console.log('Service Worker: Installed');
});

// Activate event - the service worker is activated
self.addEventListener('activate', (event) => {
  // Clear old caches
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            console.log('Service Worker: Clearing old cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim()) // Take control of all open clients
  );
   console.log('Service Worker: Activated');
});

// Fetch event - handles all network requests
self.addEventListener('fetch', (event) => {
  // We only want to cache GET requests
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Cache-first strategy for navigation and assets
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Check cache first
      const cachedResponse = await cache.match(event.request);
      if (cachedResponse) {
        // Return from cache
        return cachedResponse;
      }

      // If not in cache, go to network
      try {
        const networkResponse = await fetch(event.request);
        // If we get a valid response, cache it
        // We only cache successful responses for http/https protocols to avoid caching errors or chrome-extension:// requests
        if (networkResponse && networkResponse.ok && (event.request.url.startsWith('http') || event.request.url.startsWith('/'))) {
          // Clone the response because it's a stream and can be consumed only once.
          await cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      } catch (error) {
        console.error('Service Worker: Fetch failed.', event.request.url, error);
        // If the fetch fails (e.g., user is offline), we let the browser handle the error.
        // A more advanced implementation could return a custom offline fallback page.
        throw error;
      }
    })
  );
});