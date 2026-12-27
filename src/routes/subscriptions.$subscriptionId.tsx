import { createFileRoute } from "@tanstack/react-router";
import { SubscriptionEditPage } from "../features/subscriptions/SubscriptionFormPage";

export const Route = createFileRoute("/subscriptions/$subscriptionId")({
	component: SubscriptionEditPage,
});
