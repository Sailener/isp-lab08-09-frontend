import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { FunctionComponent } from "../../common/types";
import { Field, FormError, Modal } from "../../components/ui/Shared";
import { useNoticeStore } from "../../store/notice";
import { accountSchema, type AccountValues } from "../isp/schemas";

import { useCreateAccount } from "./api";

export function AccountDialog({
	open,
	onClose,
	onCreated,
}: {
	open: boolean;
	onClose: () => void;
	onCreated: (id: number) => void;
}): FunctionComponent {
	const create = useCreateAccount();
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<AccountValues>({
		resolver: zodResolver(accountSchema),
		defaultValues: { email: "", password: "", passwordConfirm: "" },
		mode: "onSubmit",
	});
	const close = (): void => {
		if (!create.isPending) {
			reset();
			create.reset();
			onClose();
		}
	};
	const submit = async (data: AccountValues): Promise<void> => {
		try {
			const user = await create.mutateAsync(data);
			onCreated(user.id);
			reset();
			create.reset();
			useNoticeStore
				.getState()
				.show("Обліковий запис створено. Заповніть профіль клієнта.");
		} catch {
			return;
		}
	};
	return (
		<Modal
			description="Створіть користувача, якого буде обрано для нового профілю клієнта."
			open={open}
			pending={create.isPending}
			title="Новий обліковий запис"
			onClose={close}
		>
			<form noValidate onSubmit={handleSubmit(submit)}>
				<fieldset disabled={create.isPending}>
					<Field
						error={errors.email?.message}
						id="account-email"
						label="Електронна пошта"
					>
						<input
							aria-invalid={Boolean(errors.email)}
							autoComplete="off"
							id="account-email"
							type="email"
							aria-describedby={
								errors.email ? "account-email-error" : undefined
							}
							{...register("email")}
						/>
					</Field>
					<Field
						error={errors.password?.message}
						id="account-password"
						label="Пароль"
					>
						<input
							aria-invalid={Boolean(errors.password)}
							autoComplete="new-password"
							id="account-password"
							type="password"
							aria-describedby={
								errors.password ? "account-password-error" : undefined
							}
							{...register("password")}
						/>
					</Field>
					<Field
						error={errors.passwordConfirm?.message}
						id="account-confirm"
						label="Підтвердження пароля"
					>
						<input
							aria-invalid={Boolean(errors.passwordConfirm)}
							autoComplete="new-password"
							id="account-confirm"
							type="password"
							aria-describedby={
								errors.passwordConfirm ? "account-confirm-error" : undefined
							}
							{...register("passwordConfirm")}
						/>
					</Field>
				</fieldset>
				<FormError error={create.error} />
				<div className="modal-actions">
					<button
						className="button button-secondary"
						disabled={create.isPending}
						type="button"
						onClick={close}
					>
						Скасувати
					</button>
					<button
						className="button button-primary"
						disabled={create.isPending}
						type="submit"
					>
						{create.isPending ? "Створюємо…" : "Створити обліковий запис"}
					</button>
				</div>
			</form>
		</Modal>
	);
}
