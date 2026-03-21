import * as api from "./base";

export async function triggerUpdate(): Promise<{ success: boolean; message: string }> {
	return await api.post({
		url: "/version/update",
	});
}
