import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Cpu, Key, Lock, Server, Shield, Unlock } from "lucide-react";
import * as React from "react";

export const Route = createFileRoute("/")({
	component: Home,
});

function Home() {
	const [token, setToken] = React.useState<string | null>(null);
	const [user, setUser] = React.useState<{
		id: string;
		email: string;
		firstName: string;
		lastName: string;
	} | null>(null);
	const [mfaEnabled, setMfaEnabled] = React.useState(false);

	const fetchMfaStatus = React.useCallback(async (accessToken: string) => {
		try {
			const res = await fetch("http://localhost:5000/auth/totp/status", {
				headers: {
					Authorization: `Bearer ${accessToken}`,
				},
			});
			const data = await res.json();
			if (res.ok) {
				setMfaEnabled(data.enabled);
			}
		} catch {
			// Fail silently
		}
	}, []);

	const syncAuth = React.useCallback(() => {
		if (typeof window !== "undefined") {
			const storedToken = localStorage.getItem("access_token");
			const storedUser = localStorage.getItem("user");
			setToken(storedToken);
			if (storedUser) {
				try {
					setUser(JSON.parse(storedUser));
				} catch {
					setUser(null);
				}
			} else {
				setUser(null);
			}

			if (storedToken) {
				fetchMfaStatus(storedToken);
			}
		}
	}, [fetchMfaStatus]);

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
	};

	if (token && user) {
		return (
			<div className="space-y-8 animate-fade-in">
				{/* Banner Console */}
				<div className="cyber-card rounded-xl p-8 border border-cyber-border relative flex flex-col md:flex-row items-center justify-between gap-6">
					<div className="space-y-2">
						<div className="flex items-center gap-2 text-xs font-mono-tech text-cyber-cyan">
							<Activity className="w-4 h-4 animate-pulse" />
							<span>TERMINAL_SESSION_SECURED</span>
						</div>
						<h1 className="text-3xl font-bold tracking-tight text-white font-mono-tech">
							WELCOME BACK,{" "}
							<span className="glow-cyan uppercase">
								{user.firstName} {user.lastName}
							</span>
						</h1>
						<p className="text-slate-400 text-sm max-w-xl font-sans">
							Your session is protected with JWT credentials and stored in the
							secure PostgreSQL database. Maintain strict access controls.
						</p>
					</div>

					<div className="bg-slate-950/60 p-4 rounded border border-cyber-border/80 font-mono-tech text-xs w-full md:w-80 shrink-0 text-slate-400 space-y-1">
						<p className="text-white font-bold border-b border-cyber-border pb-1 mb-2">
							{"// SESSION_METRICS"}
						</p>
						<p>
							NAME:{" "}
							<span className="text-white uppercase">
								{user.firstName} {user.lastName}
							</span>
						</p>
						<p>
							EMAIL: <span className="text-slate-300">{user.email}</span>
						</p>
						<p>
							IDENTITY_ID:{" "}
							<span className="text-cyber-cyan text-[10px]">{user.id}</span>
						</p>
						<p>
							ACCESS_LEVEL:{" "}
							<span className="text-cyber-green glow-green">
								{mfaEnabled ? "LEVEL_02" : "LEVEL_01"}
							</span>
						</p>
						<p>
							CIPHER_SUITE: <span className="text-slate-500">AES_256_GCM</span>
						</p>
					</div>
				</div>

				{/* Dashboard Grid */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
					{/* Card 1: TOTP Console */}
					<div className="cyber-card rounded-xl p-6 border border-cyber-border md:col-span-2 space-y-6">
						<h3 className="text-base font-bold font-mono-tech text-white flex items-center gap-2 border-b border-cyber-border pb-3">
							<Key className="w-5 h-5 text-cyber-cyan" />
							<span>DYNAMIC_MFA_CONFIGURATION</span>
						</h3>

						<div className="flex flex-col items-center justify-center p-8 bg-slate-950/40 rounded border border-cyber-border/50 text-center space-y-4">
							<div className={`w-16 h-16 rounded-full flex items-center justify-center ${mfaEnabled ? "bg-cyber-green/5 border border-cyber-green/30 text-cyber-green" : "bg-cyber-cyan/5 border border-cyber-cyan/30 text-cyber-cyan"}`}>
								<Lock className="w-8 h-8 animate-pulse" />
							</div>
							<div>
								<h4 className="font-mono-tech text-white font-bold">
									MFA_{mfaEnabled ? "ACTIVE" : "INACTIVE"}
								</h4>
								<p className="text-xs text-slate-500 max-w-sm mt-1 font-sans">
									{mfaEnabled
										? "Multi-factor authentication is active. Your account is secured with secondary verification codes."
										: "TOTP / Multi-factor protection is currently ready for enrollment. Synchronize with your authenticator device."}
								</p>
							</div>
							<Link
								to="/security"
								className="bg-cyber-cyan/10 border border-cyber-cyan hover:bg-cyber-cyan text-cyber-cyan hover:text-cyber-bg font-bold font-mono-tech text-xs tracking-wider px-6 py-2.5 rounded transition-all cursor-pointer shadow-[0_0_15px_rgba(0,240,255,0.15)] flex items-center justify-center"
							>
								{mfaEnabled ? "MANAGE_MFA_SETTINGS" : "INITIALIZE_MFA_ENROLLMENT"}
							</Link>
						</div>

						<div className="bg-slate-950/60 rounded border border-cyber-border p-4 font-mono-tech text-[11px] text-slate-400 space-y-1">
							<p>&gt; System query auth logs...</p>
							<p>&gt; Connection established with pool (pg_db)</p>
							<p>&gt; User verification check: SUCCESS ({user.email})</p>
						</div>
					</div>

					{/* Card 2: Environment status */}
					<div className="cyber-card rounded-xl p-6 border border-cyber-border space-y-6">
						<h3 className="text-base font-bold font-mono-tech text-white flex items-center gap-2 border-b border-cyber-border pb-3">
							<Server className="w-5 h-5 text-cyber-cyan" />
							<span>CORE_INFRASTRUCTURE</span>
						</h3>

						<div className="space-y-4 font-mono-tech text-xs text-slate-400">
							<div className="flex items-center justify-between py-1 border-b border-cyber-border/40">
								<span>DATABASE</span>
								<span className="text-cyber-cyan">POSTGRES_QL</span>
							</div>
							<div className="flex items-center justify-between py-1 border-b border-cyber-border/40">
								<span>ORM</span>
								<span className="text-cyber-cyan">DRIZZLE_ORM</span>
							</div>
							<div className="flex items-center justify-between py-1 border-b border-cyber-border/40">
								<span>ROUTING</span>
								<span className="text-cyber-cyan">TANSTACK_START</span>
							</div>
							<div className="flex items-center justify-between py-1 border-b border-cyber-border/40">
								<span>JWT_ENCRYPTION</span>
								<span className="text-cyber-green glow-green">ACTIVE</span>
							</div>
						</div>

						<button
							type="button"
							onClick={handleLogout}
							className="w-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 hover:border-rose-500 font-bold font-mono-tech text-xs py-2.5 rounded transition-all cursor-pointer flex items-center justify-center gap-2"
						>
							<Unlock className="w-4 h-4" />
							<span>TERMINATE_SESSION</span>
						</button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="flex-1 flex flex-col items-center justify-center py-12 space-y-12 animate-fade-in">
			<div className="text-center space-y-4 max-w-2xl">
				<div className="inline-flex w-16 h-16 rounded-2xl bg-cyber-cyan/10 border border-cyber-cyan items-center justify-center text-cyber-cyan mb-4 shadow-[0_0_20px_rgba(0,240,255,0.3)] animate-pulse">
					<Shield className="w-8 h-8" />
				</div>
				<h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white font-mono-tech uppercase">
					SECURE_AUTH{" "}
					<span className="glow-cyan font-bold block md:inline">
						{"// SYSTEM"}
					</span>
				</h1>
				<p className="text-slate-400 text-base md:text-lg max-w-xl mx-auto leading-relaxed font-sans">
					A high-security identity mainframe. Secure your credentials using
					password hashing, cryptographically signed token exchanges, and
					type-safe database models.
				</p>
			</div>

			{/* Grid of features */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl w-full">
				<div className="cyber-card rounded-xl p-6 border border-cyber-border hover:border-cyber-cyan/40 transition-all group">
					<div className="w-10 h-10 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/30 flex items-center justify-center text-cyber-cyan mb-4 group-hover:scale-105 transition-transform">
						<Key className="w-5 h-5" />
					</div>
					<h4 className="font-bold text-sm tracking-wide font-mono-tech text-white mb-2">
						SECURE_BCRYPT
					</h4>
					<p className="text-xs text-slate-500 font-sans">
						Passwords are obfuscated using salted bcrypt hashing algorithms
						before db entry.
					</p>
				</div>

				<div className="cyber-card rounded-xl p-6 border border-cyber-border hover:border-cyber-cyan/40 transition-all group">
					<div className="w-10 h-10 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/30 flex items-center justify-center text-cyber-cyan mb-4 group-hover:scale-105 transition-transform">
						<Cpu className="w-5 h-5" />
					</div>
					<h4 className="font-bold text-sm tracking-wide font-mono-tech text-white mb-2">
						JWT_VALIDATION
					</h4>
					<p className="text-xs text-slate-500 font-sans">
						Authentication sessions issue tamper-proof cryptographically signed
						access tokens.
					</p>
				</div>

				<div className="cyber-card rounded-xl p-6 border border-cyber-border hover:border-cyber-cyan/40 transition-all group">
					<div className="w-10 h-10 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/30 flex items-center justify-center text-cyber-cyan mb-4 group-hover:scale-105 transition-transform">
						<Server className="w-5 h-5" />
					</div>
					<h4 className="font-bold text-sm tracking-wide font-mono-tech text-white mb-2">
						DRIZZLE_PG_POOL
					</h4>
					<p className="text-xs text-slate-500 font-sans">
						Managed database pooling using Drizzle ORM type-safe SQL query
						engines.
					</p>
				</div>
			</div>

			{/* Action CTAs */}
			<div className="flex flex-col sm:flex-row items-center gap-4">
				<Link
					to="/register"
					className="bg-cyber-cyan hover:bg-cyber-cyan/90 text-cyber-bg font-bold font-mono-tech text-xs tracking-wider px-8 py-3.5 rounded shadow-[0_0_20px_rgba(0,240,255,0.35)] hover:shadow-[0_0_25px_rgba(0,240,255,0.55)] transition-all cursor-pointer"
				>
					ESTABLISH_NEW_IDENTITY
				</Link>
				<Link
					to="/login"
					className="border border-cyber-border hover:border-cyber-cyan text-slate-300 hover:text-cyber-cyan font-bold font-mono-tech text-xs tracking-wider px-8 py-3.5 rounded transition-all cursor-pointer"
				>
					DECRYPT_ACCESS_TERMINAL
				</Link>
			</div>
		</div>
	);
}
