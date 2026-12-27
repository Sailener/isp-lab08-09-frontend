import { createFileRoute } from "@tanstack/react-router";
import { ClientFormPage } from "../features/clients/ClientFormPage";

export const Route = createFileRoute("/clients/new")({
	component: ClientFormPage,
});
