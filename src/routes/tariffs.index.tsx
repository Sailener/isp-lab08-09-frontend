import { createFileRoute } from "@tanstack/react-router";
import { TariffsPage } from "../features/tariffs/TariffsPage";

export const Route = createFileRoute("/tariffs/")({ component: TariffsPage });
