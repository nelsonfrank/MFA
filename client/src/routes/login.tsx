import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fingerprint, ShieldAlert, Terminal, Lock, KeyRound } from "lucide-react";
import * as React from "react";

export const Route = createFileRoute("/login")({
	component: Login,
});

function Login() {
	const [step, setStep] = React.useState<"credentials" | "totp" | "backup">("credentials");
	const [pendingToken, setPendingToken] = React.useState<string | null>(null);
	const [email, setEmail] = React.useState("");
	const [password, setPassword] = React.useState("");
	const [totpCode, setTotpCode] = React.useState("");
	const [backupCode, setBackupCode] = React.useState("");
	const [error, setError] = React.useState<string | null>(null);
	const [loading, setLoading] = React.useState(false);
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
			const res = await fetch("http://localhost:5000/auth/login", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ email, password }),
			});

			const data = await res.json();

			if (!res.ok) {
				throw new Error(data.message || "Authentication failed");
			}

			if (data.mfaPending) {
				setPendingToken(data.pendingToken);
				setStep("totp");
				setError(null);
			} else {
				localStorage.setItem("access_token", data.access_token);
				localStorage.setItem("user", JSON.stringify(data.user));
				window.dispatchEvent(new Event("auth-change"));
				navigate({ to: "/" });
			}
		} catch (err: any) {
			setError(err.message || "Connection error with authentication mainframe");
		} finally {
			setLoading(false);
		}
	};

	const handleTotpChange = (val: string) => {
		const numericVal = val.replace(/\D/g, "").slice(0, 6);
		setTotpCode(numericVal);
		if (numericVal.length === 6) {
			handleTotpSubmit(numericVal);
		}
	};

	const handleTotpSubmit = async (codeToSubmit: string) => {
		setError(null);
		setLoading(true);

		try {
			const res = await fetch("http://localhost:5000/auth/login/totp", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${pendingToken}`,
				},
				body: JSON.stringify({ code: codeToSubmit }),
			});

			const data = await res.json();

			if (!res.ok) {
				setTotpCode(""); // Reset input on error
				throw new Error(data.message || "Invalid MFA verification token");
			}

			localStorage.setItem("access_token", data.access_token);
			localStorage.setItem("user", JSON.stringify(data.user));
			window.dispatchEvent(new Event("auth-change"));
			navigate({ to: "/" });
		} catch (err: any) {
			setError(err.message || "MFA Authentication failed");
		} finally {
			setLoading(false);
		}
	};

	const handleBackupSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setLoading(true);

		try {
			const res = await fetch("http://localhost:5000/auth/totp/backup", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${pendingToken}`,
				},
				body: JSON.stringify({ code: backupCode }),
			});

			const data = await res.json();

			if (!res.ok) {
				setBackupCode(""); // Reset input on error
				throw new Error(data.message || "Invalid backup recovery code");
			}

			localStorage.setItem("access_token", data.access_token);
			localStorage.setItem("user", JSON.stringify(data.user));
			window.dispatchEvent(new Event("auth-change"));
			navigate({ to: "/" });
		} catch (err: any) {
			setError(err.message || "Backup code authentication failed");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex-1 flex items-center justify-center py-12">
			<div className="w-full max-w-md cyber-card rounded-xl p-8 relative border border-cyber-border animate-fade-in">
				{/* Decorative corner brackets */}
				<div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyber-cyan m-2"></div>
				<div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyber-cyan m-2"></div>
				<div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyber-cyan m-2"></div>
				<div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyber-cyan m-2"></div>

				{step === "credentials" && (
					<>
						<div className="flex flex-col items-center mb-8">
							<div className="w-12 h-12 rounded-full bg-cyber-cyan/10 border border-cyber-cyan flex items-center justify-center text-cyber-cyan mb-3 shadow-[0_0_15px_rgba(0,240,255,0.2)]">
								<Fingerprint className="w-6 h-6 animate-pulse" />
							</div>
							<h2 className="text-xl font-bold tracking-wider font-mono-tech text-white glow-cyan uppercase">
								SECURE_SIGN_IN
							</h2>
							<p className="text-xs text-slate-500 font-mono-tech mt-1">
								ESTABLISH MAIN FRAMEWORK ACCESS
							</p>
						</div>

						<form onSubmit={handleSubmit} className="space-y-6">
							{error && (
								<div className="bg-rose-500/5 border border-rose-500/20 rounded p-4 flex gap-3 text-xs text-rose-300 font-mono-tech">
									<ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
									<div>
										<span className="font-bold uppercase text-rose-400">
											ERR_AUTH:
										</span>{" "}
										{error}
									</div>
								</div>
							)}

							<div className="space-y-2">
								<label
									htmlFor="email-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									IDENTITY_EMAIL
								</label>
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

							<div className="space-y-2">
								<label
									htmlFor="password-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									DECRYPT_PASSWORD
								</label>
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

							<button
								type="submit"
								disabled={loading}
								className="w-full bg-cyber-cyan hover:bg-cyber-cyan/90 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-cyber-bg font-bold font-mono-tech text-xs tracking-widest py-3 rounded cursor-pointer transition-all shadow-[0_0_15px_rgba(0,240,255,0.2)] hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] flex items-center justify-center gap-2"
							>
								{loading ? (
									<>
										<Terminal className="w-4 h-4 animate-pulse" />
										<span>DECRYPTING_CREDENTIALS...</span>
									</>
								) : (
									<span>VERIFY_IDENTITY</span>
								)}
							</button>

							<div className="text-center pt-2">
								<span className="text-xs text-slate-500 font-mono-tech">
									NEW_IDENTITY?{" "}
									<Link
										to="/register"
										className="text-cyber-cyan hover:underline hover:glow-cyan"
									>
										ESTABLISH_CREDENTIALS
									</Link>
								</span>
							</div>
						</form>
					</>
				)}

				{step === "totp" && (
					<>
						<div className="flex flex-col items-center mb-8 animate-fade-in">
							<div className="w-12 h-12 rounded-full bg-cyber-cyan/10 border border-cyber-cyan flex items-center justify-center text-cyber-cyan mb-3 shadow-[0_0_15px_rgba(0,240,255,0.2)]">
								<Lock className="w-6 h-6 animate-pulse" />
							</div>
							<h2 className="text-xl font-bold tracking-wider font-mono-tech text-white glow-cyan uppercase">
								MFA_CHALLENGE
							</h2>
							<p className="text-xs text-slate-500 font-mono-tech mt-1 text-center">
								ENTER_6_DIGIT_AUTHENTICATOR_TOKEN
							</p>
						</div>

						<div className="space-y-6 animate-fade-in">
							{error && (
								<div className="bg-rose-500/5 border border-rose-500/20 rounded p-4 flex gap-3 text-xs text-rose-300 font-mono-tech">
									<ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
									<div>
										<span className="font-bold uppercase text-rose-400">
											ERR_MFA:
										</span>{" "}
										{error}
									</div>
								</div>
							)}

							<div className="space-y-2">
								<label
									htmlFor="totp-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									TOTP_SECURITY_TOKEN
								</label>
								<input
									id="totp-input"
									type="text"
									inputMode="numeric"
									maxLength={6}
									required
									autoFocus
									disabled={loading}
									value={totpCode}
									onChange={(e) => handleTotpChange(e.target.value)}
									placeholder="000000"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-3 text-center text-lg font-mono-tech text-white tracking-widest placeholder-slate-700 transition-all focus:shadow-[0_0_15px_rgba(0,240,255,0.15)] disabled:opacity-50"
								/>
							</div>

							{loading && (
								<div className="flex items-center justify-center gap-2 text-xs font-mono-tech text-cyber-cyan py-2">
									<Terminal className="w-4 h-4 animate-pulse" />
									<span>AUTHENTICATING_TOKEN...</span>
								</div>
							)}

							<div className="text-center pt-2">
								<button
									type="button"
									onClick={() => {
										setStep("backup");
										setError(null);
										setTotpCode("");
									}}
									className="text-xs font-mono-tech text-cyber-cyan hover:underline hover:glow-cyan cursor-pointer"
								>
									USE_BACKUP_CODE
								</button>
							</div>
						</div>
					</>
				)}

				{step === "backup" && (
					<>
						<div className="flex flex-col items-center mb-8 animate-fade-in">
							<div className="w-12 h-12 rounded-full bg-cyber-cyan/10 border border-cyber-cyan flex items-center justify-center text-cyber-cyan mb-3 shadow-[0_0_15px_rgba(0,240,255,0.2)]">
								<KeyRound className="w-6 h-6 animate-pulse" />
							</div>
							<h2 className="text-xl font-bold tracking-wider font-mono-tech text-white glow-cyan uppercase">
								BACKUP_RECOVERY
							</h2>
							<p className="text-xs text-slate-500 font-mono-tech mt-1 text-center">
								ENTER_8_CHARACTER_EMERGENCY_CODE
							</p>
						</div>

						<form onSubmit={handleBackupSubmit} className="space-y-6 animate-fade-in">
							{error && (
								<div className="bg-rose-500/5 border border-rose-500/20 rounded p-4 flex gap-3 text-xs text-rose-300 font-mono-tech">
									<ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
									<div>
										<span className="font-bold uppercase text-rose-400">
											ERR_RECOVERY:
										</span>{" "}
										{error}
									</div>
								</div>
							)}

							<div className="space-y-2">
								<label
									htmlFor="backup-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									RECOVERY_CODE
								</label>
								<input
									id="backup-input"
									type="text"
									maxLength={8}
									required
									autoFocus
									disabled={loading}
									value={backupCode}
									onChange={(e) => setBackupCode(e.target.value)}
									placeholder="A1B2C3D4"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-2.5 text-center text-sm font-mono-tech text-white tracking-widest placeholder-slate-700 transition-all focus:shadow-[0_0_15px_rgba(0,240,255,0.15)] disabled:opacity-50"
								/>
							</div>

							<button
								type="submit"
								disabled={loading || backupCode.length !== 8}
								className="w-full bg-cyber-cyan hover:bg-cyber-cyan/90 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-cyber-bg font-bold font-mono-tech text-xs tracking-widest py-3 rounded cursor-pointer transition-all shadow-[0_0_15px_rgba(0,240,255,0.2)] hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] flex items-center justify-center gap-2"
							>
								{loading ? (
									<>
										<Terminal className="w-4 h-4 animate-pulse" />
										<span>DECRYPTING_RECOVERY...</span>
									</>
								) : (
									<span>SUBMIT_RECOVERY_CODE</span>
								)}
							</button>

							<div className="text-center pt-2">
								<button
									type="button"
									onClick={() => {
										setStep("totp");
										setError(null);
										setBackupCode("");
									}}
									className="text-xs font-mono-tech text-cyber-cyan hover:underline hover:glow-cyan cursor-pointer"
								>
									USE_STANDARD_TOTP_TOKEN
								</button>
							</div>
						</form>
					</>
				)}
			</div>
		</div>
	);
}

