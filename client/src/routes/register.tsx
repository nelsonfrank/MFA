import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Cpu, ShieldAlert, Terminal } from "lucide-react";
import * as React from "react";

export const Route = createFileRoute("/register")({
	component: Register,
});

function Register() {
	const [email, setEmail] = React.useState("");
	const [password, setPassword] = React.useState("");
	const [firstName, setFirstName] = React.useState("");
	const [lastName, setLastName] = React.useState("");
	const [error, setError] = React.useState<string | null>(null);
	const [loading, setLoading] = React.useState(false);
	const [success, setSuccess] = React.useState(false);
	const navigate = useNavigate();

	React.useEffect(() => {
		if (typeof window !== "undefined" && localStorage.getItem("access_token")) {
			navigate({ to: "/" });
		}
	}, [navigate]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setLoading(true);

		try {
			const res = await fetch("http://localhost:5000/auth/register", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ email, password, firstName, lastName }),
			});

			const data = await res.json();

			if (!res.ok) {
				if (Array.isArray(data.message)) {
					throw new Error(data.message.join(", "));
				}
				throw new Error(data.message || "Registration failed");
			}

			setSuccess(true);
			setTimeout(() => {
				navigate({ to: "/login" });
			}, 2500);
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : String(err);
			setError(msg || "Network error connecting to security server");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex-1 flex items-center justify-center py-12">
			<div className="w-full max-w-md cyber-card rounded-xl p-8 relative border border-cyber-border">
				{/* Decorative corner brackets */}
				<div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyber-cyan m-2"></div>
				<div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyber-cyan m-2"></div>
				<div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyber-cyan m-2"></div>
				<div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyber-cyan m-2"></div>

				<div className="flex flex-col items-center mb-8">
					<div className="w-12 h-12 rounded-full bg-cyber-cyan/10 border border-cyber-cyan flex items-center justify-center text-cyber-cyan mb-3 shadow-[0_0_15px_rgba(0,240,255,0.2)]">
						<Cpu
							className="w-6 h-6 animate-spin"
							style={{ animationDuration: "6s" }}
						/>
					</div>
					<h2 className="text-xl font-bold tracking-wider font-mono-tech text-white glow-cyan uppercase">
						REG_NEW_IDENTITY
					</h2>
					<p className="text-xs text-slate-500 font-mono-tech mt-1">
						ESTABLISH SECURED CREDENTIALS
					</p>
				</div>

				{success ? (
					<div className="text-center py-6 animate-fade-in font-mono-tech">
						<div className="inline-flex w-12 h-12 rounded-full bg-cyber-green/10 border border-cyber-green items-center justify-center text-cyber-green mb-4 shadow-[0_0_15px_rgba(57,255,20,0.2)]">
							<CheckCircle2 className="w-6 h-6" />
						</div>
						<p className="text-cyber-green text-sm font-bold glow-green mb-2">
							IDENTITY_PROVISIONED_SUCCESSFULLY
						</p>
						<div className="bg-slate-950/60 rounded border border-cyber-border p-3 mt-4 text-[10px] text-slate-400 text-left">
							<p>&gt; Writing credentials to secure vault... Done</p>
							<p>&gt; Redirecting to authentication terminal...</p>
						</div>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="space-y-6">
						{error && (
							<div className="bg-rose-500/5 border border-rose-500/20 rounded p-4 flex gap-3 text-xs text-rose-300 font-mono-tech">
								<ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
								<div>
									<span className="font-bold uppercase text-rose-400">
										ERR_SYS:
									</span>{" "}
									{error}
								</div>
							</div>
						)}

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<label
									htmlFor="firstname-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									FIRST_NAME
								</label>
								<input
									id="firstname-input"
									type="text"
									required
									value={firstName}
									onChange={(e) => setFirstName(e.target.value)}
									placeholder="Jane"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-2.5 text-sm font-mono-tech text-white placeholder-slate-600 transition-all focus:shadow-[0_0_15px_rgba(0,240,255,0.15)]"
								/>
							</div>
							<div className="space-y-2">
								<label
									htmlFor="lastname-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									LAST_NAME
								</label>
								<input
									id="lastname-input"
									type="text"
									required
									value={lastName}
									onChange={(e) => setLastName(e.target.value)}
									placeholder="Doe"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-2.5 text-sm font-mono-tech text-white placeholder-slate-600 transition-all focus:shadow-[0_0_15px_rgba(0,240,255,0.15)]"
								/>
							</div>
						</div>

						<div className="space-y-2">
							<label
								htmlFor="email-input"
								className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
							>
								EMAIL_ADDRESS
							</label>
							<div className="relative">
								<input
									id="email-input"
									type="email"
									required
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									placeholder="name@domain.com"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-2.5 text-sm font-mono-tech text-white placeholder-slate-600 transition-all focus:shadow-[0_0_15px_rgba(0,240,255,0.15)]"
								/>
							</div>
						</div>

						<div className="space-y-2">
							<label
								htmlFor="password-input"
								className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
							>
								SECURITY_PASSWORD
							</label>
							<div className="relative">
								<input
									id="password-input"
									type="password"
									required
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									placeholder="••••••••"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-2.5 text-sm font-mono-tech text-white placeholder-slate-600 transition-all focus:shadow-[0_0_15px_rgba(0,240,255,0.15)]"
								/>
							</div>
							<p className="text-[10px] text-slate-500 font-mono-tech">
								MINIMUM_COMPLEXITY: 6 CHARACTERS
							</p>
						</div>

						<button
							type="submit"
							disabled={loading}
							className="w-full bg-cyber-cyan hover:bg-cyber-cyan/90 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-cyber-bg font-bold font-mono-tech text-xs tracking-widest py-3 rounded cursor-pointer transition-all shadow-[0_0_15px_rgba(0,240,255,0.2)] hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] flex items-center justify-center gap-2"
						>
							{loading ? (
								<>
									<Terminal className="w-4 h-4 animate-pulse" />
									<span>PROVISIONING_IDENTITY...</span>
								</>
							) : (
								<span>INITIALIZE_ACCOUNT</span>
							)}
						</button>

						<div className="text-center pt-2">
							<span className="text-xs text-slate-500 font-mono-tech">
								EXISTING_IDENTITY?{" "}
								<Link
									to="/login"
									className="text-cyber-cyan hover:underline hover:glow-cyan"
								>
									AUTHENTICATE
								</Link>
							</span>
						</div>
					</form>
				)}
			</div>
		</div>
	);
}
