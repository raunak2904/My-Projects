
import { useState } from "react";
import { Link } from "react-router-dom";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage(
      "If an account exists with this email, password reset instructions will be sent."
    );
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

        {/* Branding */}
        <div className="mb-10 text-center">
          <Link
            to="/"
            className="text-4xl font-bold tracking-tight text-violet-500 transition hover:text-violet-400"
          >
            Kizuna
          </Link>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border p-7 shadow-xl md:p-9"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/10 text-3xl">
              🔐
            </div>

            <h1 className="text-2xl font-bold">
              Forgot your password?
            </h1>

            <p
              className="mt-3 leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Don't worry. Enter your email address and
              we'll help you get back into your account.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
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
              className="w-full rounded-xl border px-4 py-3 outline-none transition placeholder:text-gray-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15"
              style={{
                backgroundColor: "var(--bg-secondary)",
                borderColor: "var(--border)",
                color: "var(--text-primary)",
              }}
            />

            <button
              type="submit"
              className="mt-6 w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500 hover:shadow-lg hover:shadow-violet-500/20"
            >
              Send reset instructions
            </button>
          </form>

          {/* Feedback */}
          {message && (
            <p className="mt-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm leading-relaxed text-emerald-600 dark:text-emerald-300">
              {message}
            </p>
          )}

          {/* Back to Login */}
          <Link
            to="/login"
            className="mt-8 flex items-center justify-center gap-2 text-sm font-medium text-violet-500 transition hover:text-violet-400"
          >
            ← Back to Login
          </Link>
        </div>
      </div>
    </main>
  );
}

export default ForgotPassword;
