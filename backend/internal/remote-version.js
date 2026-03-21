import https from "node:https";
import { ProxyAgent } from "proxy-agent";
import { debug, remoteVersion as logger } from "../logger.js";
import pjson from "../package.json" with { type: "json" };

const VERSION_URL = "https://src.d3v.ac/api/v1/repos/d3v/D3V-Server/releases/latest";

const internalRemoteVersion = {
	cache_timeout: 1000 * 60 * 15, // 15 minutes
	last_result: null,
	last_fetch_time: null,

	/**
	 * Fetch the latest version info, using a cached result if within the cache timeout period.
	 * @return {Promise<{current: string, latest: string, update_available: boolean}>} Version info
	 */
	get: async () => {
		if (
			!internalRemoteVersion.last_result ||
			!internalRemoteVersion.last_fetch_time ||
			Date.now() - internalRemoteVersion.last_fetch_time > internalRemoteVersion.cache_timeout
		) {
			const raw = await internalRemoteVersion.fetchUrl(VERSION_URL);
			const data = JSON.parse(raw);
			internalRemoteVersion.last_result = data;
			internalRemoteVersion.last_fetch_time = Date.now();
		} else {
			debug(logger, "Using cached remote version result");
		}

		const version = pjson.version.split("-").shift().split(".");
		const currentVersion = `v${version[0]}.${version[1]}.${version[2]}`;

		const latestVersion = internalRemoteVersion.last_result.name || internalRemoteVersion.last_result.tag_name || currentVersion;
		const updateAvailable = internalRemoteVersion.compareVersions(currentVersion, latestVersion);

		return {
			current: currentVersion,
			latest: latestVersion,
			update_available: updateAvailable,
			body: internalRemoteVersion.last_result.body || "Bản cập nhật mới không có ghi chú (No release notes provided)."
		};
	},

	fetchUrl: async (url) => {
		logger.info(`Fetching ${url}`);
		try {
			const response = await fetch(url, {
				headers: { "User-Agent": `D3V-Server v${pjson.version}` },
				signal: AbortSignal.timeout(10000)
			});
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}
			return await response.text();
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
