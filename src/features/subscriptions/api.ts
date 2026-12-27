import {
	type UseQueryResult,
	type UseMutationResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { apiClient, type ApiResponse } from "../../lib/axios";

import type { Subscription, SubscriptionInput } from "../isp/types";

export function useSubscriptions(): UseQueryResult<Array<Subscription>, Error> {
	return useQuery({
		queryKey: ["subscriptions"],
		queryFn: async ({ signal }): Promise<Array<Subscription>> =>
			(
				await apiClient.get<ApiResponse<Array<Subscription>>>(
					"/subscriptions",
					{ signal }
				)
			).data.data,
	});
}
export function useSubscription(
	id: string
): UseQueryResult<Subscription, Error> {
	return useQuery({
		queryKey: ["subscriptions", id],
		queryFn: async ({ signal }): Promise<Subscription> =>
			(
				await apiClient.get<ApiResponse<Subscription>>(`/subscriptions/${id}`, {
					signal,
				})
			).data.data,
	});
}
export function useSaveSubscription(
	id?: string
): UseMutationResult<Subscription, Error, SubscriptionInput> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (data: SubscriptionInput): Promise<Subscription> =>
			(id
				? await apiClient.patch<ApiResponse<Subscription>>(
						`/subscriptions/${id}`,
						data
					)
				: await apiClient.post<ApiResponse<Subscription>>(
						"/subscriptions",
						data
					)
			).data.data,
		onSuccess: async (): Promise<void> => {
			await cache.invalidateQueries({ queryKey: ["subscriptions"] });
		},
	});
}
export function useDeleteSubscription(): UseMutationResult<
	void,
	Error,
	number
> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (id: number): Promise<void> => {
			await apiClient.delete(`/subscriptions/${id}`);
		},
		onSuccess: async (): Promise<void> => {
			await cache.invalidateQueries({ queryKey: ["subscriptions"] });
		},
	});
}
