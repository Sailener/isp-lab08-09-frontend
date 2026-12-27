import type { FunctionComponent } from "../../common/types";

const paths = {
	network: "M12 3v5m-6 8 6-8 6 8M6 16h12M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6z",
	grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
	tariff:
		"M3 9a15 15 0 0 1 18 0M6 13a10 10 0 0 1 12 0M9 17a5 5 0 0 1 6 0M12 21h.01",
	users:
		"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
	link: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
	plus: "M12 5v14M5 12h14",
	search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
	edit: "m16 3 5 5M3 21l4-1L21 6a2 2 0 0 0-3-3L4 17z",
	trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
	arrow: "M5 12h14m-5-5 5 5-5 5",
	back: "M19 12H5m5-5-5 5 5 5",
	logout: "M9 21H3V3h6M10 12h11m-4-4 4 4-4 4",
	check: "m5 12 4 4L19 6",
	close: "m6 6 12 12M6 18 18 6",
	alert: "m12 3 10 18H2zM12 9v5M12 17h.01",
	menu: "M3 6h18M3 12h18M3 18h18",
};
export type IconName = keyof typeof paths;

export function Icon({
	name,
	className = "",
}: {
	name: IconName;
	className?: string;
}): FunctionComponent {
	return (
		<svg
			aria-hidden="true"
			className={`icon ${className}`}
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="1.7"
			viewBox="0 0 24 24"
		>
			<path d={paths[name]} />
		</svg>
	);
}
