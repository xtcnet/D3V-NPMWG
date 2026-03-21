import express from "express";
import { existsSync } from "node:fs";
import si from "systeminformation";
import internalReport from "../internal/report.js";
import jwtdecode from "../lib/express/jwt-decode.js";
import { debug, express as logger } from "../logger.js";

const router = express.Router({
	caseSensitive: true,
	strict: true,
	mergeParams: true,
});

const KNOWN_SERVICE_NAMES = new Map([
	["d3v-npmwg", "Gateway"],
	["d3v-blog", "Blog"],
	["forgejo", "Forgejo"],
	["forgejo-runner", "Forgejo Runner"],
]);

function roundMetric(value, digits = 2) {
	const numericValue = Number(value);
	if (!Number.isFinite(numericValue)) {
		return 0;
	}
	return Number(numericValue.toFixed(digits));
}

function parseProcessKilobytes(value) {
	const numericValue = Number.parseInt(`${value}`, 10);
	if (!Number.isFinite(numericValue)) {
		return 0;
	}
	return numericValue * 1024;
}

function sanitizeProcessCommand(command, fallbackName = "process") {
	const rawCommand = `${command || ""}`.trim();
	if (!rawCommand) {
		return fallbackName;
	}

	if (rawCommand.startsWith('"')) {
		const closingQuote = rawCommand.indexOf('"', 1);
		if (closingQuote > 1) {
			return rawCommand.slice(1, closingQuote);
		}
	}

	return rawCommand.split(/\s+/)[0] || fallbackName;
}

function getActiveNetworkStats(networkStats = []) {
	return networkStats.find((entry) => entry.operstate === "up" && entry.iface !== "lo") || networkStats[0] || {};
}

async function getSystemSummary() {
	const [cpuTotal, cpuInfo, memData, networkStats, fsData] = await Promise.all([
		si.currentLoad(),
		si.cpu(),
		si.mem(),
		si.networkStats("*"),
		si.fsSize(),
	]);

	const activeNet = getActiveNetworkStats(networkStats);
	const totalStorage = fsData.reduce((acc, disk) => acc + (disk.size || 0), 0);
	const usedStorage = fsData.reduce((acc, disk) => acc + (disk.used || 0), 0);
	const storagePercent = totalStorage > 0 ? Math.round((usedStorage / totalStorage) * 100) : 0;

	return {
		cpu: Math.round(cpuTotal.currentLoad),
		cpuName: cpuInfo.brand || cpuInfo.manufacturer || `CPU Core(s)`,
		memory: Math.round((memData.active / memData.total) * 100),
		memoryTotal: memData.total,
		memoryActive: memData.active,
		storage: storagePercent,
		storageTotal: totalStorage,
		storageUsed: usedStorage,
		networkRx: roundMetric((activeNet.rx_sec || 0) / 1024 / 1024 * 8),
		networkTx: roundMetric((activeNet.tx_sec || 0) / 1024 / 1024 * 8),
	};
}

async function getProcessFallback() {
	const processData = await si.processes();

	return processData.list
		.sort((left, right) => {
			if (right.memRss !== left.memRss) {
				return right.memRss - left.memRss;
			}
			return right.cpu - left.cpu;
		})
		.slice(0, 15)
		.map((process) => ({
			containerName: "gateway-context",
			serviceName: "Gateway Context",
			command: sanitizeProcessCommand(process.command || process.name, process.name),
			user: process.user,
			pidHost: `${process.pid}`,
			state: process.state,
			elapsed: process.started,
			rssBytes: process.memRss || 0,
			virtualBytes: process.memVsz || 0,
		}));
}

