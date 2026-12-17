
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Code2,
  FolderGit2,
  Lock,
  Sparkles,
  User,
} from "lucide-react";

import api from "../api/axios";
import { getApiErrorMessage } from "../api/errors";

function Home() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/accounts/login/", {
        username,
        password,
      });

      localStorage.setItem("access_token", response.data.access);
      localStorage.setItem("refresh_token", response.data.refresh);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Login failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#080b14] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2.5">
            <BrainCircuit size={25} />
          </div>
          <span className="text-xl font-bold tracking-wide">
            CodePulse <span className="text-blue-400">AI</span>
          </span>
        </div>

        <Link
          to="/register"
          className="rounded-lg border border-white/10 px-5 py-2.5 text-sm font-medium text-gray-300 transition hover:border-blue-500 hover:text-white"
        >
          Create Account
        </Link>
      </nav>

      <main className="mx-auto grid min-h-[calc(100vh-90px)] max-w-7xl items-center gap-14 px-6 py-12 lg:grid-cols-2">
        <section>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-300">
            <Sparkles size={16} />
            Intelligent Codebase Analysis
          </div>

          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
            Understand Your Code.
            <span className="mt-2 block text-blue-400">
              Improve Your Projects.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-gray-400">
            CodePulse AI helps developers understand project structure,
            identify code quality issues, detect potential security risks,
            and explore their codebase using AI.
          </p>

          <div className="mt-10 grid max-w-xl grid-cols-2 gap-4">
            {[
              {
                icon: FolderGit2,
                title: "Project Analysis",
                description: "Explore your codebase",
              },
              {
                icon: Code2,
                title: "Code Quality",
                description: "Find code issues",
              },
              {
                icon: Lock,
                title: "Security Scan",
                description: "Detect risky patterns",
              },
              {
                icon: BrainCircuit,
                title: "AI Assistant",
                description: "Ask questions about code",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <feature.icon className="mb-3 text-blue-400" size={23} />
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-2 text-sm text-gray-500">
            <Activity size={16} className="text-green-400" />
            Built for smarter software development
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-2xl border border-white/10 bg-[#101624] p-7 shadow-2xl shadow-blue-950/20 sm:p-9">
            <div className="mb-7">
              <div className="mb-4 inline-flex rounded-xl bg-blue-600/15 p-3 text-blue-400">
                <BrainCircuit size={28} />
              </div>

              <h2 className="text-2xl font-bold">Welcome Back</h2>
              <p className="mt-2 text-sm text-gray-400">
                Sign in to continue to CodePulse AI.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Username
                </label>
                <div className="flex items-center rounded-lg border border-white/10 bg-[#080b14] px-3 focus-within:border-blue-500">
                  <User size={18} className="text-gray-500" />
                  <input
                    type="text"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="Enter your username"
                    required
                    className="w-full bg-transparent px-3 py-3 text-sm outline-none placeholder:text-gray-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Password
                </label>
                <div className="flex items-center rounded-lg border border-white/10 bg-[#080b14] px-3 focus-within:border-blue-500">
                  <Lock size={18} className="text-gray-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full bg-transparent px-3 py-3 text-sm outline-none placeholder:text-gray-600"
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
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-gray-400">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-blue-400 hover:text-blue-300"
              >
                Create Account
              </Link>
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-gray-600">
            CodePulse AI · Intelligent Codebase Analyzer
          </p>
        </section>
      </main>
    </div>
  );
}

export default Home;
