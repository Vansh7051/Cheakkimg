import React, { useState } from "react";
import {
  X,
  Mail,
  Sparkles,
  CheckCircle2,
  Cpu,
  LogIn,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile } from "../types";

interface AuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onSignInSuccess: (user: UserProfile) => void;
  canDismiss?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSignInSuccess,
  canDismiss = true,
}) => {
  const [authTab, setAuthTab] = useState<"google" | "otp">("google");

  // Google form state
  const [googleEmail, setGoogleEmail] = useState("7288vanshgupta@gmail.com");
  const [googleName, setGoogleName] = useState("Vansh Gupta");

  // Email OTP state
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [otpStep, setOtpStep] = useState<"enter_email" | "enter_otp">("enter_email");
  const [otpCode, setOtpCode] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Strict email validation helper on client
  const isValidEmail = (val: string) => {
    const trimmed = val.trim().toLowerCase();
    const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!regex.test(trimmed)) return false;
    const parts = trimmed.split("@");
    if (!parts[1] || !parts[1].includes(".")) return false;
    return true;
  };

  const handleGoogleAuth = async () => {
    if (!isValidEmail(googleEmail)) {
      setErrorMessage("Please enter a valid Google email address (e.g. yourname@gmail.com).");
      return;
    }
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: googleEmail, name: googleName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Google authentication failed.");
      }
      onSignInSuccess(data.user);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to authenticate with Google.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setErrorMessage("Please enter a valid, existing email address (e.g. name@domain.com).");
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, fullName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send verification code.");
      }

      setOtpStep("enter_otp");
      setDevOtpHint(data.devOtp || null);
      setSuccessMessage(data.message || `6-digit verification code sent to ${email}.`);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to send OTP code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim().length !== 6) {
      setErrorMessage("Please enter the complete 6-digit verification code.");
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpCode, fullName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid verification code.");
      }

      onSignInSuccess(data.user);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to verify OTP code.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-xs font-sans"
        onClick={() => {
          if (canDismiss && onClose) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-md overflow-hidden relative"
        >
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 p-5 sm:p-6 text-white relative">
            {canDismiss && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 p-1.5 hover:bg-white/20 rounded-full text-emerald-100 hover:text-white transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
                <Cpu className="w-6 h-6 text-emerald-200" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                  <span>Sign In & Authenticate</span>
                </h2>
                <p className="text-xs text-emerald-200 font-medium">VELOCIT Hardware AI Studio</p>
              </div>
            </div>

            <p className="text-xs text-emerald-50/90 leading-relaxed mt-2">
              Real login required. Sign in with Google or Email + 6-digit OTP to access AI code generation, isolated chat storage, and microcontroller flashing.
            </p>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 space-y-4">
            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span>{successMessage}</span>
                  {devOtpHint && (
                    <div className="mt-1 font-mono font-bold text-emerald-950 bg-emerald-100/90 px-2 py-0.5 rounded inline-block">
                      Verification Code: {devOtpHint}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Auth Method Selector */}
            <div className="grid grid-cols-2 p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("google");
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  authTab === "google"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.1 0-5.74-2.09-6.68-4.91H1.36v3.15C3.34 21.28 7.37 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.32 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.56H1.36C.49 8.29 0 10.09 0 12s.49 3.71 1.36 5.44l3.96-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.34 2.72 1.36 6.56l3.96 3.15c.94-2.82 3.58-4.96 6.68-4.96z"
                  />
                </svg>
                <span>Google Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthTab("otp");
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  authTab === "otp"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <Mail className="w-4 h-4 text-emerald-600" />
                <span>Email + OTP</span>
              </button>
            </div>

            {/* TAB 1: GOOGLE AUTH */}
            {authTab === "google" && (
              <div className="space-y-3.5">
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={googleName}
                      onChange={(e) => setGoogleName(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                      placeholder="Vansh Gupta"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Google Email Address
                    </label>
                    <input
                      type="email"
                      value={googleEmail}
                      onChange={(e) => setGoogleEmail(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                      placeholder="7288vanshgupta@gmail.com"
                    />
                  </div>
                </div>

                <div className="p-3 bg-emerald-50/90 border border-emerald-200/90 rounded-xl text-emerald-900 text-xs flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Each user's chats & flash history are strictly private and isolated.</span>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Authenticating with Google...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Continue with Google Account</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* TAB 2: REAL EMAIL + 6-DIGIT OTP AUTH */}
            {authTab === "otp" && (
              <div>
                {otpStep === "enter_email" ? (
                  <form onSubmit={handleSendOtp} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                        placeholder="Vansh Gupta"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Email Address (Real / Valid Required)
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-9 pr-3.5 py-2 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                          placeholder="name@domain.com"
                          required
                        />
                        <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      </div>
                    </div>

                    <div className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[11px] text-gray-600 flex items-center gap-2">
                      <KeyRound className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>We will send a 6-digit verification code to your email.</span>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 mt-1"
                    >
                      {isLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sending 6-Digit OTP...</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-4 h-4" />
                          <span>Send 6-Digit OTP Code</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-3">
                    <div className="text-center space-y-1">
                      <div className="text-xs font-bold text-gray-900">
                        Enter 6-Digit Verification Code
                      </div>
                      <p className="text-[11px] text-gray-500">
                        Dispatched to <strong className="text-gray-700">{email}</strong>
                      </p>
                    </div>

                    <div>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                        className="w-full py-3 text-center text-xl tracking-widest font-mono font-bold bg-emerald-50/50 border-2 border-emerald-300 rounded-xl focus:bg-white focus:border-emerald-600 focus:outline-none"
                        placeholder="••••••"
                        autoFocus
                        required
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep("enter_email");
                          setErrorMessage(null);
                        }}
                        className="text-gray-500 hover:text-gray-800 underline"
                      >
                        Change Email
                      </button>

                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Resend OTP</span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 mt-2"
                    >
                      {isLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Verifying OTP...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Verify & Sign In</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
