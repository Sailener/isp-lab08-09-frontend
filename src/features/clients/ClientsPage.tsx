import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { FunctionComponent } from "../../common/types";
import { Icon } from "../../components/ui/Icon";
import {
	Badge,
	DeleteDialog,
	EmptyState,
	ErrorState,
	LoadingState,
	PageHeader,
	SearchBox,
	Stat,
} from "../../components/ui/Shared";
import { money } from "../../lib/format";
import { useNoticeStore } from "../../store/notice";
import type { Client } from "../isp/types";
import { useSubscriptions } from "../subscriptions/api";
import { useClients, useDeleteClient } from "./api";

export function ClientsPage(): FunctionComponent {
	const query = useClients();
	const subscriptions = useSubscriptions();
	const remove = useDeleteClient();
	const [search, setSearch] = useState("");
	const [target, setTarget] = useState<Client | null>(null);
	const clients = query.data ?? [];
	const filtered = clients.filter((client) =>
		`${client.user.name ?? ""} ${client.user.email} ${client.address}`
			.toLocaleLowerCase()
			.includes(search.toLocaleLowerCase())
	);
	const confirmDelete = async (): Promise<void> => {
		if (!target) return;
		try {
			await remove.mutateAsync(target.id);
			setTarget(null);
			useNoticeStore.getState().show("Клієнта видалено");
		} catch {
			return;
		}
	};
	return (
		<>
			<PageHeader
				description="Контактні дані, адреси підключень та баланси ваших клієнтів."
				title="Клієнти"
				action={
					<Link className="button button-primary" to="/clients/new">
						<Icon name="plus" />
						Новий клієнт
					</Link>
				}
			/>
			<div className="stats-grid">
				<Stat
					icon="users"
					label="Усього клієнтів"
					note="Зареєстровані профілі"
					value={query.data ? clients.length : "—"}
				/>
				<Stat
					icon="link"
					label="З підключенням"
					note="Мають обраний тариф"
					value={subscriptions.data ? subscriptions.data.length : "—"}
				/>
				<Stat
					icon="grid"
					label="Сума балансів"
					note="На рахунках клієнтів"
					value={
						query.data
							? money(
									clients.reduce(
										(total, client) => total + Number(client.balance),
										0
									)
								)
							: "—"
					}
				/>
			</div>
			<section className="panel">
				<div className="panel-toolbar">
					<div>
						<h2>
							База клієнтів{" "}
							<span className="count-label">{clients.length}</span>
						</h2>
						<p>Люди, яких об’єднує ваша мережа</p>
					</div>
					<SearchBox
						placeholder="Ім’я, пошта або адреса…"
						value={search}
						onChange={setSearch}
					/>
				</div>
				{query.isPending ? (
					<LoadingState />
				) : query.isError ? (
					<ErrorState
						error={query.error}
						retry={() => {
							void query.refetch();
						}}
					/>
				) : filtered.length === 0 ? (
					<EmptyState
						description={
							clients.length
								? "Спробуйте інше ім’я, пошту або адресу."
								: "Додайте першого клієнта та створіть для нього підключення."
						}
						title={
							clients.length
								? "Клієнтів не знайдено"
								: "Тут з’являться ваші клієнти"
						}
					/>
				) : (
					<div className="table-scroll">
						<table>
							<thead>
								<tr>
									<th>Клієнт</th>
									<th>Адреса підключення</th>
									<th>Баланс</th>
									<th>Підключення</th>
									<th className="actions-heading">Дії</th>
								</tr>
							</thead>
							<tbody>
								{filtered.map((client) => {
									const subscription = subscriptions.data?.find(
										(item) => item.client_id === client.id
									);
									return (
										<tr key={client.id}>
											<td>
												<div className="table-identity">
													<span className="client-avatar">
														{(client.user.name || client.user.email)
															.slice(0, 2)
															.toLocaleUpperCase()}
													</span>
													<div>
														<Link
															className="row-title"
															params={{ clientId: String(client.id) }}
															to="/clients/$clientId"
														>
															{client.user.name ||
																client.user.username ||
																`Клієнт #${client.id}`}
														</Link>
														<small>{client.user.email}</small>
													</div>
												</div>
											</td>
											<td className="address-cell">{client.address}</td>
											<td>
												<strong>{money(client.balance)}</strong>
											</td>
											<td>
												{subscriptions.isError ? (
													<span className="muted">Не завантажено</span>
												) : subscriptions.isPending ? (
													<span className="muted">Завантаження…</span>
												) : subscription ? (
													<Link
														className="text-link"
														params={{ subscriptionId: String(subscription.id) }}
														to="/subscriptions/$subscriptionId"
													>
														{subscription.tariff.name}
														<Icon name="arrow" />
													</Link>
												) : (
													<Badge tone="gray">Без підключення</Badge>
												)}
											</td>
											<td>
												<div className="row-actions">
													<Link
														aria-label={`Редагувати клієнта ${client.user.email}`}
														className="icon-button"
														params={{ clientId: String(client.id) }}
														title="Редагувати"
														to="/clients/$clientId"
													>
														<Icon name="edit" />
													</Link>
													<button
														aria-label={`Видалити клієнта ${client.user.email}`}
														className="icon-button delete-action"
														title="Видалити"
														type="button"
														onClick={() => {
															remove.reset();
															setTarget(client);
														}}
													>
														<Icon name="trash" />
													</button>
												</div>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
						<div className="table-footer">
							<span>
								Показано {filtered.length} із {clients.length} клієнтів
							</span>
							<span>Актуальні дані клієнтських рахунків</span>
						</div>
					</div>
				)}
			</section>
			<DeleteDialog
				description="Профіль клієнта та його підключення буде видалено. Обліковий запис користувача залишиться."
				error={remove.error}
				open={Boolean(target)}
				pending={remove.isPending}
				title="Видалити клієнта?"
				onClose={() => {
					if (!remove.isPending) setTarget(null);
				}}
				onConfirm={() => {
					void confirmDelete();
				}}
			/>
		</>
	);
}
