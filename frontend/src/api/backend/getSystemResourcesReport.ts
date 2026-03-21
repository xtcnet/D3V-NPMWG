import * as api from "./base";

export interface SystemResourceSummary {
	cpu: number;
	cpuName?: string;
	memory: number;
	memoryTotal: number;
	memoryActive: number;
	storage: number;
	storageTotal: number;
	storageUsed: number;
	networkRx: number;
	networkTx: number;
}

export interface ServiceResourceRow {
	id: string;
	name: string;
	serviceName: string;
	state: string;
	image: string;
	startedAt: string;
	cpuPercent: number;
	memUsage: number;
	memLimit: number;
	memPercent: number;
	pids: number;
	networkRx: number;
	networkTx: number;
	blockRead: number;
	blockWrite: number;
}

export interface ProcessResourceRow {
	containerName: string;
	serviceName: string;
	command: string;
	user: string;
	pidHost: string;
	state: string;
	elapsed: string;
	rssBytes: number;
	virtualBytes: number;
}

export interface SystemResourcesReport {
	sampledAt: string;
	dockerAvailable: boolean;
	dockerSocketMounted: boolean;
	summary: SystemResourceSummary;
	services: ServiceResourceRow[];
	processes: ProcessResourceRow[];
	warnings: string[];
	error?: string;
}

export async function getSystemResourcesReport(): Promise<SystemResourcesReport> {
	return await api.get({
		url: "/reports/system/resources",
	});
}
