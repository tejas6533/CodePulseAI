
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrainCircuit, Lock, Mail, User } from "lucide-react";
import api from "../api/axios";
import { getApiErrorMessage } from "../api/errors";

function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await api.post("/accounts/register/", {
        username,
        email,
        password,
      });

      navigate("/login", {
        state: {
          message: "Account created successfully. Please sign in.",
        },
      });
    } catch (error: unknown) {
      setError(
        getApiErrorMessage(
          error,
          "Unable to register. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080b14] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101522] p-8 shadow-2xl">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600">
            <BrainCircuit size={30} />
          </div>

          <h1 className="text-2xl font-bold">Create Account</h1>

          <p className="mt-2 text-sm text-gray-400">
            Join the CodePulse AI workspace
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Username
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080b14] px-3">
              <User size={18} className="text-gray-500" />

              <input
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Choose username"
                className="w-full bg-transparent py-3 text-sm outline-none"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080b14] px-3">
              <Mail size={18} className="text-gray-500" />

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter email"
                className="w-full bg-transparent py-3 text-sm outline-none"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Password
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080b14] px-3">
              <Lock size={18} className="text-gray-500" />

              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                className="w-full bg-transparent py-3 text-sm outline-none"
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Sign In
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Register;
