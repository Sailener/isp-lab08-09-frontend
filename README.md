# Лабораторно-практична робота №8–9

## Full-stack інтеграція: розробка UI на базі професійного бойлерплейту

**Тема:** інформаційна система інтернет-провайдера «мережа».

Реалізовано клієнтський застосунок на основі [університетського frontend-бойлерплейту](https://github.com/University-of-Intelligent-Technologies/se-frontend-boilerplate), інтегрований із власним REST API інтернет-провайдера. [Початковий README шаблона](docs/BOILERPLATE.md) збережено окремо.

### Мета роботи

Створити інтерфейс для роботи з тарифами, клієнтами та підключеннями, організувати HTTP-запити через Axios і TanStack Query, перевірку форм через React Hook Form та Zod, навігацію через TanStack Router і сеанс користувача через Zustand.

### Реалізований функціонал

| Розділ           | Можливості                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Огляд            | Показники мережі та короткий огляд даних провайдера                                                               |
| Тарифи           | Список, пошук, фільтр активності, створення, редагування, видалення з підтвердженням                              |
| Клієнти          | Список, пошук, вибір облікового запису, адреса підключення, баланс, CRUD                                          |
| Облікові записи  | Створення користувача через діалог у формі клієнта                                                                |
| Підключення      | Вибір клієнта й тарифу, дати надання послуг, відображення пов’язаних даних і статусу, CRUD                        |
| Авторизація      | Сторінка входу адміністратора, збереження сеансу, додавання JWT до запитів і завершення сеансу при `401`          |
| Стани інтерфейсу | Індикатор завантаження, порожній список, помилка з повторною спробою, помилки полів, повідомлення про успішні дії |

Інтерфейс українською мовою адаптується до вузького екрана. Операції виконуються з реальними записами PostgreSQL через backend API.

### Запуск і розташування проєктів

Локально backend знаходиться в `A:\Backend`, frontend — в `A:\Front`. База PostgreSQL працює в Docker; браузер звертається до Express API на порту `4000`, а Vite обслуговує інтерфейс на порту `5173`.

Потрібні Node.js 24, pnpm 10 та запущений Docker Desktop. Підготовка frontend:

```powershell
cd A:\Front
pnpm.cmd install --frozen-lockfile
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Копіювати `.env.example` потрібно під час початкового налаштування, якщо `.env` ще немає. Основні значення:

```env
VITE_API_BASE_URL="http://localhost:4000/v1"
VITE_API_AUTH_TOKEN=""
VITE_SHOW_DEVTOOLS="false"
```

Реалізовано додаткове завдання зі сторінкою входу, тому статичний токен у `.env` не потрібен: його отримує форма авторизації. Бойлерплейт також підтримує базовий варіант із `VITE_API_AUTH_TOKEN`. Після зміни `.env` Vite потрібно перезапустити.

Запуск підготовленого backend в окремому терміналі:

```powershell
cd A:\Backend
docker compose -p se-lab04 -f docker-compose.yml -f docker-compose.dev.yml up -d db_postgres
npm.cmd run dev
```

Для нової БД перед запуском API потрібно застосувати міграції та початкові дані за інструкцією backend. Запуск frontend в іншому терміналі:

```powershell
cd A:\Front
pnpm.cmd run dev --host 127.0.0.1
```

Адреса інтерфейсу: `http://127.0.0.1:5173`. Демонстраційний вхід адміністратора: `admin@admin.com`, пароль `pass1`.

### Структура frontend

| Шлях                                                         | Призначення                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| [src/lib/axios.ts](src/lib/axios.ts)                         | API-клієнт, перехоплювачі запитів і відповідей, повідомлення про помилки |
| [src/lib/queryClient.ts](src/lib/queryClient.ts)             | Налаштування кешу й повторних запитів TanStack Query                     |
| [src/features/tariffs](src/features/tariffs)                 | Хуки API, список і форма тарифів                                         |
| [src/features/clients](src/features/clients)                 | Хуки API, клієнти та діалог створення облікового запису                  |
| [src/features/subscriptions](src/features/subscriptions)     | Хуки API, список і форма підключень                                      |
| [src/features/isp/schemas.ts](src/features/isp/schemas.ts)   | Схеми Zod для форм                                                       |
| [src/routes](src/routes)                                     | Файлові маршрути TanStack Router                                         |
| [src/store/auth.ts](src/store/auth.ts)                       | Zustand: токен, дані сеансу та вихід                                     |
| [src/components/ui/Shared.tsx](src/components/ui/Shared.tsx) | Спільні поля, стани завантаження, помилки й діалоги                      |

### Axios: адреса API та авторизація

Фрагмент із [src/lib/axios.ts](src/lib/axios.ts):

```ts
import axios from "axios";
import { readSession, useAuthStore } from "../store/auth";

export interface ApiResponse<T> {
	message: string;
	data: T;
}

export const apiClient = axios.create({
	baseURL:
		import.meta.env.VITE_API_BASE_URL || `${import.meta.env.VITE_API_URL}/v1`,
	headers: { "Content-Type": "application/json" },
	timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
	const { token, clear } = useAuthStore.getState();
	if (token && readSession(token)) config.headers.Authorization = token;
	else if (token) clear();
	return config;
});

apiClient.interceptors.response.use(
	(response) => {
		const fresh: unknown = response.headers["token"];
		const current = useAuthStore.getState();
		const next = typeof fresh === "string" ? readSession(fresh) : null;
		if (
			typeof fresh === "string" &&
			next &&
			current.user &&
			next.id === current.user.id &&
			next.exp >= current.user.exp
		)
			current.setToken(fresh);
		return response;
	},
	(error: unknown) => {
		if (axios.isAxiosError(error) && error.response?.status === 401)
			useAuthStore.getState().clear();
		return Promise.reject(
			error instanceof Error ? error : new Error("Не вдалося виконати запит.")
		);
	}
);
```

Перехоплювач запиту додає чинний токен зі Zustand до `Authorization`. Перехоплювач відповіді зберігає оновлений токен із заголовка `token`; при помилці `401` очищує сеанс. Допоміжна функція `errorMessage()` з цього самого файлу перетворює мережеві помилки та коди `400`, `403`, `404`, `409` на повідомлення українською.

API повертає оболонку `{ message, data }`: перший `.data` в Axios — тіло HTTP-відповіді, другий `.data` — дані всередині цієї оболонки.

### TanStack Query: запити, зміни та оновлення кешу

Приклад із [src/features/tariffs/api.ts](src/features/tariffs/api.ts):

```ts
import {
	type UseQueryResult,
	type UseMutationResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { apiClient, type ApiResponse } from "../../lib/axios";

import type { Tariff, TariffInput } from "../isp/types";

export function useTariffs(): UseQueryResult<Array<Tariff>, Error> {
	return useQuery({
		queryKey: ["tariffs"],
		queryFn: async ({ signal }): Promise<Array<Tariff>> =>
			(await apiClient.get<ApiResponse<Array<Tariff>>>("/tariffs", { signal }))
				.data.data,
	});
}
export function useTariff(id: string): UseQueryResult<Tariff, Error> {
	return useQuery({
		queryKey: ["tariffs", id],
		queryFn: async ({ signal }): Promise<Tariff> =>
			(await apiClient.get<ApiResponse<Tariff>>(`/tariffs/${id}`, { signal }))
				.data.data,
	});
}
export function useSaveTariff(
	id?: string
): UseMutationResult<Tariff, Error, TariffInput> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (data: TariffInput): Promise<Tariff> =>
			(id
				? await apiClient.patch<ApiResponse<Tariff>>(`/tariffs/${id}`, data)
				: await apiClient.post<ApiResponse<Tariff>>("/tariffs", data)
			).data.data,
		onSuccess: async (): Promise<void> => {
			await Promise.all([
				cache.invalidateQueries({ queryKey: ["tariffs"] }),
				cache.invalidateQueries({ queryKey: ["subscriptions"] }),
			]);
		},
	});
}
export function useDeleteTariff(): UseMutationResult<void, Error, number> {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (id: number): Promise<void> => {
			await apiClient.delete(`/tariffs/${id}`);
		},
		onSuccess: async (): Promise<void> => {
			await cache.invalidateQueries({ queryKey: ["tariffs"] });
		},
	});
}
```

`useTariffs()` отримує список, `useTariff(id)` — один тариф. `useSaveTariff(id)` надсилає `POST` для створення та `PATCH` для редагування. Після зміни тарифу інвалідуються списки тарифів і підключень, оскільки вкладені дані тарифу показуються також у підключеннях. `useDeleteTariff()` виконує `DELETE` й оновлює список.

Серверні дані зберігаються в TanStack Query. Локальний стан React використовується для пошуку, фільтрів і відкриття діалогів. У [queryClient.ts](src/lib/queryClient.ts) встановлено `staleTime: 30000`; клієнтські помилки `4xx` автоматично не повторюються, для інших помилок дозволена одна повторна спроба.

### React Hook Form і Zod

Фрагмент схеми тарифу з [src/features/isp/schemas.ts](src/features/isp/schemas.ts):

```ts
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
```

Назва обов’язкова, ціна — від `0.01` до `1000000`, швидкість — ціле число від `1` до `1000000`. Порожній ліміт трафіку означає безліміт. Аналогічно перевіряються клієнти, підключення, вхід і створення облікового запису. Для підключення дата завершення не може бути раніше дати початку.

Підключення схеми до форми, фрагмент [TariffFormPage.tsx](src/features/tariffs/TariffFormPage.tsx):

```tsx
const {
	register,
	handleSubmit,
	control,
	formState: { errors },
} = useForm<TariffValues>({
	resolver: zodResolver(tariffSchema),
	mode: "onSubmit",
	defaultValues: {
		name: tariff?.name ?? "",
		price: tariff?.price ?? "",
		speed: tariff ? String(tariff.speed) : "",
		traffic_limit:
			tariff?.traffic_limit === null || tariff?.traffic_limit === undefined
				? ""
				: String(tariff.traffic_limit),
		is_active: tariff?.is_active ?? true,
	},
});
```

Після успішної перевірки значення форми перетворюються на типи API:

```ts
await save.mutateAsync({
	name: data.name,
	price: data.price,
	speed: Number(data.speed),
	traffic_limit: data.traffic_limit === "" ? null : Number(data.traffic_limit),
	is_active: data.is_active,
});
```

Помилки Zod показуються біля полів. Поки збереження триває, поля та кнопка блокуються. Після успіху виконується перехід до списку. Некоректна форма не викликає мутацію та не надсилає запит до API.

### Навігація TanStack Router

| Адреси                                                                   | Призначення                                  |
| ------------------------------------------------------------------------ | -------------------------------------------- |
| `/`                                                                      | Огляд мережі                                 |
| `/login`                                                                 | Авторизація                                  |
| `/tariffs`, `/tariffs/new`, `/tariffs/$tariffId`                         | Список, створення та редагування тарифу      |
| `/clients`, `/clients/new`, `/clients/$clientId`                         | Список, створення та редагування клієнта     |
| `/subscriptions`, `/subscriptions/new`, `/subscriptions/$subscriptionId` | Список, створення та редагування підключення |

Приклад файлового маршруту [src/routes/tariffs.index.tsx](src/routes/tariffs.index.tsx):

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { TariffsPage } from "../features/tariffs/TariffsPage";

export const Route = createFileRoute("/tariffs/")({ component: TariffsPage });
```

Дерево `src/routeTree.gen.ts` генерується автоматично. Спільний [RootLayout](src/components/layout/RootLayout.tsx) містить навігацію і контролює доступ до робочого простору.

### Додаткове завдання: сторінка входу та Zustand

У [src/pages/Login.tsx](src/pages/Login.tsx) форма React Hook Form надсилає `POST /auth/login` через `useMutation`. Після успіху токен передається до `useAuthStore`. Сеанс зберігається в `sessionStorage`, тому переживає оновлення сторінки в поточній вкладці.

Frontend перевіряє структуру й термін дії даних токена та допускає в інтерфейс адміністратора. Остаточну перевірку токена та прав виконує backend. Помилка входу показується у формі, завершений сеанс очищується.

### Скріншоти роботи

#### Список тарифів

Сторінка отримує дані з API, показує три демонстраційні тарифи, пошук, фільтр і кнопки CRUD.

![Список тарифів інтернет-провайдера](docs/lab08-09/screenshots/01-tariffs.png)

#### Індикатор завантаження

Для цього скріншота в Chromium увімкнено імітацію мережевої затримки `1500 ms`. Дані та відповідь API справжні; показано стан очікування TanStack Query.

![Індикатор завантаження реальних даних API](docs/lab08-09/screenshots/02-loading.png)

#### Помилки валідації Zod

Форма відхиляє порожню назву, ціну `0` і швидкість `0`. Під час перевірки підтверджено відсутність `POST /v1/tariffs` після натискання «Зберегти» з такими даними.

![Форма тарифу з помилками Zod](docs/lab08-09/screenshots/03-zod-validation.png)

#### Вхід до робочого простору

![Сторінка входу адміністратора](docs/lab08-09/screenshots/04-login.png)

#### Пов’язані дані підключення

Список показує ім’я клієнта, адресу, назву тарифу, ціну, швидкість, період послуги та статус.

![Підключення з клієнтом і тарифом](docs/lab08-09/screenshots/05-subscriptions.png)

#### Реальні HTTP-запити у DevTools Network

Скріншот зроблено в справжній вкладці Network Chromium. Видно звернення до `http://localhost:4000/v1` і успішні відповіді API. Це підтверджує інтеграцію інтерфейсу із запущеним backend.

![DevTools Network: реальні запити frontend до REST API](docs/lab08-09/screenshots/06-network.png)

### Особливості реалізації та вирішені питання

- Формат відповіді backend містить вкладене `data`, тому хуки повертають `response.data.data`.
- Backend повертає токен із префіксом `Bearer`. Він нормалізується в auth-store, щоб уникнути подвійного префікса.
- Грошові поля надходять із PostgreSQL як десяткові рядки; форми зберігають їхню точність і форматують суми для показу.
- Порожній ліміт передається як `null`, а значення `0` залишається нулем. Так само порожня дата завершення стає `null`.
- Після змін інвалідуються залежні запити: оновлення тарифу відображається також у підключеннях.
- Видалення використаного тарифу повертає `409`; інтерфейс показує пояснення в діалозі й зберігає його відкритим.
- Під час production-збірки Vite попереджає про основний chunk понад `500 kB`; збірка завершується успішно. Можливе подальше покращення — розбиття коду сторінок.

### Перевірка

Перед першим запуском E2E на новому комп’ютері встановіть браузер командою `pnpm.cmd exec playwright install chromium`.

```powershell
cd A:\Front
pnpm.cmd run lint
pnpm.cmd run test:unit --run
pnpm.cmd run build
pnpm.cmd run test:e2e --project=chromium
```

Фактичний результат: **лінтер і збірка успішні, 15 unit-тестів та 3 E2E-сценарії Chromium пройдено**. E2E перевіряють CRUD через UI, пов’язані дані, оновлення кешу, валідацію, помилки зовнішніх ключів і поведінку авторизації. Тимчасові дані тестів видалені; контрольні відбитки початкових записів до й після перевірок збігаються.

Підсумок без паролів і токенів: [docs/lab08-09/report-verification.json](docs/lab08-09/report-verification.json).

### Висновок

Реалізовано frontend інтернет-провайдера з CRUD для трьох пов’язаних сутностей та інтеграцією з REST API. Axios забезпечує HTTP-запити й авторизацію, TanStack Query — серверний стан і кеш, React Hook Form та Zod — форми й валідацію, TanStack Router — навігацію, Zustand — сеанс користувача. Роботу підтверджено скріншотами інтерфейсу й Network та автоматичними тестами.
