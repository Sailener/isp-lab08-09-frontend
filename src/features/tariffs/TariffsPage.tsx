import { isAxiosError } from "axios";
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
import type { Tariff } from "../isp/types";
import { useDeleteTariff, useTariffs } from "./api";

export function TariffsPage(): FunctionComponent {
	const query = useTariffs();
	const remove = useDeleteTariff();
	const [search, setSearch] = useState("");
	const [status, setStatus] = useState("all");
	const [target, setTarget] = useState<Tariff | null>(null);
	const tariffs = query.data ?? [];
	const filtered = tariffs.filter(
		(tariff) =>
			tariff.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) &&
			(status === "all" || tariff.is_active === (status === "active"))
	);
	const confirmDelete = async (): Promise<void> => {
		if (!target) return;
		try {
			await remove.mutateAsync(target.id);
			setTarget(null);
			useNoticeStore.getState().show("Тариф видалено");
		} catch {
			return;
		}
	};
	const deleteError =
		isAxiosError(remove.error) && remove.error.response?.status === 409
			? new Error(
					"Тариф використовується в підключеннях. Спочатку змініть або видаліть ці підключення."
				)
			: remove.error;
	return (
		<>
			<PageHeader
				description="Створюйте пропозиції та керуйте умовами доступу до інтернету."
				title="Тарифи"
				action={
					<Link className="button button-primary" to="/tariffs/new">
						<Icon name="plus" />
						Новий тариф
					</Link>
				}
			/>
			<div className="stats-grid">
				<Stat
					icon="tariff"
					label="Усього тарифів"
					note="У вашій мережі"
					value={query.data ? tariffs.length : "—"}
				/>
				<Stat
					icon="check"
					label="Активні тарифи"
					note="Доступні для підключення"
					value={
						query.data
							? tariffs.filter((tariff) => tariff.is_active).length
							: "—"
					}
				/>
				<Stat
					icon="arrow"
					label="Максимальна швидкість"
					note="Мбіт/с у тарифній лінійці"
					value={
						query.data
							? Math.max(
									0,
									...tariffs.map((tariff) => tariff.speed)
								).toLocaleString("uk-UA")
							: "—"
					}
				/>
			</div>
			<section className="panel">
				<div className="panel-toolbar">
					<div>
						<h2>
							Тарифна лінійка{" "}
							<span className="count-label">{tariffs.length}</span>
						</h2>
						<p>Усі ваші пропозиції в одному місці</p>
					</div>
					<div className="toolbar-controls">
						<SearchBox
							placeholder="Пошук тарифу…"
							value={search}
							onChange={setSearch}
						/>
						<label className="sr-only" htmlFor="tariff-status">
							Статус тарифу
						</label>
						<select
							id="tariff-status"
							value={status}
							onChange={(event) => {
								setStatus(event.target.value);
							}}
						>
							<option value="all">Усі статуси</option>
							<option value="active">Активні</option>
							<option value="inactive">Неактивні</option>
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
							tariffs.length
								? "Змініть пошуковий запит або фільтр."
								: "Додайте перший тариф, щоб розпочати підключення клієнтів."
						}
						title={
							tariffs.length
								? "Тарифів не знайдено"
								: "Тарифна лінійка поки порожня"
						}
					/>
				) : (
					<div className="table-scroll">
						<table>
							<thead>
								<tr>
									<th>Тариф</th>
									<th>Щомісячна вартість</th>
									<th>Швидкість</th>
									<th>Трафік</th>
									<th>Статус</th>
									<th className="actions-heading">Дії</th>
								</tr>
							</thead>
							<tbody>
								{filtered.map((tariff) => (
									<tr key={tariff.id}>
										<td>
											<div className="table-identity">
												<span className="row-icon">
													<Icon name="tariff" />
												</span>
												<div>
													<Link
														className="row-title"
														params={{ tariffId: String(tariff.id) }}
														to="/tariffs/$tariffId"
													>
														{tariff.name}
													</Link>
													<small>Тариф #{tariff.id}</small>
												</div>
											</div>
										</td>
										<td>
											<strong className="price">{money(tariff.price)}</strong>
											<small>за місяць</small>
										</td>
										<td>
											<strong>{tariff.speed.toLocaleString("uk-UA")}</strong>
											<small>Мбіт/с</small>
										</td>
										<td>
											{tariff.traffic_limit === null ? (
												<span className="unlimited">
													∞ <span>Безліміт</span>
												</span>
											) : (
												`${tariff.traffic_limit.toLocaleString("uk-UA")} ГБ`
											)}
										</td>
										<td>
											<Badge tone={tariff.is_active ? "green" : "gray"}>
												{tariff.is_active ? "Активний" : "Неактивний"}
											</Badge>
										</td>
										<td>
											<div className="row-actions">
												<Link
													aria-label={`Редагувати тариф ${tariff.name}`}
													className="icon-button"
													params={{ tariffId: String(tariff.id) }}
													title="Редагувати"
													to="/tariffs/$tariffId"
												>
													<Icon name="edit" />
												</Link>
												<button
													aria-label={`Видалити тариф ${tariff.name}`}
													className="icon-button delete-action"
													title="Видалити"
													type="button"
													onClick={() => {
														remove.reset();
														setTarget(tariff);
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
								Показано {filtered.length} із {tariffs.length} тарифів
							</span>
							<span>Ціни в гривнях за місяць</span>
						</div>
					</div>
				)}
			</section>
			<DeleteDialog
				description={`Тариф «${target?.name ?? ""}» буде видалено. Тариф із підключеннями спочатку потрібно звільнити.`}
				error={deleteError}
				open={Boolean(target)}
				pending={remove.isPending}
				title="Видалити тариф?"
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
