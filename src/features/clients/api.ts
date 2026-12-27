import {
	type UseQueryResult,
	type UseMutationResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { apiClient, type ApiResponse } from "../../lib/axios";

import type { Client, ClientInput, PublicUser } from "../isp/types";
import type { AccountValues } from "../isp/schemas";

export const usersOptions = {
	queryKey: ["users"],
	queryFn: async ({
		signal,
	}: {
		signal: AbortSignal;
	}): Promise<Array<PublicUser>> =>
		(await apiClient.get<ApiResponse<Array<PublicUser>>>("/users", { signal }))
			.data.data,
};
export function useUsers(): UseQueryResult<Array<PublicUser>, Error> {
	return useQuery(usersOptions);
}
export function useClients(): UseQueryResult<Array<Client>, Error> {
	return useQuery({
		queryKey: ["clients"],
		queryFn: async ({ signal }): Promise<Array<Client>> =>
			(await apiClient.get<ApiResponse<Array<Client>>>("/clients", { signal }))
				.data.data,
	});
}
export function useClient(id: string): UseQueryResult<Client, Error> {
	return useQuery({
		queryKey: ["clients", id],
		queryFn: async ({ signal }): Promise<Client> =>
			(await apiClient.get<ApiResponse<Client>>(`/clients/${id}`, { signal }))
				.data.data,
	});
}
export function useSaveClient(
	id?: string
): UseMutationResult<Client, Error, ClientInput> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (data: ClientInput): Promise<Client> =>
			(id
				? await apiClient.patch<ApiResponse<Client>>(`/clients/${id}`, data)
				: await apiClient.post<ApiResponse<Client>>("/clients", data)
			).data.data,
		onSuccess: async (): Promise<void> => {
			await Promise.all([
				cache.invalidateQueries({ queryKey: ["clients"] }),
				cache.invalidateQueries({ queryKey: ["subscriptions"] }),
			]);
		},
	});
}
export function useDeleteClient(): UseMutationResult<void, Error, number> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (id: number): Promise<void> => {
			await apiClient.delete(`/clients/${id}`);
		},
		onSuccess: async (): Promise<void> => {
			await Promise.all([
				cache.invalidateQueries({ queryKey: ["clients"] }),
				cache.invalidateQueries({ queryKey: ["subscriptions"] }),
			]);
		},
	});
}
export function useCreateAccount(): UseMutationResult<
	PublicUser,
	Error,
	AccountValues
> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (data: AccountValues): Promise<PublicUser> => {
			await apiClient.post("/auth/register", data);
			await cache.invalidateQueries({ queryKey: ["users"] });
			const users = await cache.fetchQuery(usersOptions);
			const user = users.find((item) => item.email === data.email);
			if (!user)
				throw new Error(
					"Обліковий запис створено. Оновіть список користувачів."
				);
			return user;
		},
	});
}
