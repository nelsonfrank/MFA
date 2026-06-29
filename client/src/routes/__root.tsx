import { TanStackDevtools } from "@tanstack/react-devtools";
import {
	createRootRoute,
	HeadContent,
	Link,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { LogOut, Shield, User } from "lucide-react";
import * as React from "react";

import appCss from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: "SECURE_AUTH // Advanced Terminal",
			},
		],
		links: [
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com",
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous",
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;700&family=JetBrains+Mono:wght@400;700&display=swap",
			},
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	component: RootLayout,
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body className="relative">
				<div className="scanlines" />
				{children}
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}

function RootLayout() {
	const [userName, setUserName] = React.useState<string | null>(null);

	const syncAuth = React.useCallback(() => {
		if (typeof window !== "undefined") {
			const userStr = localStorage.getItem("user");
			if (userStr) {
				try {
					const user = JSON.parse(userStr);
					setUserName(`${user.firstName} ${user.lastName}`);
				} catch {
					setUserName(null);
				}
			} else {
				setUserName(null);
			}
		}
	}, []);

	React.useEffect(() => {
		syncAuth();

		window.addEventListener("auth-change", syncAuth);
		window.addEventListener("storage", syncAuth);
		return () => {
			window.removeEventListener("auth-change", syncAuth);
			window.removeEventListener("storage", syncAuth);
		};
	}, [syncAuth]);

	const handleLogout = () => {
		localStorage.removeItem("access_token");
		localStorage.removeItem("user");
		window.dispatchEvent(new Event("auth-change"));
		window.location.href = "/";
	};

	return (
		<div className="flex flex-col min-h-screen">
			{/* Header navbar */}
			<header className="border-b border-cyber-border bg-cyber-bg/85 backdrop-blur-md sticky top-0 z-50">
				<div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
					<Link to="/" className="flex items-center gap-2.5 group">
						<div className="w-9 h-9 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan flex items-center justify-center text-cyber-cyan shadow-[0_0_15px_rgba(0,240,255,0.25)] group-hover:scale-105 transition-transform">
							<Shield className="w-5 h-5 animate-pulse" />
						</div>
						<div className="flex flex-col">
							<span className="font-bold tracking-wider text-white font-mono-tech glow-cyan text-sm">
								SECURE_AUTH
							</span>
							<span className="text-[10px] tracking-widest text-cyber-cyan/70 font-mono-tech uppercase">
								// CONTROL_PANEL
							</span>
						</div>
					</Link>

					<nav className="flex items-center gap-6">
						<Link
							to="/"
							activeProps={{ className: "text-cyber-cyan" }}
							inactiveProps={{
								className: "text-slate-400 hover:text-slate-200",
							}}
							className="text-sm font-medium tracking-wide font-mono-tech transition-colors animate-fade-in"
						>
							SYS_HOME
						</Link>

						{userName ? (
							<div className="flex items-center gap-4 border-l border-cyber-border pl-6">
								<div className="flex items-center gap-2 text-xs font-mono-tech text-cyber-cyan/80 bg-cyber-cyan/5 px-3 py-1.5 rounded border border-cyber-cyan/20">
									<User className="w-3.5 h-3.5" />
									<span>{userName}</span>
								</div>
								<button
									type="button"
									onClick={handleLogout}
									className="flex items-center gap-1.5 text-xs font-mono-tech text-rose-400 hover:text-rose-300 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded transition-all cursor-pointer"
								>
									<LogOut className="w-3.5 h-3.5" />
									<span>DISCONNECT</span>
								</button>
							</div>
						) : (
							<div className="flex items-center gap-4">
								<Link
									to="/login"
									activeProps={{
										className: "border-cyber-cyan text-cyber-cyan",
									}}
									className="text-xs font-mono-tech text-slate-300 border border-cyber-border hover:border-cyber-cyan px-3 py-1.5 rounded transition-all"
								>
									SIGN_IN
								</Link>
								<Link
									to="/register"
									activeProps={{
										className: "border-cyber-cyan text-cyber-cyan",
									}}
									className="text-xs font-mono-tech text-cyber-bg bg-cyber-cyan hover:bg-cyber-cyan/90 border border-cyber-cyan px-3 py-1.5 rounded font-bold shadow-[0_0_15px_rgba(0,240,255,0.3)] hover:shadow-[0_0_20px_rgba(0,240,255,0.5)] transition-all animate-pulse"
								>
									CREATE_ACCOUNT
								</Link>
							</div>
						)}
					</nav>
				</div>
			</header>

			{/* Main page content */}
			<main className="flex-1 flex flex-col max-w-7xl w-full mx-auto px-6 py-10 relative z-10">
				<Outlet />
			</main>

			{/* Footer */}
			<footer className="border-t border-cyber-border/40 py-6 bg-cyber-bg/30">
				<div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono-tech text-slate-500">
					<span>SECURE_AUTH V0.1.0 {"// TERMINAL_ESTABLISHED"}</span>
					<span>
						SYSTEM_STATUS:{" "}
						<span className="text-cyber-green glow-green">ONLINE</span>
					</span>
				</div>
			</footer>
		</div>
	);
}
