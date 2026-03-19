import {
	IconArrowsCross,
	IconAlertTriangle,
	IconBolt,
	IconBoltOff,
	IconCpu,
	IconDisc,
	IconListDetails,
	IconNetwork,
	IconServer,
	IconFolder
} from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getWgDashboardStats } from "src/api/backend/wireguard";
import { HasPermission } from "src/components";
import { useHostReport, useSystemResources } from "src/hooks";
import { T } from "src/locale";
import {
	DEAD_HOSTS,
	PROXY_HOSTS,
	REDIRECTION_HOSTS,
	STREAMS,
	VIEW,
} from "src/modules/Permissions";

function formatBytes(bytes: number | null, unit?: string): string {
	if (bytes === null || bytes === 0) return unit ? `0.00 ${unit}` : "0 B";
	const k = 1024;
	const sizes = ["B", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
	let i: number;
	if (unit) {
		i = sizes.indexOf(unit.toUpperCase());
		if (i === -1) i = Math.floor(Math.log(bytes) / Math.log(k));
	} else {
		i = Math.floor(Math.log(bytes) / Math.log(k));
	}
	return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatPercent(value?: number | null): string {
	if (typeof value !== "number" || Number.isNaN(value)) {
		return "0%";
	}
	return `${value.toFixed(1)}%`;
}

function formatDateTime(value?: string | null): string {
	if (!value) {
		return "-";
	}
	const parsedDate = new Date(value);
	if (Number.isNaN(parsedDate.getTime())) {
		return value;
	}
	return parsedDate.toLocaleString();
}

function getStateBadgeClass(state?: string): string {
	switch ((state || "").toLowerCase()) {
		case "running":
			return "bg-green-lt text-green";
		case "paused":
			return "bg-yellow-lt text-yellow";
		case "exited":
		case "dead":
			return "bg-red-lt text-red";
		default:
			return "bg-secondary-lt text-secondary";
	}
}

function getFriendlyProcessLabel(command: string, serviceName: string): string {
	const normalizedCommand = (command || "").toLowerCase();
	const normalizedService = (serviceName || "").toLowerCase();

	if (normalizedService === "gateway") {
		if (normalizedCommand.includes("node") && normalizedCommand.includes("index.js")) {
			return "Gateway Backend (Node.js)";
		}
		if (normalizedCommand.includes("nginx: master process")) {
			return "Gateway Nginx Master";
		}
		if (normalizedCommand.includes("nginx: worker process")) {
			return "Gateway Nginx Worker";
		}
	}

	if (normalizedService === "blog" && normalizedCommand.includes("nginx")) {
		return "Blog Nginx";
	}

	if (normalizedService === "forgejo") {
		if (normalizedCommand.includes("forgejo web")) {
			return "Forgejo Web";
		}
		if (normalizedCommand.includes("ssh")) {
			return "Forgejo SSH";
		}
	}

	if (normalizedService === "forgejo runner") {
		return "Forgejo Runner";
	}

	return command || serviceName || "Unknown process";
}

const Dashboard = () => {
	const { data: hostReport } = useHostReport();
	const { data: systemResources } = useSystemResources();
	const navigate = useNavigate();

	const { data: wgStats } = useQuery({
		queryKey: ["wg-dashboard-stats"],
		queryFn: getWgDashboardStats,
		refetchInterval: 10000
	});

	return (
		<div>
			<h2>
				<T id="dashboard" />
			</h2>
			<div className="row row-deck row-cards">
				<div className="col-12 my-4">
					<div className="row row-cards">
						<HasPermission section={PROXY_HOSTS} permission={VIEW} hideError>
							<div className="col-sm-6 col-lg-3">
								<a
									href="/nginx/proxy"
									className="card card-sm card-link card-link-pop"
									onClick={(e) => {
										e.preventDefault();
										navigate("/nginx/proxy");
									}}
								>
									<div className="card-body">
										<div className="row align-items-center">
											<div className="col-auto">
												<span className="bg-green text-white avatar">
													<IconBolt />
												</span>
											</div>
											<div className="col">
												<div className="font-weight-medium">
													<T id="proxy-hosts.count" data={{ count: hostReport?.proxy }} />
												</div>
											</div>
										</div>
									</div>
								</a>
							</div>
						</HasPermission>
						<HasPermission section={REDIRECTION_HOSTS} permission={VIEW} hideError>
							<div className="col-sm-6 col-lg-3">
								<a
									href="/nginx/redirection"
									className="card card-sm card-link card-link-pop"
									onClick={(e) => {
										e.preventDefault();
										navigate("/nginx/redirection");
									}}
								>
									<div className="card-body">
										<div className="row align-items-center">
											<div className="col-auto">
												<span className="bg-yellow text-white avatar">
													<IconArrowsCross />
												</span>
											</div>
											<div className="col">
												<T
													id="redirection-hosts.count"
													data={{ count: hostReport?.redirection }}
												/>
											</div>
										</div>
									</div>
								</a>
							</div>
						</HasPermission>
						<HasPermission section={STREAMS} permission={VIEW} hideError>
							<div className="col-sm-6 col-lg-3">
								<a
									href="/nginx/stream"
									className="card card-sm card-link card-link-pop"
									onClick={(e) => {
										e.preventDefault();
										navigate("/nginx/stream");
									}}
								>
									<div className="card-body">
										<div className="row align-items-center">
											<div className="col-auto">
												<span className="bg-blue text-white avatar">
													<IconDisc />
												</span>
											</div>
											<div className="col">
												<T id="streams.count" data={{ count: hostReport?.stream }} />
											</div>
										</div>
									</div>
								</a>
							</div>
						</HasPermission>
						<HasPermission section={DEAD_HOSTS} permission={VIEW} hideError>
							<div className="col-sm-6 col-lg-3">
								<a
									href="/nginx/404"
									className="card card-sm card-link card-link-pop"
									onClick={(e) => {
										e.preventDefault();
										navigate("/nginx/404");
									}}
								>
									<div className="card-body">
										<div className="row align-items-center">
											<div className="col-auto">
												<span className="bg-red text-white avatar">
													<IconBoltOff />
												</span>
											</div>
											<div className="col">
												<T id="dead-hosts.count" data={{ count: hostReport?.dead }} />
											</div>
										</div>
									</div>
								</a>
							</div>
						</HasPermission>
						{/* WireGuard Servers */}
						<div className="col-sm-6 col-lg-3">
							<a
								href="/wireguard"
								className="card card-sm card-link card-link-pop"
								onClick={(e) => {
									e.preventDefault();
									navigate("/wireguard");
								}}
							>
								<div className="card-body">
									<div className="row align-items-center">
										<div className="col-auto">
											<span className="bg-purple text-white avatar">
												<IconServer />
											</span>
										</div>
										<div className="col">
											<div className="font-weight-medium">
												<T id="wireguard-servers.count" data={{ count: hostReport?.wgServers ?? 0 }} />
											</div>
										</div>
									</div>
								</div>
							</a>
						</div>
						{/* WireGuard Clients */}
						<div className="col-sm-6 col-lg-3">
							<a
								href="/wireguard"
								className="card card-sm card-link card-link-pop"
								onClick={(e) => {
									e.preventDefault();
									navigate("/wireguard");
								}}
							>
								<div className="card-body">
									<div className="row align-items-center">
										<div className="col-auto">
											<span className="bg-cyan text-white avatar">
												<IconNetwork />
											</span>
										</div>
										<div className="col">
											<div className="font-weight-medium">
												<T id="wireguard-clients.count" data={{ count: hostReport?.wgClients ?? 0 }} />
											</div>
										</div>
									</div>
								</div>
							</a>
						</div>
					</div>
				</div>
			</div>

			<div className="mt-4 mb-4">
				<h3 className="mb-3">
					<IconCpu className="me-2 text-muted" size={24} />
					Server Resource Overview
				</h3>
				{systemResources?.warnings?.length ? (
					<div className="alert alert-warning" role="alert">
						<div className="d-flex">
							<div>
								<IconAlertTriangle size={18} className="me-2" />
							</div>
							<div>
								<div className="fw-bold">Resource collection note</div>
								<div>{systemResources.warnings.join(" ")}</div>
								{!systemResources.dockerAvailable ? (
									<div className="small text-muted mt-1">
										Run `Gateway -&gt; Update Gateway` after upgrading `install.sh` so the dashboard can read Docker-backed service statistics.
									</div>
								) : null}
							</div>
						</div>
					</div>
				) : null}
				<div className="row row-cards mb-3">
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="subheader">CPU Load</div>
								<div className="h1 mb-0">{systemResources?.summary.cpu ?? 0}%</div>
							</div>
						</div>
					</div>
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="subheader">Memory</div>
								<div className="h1 mb-0">{systemResources?.summary.memory ?? 0}%</div>
								<div className="text-muted small">
									{formatBytes(systemResources?.summary.memoryActive ?? 0, "GB")} / {formatBytes(systemResources?.summary.memoryTotal ?? 0, "GB")}
								</div>
							</div>
						</div>
					</div>
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="subheader">Storage</div>
								<div className="h1 mb-0">{systemResources?.summary.storage ?? 0}%</div>
								<div className="text-muted small">
									{formatBytes(systemResources?.summary.storageUsed ?? 0, "GB")} / {formatBytes(systemResources?.summary.storageTotal ?? 0, "GB")}
								</div>
							</div>
						</div>
					</div>
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="subheader">Network</div>
								<div className="h1 mb-0">
									↓ {systemResources?.summary.networkRx ?? 0}
								</div>
								<div className="text-muted small">↑ {systemResources?.summary.networkTx ?? 0} Mbps</div>
							</div>
						</div>
					</div>
				</div>
				<div className="row row-cards">
					<div className="col-12">
						<div className="card">
							<div className="card-header">
								<h3 className="card-title">
									<IconServer size={18} className="me-2 text-muted" />
									Service Resource Usage
								</h3>
							</div>
							<div className="table-responsive">
								<table className="table table-vcenter card-table">
									<thead>
										<tr>
											<th>Service</th>
											<th>Status</th>
											<th>CPU</th>
											<th>Memory</th>
											<th>PIDs</th>
											<th>Network</th>
											<th>Started</th>
										</tr>
									</thead>
									<tbody>
										{systemResources?.services?.length ? (
											systemResources.services.map((service) => (
												<tr key={service.id}>
													<td>
														<div className="fw-bold">{service.serviceName}</div>
														<div className="text-muted small">{service.name}</div>
													</td>
													<td>
														<span className={`badge ${getStateBadgeClass(service.state)}`}>{service.state}</span>
													</td>
													<td>{formatPercent(service.cpuPercent)}</td>
													<td>
														<div>{formatBytes(service.memUsage)}</div>
														<div className="text-muted small">{formatPercent(service.memPercent)}</div>
													</td>
													<td>{service.pids}</td>
													<td>
														<div>↓ {formatBytes(service.networkRx)}</div>
														<div className="text-muted small">↑ {formatBytes(service.networkTx)}</div>
													</td>
													<td className="text-muted small">{formatDateTime(service.startedAt)}</td>
												</tr>
											))
										) : (
											<tr>
												<td colSpan={7} className="text-muted text-center py-4">
													No service resource data available yet.
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>
						</div>
					</div>
					<div className="col-12">
						<div className="card">
							<div className="card-header">
								<h3 className="card-title">
									<IconListDetails size={18} className="me-2 text-muted" />
									Top Processes
								</h3>
							</div>
							<div className="table-responsive">
								<table className="table table-vcenter card-table">
									<thead>
										<tr>
											<th>Process</th>
											<th>Service</th>
											<th>RSS</th>
											<th>PID</th>
										</tr>
									</thead>
									<tbody>
										{systemResources?.processes?.length ? (
											systemResources.processes.slice(0, 10).map((process) => (
												<tr key={`${process.containerName}-${process.pidHost}-${process.command}`}>
													<td>
														<div className="fw-bold text-truncate" title={process.command}>
															<IconCpu size={14} className="me-1 text-muted" />
															{getFriendlyProcessLabel(process.command, process.serviceName)}
														</div>
														<div className="text-muted small text-truncate" title={process.command}>
															{process.command}
														</div>
													</td>
													<td>
														<div>{process.serviceName}</div>
														<div className="text-muted small">{process.state || "-"}</div>
													</td>
													<td>{formatBytes(process.rssBytes)}</td>
													<td>{process.pidHost}</td>
												</tr>
											))
										) : (
											<tr>
												<td colSpan={4} className="text-muted text-center py-4">
													No process data available yet.
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* ====== WireGuard Extended Analytics ====== */}
			<div className="mt-4 mb-4">
				<h3 className="mb-3"><IconNetwork className="me-2 text-muted" size={24} />WireGuard Global Analytics</h3>
				<div className="row row-cards">
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="d-flex align-items-center">
									<div className="subheader">Total Storage Utilized</div>
								</div>
								<div className="h1 mb-3">{((wgStats?.totalStorageBytes || 0) / (1024 * 1024 * 1024)).toFixed(2)} GB</div>
								<div className="d-flex mb-2">
									<div className="text-muted small"><IconFolder size={14} className="me-1"/> Encrypted Partition Capacity</div>
								</div>
							</div>
						</div>
					</div>
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="d-flex align-items-center">
									<div className="subheader">Global Traffic Transfer</div>
								</div>
								<div className="h1 mb-3 text-blue">{formatBytes((wgStats?.totalTransferRx || 0) + (wgStats?.totalTransferTx || 0), "GB")}</div>
								<div className="d-flex mb-2">
									<div className="text-muted small">
										↓ {formatBytes(wgStats?.totalTransferRx || 0, "GB")} | ↑ {formatBytes(wgStats?.totalTransferTx || 0, "GB")}
									</div>
								</div>
							</div>
						</div>
					</div>
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="d-flex align-items-center">
									<div className="subheader">Active Connectivity</div>
								</div>
								<div className="h1 mb-3 text-green">{wgStats?.online24h || 0} Clients</div>
								<div className="d-flex mb-2">
									<div className="text-muted small">Online past 24 hours</div>
								</div>
							</div>
						</div>
					</div>
					<div className="col-sm-6 col-lg-3">
						<div className="card">
							<div className="card-body">
								<div className="d-flex align-items-center">
									<div className="subheader">Extended Retention</div>
								</div>
								<div className="h1 mb-3">{wgStats?.online7d || 0} <span className="text-muted fs-4">/ {wgStats?.online30d || 0}</span></div>
								<div className="d-flex mb-2">
									<div className="text-muted small">7 Days / 30 Days Trend</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>

		</div>
	);
};

export default Dashboard;
