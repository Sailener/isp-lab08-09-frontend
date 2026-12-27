import { Link } from "@tanstack/react-router";
import type { FunctionComponent } from "../common/types";
import { Icon } from "../components/ui/Icon";
import {
	ConnectionBadge,
	EmptyState,
	ErrorState,
	LoadingState,
	PageHeader,
	Stat,
} from "../components/ui/Shared";
import { connectionState, money } from "../lib/format";
import { useClients } from "../features/clients/api";
import { useSubscriptions } from "../features/subscriptions/api";
import { useTariffs } from "../features/tariffs/api";

export const Home = (): FunctionComponent => {
	const clients = useClients();
	const tariffs = useTariffs();
	const subscriptions = useSubscriptions();
	const error = clients.error || tariffs.error || subscriptions.error;
	return (
		<>
			<PageHeader
				description="Ваші клієнти, послуги та підключення — усе під контролем."
				title="Огляд мережі"
				action={
					<Link className="button button-primary" to="/subscriptions/new">
						<Icon name="plus" />
						Нове підключення
					</Link>
				}
			/>
			<section className="overview-banner">
				<div>
					<span className="banner-kicker">
						<span />
						ПРОСТІР ВАШОЇ МЕРЕЖІ
					</span>
					<h2>
						Ближче до клієнтів.
						<br />
						На зв’язку з можливостями.
					</h2>
					<p>
						Додавайте клієнтів, розвивайте тарифну лінійку
						<br className="desktop-break" /> та керуйте підключеннями в одному
						місці.
					</p>
					<Link className="banner-link" to="/clients/new">
						Додати першого або нового клієнта
						<Icon name="arrow" />
					</Link>
				</div>
				<div aria-hidden="true" className="banner-art">
					<div />
					<span />
					<span />
					<span />
					<i />
					<i />
				</div>
			</section>
			<div className="stats-grid">
				<Stat
					icon="users"
					label="Клієнти мережі"
					note="Профілі ваших клієнтів"
					value={clients.data?.length ?? "—"}
				/>
				<Stat
					icon="link"
					label="Активні підключення"
					note="Послуга надається зараз"
					value={
						subscriptions.data
							? subscriptions.data.filter(
									(item) =>
										connectionState(item.start_date, item.end_date) === "active"
								).length
							: "—"
					}
				/>
				<Stat
					icon="tariff"
					label="Активні тарифи"
					note="Пропозиції для нових клієнтів"
					value={
						tariffs.data
							? tariffs.data.filter((tariff) => tariff.is_active).length
							: "—"
					}
				/>
			</div>
			{error ? (
				<ErrorState
					error={error}
					retry={() => {
						void clients.refetch();
						void tariffs.refetch();
						void subscriptions.refetch();
					}}
				/>
			) : (
				<div className="overview-grid">
					<section className="panel">
						<div className="panel-heading">
							<div>
								<h2>Останні підключення</h2>
								<p>Люди та їхні обрані послуги</p>
							</div>
							<Link className="text-link" to="/subscriptions">
								Усі
								<Icon name="arrow" />
							</Link>
						</div>
						{subscriptions.isPending ? (
							<LoadingState />
						) : subscriptions.data.length === 0 ? (
							<EmptyState
								description="Створіть підключення, щоб клієнт отримав свій тариф."
								title="Додайте перше підключення"
							/>
						) : (
							<div className="recent-list">
								{subscriptions.data
									.slice(-5)
									.reverse()
									.map((item) => (
										<Link
											key={item.id}
											className="recent-item"
											params={{ subscriptionId: String(item.id) }}
											to="/subscriptions/$subscriptionId"
										>
											<span className="client-avatar">
												{(item.client.user.name || item.client.user.email)
													.slice(0, 2)
													.toLocaleUpperCase()}
											</span>
											<div>
												<strong>
													{item.client.user.name || item.client.user.email}
												</strong>
												<small>
													{item.tariff.name} · {money(item.tariff.price)} /
													місяць
												</small>
											</div>
											<ConnectionBadge
												end={item.end_date}
												start={item.start_date}
											/>
										</Link>
									))}
							</div>
						)}
					</section>
					<section className="panel">
						<div className="panel-heading">
							<div>
								<h2>Тарифна лінійка</h2>
								<p>Можливості вашої мережі</p>
							</div>
							<Link className="text-link" to="/tariffs">
								Усі
								<Icon name="arrow" />
							</Link>
						</div>
						{tariffs.isPending ? (
							<LoadingState />
						) : tariffs.data.length === 0 ? (
							<EmptyState
								description="Створіть першу пропозицію для клієнтів."
								title="Додайте тариф"
							/>
						) : (
							<div className="compact-tariffs">
								{tariffs.data.slice(0, 4).map((tariff) => (
									<Link
										key={tariff.id}
										className="compact-tariff"
										params={{ tariffId: String(tariff.id) }}
										to="/tariffs/$tariffId"
									>
										<span className="row-icon">
											<Icon name="tariff" />
										</span>
										<div>
											<strong>{tariff.name}</strong>
											<small>
												{tariff.speed} Мбіт/с ·{" "}
												{tariff.is_active ? "Активний" : "Неактивний"}
											</small>
										</div>
										<b>{money(tariff.price)}</b>
									</Link>
								))}
							</div>
						)}
					</section>
				</div>
			)}
		</>
	);
};
