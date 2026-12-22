
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authenticateAccount } from "../../services/authService";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      const account = await authenticateAccount(email, password);

      if (!account) {
        setError("Invalid email or password.");
        return;
      }

      const storage = rememberMe ? localStorage : sessionStorage;

      storage.setItem("kizunaUser", JSON.stringify(account));

      // Remove any previous session from the other storage type.
      const otherStorage = rememberMe ? sessionStorage : localStorage;
      otherStorage.removeItem("kizunaUser");

      navigate("/profile");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        {/* Branding */}
        <div className="mb-10 text-center">
          <Link to="/" className="text-4xl font-bold text-violet-400">
            Kizuna
          </Link>

          <h1 className="mt-6 text-3xl font-bold text-white">
            Welcome back
          </h1>

          <p className="mt-3 text-gray-400">
            Sign in to reconnect with your people.
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl md:p-9">
          <form onSubmit={handleLogin}>
            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Email address
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
              />
            </div>

            {/* Password */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-gray-300">
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm text-violet-400 transition hover:text-violet-300"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 pr-16 text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 transition hover:text-white"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="mt-5 flex items-center gap-3">
              <input
                id="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 accent-violet-500"
              />

              <label htmlFor="remember" className="text-sm text-gray-400">
                Remember me
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <p className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-7 w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Logging in..." : "Log in"}
            </button>
          </form>

          {/* Divider */}
          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-700" />
            <span className="text-sm text-gray-500">OR</span>
            <div className="h-px flex-1 bg-slate-700" />
          </div>

          {/* Google Login */}
          <button
            type="button"
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-700 py-3 font-medium text-white transition hover:bg-slate-800"
          >
            <span className="text-lg font-bold">G</span>
            Continue with Google
          </button>

          {/* Sign Up Link */}
          <p className="mt-8 text-center text-sm text-gray-400">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-semibold text-violet-400 transition hover:text-violet-300"
            >
              Sign up
            </Link>
          </p>
        </div>

        {/* Bottom Text */}
        <p className="mt-8 text-center text-xs leading-relaxed text-gray-500">
          By continuing, you agree to Kizuna's Terms of Service
          and Privacy Policy.
        </p>
      </div>
    </main>
  );
}

export default Login;
