import { createFileRoute } from "@tanstack/react-router";
import { TariffEditPage } from "../features/tariffs/TariffFormPage";

export const Route = createFileRoute("/tariffs/$tariffId")({
	component: TariffEditPage,
});
