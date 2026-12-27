import { QueryClient } from "@tanstack/react-query";
import axios from "axios";

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 30000,
			retry: (count, error): boolean =>
				count < 1 &&
				!(
					axios.isAxiosError(error) &&
					error.response &&
					error.response.status < 500
				),
		},
	},
});
