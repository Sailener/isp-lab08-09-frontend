import { Link } from "@tanstack/react-router";
import type { FunctionComponent } from "../common/types";
import { EmptyState } from "../components/ui/Shared";

export function NotFound(): FunctionComponent {
	return (
		<EmptyState
			description="Перевірте адресу або поверніться до робочого простору."
			title="Сторінку не знайдено"
			action={
				<Link className="button button-primary" to="/">
					До огляду мережі
				</Link>
			}
		/>
	);
}
