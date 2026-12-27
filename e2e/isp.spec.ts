import { expect, test } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";

const api = "http://localhost:4000/v1";
interface Envelope<T> {
	data: T;
}
interface User {
	id: number;
	email: string;
}
interface Client {
	id: number;
	user_id: number;
}
interface Tariff {
	id: number;
	name: string;
}
interface Subscription {
	id: number;
	client_id: number;
}

async function login(page: Page): Promise<void> {
	await page.goto("/login");
	await page
		.getByLabel("Електронна пошта", { exact: true })
		.fill("admin@admin.com");
	await page.getByLabel("Пароль", { exact: true }).fill("pass1");
	await page.getByRole("button", { name: "Увійти", exact: true }).click();
	await expect(
		page.getByRole("heading", { name: "Огляд мережі", exact: true })
	).toBeVisible();
}
async function section(page: Page, name: string): Promise<void> {
	await page
		.getByRole("navigation", { name: "Головна навігація" })
		.getByRole("link", { name, exact: true })
		.click();
}
async function cleanup(
	request: APIRequestContext,
	email: string,
	name: string
): Promise<void> {
	const response = await request.post(`${api}/auth/login`, {
		data: { email: "admin@admin.com", password: "pass1" },
	});
	const { data: token } = (await response.json()) as Envelope<string>;
	const headers = { Authorization: token };
	async function list<T>(path: string): Promise<Array<T>> {
		const result = await request.get(`${api}/${path}`, { headers });
		const value = (await result.json()) as Envelope<Array<T>>;
		return value.data;
	}
	const users = (await list<User>("users")).filter(
		(user) => user.email === email
	);
	const clients = (await list<Client>("clients")).filter((client) =>
		users.some((user) => user.id === client.user_id)
	);
	for (const item of (await list<Subscription>("subscriptions")).filter(
		(subscription) =>
			clients.some((client) => client.id === subscription.client_id)
	))
		await request.delete(`${api}/subscriptions/${item.id}`, { headers });
	for (const item of clients)
		await request.delete(`${api}/clients/${item.id}`, { headers });
	for (const item of (await list<Tariff>("tariffs")).filter(
		(tariff) => tariff.name === name
	))
		await request.delete(`${api}/tariffs/${item.id}`, { headers });
	for (const item of users)
		await request.delete(`${api}/users/${item.id}`, { headers });
}

