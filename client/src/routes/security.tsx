import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	CheckCircle2,
	Copy,
	Download,
	Key,
	Lock,
	Shield,
	ShieldAlert,
	ShieldCheck,
	Terminal,
	AlertTriangle,
	Trash2,
} from "lucide-react";
import * as React from "react";

export const Route = createFileRoute("/security")({
	component: SecurityPage,
});

function SecurityPage() {
	const [mfaEnabled, setMfaEnabled] = React.useState(false);
	const [loading, setLoading] = React.useState(true);
	const [actionLoading, setActionLoading] = React.useState(false);
	const [error, setError] = React.useState<string | null>(null);
	const [phase, setPhase] = React.useState<"status" | "setup" | "backup">("status");

	// Setup Phase States
	const [qrDataUrl, setQrDataUrl] = React.useState("");
	const [secret, setSecret] = React.useState("");
	const [totpCode, setTotpCode] = React.useState("");

	// Backup Phase States
	const [backupCodes, setBackupCodes] = React.useState<string[]>([]);
	const [hasSavedCodes, setHasSavedCodes] = React.useState(false);

	// Disabling States
	const [isDisabling, setIsDisabling] = React.useState(false);
	const [disableCode, setDisableCode] = React.useState("");

	const navigate = useNavigate();

	const fetchMfaStatus = React.useCallback(async () => {
		const token = localStorage.getItem("access_token");
		if (!token) {
			navigate({ to: "/login" });
			return;
		}

		try {
			const res = await fetch("http://localhost:5000/auth/totp/status", {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			const data = await res.json();
			if (!res.ok) {
				throw new Error(data.message || "Failed to fetch MFA status");
			}

			setMfaEnabled(data.enabled);
		} catch (err: any) {
			setError(err.message || "Connection error with secure mainframe");
		} finally {
			setLoading(false);
		}
	}, [navigate]);

	React.useEffect(() => {
		fetchMfaStatus();
	}, [fetchMfaStatus]);

	const handleStartSetup = async () => {
		setError(null);
		setActionLoading(true);
		const token = localStorage.getItem("access_token");

		try {
			const res = await fetch("http://localhost:5000/auth/totp/setup", {
				method: "POST",
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			const data = await res.json();
			if (!res.ok) {
				throw new Error(data.message || "Failed to initialize MFA setup");
			}

			setQrDataUrl(data.qrDataUrl);
			setSecret(data.secret);
			setPhase("setup");
		} catch (err: any) {
			setError(err.message || "Failed to contact verification matrix");
		} finally {
			setActionLoading(false);
		}
	};

	const handleConfirmSetup = async (e: React.FormEvent) => {
		e.preventDefault();
		if (totpCode.length !== 6) return;

		setError(null);
		setActionLoading(true);
		const token = localStorage.getItem("access_token");

		try {
			const res = await fetch("http://localhost:5000/auth/totp/confirm", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ code: totpCode }),
			});

			const data = await res.json();
			if (!res.ok) {
				setTotpCode("");
				throw new Error(data.message || "Invalid configuration verification code");
			}

			setBackupCodes(data.backupCodes);
			setMfaEnabled(true);
			setPhase("backup");
		} catch (err: any) {
			setError(err.message || "Verification sync error");
		} finally {
			setActionLoading(false);
		}
	};

	const handleDisableMfa = async (e: React.FormEvent) => {
		e.preventDefault();
		if (disableCode.length !== 6) return;

		setError(null);
		setActionLoading(true);
		const token = localStorage.getItem("access_token");

		try {
			const res = await fetch("http://localhost:5000/auth/totp/disable", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ code: disableCode }),
			});

			const data = await res.json();
			if (!res.ok) {
				setDisableCode("");
				throw new Error(data.message || "Failed to disable MFA");
			}

			setMfaEnabled(false);
			setIsDisabling(false);
			setDisableCode("");
			setPhase("status");
		} catch (err: any) {
			setError(err.message || "Disconnection verification failed");
		} finally {
			setActionLoading(false);
		}
	};

	const handleCopyCodes = () => {
		const text = backupCodes.join("\n");
		navigator.clipboard.writeText(text);
	};

	const handleDownloadCodes = () => {
		const text = `SECURE_AUTH // EMERGENCY_BACKUP_CODES\nUSER: ${JSON.parse(localStorage.getItem("user") || "{}").email || "N/A"}\nDATE: ${new Date().toISOString()}\n\n${backupCodes.join("\n")}\n\nStore these codes securely. They will not be shown again.`;
		const blob = new Blob([text], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "backup-codes.txt";
		a.click();
		URL.revokeObjectURL(url);
	};

	const handleResetView = () => {
		setPhase("status");
		setQrDataUrl("");
		setSecret("");
		setTotpCode("");
		setBackupCodes([]);
		setHasSavedCodes(false);
	};

	if (loading) {
		return (
			<div className="flex-1 flex flex-col items-center justify-center space-y-4">
				<Terminal className="w-8 h-8 animate-pulse text-cyber-cyan" />
				<span className="text-xs font-mono-tech tracking-widest text-slate-500">
					QUERYING_VAULT_METRICS...
				</span>
			</div>
		);
	}

	return (
		<div className="space-y-8 animate-fade-in max-w-4xl mx-auto w-full">
			{/* Breadcrumb Navigation */}
			<div className="flex items-center justify-between">
				<Link
					to="/"
					className="flex items-center gap-2 text-xs font-mono-tech text-slate-400 hover:text-cyber-cyan transition-colors"
				>
					<ArrowLeft className="w-4 h-4" />
					<span>SYS_ROOT_SHELL</span>
				</Link>
				<span className="text-[10px] font-mono-tech text-slate-600">
					IP_ADDRESS: localhost
				</span>
			</div>

			<div className="cyber-card rounded-xl p-8 border border-cyber-border relative space-y-6">
				{/* Decorative corner brackets */}
				<div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyber-cyan m-2"></div>
				<div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyber-cyan m-2"></div>
				<div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyber-cyan m-2"></div>
				<div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyber-cyan m-2"></div>

				{/* Header Section */}
				<div className="border-b border-cyber-border pb-4 flex items-center justify-between">
					<div className="space-y-1">
						<h1 className="text-2xl font-bold font-mono-tech tracking-tight text-white uppercase flex items-center gap-2">
							<Shield className="w-6 h-6 text-cyber-cyan" />
							<span>SECURITY_CONTROLS</span>
						</h1>
						<p className="text-xs text-slate-400 font-sans">
							Configure advanced identity validation parameters for framework access.
						</p>
					</div>

					<div className="flex items-center gap-2 bg-slate-950/60 px-4 py-2 rounded border border-cyber-border">
						<div
							className={`w-2.5 h-2.5 rounded-full ${mfaEnabled ? "bg-cyber-green animate-pulse shadow-[0_0_10px_rgba(57,255,20,0.5)]" : "bg-rose-500"}`}
						/>
						<span className="text-xs font-mono-tech text-white uppercase">
							MFA_{mfaEnabled ? "ACTIVE" : "INACTIVE"}
						</span>
					</div>
				</div>

				{error && (
					<div className="bg-rose-500/5 border border-rose-500/20 rounded p-4 flex gap-3 text-xs text-rose-300 font-mono-tech">
						<ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 animate-bounce" />
						<div>
							<span className="font-bold uppercase text-rose-400">ERR_SYS:</span>{" "}
							{error}
						</div>
					</div>
				)}

				{/* PHASE A: STATUS DISPLAY */}
				{phase === "status" && (
					<div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-4">
						<div className="md:col-span-2 space-y-6">
							<div className="space-y-3 font-sans">
								<h3 className="text-white font-bold font-mono-tech text-sm uppercase">
									Authenticator App Authentication (TOTP)
								</h3>
								<p className="text-xs text-slate-400 leading-relaxed">
									Multi-factor authentication (MFA) adds an extra layer of protection
									by requiring a 6-digit confirmation code generated by applications like
									Google Authenticator, Authy, or 1Password when signing in.
								</p>
							</div>

							{!mfaEnabled ? (
								<button
									type="button"
									onClick={handleStartSetup}
									disabled={actionLoading}
									className="bg-cyber-cyan text-cyber-bg hover:bg-cyber-cyan/90 font-bold font-mono-tech text-xs tracking-wider px-6 py-3 rounded cursor-pointer transition-all shadow-[0_0_15px_rgba(0,240,255,0.2)] disabled:bg-slate-800 disabled:text-slate-500"
								>
									{actionLoading ? "INITIALIZING_ENROLLMENT..." : "ENABLE_MFA_AUTHENTICATOR"}
								</button>
							) : (
								<div className="space-y-4">
									{!isDisabling ? (
										<button
											type="button"
											onClick={() => setIsDisabling(true)}
											className="bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 hover:border-rose-500 font-bold font-mono-tech text-xs tracking-wider px-6 py-3 rounded cursor-pointer transition-all flex items-center gap-2"
										>
											<Trash2 className="w-4 h-4" />
											<span>DISABLE_MFA_PROTECTION</span>
										</button>
									) : (
										<form
											onSubmit={handleDisableMfa}
											className="cyber-card p-6 border border-rose-500/20 bg-rose-500/5 rounded-lg space-y-4 max-w-md animate-fade-in"
										>
											<h4 className="text-xs font-mono-tech font-bold text-rose-400 uppercase flex items-center gap-2">
												<AlertTriangle className="w-4 h-4 text-rose-400 animate-pulse" />
												<span>VERIFY_MFA_DEACTIVATION</span>
											</h4>
											<p className="text-[11px] text-slate-400 font-sans">
												MFA deactivation lowers security metrics. Enter the 6-digit code
												from your authenticator app to authorize this action.
											</p>

											<div className="space-y-2">
												<input
													type="text"
													inputMode="numeric"
													maxLength={6}
													required
													value={disableCode}
													onChange={(e) =>
														setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))
													}
													placeholder="000000"
													className="w-full bg-slate-950/70 border border-cyber-border focus:border-rose-500 focus:outline-none rounded px-4 py-2 text-center text-sm font-mono-tech text-white tracking-widest transition-all"
												/>
											</div>

											<div className="flex items-center gap-3">
												<button
													type="submit"
													disabled={actionLoading || disableCode.length !== 6}
													className="bg-rose-500 hover:bg-rose-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold font-mono-tech text-[10px] tracking-wider px-4 py-2 rounded transition-all cursor-pointer"
												>
													{actionLoading ? "VERIFYING..." : "CONFIRM_DEACTIVATION"}
												</button>
												<button
													type="button"
													onClick={() => {
														setIsDisabling(false);
														setDisableCode("");
													}}
													className="text-[10px] font-mono-tech text-slate-400 hover:text-white cursor-pointer"
												>
													CANCEL
												</button>
											</div>
										</form>
									)}
								</div>
							)}
						</div>

						<div className="bg-slate-950/40 border border-cyber-border rounded-lg p-6 flex flex-col items-center justify-center text-center space-y-4">
							<div
								className={`w-16 h-16 rounded-full flex items-center justify-center ${mfaEnabled ? "bg-cyber-green/10 text-cyber-green border border-cyber-green/45 shadow-[0_0_15px_rgba(57,255,20,0.15)]" : "bg-slate-900 text-slate-600 border border-slate-800"}`}
							>
								{mfaEnabled ? (
									<ShieldCheck className="w-8 h-8" />
								) : (
									<Lock className="w-8 h-8" />
								)}
							</div>
							<div>
								<h4 className="font-mono-tech font-bold text-white text-xs uppercase">
									SECURE_VAULT_METRIC
								</h4>
								<p className="text-[10px] text-slate-500 mt-1 font-sans">
									{mfaEnabled
										? "Cryptographic verification active. Mainframe locked against basic credentials breach."
										: "Protection index: LOW. We highly recommend activating secondary verification tokens."}
								</p>
							</div>
						</div>
					</div>
				)}

				{/* PHASE B: SETUP ENROLLMENT */}
				{phase === "setup" && (
					<div className="space-y-6 py-2 animate-fade-in">
						<div className="bg-slate-950/50 border border-cyber-border rounded-lg p-6 flex flex-col md:flex-row items-center gap-8">
							{/* QR Code Container */}
							<div className="bg-white p-3 rounded-lg border border-slate-700 shrink-0 shadow-[0_0_20px_rgba(255,255,255,0.05)]">
								{qrDataUrl ? (
									<img
										src={qrDataUrl}
										alt="MFA QR Code"
										className="w-44 h-44 select-none"
									/>
								) : (
									<div className="w-44 h-44 flex items-center justify-center text-xs font-mono-tech text-slate-500">
										QR_PROVISION_ERR
									</div>
								)}
							</div>

							{/* Instructions & Secret */}
							<div className="space-y-4 font-sans text-xs">
								<h3 className="text-white font-bold font-mono-tech text-sm uppercase">
									ENROLLMENT_STEPS
								</h3>
								<ol className="list-decimal list-inside text-slate-400 space-y-2">
									<li>Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.).</li>
									<li>If unable to scan, input the manual key listed below directly into your device.</li>
									<li>Scan complete. Enter the 6-digit confirmation code below to verify synchronization.</li>
								</ol>

								{/* Plaintext Secret fallback */}
								<div className="bg-slate-950/80 border border-cyber-border rounded p-3.5 space-y-1.5 font-mono-tech">
									<div className="text-[10px] text-slate-500 uppercase tracking-wider">
										MANUAL_SETUP_KEY
									</div>
									<div className="flex items-center justify-between">
										<span className="text-cyber-cyan text-sm tracking-widest font-bold select-all">
											{secret}
										</span>
										<button
											type="button"
											onClick={() => navigator.clipboard.writeText(secret)}
											className="text-slate-500 hover:text-cyber-cyan transition-colors cursor-pointer"
											title="Copy Secret"
										>
											<Copy className="w-4 h-4" />
										</button>
									</div>
								</div>
							</div>
						</div>

						{/* Verification Form */}
						<form
							onSubmit={handleConfirmSetup}
							className="max-w-md bg-slate-950/20 p-6 border border-cyber-border rounded-lg space-y-4"
						>
							<div className="space-y-2">
								<label
									htmlFor="setup-code-input"
									className="block text-xs font-mono-tech text-slate-400 uppercase tracking-wider"
								>
									VERIFICATION_CODE
								</label>
								<input
									id="setup-code-input"
									type="text"
									inputMode="numeric"
									maxLength={6}
									required
									value={totpCode}
									onChange={(e) =>
										setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
									}
									placeholder="000000"
									className="w-full bg-slate-950/50 border border-cyber-border focus:border-cyber-cyan focus:outline-none rounded px-4 py-2.5 text-center text-sm font-mono-tech text-white tracking-widest"
								/>
							</div>

							<div className="flex items-center gap-3">
								<button
									type="submit"
									disabled={actionLoading || totpCode.length !== 6}
									className="bg-cyber-cyan text-cyber-bg hover:bg-cyber-cyan/90 disabled:bg-slate-800 disabled:text-slate-500 font-bold font-mono-tech text-xs tracking-wider px-5 py-2.5 rounded cursor-pointer transition-all"
								>
									{actionLoading ? "SYNCHRONIZING..." : "VERIFY_&_ACTIVATE"}
								</button>
								<button
									type="button"
									onClick={handleResetView}
									className="text-xs font-mono-tech text-slate-400 hover:text-white cursor-pointer"
								>
									CANCEL
								</button>
							</div>
						</form>
					</div>
				)}

				{/* PHASE C: BACKUP CODES DISPLAY */}
				{phase === "backup" && (
					<div className="space-y-6 py-2 animate-fade-in font-sans">
						<div className="bg-cyber-green/5 border border-cyber-green/20 rounded-lg p-5 flex gap-3 text-xs text-cyber-green font-mono-tech">
							<CheckCircle2 className="w-5 h-5 text-cyber-green shrink-0 animate-bounce" />
							<div>
								<span className="font-bold uppercase glow-green">
									MFA_ACTIVATION_COMPLETE
								</span>{" "}
								— Cryptographic token exchange verified successfully.
							</div>
						</div>

						<div className="space-y-4">
							<div className="space-y-1">
								<h3 className="text-white font-bold font-mono-tech text-sm uppercase flex items-center gap-2">
									<Key className="w-4 h-4 text-cyber-cyan" />
									<span>EMERGENCY_RECOVERY_CODES</span>
								</h3>
								<p className="text-xs text-slate-400">
									These codes are used to bypass MFA if your device is unavailable. Copy or download
									them now. <strong className="text-rose-400">They will not be shown again.</strong>
								</p>
							</div>

							{/* Codes grid */}
							<div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-950/60 p-6 rounded-lg border border-cyber-border font-mono-tech text-sm text-center">
								{backupCodes.map((code, index) => (
									<div
										key={code}
										className="bg-slate-950 border border-cyber-border/80 px-3 py-2 rounded text-white font-bold font-mono-tech tracking-wider select-all"
									>
										{code}
									</div>
								))}
							</div>

							{/* Actions */}
							<div className="flex flex-wrap items-center gap-3 pt-2">
								<button
									type="button"
									onClick={handleCopyCodes}
									className="bg-slate-950 hover:bg-slate-900 border border-cyber-border hover:border-cyber-cyan text-slate-300 hover:text-white font-bold font-mono-tech text-xs tracking-wider px-5 py-2.5 rounded cursor-pointer transition-all flex items-center gap-2"
								>
									<Copy className="w-4 h-4" />
									<span>COPY_ALL</span>
								</button>

								<button
									type="button"
									onClick={handleDownloadCodes}
									className="bg-slate-950 hover:bg-slate-900 border border-cyber-border hover:border-cyber-cyan text-slate-300 hover:text-white font-bold font-mono-tech text-xs tracking-wider px-5 py-2.5 rounded cursor-pointer transition-all flex items-center gap-2"
								>
									<Download className="w-4 h-4" />
									<span>DOWNLOAD_CODES_FILE</span>
								</button>
							</div>

							{/* Confirm Saved checkbox */}
							<div className="pt-4 border-t border-cyber-border/50 space-y-4">
								<label className="flex items-start gap-3 select-none cursor-pointer">
									<input
										type="checkbox"
										checked={hasSavedCodes}
										onChange={(e) => setHasSavedCodes(e.target.checked)}
										className="mt-1 bg-slate-950 border border-cyber-border rounded text-cyber-cyan focus:ring-0 cursor-pointer"
									/>
									<span className="text-xs text-slate-400 font-sans">
										I have cryptographically saved or printed these emergency recovery codes,
										and understand that if I lose access to both my authenticator app and
										these codes, I will permanently lose access to this identity mainframe.
									</span>
								</label>

								<button
									type="button"
									disabled={!hasSavedCodes}
									onClick={handleResetView}
									className="bg-cyber-cyan text-cyber-bg hover:bg-cyber-cyan/95 disabled:bg-slate-800 disabled:text-slate-500 font-bold font-mono-tech text-xs tracking-wider px-6 py-3 rounded cursor-pointer transition-all shadow-[0_0_15px_rgba(0,240,255,0.15)] disabled:shadow-none"
								>
									FINALIZE_&_DISMISS
								</button>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
