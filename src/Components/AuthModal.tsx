import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../context/AuthContext";
import { X, Eye, EyeOff, Mail, Lock, User, AlertCircle, ArrowLeft } from "lucide-react";
import { toast } from "react-toastify";
import { acquireBodyScrollLock } from "../utils/bodyScrollLock";
import AnimatedTabs from "./ui/AnimatedTabs";
import StatefulButton from "./ui/StatefulButton";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [profileHandle, setProfileHandle] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const { login, signup, resetPassword, signInWithGoogle } = useAuth();

  React.useEffect(() => {
    if (!isOpen) return;
    setFormError("");
    const releaseScrollLock = acquireBodyScrollLock();
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      releaseScrollLock();
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const switchMode = (next: "login" | "signup" | "forgot") => {
    setFormError("");
    setMode(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setLoading(true);

    try {
      if (mode === "login") {
        await login(email, password);
        toast.success("Signed in");
        onClose();
      } else if (mode === "signup") {
        await signup(email, password, displayName, profileHandle);
        toast.success("Account created");
        onClose();
      } else {
        await resetPassword(email);
        toast.success("Password reset email sent");
        switchMode("login");
      }
    } catch (err: any) {
      const msg = err?.message || "Authentication failed. Please check your credentials.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError("");
    setLoading(true);
    try {
      await signInWithGoogle();
      toast.success("Signed in with Google");
      onClose();
    } catch (error: any) {
      const messages: Record<string, string> = {
        "auth/unauthorized-domain": `Google sign-in is not authorized for ${window.location.hostname}. Add this domain in Firebase Authentication settings.`,
        "auth/operation-not-allowed": "Google sign-in is disabled in Firebase Authentication.",
        "auth/invalid-credential": "Google rejected this OAuth configuration. Verify your Firebase Google settings.",
        "auth/account-exists-with-different-credential": "This email already uses another sign-in method.",
        "auth/popup-closed-by-user": "Google sign-in was cancelled.",
        "auth/network-request-failed": "Network error during Google sign-in. Try again.",
      };
      const msg = messages[error?.code] || error?.message || "Google sign-in failed.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      className="fixed inset-0 z-[99990] bg-black/80 sm:backdrop-blur-sm flex items-start sm:items-center justify-center overflow-y-auto pt-20 pb-8 px-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#121319] rounded-2xl p-6 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.75)] ring-1 ring-white/[0.08] space-y-6 relative font-inter my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-neutral-300 hover:bg-white/[0.14] hover:text-white transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Clean calm header (zero uppercase AI-slop eyebrow or decorative display caps) */}
        <div className="space-y-3 pr-8">
          {mode === "forgot" ? (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffd700] hover:underline cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Back to sign in</span>
            </button>
          ) : (
            <AnimatedTabs<"login" | "signup">
              layoutId="auth-mode-tabs"
              variant="pill"
              ariaLabel="Authentication mode"
              activeId={mode}
              onChange={(next) => switchMode(next)}
              tabs={[
                { id: "login", label: "Sign In" },
                { id: "signup", label: "Create Account" },
              ]}
            />
          )}

          <div className="space-y-1">
            <h2 id="auth-dialog-title" className="text-xl sm:text-2xl font-montserrat font-extrabold tracking-tight text-white">
              {mode === "login"
                ? "Sign in to Anime Helix"
                : mode === "signup"
                  ? "Create your Anime Helix account"
                  : "Reset your password"}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400">
              {mode === "login"
                ? "Sync your watchlist, ratings, tiers, and notes across devices."
                : mode === "signup"
                  ? "Pick a unique handle to track anime and share custom tiers."
                  : "Enter your email address and we'll send a recovery link."}
            </p>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200 ring-1 ring-rose-500/25"
          >
            <AlertCircle size={15} className="mt-0.5 flex-shrink-0 text-rose-400" />
            <span>{formError}</span>
          </div>
        )}

        {mode !== "forgot" && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs sm:text-sm font-montserrat font-bold text-white flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/[0.08]" />
              <span className="text-[11px] font-semibold text-neutral-400">or with email</span>
              <div className="flex-1 h-px bg-white/[0.08]" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="auth-username" className="block text-xs font-semibold text-neutral-300">
                  Display name
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="auth-username"
                    name="username"
                    type="text"
                    placeholder="Ryuma"
                    required
                    maxLength={15}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 bg-white/[0.05] rounded-xl text-sm text-white placeholder:text-neutral-500 ring-1 ring-white/[0.1] focus:ring-[#ffd700] outline-none transition-shadow"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-profile-id" className="block text-xs font-semibold text-neutral-300">
                  Handle
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#ffd700] font-bold">@</span>
                  <input
                    id="auth-profile-id"
                    name="profileId"
                    type="text"
                    placeholder="ryuma777"
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
                    value={profileHandle}
                    onChange={(e) =>
                      setProfileHandle(e.target.value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24))
                    }
                    className="w-full h-11 pl-8 pr-4 bg-white/[0.05] rounded-xl text-sm text-white placeholder:text-neutral-500 ring-1 ring-white/[0.1] focus:ring-[#ffd700] outline-none transition-shadow"
                  />
                </div>
                <p className="text-[11px] text-neutral-400">
                  Used for your shareable public profile URL.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-neutral-300">
              Email address
            </label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 pl-10 pr-4 bg-white/[0.05] rounded-xl text-sm text-white placeholder:text-neutral-500 ring-1 ring-white/[0.1] focus:ring-[#ffd700] outline-none transition-shadow"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-neutral-300">
                  Password
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-[11px] font-semibold text-[#ffd700] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-11 bg-white/[0.05] rounded-xl text-sm text-white placeholder:text-neutral-500 ring-1 ring-white/[0.1] focus:ring-[#ffd700] outline-none transition-shadow"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-lg text-neutral-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          )}

          <StatefulButton
            type="submit"
            state={loading ? "loading" : "idle"}
            loadingLabel={
              mode === "login"
                ? "Signing in..."
                : mode === "signup"
                  ? "Creating account..."
                  : "Sending link..."
            }
            className="w-full h-11 bg-[#ffd700] hover:bg-[#ffe14a] text-black font-montserrat font-extrabold text-sm shadow-lg"
          >
            {mode === "login"
              ? "Sign In"
              : mode === "signup"
                ? "Create Account"
                : "Send Reset Link"}
          </StatefulButton>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default AuthModal;
