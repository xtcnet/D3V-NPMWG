import { useQuery } from "@tanstack/react-query";
import { getSystemResourcesReport, type SystemResourcesReport } from "src/api/backend/getSystemResourcesReport";

const fetchSystemResources = () => getSystemResourcesReport();

const useSystemResources = (options = {}) => {
	return useQuery<SystemResourcesReport, Error>({
		queryKey: ["system-resources-report"],
		queryFn: fetchSystemResources,
		refetchOnWindowFocus: false,
		retry: 2,
		refetchInterval: 15 * 1000,
		staleTime: 14 * 1000,
		...options,
	});
};

export { fetchSystemResources, useSystemResources };
