import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Cpu, Key, Server, Shield } from "lucide-react";
import * as React from "react";

export const Route = createFileRoute("/")({
	component: Home,
});

function Home() {
	const navigate = useNavigate();

	React.useEffect(() => {
		if (typeof window !== "undefined" && localStorage.getItem("access_token")) {
			navigate({ to: "/dashboard" });
		}
	}, [navigate]);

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
