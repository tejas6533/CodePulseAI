
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BrainCircuit, Lock } from "lucide-react";
import api from "../api/axios";
import { getApiErrorMessage } from "../api/errors";

function ResetPassword() {
  const navigate = useNavigate();
  const { uid, token } = useParams<{
    uid: string;
    token: string;
  }>();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!uid || !token) {
      setError("Invalid password reset link.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/accounts/reset-password/", {
        uid,
        token,
        password,
        confirm_password: confirmPassword,
      });

      navigate("/", {
        replace: true,
        state: {
          passwordResetSuccess: true,
        },
      });
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Password reset failed. Your link may have expired."
        )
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

          <h1 className="text-2xl font-bold">Reset Password</h1>

          <p className="mt-3 text-sm text-gray-400">
            Create a new password for your CodePulse AI account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              New Password
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#090b19] px-3">
              <Lock size={18} className="text-violet-400" />

              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Confirm Password
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#090b19] px-3">
              <Lock size={18} className="text-violet-400" />

              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
                required
              />
            </div>
          </div>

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
            {loading ? "Updating..." : "Reset Password"}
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

export default ResetPassword;
