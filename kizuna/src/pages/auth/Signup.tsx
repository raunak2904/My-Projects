
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerAccount } from "../../services/authService";

function Signup() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (isSubmitting) return;

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms of Service.");
      return;
    }

    const newUser = {
      fullName: formData.fullName.trim(),
      username: formData.username.trim(),
      email: formData.email.trim(),
    };

    if (!newUser.fullName || !newUser.username || !newUser.email) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);

      await registerAccount(newUser, formData.password);

      localStorage.setItem("kizunaUser", JSON.stringify(newUser));

      navigate("/profile");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to create your account. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle =
    "w-full rounded-xl border px-4 py-3 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 placeholder:text-gray-500";

  const inputTheme: React.CSSProperties = {
    backgroundColor: "var(--bg-secondary)",
    borderColor: "var(--border)",
    color: "var(--text-primary)",
  };

  const labelTheme: React.CSSProperties = {
    color: "var(--text-secondary)",
  };

  return (
    <main
      className="flex min-h-screen items-center justify-center px-6 py-16"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="w-full max-w-lg">

        {/* Branding */}
        <div className="mb-10 text-center">
          <Link
            to="/"
            className="text-4xl font-bold tracking-tight text-violet-500 transition hover:text-violet-400"
          >
            Kizuna
          </Link>

          <h1 className="mt-6 text-3xl font-bold">
            Create your account
          </h1>

          <p
            className="mt-3"
            style={{ color: "var(--text-secondary)" }}
          >
            Join Kizuna and start building meaningful connections.
          </p>
        </div>

        {/* Signup Card */}
        <div
          className="rounded-2xl border p-7 shadow-xl md:p-9"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border)",
          }}
        >
          <form onSubmit={handleSubmit}>

            {/* Full Name */}
            <div>
              <label
                className="mb-2 block text-sm font-medium"
                style={labelTheme}
              >
                Full name
              </label>

              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className={inputStyle}
                style={inputTheme}
              />
            </div>

            {/* Username */}
            <div className="mt-5">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelTheme}
              >
                Username
              </label>

              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Choose a username"
                required
                className={inputStyle}
                style={inputTheme}
              />
            </div>

            {/* Email */}
            <div className="mt-5">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelTheme}
              >
                Email address
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                className={inputStyle}
                style={inputTheme}
              />
            </div>

            {/* Password */}
            <div className="mt-5">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelTheme}
              >
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  required
                  className={`${inputStyle} pr-16`}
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

              <p
                className="mt-2 text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Use at least 8 characters.
              </p>
            </div>

            {/* Confirm Password */}
            <div className="mt-5">
              <label
                className="mb-2 block text-sm font-medium"
                style={labelTheme}
              >
                Confirm password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Enter your password again"
                  required
                  className={`${inputStyle} pr-16`}
                  style={inputTheme}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm transition hover:text-violet-500"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Terms */}
            <div className="mt-6 flex items-start gap-3">
              <input
                id="terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                className="mt-1 h-4 w-4 accent-violet-500"
              />

              <label
                htmlFor="terms"
                className="text-sm leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                I agree to Kizuna's{" "}
                <a
                  href="#"
                  className="text-violet-500 transition hover:text-violet-400"
                >
                  Terms of Service
                </a>{" "}
                and{" "}
                <a
                  href="#"
                  className="text-violet-500 transition hover:text-violet-400"
                >
                  Privacy Policy
                </a>.
              </label>
            </div>

            {/* Error */}
            {error && (
              <p className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                {error}
              </p>
            )}

            {/* Create Account */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-7 w-full rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-500 hover:shadow-lg hover:shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          {/* Login Link */}
          <p
            className="mt-8 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-violet-500 transition hover:text-violet-400"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export default Signup;