test("full CRUD through the UI, joined data, cache refresh and FK errors", async ({
	page,
	request,
	browserName,
}) => {
	const stamp = `${browserName}-${Date.now()}`;
	const tariffName = `E2E ${stamp}`;
	const email = `e2e.${stamp}@example.com`;
	const errors: Array<string> = [];
	page.on("pageerror", (error) => {
		errors.push(error.message);
	});
	try {
		await login(page);
		await section(page, "Тарифи");
		await page.getByRole("link", { name: "Новий тариф", exact: true }).click();
		await page.getByLabel("Назва тарифу", { exact: true }).fill(tariffName);
		await page
			.getByLabel("Вартість на місяць, грн", { exact: true })
			.fill("249.99");
		await page.getByLabel("Швидкість, Мбіт/с", { exact: true }).fill("500");
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		let tariffRow = page.getByRole("row").filter({ hasText: tariffName });
		await expect(tariffRow).toContainText("249,99");
		await expect(tariffRow).toContainText("Безліміт");

		await section(page, "Клієнти");
		await page.getByRole("link", { name: "Новий клієнт", exact: true }).click();
		await page
			.getByRole("button", { name: "Створити обліковий запис", exact: true })
			.click();
		const account = page.getByRole("dialog", { name: "Новий обліковий запис" });
		await account.getByLabel("Електронна пошта", { exact: true }).fill(email);
		await account.getByLabel("Пароль", { exact: true }).fill("E2ePass1");
		await account
			.getByLabel("Підтвердження пароля", { exact: true })
			.fill("E2ePass1");
		await account
			.getByRole("button", { name: "Створити обліковий запис", exact: true })
			.click();
		await expect(account).not.toBeVisible();
		await expect(
			page.getByLabel("Користувач", { exact: true }).locator("option:checked")
		).toContainText(email);
		await page
			.getByLabel("Адреса підключення", { exact: true })
			.fill(`Київ, ${stamp}`);
		await page.getByLabel("Баланс, грн", { exact: true }).fill("100.00");
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		let clientRow = page.getByRole("row").filter({ hasText: email });
		await expect(clientRow).toContainText("100,00");
		await clientRow
			.getByRole("link", { name: `Редагувати клієнта ${email}` })
			.click();
		await page.getByLabel("Баланс, грн", { exact: true }).fill("125.50");
		await page
			.getByLabel("Адреса підключення", { exact: true })
			.fill(`Львів, ${stamp}`);
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		clientRow = page.getByRole("row").filter({ hasText: email });
		await expect(clientRow).toContainText("125,50");
		await expect(clientRow).toContainText("Львів");

		await section(page, "Підключення");
		await page
			.getByRole("link", { name: "Нове підключення", exact: true })
			.click();
		const clientOption = await page
			.getByLabel("Клієнт", { exact: true })
			.locator("option")
			.filter({ hasText: email })
			.getAttribute("value");
		const tariffOption = await page
			.getByLabel("Тариф", { exact: true })
			.locator("option")
			.filter({ hasText: tariffName })
			.getAttribute("value");
		await page
			.getByLabel("Клієнт", { exact: true })
			.selectOption(clientOption ?? "");
		await page
			.getByLabel("Тариф", { exact: true })
			.selectOption(tariffOption ?? "");
		await page.getByLabel("Дата початку", { exact: true }).fill("2026-01-01");
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		let connectionRow = page.getByRole("row").filter({ hasText: email });
		await expect(connectionRow).toContainText(tariffName);
		await expect(connectionRow).toContainText("Львів");
		await connectionRow
			.getByRole("link", { name: `Редагувати підключення ${email}` })
			.click();
		await page.reload();
		await expect(
			page.getByRole("heading", {
				name: "Редагування підключення",
				exact: true,
			})
		).toBeVisible();
		await page
			.getByLabel("Дата завершення", { exact: true })
			.fill("2025-12-31");
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		await expect(
			page.getByText("Дата завершення не може бути раніше дати початку", {
				exact: true,
			})
		).toBeVisible();
		await page
			.getByLabel("Дата завершення", { exact: true })
			.fill("2026-12-31");
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		connectionRow = page.getByRole("row").filter({ hasText: email });
		await expect(connectionRow).toContainText("31.12.2026");

		await section(page, "Тарифи");
		tariffRow = page.getByRole("row").filter({ hasText: tariffName });
		await tariffRow
			.getByRole("link", { name: `Редагувати тариф ${tariffName}` })
			.click();
		await page
			.getByLabel("Вартість на місяць, грн", { exact: true })
			.fill("349.99");
		await page.getByLabel("Швидкість, Мбіт/с", { exact: true }).fill("700");
		await page.getByLabel("Ліміт трафіку, ГБ", { exact: true }).fill("0");
		await page.getByRole("button", { name: "Зберегти", exact: true }).click();
		await expect(
			page.getByRole("row").filter({ hasText: tariffName })
		).toContainText("0 ГБ");
		await section(page, "Підключення");
		connectionRow = page.getByRole("row").filter({ hasText: email });
		await expect(connectionRow).toContainText("349,99");
		await expect(connectionRow).toContainText("700 Мбіт/с");

		await section(page, "Тарифи");
		await page
			.getByRole("button", {
				name: `Видалити тариф ${tariffName}`,
				exact: true,
			})
			.click();
		const tariffDialog = page.getByRole("dialog", { name: "Видалити тариф?" });
		await tariffDialog
			.getByRole("button", { name: "Видалити", exact: true })
			.click();
		await expect(tariffDialog.getByRole("alert")).toContainText(
			"Тариф використовується в підключеннях"
		);
		await tariffDialog
			.getByRole("button", { name: "Скасувати", exact: true })
			.click();
		await section(page, "Підключення");
		await page
			.getByRole("button", {
				name: `Видалити підключення ${email}`,
				exact: true,
			})
			.click();
		await page
			.getByRole("dialog", { name: "Видалити підключення?" })
			.getByRole("button", { name: "Видалити", exact: true })
			.click();
		await expect(page.getByRole("row").filter({ hasText: email })).toHaveCount(
			0
		);
		await section(page, "Клієнти");
		await page
			.getByRole("button", { name: `Видалити клієнта ${email}`, exact: true })
			.click();
		await page
			.getByRole("dialog", { name: "Видалити клієнта?" })
			.getByRole("button", { name: "Видалити", exact: true })
			.click();
		await expect(page.getByRole("row").filter({ hasText: email })).toHaveCount(
			0
		);
		await section(page, "Тарифи");
		await page
			.getByRole("button", {
				name: `Видалити тариф ${tariffName}`,
				exact: true,
			})
			.click();
		await page
			.getByRole("dialog", { name: "Видалити тариф?" })
			.getByRole("button", { name: "Видалити", exact: true })
			.click();
		await expect(
			page.getByRole("row").filter({ hasText: tariffName })
		).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: "Новий тариф", exact: true })
		).toHaveCount(0);
		await expect(
			page.getByRole("link", { name: "Новий тариф", exact: true })
		).toBeVisible();
		expect(errors).toEqual([]);
	} finally {
		await cleanup(request, email, tariffName);
	}
});

