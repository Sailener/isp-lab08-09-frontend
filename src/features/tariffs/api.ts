import {
	type UseQueryResult,
	type UseMutationResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { apiClient, type ApiResponse } from "../../lib/axios";

import type { Tariff, TariffInput } from "../isp/types";

export function useTariffs(): UseQueryResult<Array<Tariff>, Error> {
	return useQuery({
		queryKey: ["tariffs"],
		queryFn: async ({ signal }): Promise<Array<Tariff>> =>
			(await apiClient.get<ApiResponse<Array<Tariff>>>("/tariffs", { signal }))
				.data.data,
	});
}
export function useTariff(id: string): UseQueryResult<Tariff, Error> {
	return useQuery({
		queryKey: ["tariffs", id],
		queryFn: async ({ signal }): Promise<Tariff> =>
			(await apiClient.get<ApiResponse<Tariff>>(`/tariffs/${id}`, { signal }))
				.data.data,
	});
}
export function useSaveTariff(
	id?: string
): UseMutationResult<Tariff, Error, TariffInput> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (data: TariffInput): Promise<Tariff> =>
			(id
				? await apiClient.patch<ApiResponse<Tariff>>(`/tariffs/${id}`, data)
				: await apiClient.post<ApiResponse<Tariff>>("/tariffs", data)
			).data.data,
		onSuccess: async (): Promise<void> => {
			await Promise.all([
				cache.invalidateQueries({ queryKey: ["tariffs"] }),
				cache.invalidateQueries({ queryKey: ["subscriptions"] }),
			]);
		},
	});
}
export function useDeleteTariff(): UseMutationResult<void, Error, number> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (id: number): Promise<void> => {
			await apiClient.delete(`/tariffs/${id}`);
		},
		onSuccess: async (): Promise<void> => {
			await cache.invalidateQueries({ queryKey: ["tariffs"] });
		},
	});
}
