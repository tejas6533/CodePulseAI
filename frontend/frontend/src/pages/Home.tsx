
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Code2,
  FolderGit2,
  Lock,
  Sparkles,
  User,
  ShieldCheck,
  Zap,
} from "lucide-react";

import api from "../api/axios";
import { getApiErrorMessage } from "../api/errors";

function Home() {
  const navigate = useNavigate();
  const location = useLocation();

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
        username: username.trim(),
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

  const features = [
    {
      icon: FolderGit2,
      title: "Project Analysis",
      description: "Explore your entire codebase.",
      color: "text-violet-400",
      background: "bg-violet-500/10",
      border: "group-hover:border-violet-400/40",
    },
    {
      icon: Code2,
      title: "Code Quality",
      description: "Discover bugs and code issues.",
      color: "text-cyan-400",
      background: "bg-cyan-500/10",
      border: "group-hover:border-cyan-400/40",
    },
    {
      icon: ShieldCheck,
      title: "Security Scan",
      description: "Identify potential security risks.",
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
      border: "group-hover:border-emerald-400/40",
    },
    {
      icon: BrainCircuit,
      title: "AI Assistant",
      description: "Understand code with AI.",
      color: "text-pink-400",
      background: "bg-pink-500/10",
      border: "group-hover:border-pink-400/40",
    },
  ];

  return (
    <div className="home-page relative min-h-screen overflow-hidden bg-[#080817] text-white">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-28px) translateX(15px); }
        }

        @keyframes pulseGlow {
          0%, 100% { opacity: 0.35; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.12); }
        }

        @keyframes gradientMove {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(25px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes borderGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(139, 92, 246, 0.08); }
          50% { box-shadow: 0 0 38px rgba(34, 211, 238, 0.15); }
        }

        .floating-orb {
          animation: float 9s ease-in-out infinite;
        }

        .floating-orb-slow {
          animation: float 13s ease-in-out infinite reverse;
        }

        .glow-pulse {
          animation: pulseGlow 5s ease-in-out infinite;
        }

        .gradient-text {
          background: linear-gradient(
            100deg,
            #a78bfa,
            #22d3ee,
            #f0abfc,
            #818cf8
          );
          background-size: 300% 300%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: gradientMove 7s ease infinite;
        }

        .fade-up {
          animation: fadeUp 0.8s ease-out both;
        }

        .fade-up-delay {
          animation: fadeUp 0.8s ease-out 0.2s both;
        }

        .login-glow {
          animation: borderGlow 5s ease-in-out infinite;
        }

        .grid-background {
          background-image:
            linear-gradient(rgba(139, 92, 246, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139, 92, 246, 0.045) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: linear-gradient(to bottom, black, transparent 90%);
        }

        @media (prefers-reduced-motion: reduce) {
          .home-page *,
          .home-page *::before,
          .home-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="grid-background absolute inset-0" />

        <div className="floating-orb absolute -left-32 top-20 h-96 w-96 rounded-full bg-violet-600/20 blur-[110px]" />

        <div className="floating-orb-slow absolute -right-32 top-40 h-96 w-96 rounded-full bg-cyan-500/15 blur-[110px]" />

        <div className="glow-pulse absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-600/10 blur-[120px]" />

        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#080817]/20 to-[#080817]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link to="/" className="group flex items-center gap-3">
          <div className="rounded-xl border border-violet-400/30 bg-gradient-to-br from-violet-600 to-indigo-600 p-2.5 shadow-lg shadow-violet-600/20 transition duration-300 group-hover:rotate-6 group-hover:scale-110">
            <BrainCircuit size={25} />
          </div>

          <span className="text-xl font-bold tracking-wide">
            CodePulse <span className="gradient-text">AI</span>
          </span>
        </Link>

        <Link
          to="/register"
          className="rounded-lg border border-violet-400/30 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-gray-300 backdrop-blur-md transition duration-300 hover:border-cyan-400/60 hover:bg-violet-500/10 hover:text-white"
        >
          Create Account <span className="ml-1">↗</span>
        </Link>
      </nav>

      {/* Main content */}
      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-90px)] max-w-7xl items-center gap-14 px-6 py-12 lg:grid-cols-2">

        {/* Left section */}
        <section className="fade-up">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-4 py-2 text-sm text-violet-300 backdrop-blur-md">
            <Sparkles size={16} className="text-cyan-300" />
            <span>Next Generation Code Intelligence</span>
            <span className="ml-1 h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          </div>

          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Your Codebase.
            <span className="gradient-text mt-2 block">
              Your Intelligence.
            </span>
            <span className="mt-2 block text-white">
              Powered by AI.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-gray-400">
            Go beyond traditional code analysis. Understand project
            architecture, discover hidden issues, identify security risks,
            and explore your entire codebase with intelligent AI assistance.
          </p>

          {/* Feature cards */}
          <div className="mt-10 grid max-w-xl grid-cols-2 gap-4">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                style={{ animationDelay: `${index * 100}ms` }}
                className={`group rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:bg-white/[0.07] ${feature.border}`}
              >
                <div
                  className={`mb-4 inline-flex rounded-xl p-3 ${feature.background} transition duration-300 group-hover:scale-110`}
                >
                  <feature.icon size={23} className={feature.color} />
                </div>

                <h3 className="font-semibold text-white">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {feature.description}
                </p>

                <div className="mt-4 flex items-center gap-1 text-xs text-gray-500 transition group-hover:text-cyan-300">
                  Explore feature
                  <ArrowRight
                    size={13}
                    className="transition group-hover:translate-x-1"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Bottom status */}
          <div className="mt-9 flex flex-wrap items-center gap-5 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Activity size={17} className="text-emerald-400" />
              Intelligent Analysis
            </div>

            <div className="flex items-center gap-2">
              <Zap size={17} className="text-cyan-400" />
              AI Powered
            </div>

            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-violet-400" />
              Developer Focused
            </div>
          </div>
        </section>

        {/* Login section */}
        <section className="fade-up-delay mx-auto w-full max-w-md">
          <div className="login-glow rounded-3xl border border-violet-400/20 bg-[#111326]/85 p-7 shadow-2xl shadow-violet-950/30 backdrop-blur-2xl sm:p-9">

            <div className="mb-8">
              <div className="mb-5 inline-flex rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-cyan-500/10 p-4 text-violet-300">
                <BrainCircuit size={30} />
              </div>

              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                  Developer Workspace
                </span>
              </div>

              <h2 className="text-3xl font-bold tracking-tight">
                Welcome Back
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-400">
                Sign in to unlock your intelligent development workspace.
              </p>
            </div>

            {/* Password reset success message */}
            {location.state?.passwordResetSuccess && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400"
              >
                Password reset successful! Please log in with your new password.
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">

              {/* Username or Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Username or Email
                </label>

                <div className="flex items-center rounded-xl border border-white/10 bg-[#090b19] px-4 transition duration-300 focus-within:border-violet-400/70 focus-within:ring-2 focus-within:ring-violet-500/10">
                  <User size={18} className="shrink-0 text-violet-400" />

                  <input
                    type="text"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="Enter your username or email"
                    required
                    autoComplete="username"
                    className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-gray-600"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Password
                </label>

                <div className="flex items-center rounded-xl border border-white/10 bg-[#090b19] px-4 transition duration-300 focus-within:border-cyan-400/70 focus-within:ring-2 focus-within:ring-cyan-500/10">
                  <Lock size={18} className="shrink-0 text-cyan-400" />

                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-gray-600"
                  />
                </div>

                {/* Forgot Password */}
                <div className="mt-3 flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-cyan-400 transition hover:text-violet-300"
                  >
                    Forgot Password?
                  </Link>
                </div>
              </div>

              {/* Login error */}
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
                >
                  {error}
                </p>
              )}

              {/* Login button */}
              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 bg-[length:200%_100%] py-4 font-semibold text-white shadow-lg shadow-violet-900/30 transition-all duration-300 hover:bg-right hover:shadow-cyan-900/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}

                {!loading && (
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            <div className="my-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-gray-600">
                NEW TO CODEPULSE?
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <p className="text-center text-sm text-gray-400">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-cyan-400 transition hover:text-violet-300"
              >
                Create Account
              </Link>
            </p>
          </div>

          <p className="mt-6 text-center text-xs tracking-wide text-gray-600">
            CODEPULSE AI · INTELLIGENT CODEBASE ANALYZER
          </p>
        </section>
      </main>
    </div>
  );
}

export default Home;
