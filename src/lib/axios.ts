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

export function errorMessage(error: unknown): string {
	if (axios.isAxiosError(error)) {
		if (!error.response)
			return "Не вдалося з’єднатися із сервером. Перевірте підключення та спробуйте ще раз.";
		if (error.response.status === 401)
			return "Сеанс завершився. Увійдіть знову.";
		if (error.response.status === 403)
			return "Для цієї дії потрібні права адміністратора.";
		if (error.response.status === 404)
			return error.config?.url === "/auth/login"
				? "Невірна електронна пошта або пароль."
				: "Запис не знайдено. Можливо, його вже видалили.";
		if (error.response.status === 409)
			return "Ці дані вже використовуються або запис пов’язаний з іншими даними.";
		if (error.response.status === 400)
			return "Перевірте введені дані. Можливо, цей обліковий запис уже існує.";
		return "Сервер не зміг виконати дію. Спробуйте ще раз.";
	}
	return error instanceof Error ? error.message : "Не вдалося виконати дію.";
}
