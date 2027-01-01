
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrainCircuit, Lock, User } from "lucide-react";
import api from "../api/axios";
import { getApiErrorMessage } from "../api/errors";

function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/accounts/login/", {
        username: username.trim(),
        password,
      });

      localStorage.setItem("access_token", response.data.access);
      localStorage.setItem("refresh_token", response.data.refresh);

      navigate("/dashboard");
    } catch (error: unknown) {
      setError(
        getApiErrorMessage(
          error,
          "Login failed. Please check your username/email and password."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080b14] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101522] p-8 shadow-2xl">

        {/* Logo and Heading */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600">
            <BrainCircuit size={30} />
          </div>

          <h1 className="text-2xl font-bold text-white">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Sign in to your CodePulse AI workspace
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* Username or Email */}
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Username or Email
            </label>

            <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080b14] px-3">
              <User size={18} className="text-gray-500" />

              <input
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter username or email"
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
                autoComplete="username"
                required
              />
            </div>
          </div>

          {/* Password */}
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
                placeholder="Enter password"
                className="w-full bg-transparent py-3 text-sm text-white outline-none"
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {/* Sign In Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </form>

        {/* Register Link */}
        <p className="mt-6 text-center text-sm text-gray-400">
          Don't have an account?{" "}

          <Link
            to="/register"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Create Account
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Login;
