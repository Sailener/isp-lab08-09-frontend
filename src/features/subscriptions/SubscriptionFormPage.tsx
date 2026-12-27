import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";
import type { FunctionComponent } from "../../common/types";
import { Icon } from "../../components/ui/Icon";
import {
	ErrorState,
	Field,
	FormActions,
	FormError,
	LoadingState,
	PageHeader,
} from "../../components/ui/Shared";
import { money, today } from "../../lib/format";
import { useNoticeStore } from "../../store/notice";
import { useClients } from "../clients/api";
import { subscriptionSchema, type SubscriptionValues } from "../isp/schemas";

import type { Client, Subscription, Tariff } from "../isp/types";
import { useTariffs } from "../tariffs/api";
import { useSaveSubscription, useSubscription, useSubscriptions } from "./api";

export function SubscriptionFormPage({
	id,
}: {
	id?: string;
}): FunctionComponent {
	return id ? <EditSubscription id={id} /> : <SubscriptionData />;
}
function EditSubscription({ id }: { id: string }): FunctionComponent {
	const query = useSubscription(id);
	if (query.isPending) return <LoadingState />;
	if (query.isError)
		return (
			<ErrorState
				error={query.error}
				retry={() => {
					void query.refetch();
				}}
			/>
		);
	return <SubscriptionData key={query.data.id} subscription={query.data} />;
}
function SubscriptionData({
	subscription,
}: {
	subscription?: Subscription;
}): FunctionComponent {
	const clients = useClients();
	const tariffs = useTariffs();
	const subscriptions = useSubscriptions();
	if (clients.isPending || tariffs.isPending || subscriptions.isPending)
		return <LoadingState />;
	if (clients.isError || tariffs.isError || subscriptions.isError)
		return (
			<ErrorState
				error={clients.error || tariffs.error || subscriptions.error}
				retry={() => {
					void clients.refetch();
					void tariffs.refetch();
					void subscriptions.refetch();
				}}
			/>
		);
	const availableClients = clients.data.filter(
		(client) =>
			!subscriptions.data.some(
				(item) => item.client_id === client.id && item.id !== subscription?.id
			)
	);
	const availableTariffs = tariffs.data.filter(
		(tariff) => tariff.is_active || tariff.id === subscription?.tariff_id
	);
	return (
		<SubscriptionEditor
			clients={availableClients}
			subscription={subscription}
			tariffs={availableTariffs}
		/>
	);
}
function SubscriptionEditor({
	subscription,
	clients,
	tariffs,
}: {
	subscription?: Subscription;
	clients: Array<Client>;
	tariffs: Array<Tariff>;
}): FunctionComponent {
	const save = useSaveSubscription(
		subscription ? String(subscription.id) : undefined
	);
	const navigate = useNavigate();
	const {
		register,
		handleSubmit,
		control,
		formState: { errors },
	} = useForm<SubscriptionValues>({
		resolver: zodResolver(subscriptionSchema),
		mode: "onSubmit",
		defaultValues: {
			client_id: subscription ? String(subscription.client_id) : "",
			tariff_id: subscription ? String(subscription.tariff_id) : "",
			start_date: subscription?.start_date ?? today(),
			end_date: subscription?.end_date ?? "",
		},
	});
	const [clientId, tariffId] = useWatch({
		control,
		name: ["client_id", "tariff_id"],
	});
	const selectedClient = clients.find(
		(client) => String(client.id) === clientId
	);
	const selectedTariff = tariffs.find(
		(tariff) => String(tariff.id) === tariffId
	);
	const submit = async (data: SubscriptionValues): Promise<void> => {
		try {
			await save.mutateAsync({
				client_id: Number(data.client_id),
				tariff_id: Number(data.tariff_id),
				start_date: data.start_date,
				end_date: data.end_date || null,
			});
			useNoticeStore
				.getState()
				.show(
					subscription ? "Підключення оновлено" : "Нове підключення створено"
				);
			await navigate({ to: "/subscriptions" });
		} catch {
			return;
		}
	};
	return (
		<>
			<Link className="back-link" to="/subscriptions">
				<Icon name="back" />
				До підключень
			</Link>
			<PageHeader
				description="Поєднайте клієнта з тарифом та визначте період обслуговування."
				eyebrow="ПОСЛУГИ МЕРЕЖІ"
				title={subscription ? "Редагування підключення" : "Нове підключення"}
			/>
			<div className="form-layout">
				<form
					noValidate
					className="panel form-panel"
					onSubmit={handleSubmit(submit)}
				>
					<div className="section-heading">
						<h2>Дані підключення</h2>
						<p>Клієнт, тариф та термін надання послуги</p>
					</div>
					<fieldset disabled={save.isPending}>
						<Field
							error={errors.client_id?.message}
							hint="Кожен клієнт може мати одне підключення. Для зміни тарифу редагуйте існуюче."
							id="subscription-client"
							label="Клієнт"
						>
							<select
								aria-invalid={Boolean(errors.client_id)}
								id="subscription-client"
								aria-describedby={
									errors.client_id
										? "subscription-client-error"
										: "subscription-client-hint"
								}
								{...register("client_id")}
							>
								<option value="">Оберіть клієнта</option>
								{clients.map((client) => (
									<option key={client.id} value={client.id}>
										{client.user.name || client.user.email} — {client.address}
									</option>
								))}
							</select>
						</Field>
						{clients.length === 0 && (
							<p className="field-hint">
								Немає вільних клієнтів.{" "}
								<Link className="text-link" to="/clients/new">
									Додати клієнта
								</Link>
							</p>
						)}
						<Field
							error={errors.tariff_id?.message}
							id="subscription-tariff"
							label="Тариф"
						>
							<select
								aria-invalid={Boolean(errors.tariff_id)}
								id="subscription-tariff"
								aria-describedby={
									errors.tariff_id ? "subscription-tariff-error" : undefined
								}
								{...register("tariff_id")}
							>
								<option value="">Оберіть тариф</option>
								{tariffs.map((tariff) => (
									<option key={tariff.id} value={tariff.id}>
										{tariff.name} — {money(tariff.price)} / місяць
										{tariff.is_active ? "" : " (неактивний)"}
									</option>
								))}
							</select>
						</Field>
						{tariffs.length === 0 && (
							<p className="field-hint">
								Немає активних тарифів.{" "}
								<Link className="text-link" to="/tariffs/new">
									Створити тариф
								</Link>
							</p>
						)}
						<div className="form-grid">
							<Field
								error={errors.start_date?.message}
								id="subscription-start"
								label="Дата початку"
							>
								<input
									aria-invalid={Boolean(errors.start_date)}
									id="subscription-start"
									type="date"
									aria-describedby={
										errors.start_date ? "subscription-start-error" : undefined
									}
									{...register("start_date")}
								/>
							</Field>
							<Field
								error={errors.end_date?.message}
								hint="Порожнє поле — безстроково."
								id="subscription-end"
								label="Дата завершення"
							>
								<input
									aria-invalid={Boolean(errors.end_date)}
									id="subscription-end"
									type="date"
									aria-describedby={
										errors.end_date
											? "subscription-end-error"
											: "subscription-end-hint"
									}
									{...register("end_date")}
								/>
							</Field>
						</div>
					</fieldset>
					<FormError error={save.error} />
					<FormActions cancelTo="/subscriptions" pending={save.isPending} />
				</form>
				<aside className="form-aside">
					<div className="info-card connection-summary">
						<p className="eyebrow">ПІДСУМОК ПІДКЛЮЧЕННЯ</p>
						<span className="row-icon">
							<Icon name="users" />
						</span>
						<h2>
							{selectedClient?.user.name ||
								selectedClient?.user.email ||
								"Оберіть клієнта"}
						</h2>
						<p>
							{selectedClient?.address || "Тут з’явиться адреса підключення"}
						</p>
						<div className="connection-line">
							<span />
							<span />
							<span />
						</div>
						<span className="row-icon">
							<Icon name="tariff" />
						</span>
						<h2>{selectedTariff?.name || "Оберіть тариф"}</h2>
						<p>
							{selectedTariff
								? `${selectedTariff.speed} Мбіт/с · ${selectedTariff.traffic_limit === null ? "Безліміт" : `${selectedTariff.traffic_limit} ГБ`}`
								: "Умови обраного тарифу"}
						</p>
						<strong className="summary-price">
							{selectedTariff ? money(selectedTariff.price) : "—"}
							<small>за місяць</small>
						</strong>
					</div>
				</aside>
			</div>
		</>
	);
}

export function SubscriptionEditPage(): FunctionComponent {
	const { subscriptionId } = useParams({
		from: "/subscriptions/$subscriptionId",
	});
	return <SubscriptionFormPage id={subscriptionId} />;
}
