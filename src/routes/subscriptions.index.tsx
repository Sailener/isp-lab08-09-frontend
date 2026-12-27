import { createFileRoute } from "@tanstack/react-router";
import { SubscriptionsPage } from "../features/subscriptions/SubscriptionsPage";

export const Route = createFileRoute("/subscriptions/")({
	component: SubscriptionsPage,
});
