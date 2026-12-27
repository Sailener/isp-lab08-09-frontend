import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";
import type { FunctionComponent } from "../../common/types";
import { Icon } from "../../components/ui/Icon";
import {
	Badge,
	ErrorState,
	Field,
	FormActions,
	FormError,
	LoadingState,
	PageHeader,
} from "../../components/ui/Shared";
import { money } from "../../lib/format";
import { useNoticeStore } from "../../store/notice";
import { tariffSchema, type TariffValues } from "../isp/schemas";

import type { Tariff } from "../isp/types";
import { useSaveTariff, useTariff } from "./api";

export function TariffFormPage({ id }: { id?: string }): FunctionComponent {
	return id ? <EditTariff id={id} /> : <TariffEditor />;
}
function EditTariff({ id }: { id: string }): FunctionComponent {
	const query = useTariff(id);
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
	return <TariffEditor key={query.data.id} tariff={query.data} />;
}
function TariffEditor({ tariff }: { tariff?: Tariff }): FunctionComponent {
	const save = useSaveTariff(tariff ? String(tariff.id) : undefined);
	const navigate = useNavigate();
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
	const values = useWatch({ control });
	const submit = async (data: TariffValues): Promise<void> => {
		try {
			await save.mutateAsync({
				name: data.name,
				price: data.price,
				speed: Number(data.speed),
				traffic_limit:
					data.traffic_limit === "" ? null : Number(data.traffic_limit),
				is_active: data.is_active,
			});
			useNoticeStore
				.getState()
				.show(tariff ? "Тариф оновлено" : "Новий тариф створено");
			await navigate({ to: "/tariffs" });
		} catch {
			return;
		}
	};
	return (
		<>
			<Link className="back-link" to="/tariffs">
				<Icon name="back" />
				До тарифів
			</Link>
			<PageHeader
				description="Визначте швидкість, вартість та умови вашої пропозиції."
				eyebrow="ТАРИФНА ЛІНІЙКА"
				title={tariff ? "Редагування тарифу" : "Новий тариф"}
			/>
			<div className="form-layout">
				<form
					noValidate
					className="panel form-panel"
					onSubmit={handleSubmit(submit)}
				>
					<div className="section-heading">
						<h2>Параметри тарифу</h2>
						<p>Умови доступу до інтернету для ваших клієнтів</p>
					</div>
					<fieldset disabled={save.isPending}>
						<Field
							error={errors.name?.message}
							id="tariff-name"
							label="Назва тарифу"
						>
							<input
								aria-describedby={errors.name ? "tariff-name-error" : undefined}
								aria-invalid={Boolean(errors.name)}
								id="tariff-name"
								placeholder="Наприклад, Домашній 300"
								{...register("name")}
							/>
						</Field>
						<div className="form-grid">
							<Field
								error={errors.price?.message}
								id="tariff-price"
								label="Вартість на місяць, грн"
							>
								<input
									aria-invalid={Boolean(errors.price)}
									id="tariff-price"
									inputMode="decimal"
									placeholder="299.99"
									aria-describedby={
										errors.price ? "tariff-price-error" : undefined
									}
									{...register("price")}
								/>
							</Field>
							<Field
								error={errors.speed?.message}
								id="tariff-speed"
								label="Швидкість, Мбіт/с"
							>
								<input
									aria-invalid={Boolean(errors.speed)}
									id="tariff-speed"
									inputMode="numeric"
									placeholder="300"
									aria-describedby={
										errors.speed ? "tariff-speed-error" : undefined
									}
									{...register("speed")}
								/>
							</Field>
						</div>
						<Field
							error={errors.traffic_limit?.message}
							hint="Залиште порожнім для безлімітного інтернету. Нуль означає 0 ГБ."
							id="tariff-traffic"
							label="Ліміт трафіку, ГБ"
						>
							<input
								aria-invalid={Boolean(errors.traffic_limit)}
								id="tariff-traffic"
								inputMode="numeric"
								placeholder="Безліміт"
								aria-describedby={
									errors.traffic_limit
										? "tariff-traffic-error"
										: "tariff-traffic-hint"
								}
								{...register("traffic_limit")}
							/>
						</Field>
						<label className="switch-row">
							<span>
								<strong>Тариф активний</strong>
								<small>Доступний для нових підключень</small>
							</span>
							<input
								aria-label="Тариф активний"
								className="switch-input"
								type="checkbox"
								{...register("is_active")}
							/>
						</label>
					</fieldset>
					<FormError error={save.error} />
					<FormActions cancelTo="/tariffs" pending={save.isPending} />
				</form>
				<aside className="form-aside">
					<p className="eyebrow">ПОПЕРЕДНІЙ ПЕРЕГЛЯД</p>
					<div className="tariff-preview">
						<span className="preview-symbol">
							<Icon name="tariff" />
						</span>
						<Badge tone={values.is_active ? "green" : "gray"}>
							{values.is_active ? "Активний" : "Неактивний"}
						</Badge>
						<h2>{values.name || "Ваш новий тариф"}</h2>
						<div className="preview-speed">
							{values.speed || "—"}
							<span>Мбіт/с</span>
						</div>
						<p>
							{values.traffic_limit === ""
								? "Безлімітний інтернет"
								: `${values.traffic_limit ?? "—"} ГБ трафіку`}
						</p>
						<div className="preview-price">
							{values.price && Number.isFinite(Number(values.price))
								? money(values.price)
								: "—"}
							<small>за місяць</small>
						</div>
					</div>
					<p className="aside-note">
						<Icon name="link" />
						Зміни умов тарифу відображаються в усіх пов’язаних підключеннях.
					</p>
				</aside>
			</div>
		</>
	);
}

export function TariffEditPage(): FunctionComponent {
	const { tariffId } = useParams({ from: "/tariffs/$tariffId" });
	return <TariffFormPage id={tariffId} />;
}
