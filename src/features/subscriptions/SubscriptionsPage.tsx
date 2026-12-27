import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { FunctionComponent } from "../../common/types";
import { Icon } from "../../components/ui/Icon";
import {
	ConnectionBadge,
	DeleteDialog,
	EmptyState,
	ErrorState,
	LoadingState,
	PageHeader,
	SearchBox,
	Stat,
} from "../../components/ui/Shared";
import { connectionState, date, money } from "../../lib/format";
import { useNoticeStore } from "../../store/notice";
import type { Subscription } from "../isp/types";
import { useDeleteSubscription, useSubscriptions } from "./api";

export function SubscriptionsPage(): FunctionComponent {
	const query = useSubscriptions();
	const remove = useDeleteSubscription();
	const [search, setSearch] = useState("");
	const [status, setStatus] = useState("all");
	const [target, setTarget] = useState<Subscription | null>(null);
	const subscriptions = query.data ?? [];
	const active = subscriptions.filter(
		(item) => connectionState(item.start_date, item.end_date) === "active"
	).length;
	const filtered = subscriptions.filter(
		(item) =>
			`${item.client.user.name ?? ""} ${item.client.user.email} ${item.tariff.name} ${item.client.address}`
				.toLocaleLowerCase()
				.includes(search.toLocaleLowerCase()) &&
			(status === "all" ||
				connectionState(item.start_date, item.end_date) === status)
	);
	const confirmDelete = async (): Promise<void> => {
		if (!target) return;
		try {
			await remove.mutateAsync(target.id);
			setTarget(null);
			useNoticeStore.getState().show("Підключення видалено");
		} catch {
			return;
		}
	};
	return (
		<>
			<PageHeader
				description="Поєднуйте клієнтів із тарифами та керуйте періодом надання послуг."
				title="Підключення"
				action={
					<Link className="button button-primary" to="/subscriptions/new">
						<Icon name="plus" />
						Нове підключення
					</Link>
				}
			/>
			<div className="stats-grid">
				<Stat
					icon="link"
					label="Усього підключень"
					note="Обрані клієнтами тарифи"
					value={query.data ? subscriptions.length : "—"}
				/>
				<Stat
					icon="check"
					label="Активні підключення"
					note="Послуга надається зараз"
					value={query.data ? active : "—"}
				/>
				<Stat
					icon="users"
					label="Заплановані та завершені"
					note="Інші періоди обслуговування"
					value={query.data ? subscriptions.length - active : "—"}
				/>
			</div>
			<section className="panel">
				<div className="panel-toolbar">
					<div>
						<h2>
							Підключення клієнтів{" "}
							<span className="count-label">{subscriptions.length}</span>
						</h2>
						<p>Клієнт, тариф та умови обслуговування</p>
					</div>
					<div className="toolbar-controls">
						<SearchBox
							placeholder="Клієнт або тариф…"
							value={search}
							onChange={setSearch}
						/>
						<label className="sr-only" htmlFor="connection-status">
							Статус підключення
						</label>
						<select
							id="connection-status"
							value={status}
							onChange={(event) => {
								setStatus(event.target.value);
							}}
						>
							<option value="all">Усі статуси</option>
							<option value="active">Активні</option>
							<option value="planned">Заплановані</option>
							<option value="closed">Завершені</option>
						</select>
					</div>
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
							subscriptions.length
								? "Змініть пошук або обраний статус."
								: "Оберіть клієнта й тариф, щоб створити перше підключення."
						}
						title={
							subscriptions.length
								? "Підключень не знайдено"
								: "Підключень поки немає"
						}
					/>
				) : (
					<div className="table-scroll">
						<table>
							<thead>
								<tr>
									<th>Клієнт</th>
									<th>Тариф</th>
									<th>Період надання послуг</th>
									<th>Статус</th>
									<th className="actions-heading">Дії</th>
								</tr>
							</thead>
							<tbody>
								{filtered.map((item) => (
									<tr key={item.id}>
										<td>
											<Link
												className="row-title"
												params={{ clientId: String(item.client_id) }}
												to="/clients/$clientId"
											>
												{item.client.user.name || item.client.user.email}
											</Link>
											<small>{item.client.address}</small>
										</td>
										<td>
											<Link
												className="row-title"
												params={{ tariffId: String(item.tariff_id) }}
												to="/tariffs/$tariffId"
											>
												{item.tariff.name}
											</Link>
											<small>
												{money(item.tariff.price)} / місяць ·{" "}
												{item.tariff.speed} Мбіт/с
											</small>
										</td>
										<td>
											<span>{date(item.start_date)}</span>
											<small>
												{item.end_date
													? `до ${date(item.end_date)}`
													: "Без дати завершення"}
											</small>
										</td>
										<td>
											<ConnectionBadge
												end={item.end_date}
												start={item.start_date}
											/>
										</td>
										<td>
											<div className="row-actions">
												<Link
													aria-label={`Редагувати підключення ${item.client.user.email}`}
													className="icon-button"
													params={{ subscriptionId: String(item.id) }}
													title="Редагувати"
													to="/subscriptions/$subscriptionId"
												>
													<Icon name="edit" />
												</Link>
												<button
													aria-label={`Видалити підключення ${item.client.user.email}`}
													className="icon-button delete-action"
													title="Видалити"
													type="button"
													onClick={() => {
														remove.reset();
														setTarget(item);
													}}
												>
													<Icon name="trash" />
												</button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
						<div className="table-footer">
							<span>
								Показано {filtered.length} із {subscriptions.length} підключень
							</span>
							<span>Дані клієнтів і тарифів оновлюються разом</span>
						</div>
					</div>
				)}
			</section>
			<DeleteDialog
				description="Буде видалено лише підключення. Профіль клієнта та тариф залишаться."
				error={remove.error}
				open={Boolean(target)}
				pending={remove.isPending}
				title="Видалити підключення?"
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
