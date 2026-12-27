import { createRootRoute } from "@tanstack/react-router";
import { RootLayout } from "../components/layout/RootLayout";
import { NotFound } from "../pages/NotFound";

export const Route = createRootRoute({
	component: RootLayout,
	notFoundComponent: NotFound,
});
