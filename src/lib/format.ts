export function money(value: string | number): string {
	return new Intl.NumberFormat("uk-UA", {
		style: "currency",
		currency: "UAH",
		maximumFractionDigits: 2,
	}).format(Number(value));
}
export function date(value: string): string {
	return new Intl.DateTimeFormat("uk-UA").format(new Date(`${value}T12:00:00`));
}
export function today(): string {
	const now = new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function connectionState(
	start: string,
	end: string | null
): "active" | "closed" | "planned" {
	return start > today()
		? "planned"
		: end && end < today()
			? "closed"
			: "active";
}
