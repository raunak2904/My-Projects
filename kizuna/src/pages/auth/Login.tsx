
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authenticateAccount } from "../../services/authService";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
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

      // Keep the active account isolated to this browser tab.
      sessionStorage.setItem("kizunaUser", JSON.stringify(account));

      // Remove the old shared session value.
      localStorage.removeItem("kizunaUser");

      // Notify App.tsx that authentication has changed.
      window.dispatchEvent(new Event("kizunaAuthChanged"));

      // Open Home immediately after successful login.
      navigate("/", { replace: true });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle =
    "w-full rounded-xl border px-4 py-3 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15";

  const inputTheme: React.CSSProperties = {
    backgroundColor: "var(--bg-secondary)",
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  return (
    <main
      className="flex min-h-screen items-center justify-center px-6 py-16"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <Link
            to="/"
            className="text-4xl font-bold tracking-tight text-violet-500 transition hover:text-violet-400"
          >
            Kizuna
          </Link>

          <h1 className="mt-6 text-3xl font-bold">
            Welcome back
          </h1>

          <p
            className="mt-3 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Sign in to reconnect with your people.
          </p>
        </div>

        <div
          className="rounded-2xl border p-7 shadow-xl md:p-9"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <form onSubmit={handleLogin}>
            <div>
              <label
                className="mb-2 block text-sm font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Email address
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                className={`${inputStyle} placeholder:text-gray-500`}
                style={inputTheme}
              />
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <label
                  className="text-sm font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm text-violet-500 transition hover:text-violet-400"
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
                  className={`${inputStyle} pr-16 placeholder:text-gray-500`}
                  style={inputTheme}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm transition hover:text-violet-500"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <p className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-7 w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500 hover:shadow-lg hover:shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Logging in..." : "Log in"}
            </button>
          </form>

          <div className="my-7 flex items-center gap-4">
            <div
              className="h-px flex-1"
              style={{ backgroundColor: "var(--border)" }}
            />

            <span
              className="text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              OR
            </span>

            <div
              className="h-px flex-1"
              style={{ backgroundColor: "var(--border)" }}
            />
          </div>

          <button
            type="button"
            className="flex w-full items-center justify-center gap-3 rounded-xl border py-3 font-medium transition hover:border-violet-500 hover:bg-violet-500/5"
            style={{
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          >
            <span className="text-lg font-bold text-violet-500">G</span>
            Continue with Google
          </button>

          <p
            className="mt-8 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-semibold text-violet-500 transition hover:text-violet-400"
            >
              Sign up
            </Link>
          </p>
        </div>

        <p
          className="mt-8 text-center text-xs leading-relaxed"
          style={{ color: "var(--text-muted)" }}
        >
          By continuing, you agree to Kizuna's Terms of Service
          and Privacy Policy.
        </p>
      </div>
    </main>
  );
}

export default Login;
