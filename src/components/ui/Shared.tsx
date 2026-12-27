import { connectionState } from "../../lib/format";
import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, type ReactNode } from "react";

import type { FunctionComponent } from "../../common/types";
import { errorMessage } from "../../lib/axios";
import { useNoticeStore } from "../../store/notice";
import { Icon, type IconName } from "./Icon";

export function PageHeader({
	title,
	description,
	eyebrow = "РОБОЧИЙ ПРОСТІР",
	action,
}: {
	title: string;
	description: string;
	eyebrow?: string;
	action?: ReactNode;
}): FunctionComponent {
	return (
		<header className="page-heading">
			<div>
				<p className="eyebrow">{eyebrow}</p>
				<h1>{title}</h1>
				<p className="page-description">{description}</p>
			</div>
			{action}
		</header>
	);
}
export function Stat({
	label,
	value,
	note,
	icon,
}: {
	label: string;
	value: ReactNode;
	note: string;
	icon: IconName;
}): FunctionComponent {
	return (
		<div className="stat">
			<div className="stat-top">
				<span>{label}</span>
				<Icon name={icon} />
			</div>
			<strong>{value}</strong>
			<small>{note}</small>
		</div>
	);
}
export function Badge({
	children,
	tone = "green",
}: {
	children: ReactNode;
	tone?: "green" | "gray" | "amber";
}): FunctionComponent {
	return (
		<span className={`badge badge-${tone}`}>
			<span />
			{children}
		</span>
	);
}
export function LoadingState(): FunctionComponent {
	return (
		<div
			aria-busy="true"
			aria-label="Завантаження даних"
			className="loading-state"
		>
			<span className="spinner" />
			<span>Завантажуємо дані…</span>
		</div>
	);
}
export function ErrorState({
	error,
	retry,
}: {
	error: unknown;
	retry?: () => void;
}): FunctionComponent {
	return (
		<div className="state-panel" role="alert">
			<div className="state-icon">
				<Icon name="alert" />
			</div>
			<h2>Не вдалося завантажити дані</h2>
			<p>{errorMessage(error)}</p>
			{retry && (
				<button
					className="button button-secondary"
					type="button"
					onClick={retry}
				>
					Спробувати ще раз
				</button>
			)}
		</div>
	);
}
export function EmptyState({
	title,
	description,
	action,
}: {
	title: string;
	description: string;
	action?: ReactNode;
}): FunctionComponent {
	return (
		<div className="state-panel">
			<div className="state-icon">
				<Icon name="search" />
			</div>
			<h2>{title}</h2>
			<p>{description}</p>
			{action}
		</div>
	);
}
export function Field({
	id,
	label,
	error,
	hint,
	children,
}: {
	id: string;
	label: string;
	error?: string;
	hint?: string;
	children: ReactNode;
}): FunctionComponent {
	return (
		<div className="field">
			<label htmlFor={id}>{label}</label>
			{children}
			{error ? (
				<p className="field-error" id={`${id}-error`} role="alert">
					{error}
				</p>
			) : (
				hint && (
					<p className="field-hint" id={`${id}-hint`}>
						{hint}
					</p>
				)
			)}
		</div>
	);
}
export function SearchBox({
	value,
	onChange,
	placeholder,
}: {
	value: string;
	onChange: (value: string) => void;
	placeholder: string;
}): FunctionComponent {
	const id = useId();
	return (
		<div className="search-box">
			<Icon name="search" />
			<label className="sr-only" htmlFor={id}>
				{placeholder}
			</label>
			<input
				id={id}
				placeholder={placeholder}
				type="search"
				value={value}
				onChange={(event) => {
					onChange(event.target.value);
				}}
			/>
		</div>
	);
}
export function FormError({ error }: { error: unknown }): FunctionComponent {
	return error ? (
		<div className="form-error" role="alert">
			<Icon name="alert" />
			<span>{errorMessage(error)}</span>
		</div>
	) : null;
}
export function FormActions({
	pending,
	cancelTo,
}: {
	pending: boolean;
	cancelTo: "/tariffs" | "/clients" | "/subscriptions";
}): FunctionComponent {
	return (
		<div className="form-actions">
			<Link className="button button-secondary" to={cancelTo}>
				Скасувати
			</Link>
			<button
				className="button button-primary"
				disabled={pending}
				type="submit"
			>
				{pending ? <span className="spinner" /> : <Icon name="check" />}
				{pending ? "Зберігаємо…" : "Зберегти"}
			</button>
		</div>
	);
}
export function Modal({
	open,
	title,
	description,
	pending = false,
	onClose,
	children,
}: {
	open: boolean;
	title: string;
	description: string;
	pending?: boolean;
	onClose: () => void;
	children: ReactNode;
}): FunctionComponent {
	const reference = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	useEffect(() => {
		const dialog = reference.current;
		if (open && dialog && !dialog.open) dialog.showModal();
		else if (!open && dialog?.open) dialog.close();
	}, [open]);
	return (
		<dialog
			ref={reference}
			aria-labelledby={titleId}
			className="modal"
			onCancel={(event) => {
				event.preventDefault();
				if (!pending) onClose();
			}}
		>
			<div className="modal-heading">
				<div>
					<h2 id={titleId}>{title}</h2>
					<p>{description}</p>
				</div>
				<button
					aria-label="Закрити вікно"
					className="icon-button"
					disabled={pending}
					type="button"
					onClick={onClose}
				>
					<Icon name="close" />
				</button>
			</div>
			{children}
		</dialog>
	);
}
export function DeleteDialog({
	title,
	description,
	open,
	pending,
	error,
	onClose,
	onConfirm,
}: {
	title: string;
	description: string;
	open: boolean;
	pending: boolean;
	error: unknown;
	onClose: () => void;
	onConfirm: () => void;
}): FunctionComponent {
	return (
		<Modal
			description={description}
			open={open}
			pending={pending}
			title={title}
			onClose={onClose}
		>
			<FormError error={error} />
			<div className="modal-actions">
				<button
					className="button button-secondary"
					disabled={pending}
					type="button"
					onClick={onClose}
				>
					Скасувати
				</button>
				<button
					className="button button-danger"
					disabled={pending}
					type="button"
					onClick={onConfirm}
				>
					{pending ? "Видаляємо…" : "Видалити"}
				</button>
			</div>
		</Modal>
	);
}
export function Notice(): FunctionComponent {
	const message = useNoticeStore((state) => state.message);
	const clear = useNoticeStore((state) => state.clear);
	useEffect(() => {
		if (!message) return;
		const timer = setTimeout(clear, 5000);
		return (): void => {
			clearTimeout(timer);
		};
	}, [message, clear]);
	return message ? (
		<div className="notice" role="status">
			<Icon name="check" />
			<span>{message}</span>
			<button
				aria-label="Закрити повідомлення"
				className="icon-button"
				type="button"
				onClick={clear}
			>
				<Icon name="close" />
			</button>
		</div>
	) : null;
}
export function ConnectionBadge({
	start,
	end,
}: {
	start: string;
	end: string | null;
}): FunctionComponent {
	const state = connectionState(start, end);
	return (
		<Badge
			tone={
				state === "active" ? "green" : state === "planned" ? "amber" : "gray"
			}
		>
			{state === "active"
				? "Активне"
				: state === "planned"
					? "Заплановано"
					: "Завершено"}
		</Badge>
	);
}
