import { Link, Navigate, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { FunctionComponent } from "../../common/types";
import { queryClient } from "../../lib/queryClient";
import { useAuthStore } from "../../store/auth";
import { Icon } from "../ui/Icon";
import { Notice } from "../ui/Shared";

export function RootLayout(): FunctionComponent {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const user = useAuthStore((state) => state.user);
	const clear = useAuthStore((state) => state.clear);
	const [menuOpen, setMenuOpen] = useState(false);
	useEffect(() => {
		if (!user) return;
		const timer = setTimeout(clear, Math.max(0, user.exp * 1000 - Date.now()));
		return (): void => {
			clearTimeout(timer);
		};
	}, [user, clear]);
	useEffect(() => {
		if (!user) queryClient.clear();
	}, [user]);
	if (pathname === "/login")
		return (
			<>
				<Outlet />
				<Notice />
			</>
		);
	if (!user) return <Navigate to="/login" />;
	const logout = (): void => {
		setMenuOpen(false);
		clear();
		queryClient.clear();
	};
	const section = pathname.startsWith("/tariffs")
		? "Тарифи"
		: pathname.startsWith("/clients")
			? "Клієнти"
			: pathname.startsWith("/subscriptions")
				? "Підключення"
				: "Огляд";
	return (
		<div className="workspace">
			<a className="skip-link" href="#main-content">
				До вмісту
			</a>
			<aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
				<Link
					className="brand"
					to="/"
					onClick={() => {
						setMenuOpen(false);
					}}
				>
					<span className="brand-symbol">
						<Icon name="network" />
					</span>
					<span>
						мережа<span className="brand-caption">ПРОСТІР ПРОВАЙДЕРА</span>
					</span>
				</Link>
				<p className="nav-caption">КЕРУВАННЯ</p>
				<nav aria-label="Головна навігація">
					<Link
						activeOptions={{ exact: true }}
						className="nav-link"
						to="/"
						onClick={() => {
							setMenuOpen(false);
						}}
					>
						<Icon name="grid" />
						Огляд
					</Link>
					<Link
						className="nav-link"
						to="/tariffs"
						onClick={() => {
							setMenuOpen(false);
						}}
					>
						<Icon name="tariff" />
						Тарифи
					</Link>
					<Link
						className="nav-link"
						to="/clients"
						onClick={() => {
							setMenuOpen(false);
						}}
					>
						<Icon name="users" />
						Клієнти
					</Link>
					<Link
						className="nav-link"
						to="/subscriptions"
						onClick={() => {
							setMenuOpen(false);
						}}
					>
						<Icon name="link" />
						Підключення
					</Link>
				</nav>
				<div className="sidebar-note">
					<span className="signal-bars">
						<i />
						<i />
						<i />
						<i />
					</span>
					<strong>
						Усе починається
						<br />
						зі зв’язку.
					</strong>
					<p>
						Керуйте послугами,
						<br />
						залишайтеся на зв’язку.
					</p>
				</div>
				<div className="sidebar-user">
					<span className="avatar">АД</span>
					<div>
						<strong>Адміністратор</strong>
						<small>{user.email}</small>
					</div>
					<button
						aria-label="Вийти"
						className="icon-button"
						type="button"
						onClick={logout}
					>
						<Icon name="logout" />
					</button>
				</div>
			</aside>
			{menuOpen && (
				<button
					aria-label="Закрити меню"
					className="sidebar-overlay"
					type="button"
					onClick={() => {
						setMenuOpen(false);
					}}
				/>
			)}
			<div className="workspace-body">
				<header className="topbar">
					<div className="topbar-left">
						<button
							aria-expanded={menuOpen}
							aria-label="Відкрити меню"
							className="icon-button mobile-menu"
							type="button"
							onClick={() => {
								setMenuOpen(!menuOpen);
							}}
						>
							<Icon name="menu" />
						</button>
						<span>Робочий простір</span>
						<span className="breadcrumb-slash">/</span>
						<strong>{section}</strong>
					</div>
					<span className="topbar-date">
						{new Intl.DateTimeFormat("uk-UA", {
							day: "numeric",
							month: "long",
							year: "numeric",
						}).format(new Date())}
					</span>
				</header>
				<main className="main-content" id="main-content">
					<Outlet />
				</main>
				<footer className="app-footer">
					<span>Мережа · керування послугами</span>
					<span>Тарифи. Клієнти. Зв’язок.</span>
				</footer>
			</div>
			<Notice />
		</div>
	);
}
