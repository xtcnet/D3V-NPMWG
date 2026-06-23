import https from "node:https";
import { ProxyAgent } from "proxy-agent";
import { debug, remoteVersion as logger } from "../logger.js";
import pjson from "../package.json" with { type: "json" };

// GitHub API: list commits one-per-page so the Link header's rel="last" page
// number equals the total commit count (Forgejo exposed this via x-total-count).
const VERSION_URL = "https://api.github.com/repos/xtcnet/D3V-NPMWG/commits?per_page=1&sha=master";

const internalRemoteVersion = {
	cache_timeout: 1000 * 60 * 15, // 15 minutes
	last_result: null,
	last_fetch_time: null,

	/**
	 * Fetch the latest version info, using a cached result if within the cache timeout period.
	 * @return {Promise<{current: string, latest: string, update_available: boolean}>} Version info
	 */
	get: async () => {
		try {
			if (
				!internalRemoteVersion.last_result ||
				!internalRemoteVersion.last_fetch_time ||
				Date.now() - internalRemoteVersion.last_fetch_time > internalRemoteVersion.cache_timeout
			) {
				const countStr = await internalRemoteVersion.fetchUrl(VERSION_URL);
				const count = parseInt(countStr, 10) || 0;
				
				if (count > 0) {
					const patch = count % 13;
					const minor = Math.floor(count / 13) % 13;
					const major = 1 + Math.floor(count / 169);
					internalRemoteVersion.last_result = {
						tag_name: `v${major}.${minor}.${patch}`,
						body: `Bản cập nhật trực tiếp theo Commit (${count} commits)`
					};
					internalRemoteVersion.last_fetch_time = Date.now();
				} else {
					throw new Error("Fetch returned 0 commits");
				}
			} else {
				debug(logger, "Using cached remote version result");
			}
		} catch (err) {
			logger.error(`Version check failed: ${err.message}`);
			// Fallback to locally known version if remote check fails
			if (!internalRemoteVersion.last_result) {
				internalRemoteVersion.last_result = {
					tag_name: "v1.0.0", // Fallback default
					body: "Không thể kết nối với máy chủ cập nhật."
				};
			}
		}

		let currentVersion = process.env.NPM_BUILD_VERSION;
		if (!currentVersion || currentVersion === "Unknown") {
			const version = pjson.version.split("-").shift().split(".");
			currentVersion = `v${version[0]}.${version[1]}.${version[2]}`;
		}
		currentVersion = currentVersion.toLowerCase();

		const latestVersion = internalRemoteVersion.last_result?.tag_name || currentVersion;
		const updateAvailable = internalRemoteVersion.compareVersions(currentVersion, latestVersion);

		return {
			current: currentVersion,
			latest: latestVersion,
			update_available: updateAvailable,
			body: internalRemoteVersion.last_result?.body || "Không có thông tin."
		};
	},

	fetchUrl: async (url) => {
		logger.info(`Fetching ${url}`);
		try {
			const response = await fetch(url, {
				headers: {
					"User-Agent": `D3V-Server v${pjson.version}`,
					Accept: "application/vnd.github+json"
				},
				signal: AbortSignal.timeout(30000) // Increase to 30s
			});
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}
			// GitHub paginates: with per_page=1 the last page number == total commits.
			const link = response.headers.get("link");
			const lastMatch = link && link.match(/[?&]page=(\d+)>;\s*rel="last"/);
			if (lastMatch) {
				return lastMatch[1];
			}
			// No Link header => repo has a single page (<=1 commit): count the items.
			const commits = await response.json();
			return String(Array.isArray(commits) ? commits.length : 0);
		} catch (err) {
			logger.error(`Fetch API error: ${err.message}`);
			throw err;
		}
	},

	compareVersions: (current, latest) => {
		const cleanCurrent = current.replace(/^v/, "");
		const cleanLatest = latest.replace(/^v/, "");

		const currentParts = cleanCurrent.split(".").map(Number);
		const latestParts = cleanLatest.split(".").map(Number);

		for (let i = 0; i < Math.max(currentParts.length, latestParts.length); i++) {
			const curr = currentParts[i] || 0;
			const lat = latestParts[i] || 0;

			if (lat > curr) return true;
			if (lat < curr) return false;
		}
		return false;
	},
};

export default internalRemoteVersion;
