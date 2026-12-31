/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { resolve } from '$app/paths';
import { self } from '$app/service-worker';

// One cache per deployment, so a new version never mixes with files from an old one.
const CACHE = `cache-${version}`;

// GitHub Pages deployment metadata isn't part of the app.
const appAssets = assets.filter(
	({ path }) => !path.split('/').some((part) => part.startsWith('.') || part === 'CNAME')
);

// Manifest paths are relative to the app's root; the root itself is the prerendered page.
const SHELL = resolve('/');
const ASSETS = [...immutable, ...appAssets, ...prerendered].map(({ path }) => SHELL + path);
const PRECACHED = new Set(ASSETS);

self.addEventListener('install', (event) => {
	// Fetch past the HTTP cache so a new version never precaches stale files.
	// The new worker then waits until the page asks it to take over (see `message`).
	async function addFilesToCache() {
		const cache = await caches.open(CACHE);
		await cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })));
	}

	event.waitUntil(addFilesToCache());
});

self.addEventListener('activate', (event) => {
	// Delete every older version's files, then take over open pages.
	async function deleteOldCaches() {
		for (const key of await caches.keys()) {
			if (key !== CACHE) await caches.delete(key);
		}
		await self.clients.claim();
	}

	event.waitUntil(deleteOldCaches());
});

/** @param {unknown} data */
const asksToTakeOver = (data) =>
	typeof data === 'object' && data !== null && 'type' in data && data.type === 'SKIP_WAITING';

self.addEventListener('message', (event) => {
	// `skipWaiting` never rejects.
	if (asksToTakeOver(event.data)) self.skipWaiting().catch(() => {});
});

/**
 * This version's own copy of what was asked for, if it is one of the app's files or pages.
 * @param {Cache} cache
 * @param {Request} request
 */
async function fromAppFiles(cache, request) {
	// The app's own files always come from this version's cache, never the network.
	const { pathname } = new URL(request.url);
	if (PRECACHED.has(pathname)) {
		const cached = await cache.match(pathname);
		if (cached) return cached;
	}

	// Page loads, including the installed app's start URL with a query, get the cached page.
	return request.mode === 'navigate' ? cache.match(SHELL) : undefined;
}

/**
 * Anything else goes to the network, falling back to the cache when offline.
 * @param {Cache} cache
 * @param {Request} request
 */
async function fromNetwork(cache, request) {
	try {
		return await fetch(request);
	} catch (error) {
		const cached = await cache.match(request);
		if (cached) return cached;
		throw error;
	}
}

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;

	// Other sites' requests, including the ad loader, AdSense, and its consent message, go
	// straight to the network: never cached, never answered by this worker.
	if (new URL(event.request.url).origin !== self.location.origin) return;

	async function respond() {
		const cache = await caches.open(CACHE);
		return (await fromAppFiles(cache, event.request)) ?? (await fromNetwork(cache, event.request));
	}

	event.respondWith(respond());
});
