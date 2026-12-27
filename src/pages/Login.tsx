import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import type { FunctionComponent } from "../common/types";
import { Icon } from "../components/ui/Icon";
import { Field, FormError } from "../components/ui/Shared";
import { loginSchema, type LoginValues } from "../features/isp/schemas";

import { apiClient, type ApiResponse } from "../lib/axios";

import { readSession, useAuthStore } from "../store/auth";

export function Login(): FunctionComponent {
	const user = useAuthStore((state) => state.user);
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: "", password: "" },
		mode: "onSubmit",
	});
	const login = useMutation({
		mutationFn: async (values: LoginValues): Promise<void> => {
			const { data } = await apiClient.post<ApiResponse<string>>(
				"/auth/login",
				values
			);
			const session = readSession(data.data);
			if (!session)
				throw new Error("Не вдалося відкрити сеанс. Спробуйте увійти ще раз.");
			if (session.role !== "ADMINISTRATOR")
				throw new Error(
					"Цей простір доступний адміністраторам. Використайте обліковий запис адміністратора."
				);
			useAuthStore.getState().setToken(data.data);
		},
	});
	if (user) return <Navigate to="/" />;
	return (
		<div className="login-page">
			<section className="login-story">
				<div className="brand">
					<span className="brand-symbol">
						<Icon name="network" />
					</span>
					<span>
						мережа<span className="brand-caption">ПРОСТІР ПРОВАЙДЕРА</span>
					</span>
				</div>
				<div className="login-story-copy">
					<p className="eyebrow">ЛЮДИ. ПОСЛУГИ. ЗВ’ЯЗОК.</p>
					<h1>
						Вашою мережею
						<br />
						легко керувати.
					</h1>
					<p>
						Тарифи, клієнти та підключення —<br />в одному робочому просторі.
					</p>
					<div aria-hidden="true" className="network-art">
						<div />
						<span />
						<span />
						<span />
						<span />
						<span />
					</div>
				</div>
				<p className="login-story-footer">Зв’язок, що об’єднує.</p>
			</section>
			<main className="login-main">
				<div className="login-form-wrap">
					<span className="login-emblem">
						<Icon name="network" />
					</span>
					<p className="eyebrow">РАДІ БАЧИТИ ВАС</p>
					<h2>Вхід до простору</h2>
					<p className="page-description">
						Увійдіть, щоб керувати послугами провайдера.
					</p>
					<form
						noValidate
						onSubmit={handleSubmit((values) => {
							login.mutate(values);
						})}
					>
						<Field
							error={errors.email?.message}
							id="email"
							label="Електронна пошта"
						>
							<input
								aria-describedby={errors.email ? "email-error" : undefined}
								aria-invalid={Boolean(errors.email)}
								autoComplete="username"
								id="email"
								placeholder="you@example.com"
								type="email"
								{...register("email")}
							/>
						</Field>
						<Field
							error={errors.password?.message}
							id="password"
							label="Пароль"
						>
							<input
								aria-invalid={Boolean(errors.password)}
								autoComplete="current-password"
								id="password"
								placeholder="Введіть пароль"
								type="password"
								aria-describedby={
									errors.password ? "password-error" : undefined
								}
								{...register("password")}
							/>
						</Field>
						<FormError error={login.error} />
						<button
							className="button button-primary login-submit"
							disabled={login.isPending}
							type="submit"
						>
							{login.isPending ? "Входимо…" : "Увійти"}
							<Icon name="arrow" />
						</button>
					</form>
					<p className="login-help">
						Доступ для адміністраторів мережі.
						<br />
						Потрібна допомога? Зверніться до адміністратора системи.
					</p>
				</div>
			</main>
		</div>
	);
}
