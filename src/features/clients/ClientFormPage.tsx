import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { useNoticeStore } from "../../store/notice";
import { clientSchema, type ClientValues } from "../isp/schemas";

import type { Client, PublicUser } from "../isp/types";
import { AccountDialog } from "./AccountDialog";
import { useClient, useClients, useSaveClient, useUsers } from "./api";

export function ClientFormPage({ id }: { id?: string }): FunctionComponent {
	return id ? <EditClient id={id} /> : <ClientData />;
}
function EditClient({ id }: { id: string }): FunctionComponent {
	const query = useClient(id);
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
	return <ClientData key={query.data.id} client={query.data} />;
}
function ClientData({ client }: { client?: Client }): FunctionComponent {
	const users = useUsers();
	const clients = useClients();
	if (users.isPending || clients.isPending) return <LoadingState />;
	if (users.isError || clients.isError)
		return (
			<ErrorState
				error={users.error || clients.error}
				retry={() => {
					void users.refetch();
					void clients.refetch();
				}}
			/>
		);
	const available = users.data.filter(
		(user) =>
			!clients.data.some(
				(item) => item.user_id === user.id && item.id !== client?.id
			)
	);
	return <ClientEditor client={client} users={available} />;
}
function ClientEditor({
	client,
	users,
}: {
	client?: Client;
	users: Array<PublicUser>;
}): FunctionComponent {
	const [accountOpen, setAccountOpen] = useState(false);
	const save = useSaveClient(client ? String(client.id) : undefined);
	const navigate = useNavigate();
	const {
		register,
		handleSubmit,
		setValue,
		control,
		formState: { errors },
	} = useForm<ClientValues>({
		resolver: zodResolver(clientSchema),
		mode: "onSubmit",
		defaultValues: {
			user_id: client ? String(client.user_id) : "",
			balance: client?.balance ?? "0.00",
			address: client?.address ?? "",
		},
	});
	const submit = async (data: ClientValues): Promise<void> => {
		try {
			await save.mutateAsync({
				user_id: Number(data.user_id),
				balance: data.balance,
				address: data.address,
			});
			useNoticeStore
				.getState()
				.show(client ? "Дані клієнта оновлено" : "Нового клієнта додано");
			await navigate({ to: "/clients" });
		} catch {
			return;
		}
	};
	return (
		<>
			<Link className="back-link" to="/clients">
				<Icon name="back" />
				До клієнтів
			</Link>
			<PageHeader
				description="Оберіть обліковий запис і додайте дані для обслуговування."
				eyebrow="БАЗА КЛІЄНТІВ"
				title={client ? "Редагування клієнта" : "Новий клієнт"}
			/>
			<div className="form-layout">
				<form
					noValidate
					className="panel form-panel"
					onSubmit={handleSubmit(submit)}
				>
					<div className="section-heading">
						<h2>Профіль клієнта</h2>
						<p>Обліковий запис та адреса надання послуг</p>
					</div>
					<fieldset disabled={save.isPending}>
						<Field
							error={errors.user_id?.message}
							hint="Показано користувачів, які ще не мають іншого профілю клієнта."
							id="client-user"
							label="Користувач"
						>
							<Controller
								control={control}
								name="user_id"
								render={({ field }) => (
									<select
										{...field}
										aria-invalid={Boolean(errors.user_id)}
										id="client-user"
										aria-describedby={
											errors.user_id ? "client-user-error" : "client-user-hint"
										}
									>
										<option value="">Оберіть користувача</option>
										{users.map((user) => (
											<option key={user.id} value={user.id}>
												{user.name ? `${user.name} — ` : ""}
												{user.email}
											</option>
										))}
									</select>
								)}
							/>
						</Field>
						<button
							className="text-link account-link"
							type="button"
							onClick={() => {
								setAccountOpen(true);
							}}
						>
							<Icon name="plus" />
							Створити обліковий запис
						</button>
						<Field
							error={errors.address?.message}
							id="client-address"
							label="Адреса підключення"
						>
							<input
								aria-invalid={Boolean(errors.address)}
								autoComplete="street-address"
								id="client-address"
								placeholder="Місто, вулиця, будинок, квартира"
								aria-describedby={
									errors.address ? "client-address-error" : undefined
								}
								{...register("address")}
							/>
						</Field>
						<Field
							error={errors.balance?.message}
							hint="Поточні кошти на рахунку клієнта."
							id="client-balance"
							label="Баланс, грн"
						>
							<input
								aria-invalid={Boolean(errors.balance)}
								id="client-balance"
								inputMode="decimal"
								aria-describedby={
									errors.balance
										? "client-balance-error"
										: "client-balance-hint"
								}
								{...register("balance")}
							/>
						</Field>
					</fieldset>
					<FormError error={save.error} />
					<FormActions cancelTo="/clients" pending={save.isPending} />
				</form>
				<aside className="form-aside">
					<div className="info-card">
						<span className="row-icon">
							<Icon name="users" />
						</span>
						<h2>Кожен клієнт важливий</h2>
						<p>
							Профіль поєднує обліковий запис користувача, адресу підключення та
							його баланс.
						</p>
						<hr />
						<h3>Що далі?</h3>
						<p>
							Після збереження перейдіть до підключень та оберіть тариф для
							клієнта.
						</p>
						<Link className="text-link" to="/subscriptions">
							До підключень
							<Icon name="arrow" />
						</Link>
					</div>
				</aside>
			</div>
			<AccountDialog
				open={accountOpen}
				onClose={() => {
					setAccountOpen(false);
				}}
				onCreated={(id) => {
					setValue("user_id", String(id), {
						shouldValidate: true,
						shouldDirty: true,
					});
					setAccountOpen(false);
				}}
			/>
		</>
	);
}

export function ClientEditPage(): FunctionComponent {
	const { clientId } = useParams({ from: "/clients/$clientId" });
	return <ClientFormPage id={clientId} />;
}
