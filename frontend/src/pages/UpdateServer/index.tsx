import { IconDownload, IconSettings } from "@tabler/icons-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { checkVersion, triggerUpdate } from "src/api/backend";

const UpdateServer = () => {
	const { data, refetch, isFetching } = useQuery({
		queryKey: ["version-status"],
		queryFn: () => checkVersion(),
		refetchInterval: 60000,
	});

	const updateMutation = useMutation({
		mutationFn: triggerUpdate,
		onSuccess: () => {
			toast.success("Đã kích hoạt quá trình cập nhật! Đang chờ máy chủ reboot...");
			refetch();
		},
		onError: (err: any) => {
			toast.error(err.message || "Không thể trigger update");
		}
	});

	return (
		<div>
			<h2 className="mb-4">
				<IconSettings className="me-2" /> Update Server
			</h2>
			<div className="card">
				<div className="card-header">
					<h3 className="card-title">Docker Image Update Status</h3>
				</div>
				<div className="card-body">
					{data ? (
						<>
							<div className="mb-3">
								<strong>Phiên bản hiện tại:</strong> <span className="badge bg-secondary text-white ms-2">{data.current || "Unknown"}</span>
							</div>
							<div className="mb-3">
								<strong>Phiên bản mới nhất:</strong> <span className="badge bg-blue ms-2">{data.latest || "Unknown"}</span>
							</div>
							{data.updateRequested ? (
								<div className="alert alert-info border-0">
									<IconDownload className="me-2" /> Đang chờ tiến trình ngầm cập nhật hệ thống...
								</div>
							) : !data.updateAvailable ? (
								<div className="alert alert-success border-0">
									Máy chủ đang chạy phiên bản mới nhất.
								</div>
							) : (
								<button 
									className="btn btn-primary"
									onClick={() => updateMutation.mutate()}
									disabled={updateMutation.isPending || isFetching}
								>
									<IconDownload className="me-2" /> 
									{updateMutation.isPending ? "Đang xử lý..." : "Trigger Update Now"}
								</button>
							)}
							{data.body && (
								<div className="mt-4">
									<h5>Release Notes (Changelog):</h5>
									<pre className="bg-dark text-white p-3 rounded mt-2">{data.body}</pre>
								</div>
							)}
						</>
					) : (
						<div>Đang tải dữ liệu...</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default UpdateServer;
