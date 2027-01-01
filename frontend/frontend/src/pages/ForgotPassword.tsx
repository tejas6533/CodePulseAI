
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BrainCircuit, Mail } from "lucide-react";
import api from "../api/axios";
import { getApiErrorMessage } from "../api/errors";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post(
        "/accounts/forgot-password/",
        { email: email.trim() }
      );

      setMessage(response.data.message);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(err, "Unable to process your request.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080817] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-violet-400/20 bg-[#111326] p-8 shadow-2xl">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-600">
            <BrainCircuit size={30} />
          </div>

          <h1 className="text-2xl font-bold">Forgot Password?</h1>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            Enter your registered email address. We will send
            you a password reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#090b19] px-3">
              <Mail size={18} className="text-violet-400" />

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your registered email"
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
                autoComplete="email"
                required
              />
            </div>
          </div>

          {message && (
            <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
              {message}
            </p>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <Link
          to="/"
          className="mt-6 flex items-center justify-center gap-2 text-sm text-cyan-400 hover:text-violet-300"
        >
          <ArrowLeft size={16} />
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