test("validation prevents requests, administrator access and mobile navigation", async ({
	page,
}) => {
	let requests = 0;
	page.on("request", (request) => {
		if (
			request.method() === "POST" &&
			(request.url().endsWith("/auth/login") ||
				request.url().endsWith("/tariffs"))
		)
			requests++;
	});
	await page.goto("/clients");
	await expect(page).toHaveURL(/\/login$/);
	await page
		.getByLabel("Електронна пошта", { exact: true })
		.fill("invalid-email");
	await page.getByRole("button", { name: "Увійти", exact: true }).click();
	await expect(
		page.getByText("Вкажіть коректну електронну пошту", { exact: true })
	).toBeVisible();
	expect(requests).toBe(0);
	await page
		.getByLabel("Електронна пошта", { exact: true })
		.fill("standard@standard.com");
	await page.getByLabel("Пароль", { exact: true }).fill("pass1");
	await page.getByRole("button", { name: "Увійти", exact: true }).click();
	await expect(page.getByRole("alert")).toContainText(
		"Цей простір доступний адміністраторам"
	);
	await page
		.getByLabel("Електронна пошта", { exact: true })
		.fill("admin@admin.com");
	await page.getByLabel("Пароль", { exact: true }).fill("wrong-password");
	await page.getByRole("button", { name: "Увійти", exact: true }).click();
	await expect(page.getByRole("alert")).toContainText(
		"Невірна електронна пошта або пароль"
	);
	await login(page);
	await page.goto("/tariffs/new");
	await page.getByLabel("Вартість на місяць, грн", { exact: true }).fill("0");
	const before = requests;
	await page.getByRole("button", { name: "Зберегти", exact: true }).click();
	await expect(
		page.getByText("Вкажіть назву тарифу", { exact: true })
	).toBeVisible();
	await expect(
		page.getByText("Сума має бути від 0.01 до 1 000 000 грн", { exact: true })
	).toBeVisible();
	expect(requests).toBe(before);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/clients");
	await expect(
		page.getByRole("heading", { name: "Клієнти", exact: true })
	).toBeVisible();
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth
		)
	).toBe(true);
	await page
		.getByRole("button", { name: "Відкрити меню", exact: true })
		.click();
	await section(page, "Тарифи");
	await expect(
		page.getByRole("heading", { name: "Тарифи", exact: true })
	).toBeVisible();
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth
		)
	).toBe(true);
	await page
		.getByRole("button", { name: "Відкрити меню", exact: true })
		.click();
	await page.getByRole("button", { name: "Вийти", exact: true }).click();
	await expect(page).toHaveURL(/\/login$/);
	await page.goto("/subscriptions");
	await expect(page).toHaveURL(/\/login$/);
});

test("loading and server error states can recover", async ({ page }) => {
	await login(page);
	let release: () => void = (): void => {};
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route("**/v1/tariffs", async (route) => {
		await gate;
		await route.continue();
	});
	await page.goto("/tariffs");
	await expect(
		page.getByLabel("Завантаження даних", { exact: true })
	).toBeVisible();
	release();
	await expect(
		page.getByRole("row").filter({ hasText: "ISP Basic" })
	).toBeVisible();
	await page.unroute("**/v1/tariffs");
	await page.route("**/v1/tariffs", async (route) => {
		await route.fulfill({
			status: 500,
			contentType: "application/json",
			body: '{"errorMessage":"Temporary test error"}',
		});
	});
	await page.reload();
	await expect(
		page.getByRole("heading", {
			name: "Не вдалося завантажити дані",
			exact: true,
		})
	).toBeVisible();
	await page.unroute("**/v1/tariffs");
	await page
		.getByRole("button", { name: "Спробувати ще раз", exact: true })
		.click();
	await expect(
		page.getByRole("row").filter({ hasText: "ISP Basic" })
	).toBeVisible();
});
