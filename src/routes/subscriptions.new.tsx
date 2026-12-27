import { createFileRoute } from "@tanstack/react-router";
import { SubscriptionFormPage } from "../features/subscriptions/SubscriptionFormPage";

export const Route = createFileRoute("/subscriptions/new")({
	component: SubscriptionFormPage,
});
