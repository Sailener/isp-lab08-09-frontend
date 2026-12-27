import { z } from "zod";

const money = (min: number): z.ZodString =>
	z
		.string()
		.trim()
		.regex(
			/^(0|[1-9]\d*)(\.\d{1,2})?$/,
			"Вкажіть суму з точністю до двох знаків після крапки"
		)
		.refine(
			(value) => Number(value) >= min && Number(value) <= 1000000,
			`Сума має бути від ${min} до 1 000 000 грн`
		);
const integer = (min: number, max: number): z.ZodString =>
	z
		.string()
		.regex(/^\d+$/, "Вкажіть ціле число")
		.refine(
			(value) => Number(value) >= min && Number(value) <= max,
			`Значення має бути від ${min} до ${max.toLocaleString("uk-UA")}`
		);
const identifier = z.string().regex(/^[1-9]\d*$/, "Оберіть запис");

export const tariffSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, "Вкажіть назву тарифу")
		.max(100, "Максимум 100 символів"),
	price: money(0.01),
	speed: integer(1, 1000000),
	traffic_limit: z.union([z.literal(""), integer(0, 2147483647)]),
	is_active: z.boolean(),
});
export type TariffValues = z.infer<typeof tariffSchema>;

export const clientSchema = z.object({
	user_id: identifier,
	balance: money(0),
	address: z
		.string()
		.trim()
		.min(1, "Вкажіть адресу підключення")
		.max(255, "Максимум 255 символів"),
});
export type ClientValues = z.infer<typeof clientSchema>;

export const subscriptionSchema = z
	.object({
		client_id: identifier,
		tariff_id: identifier,
		start_date: z.iso.date("Вкажіть коректну дату початку"),
		end_date: z.union([
			z.literal(""),
			z.iso.date("Вкажіть коректну дату завершення"),
		]),
	})
	.refine(
		(value) => value.end_date === "" || value.end_date >= value.start_date,
		{
			path: ["end_date"],
			message: "Дата завершення не може бути раніше дати початку",
		}
	);
export type SubscriptionValues = z.infer<typeof subscriptionSchema>;

export const loginSchema = z.object({
	email: z.email("Вкажіть коректну електронну пошту").max(100),
	password: z.string().min(1, "Вкажіть пароль"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const accountSchema = z
	.object({
		email: z.email("Вкажіть коректну електронну пошту").max(100),
		password: z.string().min(4, "Пароль має містити щонайменше 4 символи"),
		passwordConfirm: z.string(),
	})
	.refine((value) => value.password === value.passwordConfirm, {
		path: ["passwordConfirm"],
		message: "Паролі не збігаються",
	});
export type AccountValues = z.infer<typeof accountSchema>;