async function getContainerResources() {
	const dockerSocketMounted = existsSync("/var/run/docker.sock");
	const warnings = [];

	if (!dockerSocketMounted) {
		warnings.push("Docker socket is not mounted in the Gateway container.");
		return {
			dockerAvailable: false,
			dockerSocketMounted,
			services: [],
			processes: await getProcessFallback(),
			warnings,
		};
	}

	try {
		const containers = await si.dockerContainers(true);
		const stats = containers.length ? await si.dockerContainerStats(containers.map((container) => container.id).join(",")) : [];

		const statsById = new Map(stats.map((entry) => [entry.id, entry]));
		const processEntries = await Promise.all(
			containers
				.filter((container) => container.state === "running")
				.map(async (container) => {
					try {
						return [container.id, await si.dockerContainerProcesses(container.id)];
					} catch {
						return [container.id, []];
					}
				}),
		);
		const processesById = new Map(processEntries);

		const services = containers
			.map((container) => {
				const statsEntry = statsById.get(container.id);
				const processes = processesById.get(container.id) || [];

				return {
					id: container.id,
					name: container.name,
					serviceName: KNOWN_SERVICE_NAMES.get(container.name) || container.name,
					state: container.state,
					image: container.image,
					startedAt: container.startedAt,
					cpuPercent: roundMetric(statsEntry?.cpuPercent),
					memUsage: statsEntry?.memUsage || 0,
					memLimit: statsEntry?.memLimit || 0,
					memPercent: roundMetric(statsEntry?.memPercent),
					pids: statsEntry?.pids || processes.length,
					networkRx: statsEntry?.netIO?.rx || 0,
					networkTx: statsEntry?.netIO?.wx || 0,
					blockRead: statsEntry?.blockIO?.r || 0,
					blockWrite: statsEntry?.blockIO?.w || 0,
				};
			})
			.sort((left, right) => {
				if (left.state !== right.state) {
					return left.state === "running" ? -1 : 1;
				}
				return left.serviceName.localeCompare(right.serviceName);
			});

		const processes = containers
			.filter((container) => container.state === "running")
			.flatMap((container) =>
				(processesById.get(container.id) || []).map((process) => ({
					containerName: container.name,
					serviceName: KNOWN_SERVICE_NAMES.get(container.name) || container.name,
					command: sanitizeProcessCommand(process.command, process.command),
					user: process.user,
					pidHost: process.pidHost,
					state: process.stat,
					elapsed: process.elapsed,
					rssBytes: parseProcessKilobytes(process.rss),
					virtualBytes: parseProcessKilobytes(process.vsz),
				})),
			)
			.sort((left, right) => {
				if (right.rssBytes !== left.rssBytes) {
					return right.rssBytes - left.rssBytes;
				}
				return left.serviceName.localeCompare(right.serviceName);
			})
			.slice(0, 30);

		return {
			dockerAvailable: true,
			dockerSocketMounted,
			services,
			processes,
			warnings,
		};
	} catch (err) {
		warnings.push("Docker container statistics are unavailable.");
		return {
			dockerAvailable: false,
			dockerSocketMounted,
			services: [],
			processes: await getProcessFallback(),
			warnings,
			error: err instanceof Error ? err.message : `${err}`,
		};
	}
}

router
	.route("/hosts")
	.options((_, res) => {
		res.sendStatus(204);
	})
	.all(jwtdecode())

	/**
	 * GET /reports/hosts
	 */
	.get(async (req, res, next) => {
		try {
			const data = await internalReport.getHostsReport(res.locals.access);
			res.status(200).send(data);
		} catch (err) {
			debug(logger, `${req.method.toUpperCase()} ${req.path}: ${err}`);
			next(err);
		}
	});

	/**
	 * GET /reports/system
	 */
router
	.route("/system")
	.options((_, res) => {
		res.sendStatus(204);
	})
	.all(jwtdecode())
	.get(async (req, res, next) => {
		try {
			res.status(200).json(await getSystemSummary());
		} catch (err) {
			debug(logger, `${req.method.toUpperCase()} ${req.path}: ${err}`);
			next(err);
		}
	});

router
	.route("/system/resources")
	.options((_, res) => {
		res.sendStatus(204);
	})
	.all(jwtdecode())
	.get(async (req, res, next) => {
		try {
			const [summary, resources] = await Promise.all([getSystemSummary(), getContainerResources()]);
			res.status(200).json({
				sampledAt: new Date().toISOString(),
				summary,
				...resources,
			});
		} catch (err) {
			debug(logger, `${req.method.toUpperCase()} ${req.path}: ${err}`);
			next(err);
		}
	});

export default router;
