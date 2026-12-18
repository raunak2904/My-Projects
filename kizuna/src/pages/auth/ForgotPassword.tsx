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
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">

        {/* Branding */}
        <div className="mb-10 text-center">
          <Link to="/" className="text-4xl font-bold text-violet-400">
            Kizuna
          </Link>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl md:p-9">

          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/10 text-3xl">
              🔐
            </div>

            <h1 className="text-2xl font-bold text-white">
              Forgot your password?
            </h1>

            <p className="mt-3 leading-relaxed text-gray-400">
              Don't worry. Enter your email address and
              we'll help you get back into your account.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>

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

            <button
              type="submit"
              className="mt-6 w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500"
            >
              Send reset instructions
            </button>

          </form>

          {/* Feedback */}
          {message && (
            <p className="mt-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm leading-relaxed text-emerald-300">
              {message}
            </p>
          )}

          {/* Back to Login */}
          <Link
            to="/login"
            className="mt-8 flex items-center justify-center gap-2 text-sm font-medium text-violet-400 transition hover:text-violet-300"
          >
            ← Back to Login
          </Link>

        </div>
      </div>
    </main>
  );
}

export default ForgotPassword;
