import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "@tanstack/react-router";
import type { FunctionComponent } from "./common/types";
import type { TanstackRouter } from "./main";
import { TanStackRouterDevelopmentTools } from "./components/utils/development-tools/TanStackRouterDevelopmentTools";
import { queryClient } from "./lib/queryClient";

type AppProps = { router: TanstackRouter };

const App = ({ router }: AppProps): FunctionComponent => {
	return (
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
			{import.meta.env.DEV && import.meta.env.VITE_SHOW_DEVTOOLS === "true" && (
				<TanStackRouterDevelopmentTools
					initialIsOpen={false}
					position="bottom-left"
					router={router}
				/>
			)}
			{import.meta.env.DEV && import.meta.env.VITE_SHOW_DEVTOOLS === "true" && (
				<ReactQueryDevtools initialIsOpen={false} position="bottom" />
			)}
		</QueryClientProvider>
	);
};

export default App;
