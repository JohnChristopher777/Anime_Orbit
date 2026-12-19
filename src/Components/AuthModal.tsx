import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { X, Eye, EyeOff, Mail, Lock, User, Sparkles } from "lucide-react";
import { toast } from "react-toastify";
import { acquireBodyScrollLock } from "../utils/bodyScrollLock";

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

  const { login, signup, resetPassword, signInWithGoogle } = useAuth();

  React.useEffect(() => {
    if (!isOpen) return;
    const releaseScrollLock = acquireBodyScrollLock();
    const closeWithEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      releaseScrollLock();
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "login") {
        await login(email, password);
        toast.success("Welcome back to Anime Helix!");
        onClose();
      } else if (mode === "signup") {
        await signup(email, password, displayName, profileHandle);
        toast.success("Account created successfully!");
        onClose();
      } else if (mode === "forgot") {
        await resetPassword(email);
        toast.success("Password reset email sent!");
        setMode("login");
      }
    } catch (err: any) {
      toast.error(err?.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      toast.success("Signed in with Google!");
      onClose();
    } catch (error: any) {
      const messages: Record<string, string> = {
        "auth/unauthorized-domain": `Google sign-in is not authorized for ${window.location.hostname}. Add this domain in Firebase Authentication settings.`,
        "auth/operation-not-allowed": "Google sign-in is disabled in Firebase Authentication.",
        "auth/invalid-credential": "Google rejected this OAuth configuration. Verify the Firebase Google provider and authorized domains.",
        "auth/account-exists-with-different-credential": "This email already uses another sign-in method. Sign in with that method first.",
        "auth/popup-closed-by-user": "Google sign-in was cancelled.",
        "auth/network-request-failed": "Google sign-in could not connect. Check your network and try again.",
      };
      toast.error(messages[error?.code] || error?.message || "Google sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      className="fixed inset-0 z-[3000] bg-[#101014] sm:bg-black/85 sm:backdrop-blur-md flex items-start sm:items-center justify-center overflow-y-auto p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full min-h-dvh sm:min-h-0 sm:max-w-md bg-[#161618] sm:border sm:border-white/15 sm:rounded-2xl px-5 py-20 sm:p-8 shadow-2xl space-y-6 relative font-inter"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-neutral-400 hover:text-white transition-colors"
        >
          <X size={22} />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1 text-[#ffd700] text-xs font-bold uppercase tracking-wider font-montserrat mb-1">
            <Sparkles size={14} />
            <span>Anime Helix</span>
          </div>
          <h2 id="auth-dialog-title" className="text-2xl font-bold font-staatliches uppercase tracking-wide text-white">
            {mode === "login"
              ? "Welcome Back"
              : mode === "signup"
              ? "Join the Multiverse"
              : "Reset Password"}
          </h2>
          <p className="text-xs text-neutral-400">
            {mode === "login"
              ? "Sign in to access your custom watchlist and favorites"
              : mode === "signup"
              ? "Create an account to start tracking anime"
              : "Enter your email to receive a password reset link"}
          </p>
        </div>

        {/* Google OAuth Button */}
        {mode !== "forgot" && (
          <div>
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl text-xs font-bold font-montserrat text-white flex items-center justify-center gap-2.5 transition-all"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[11px] text-neutral-500 font-bold uppercase">or</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input id="auth-username" name="username" type="text" placeholder="Display name" required maxLength={15} value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/15 focus:border-[#ffd700] rounded-xl text-xs sm:text-sm text-white outline-none" />
              </div>
              <div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#ffd700] font-bold">@</span>
                  <input id="auth-profile-id" name="profileId" type="text" placeholder="Unique profile ID" required minLength={3} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9_-]*" value={profileHandle} onChange={(e) => setProfileHandle(e.target.value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24))} className="w-full pl-9 pr-4 py-2.5 bg-white/5 border border-white/15 focus:border-[#ffd700] rounded-xl text-xs sm:text-sm text-white outline-none" />
                </div>
                <small className="mt-1.5 block text-[10px] text-neutral-500">Required and unique. This becomes your public profile link.</small>
              </div>
            </>
          )}

          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="Email address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/15 focus:border-[#ffd700] rounded-xl text-xs sm:text-sm text-white outline-none"
            />
          </div>

          {mode !== "forgot" && (
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/15 focus:border-[#ffd700] rounded-xl text-xs sm:text-sm text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}

          {mode === "login" && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode("forgot")}
                className="text-[11px] font-bold text-[#ffd700] hover:underline"
              >
                Forgot Password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#ffd700] hover:bg-[#ffea00] disabled:opacity-50 text-black font-bold rounded-xl text-xs sm:text-sm font-montserrat shadow-lg hover:scale-[1.02] transition-all cursor-pointer"
          >
            {loading
              ? "Processing..."
              : mode === "login"
              ? "Sign In"
              : mode === "signup"
              ? "Create Account"
              : "Send Reset Link"}
          </button>
        </form>

        {/* Toggle Mode Footer */}
        <div className="text-center text-xs text-neutral-400 font-medium">
          {mode === "login" ? (
            <p>
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="text-[#ffd700] font-bold hover:underline"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-[#ffd700] font-bold hover:underline"
              >
                Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
