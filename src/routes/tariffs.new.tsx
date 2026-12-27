import { createFileRoute } from "@tanstack/react-router";
import { TariffFormPage } from "../features/tariffs/TariffFormPage";

export const Route = createFileRoute("/tariffs/new")({
	component: TariffFormPage,
});
