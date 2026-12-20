
import {
  Activity,
  BrainCircuit,
  Code2,
  FolderGit2,
  LayoutDashboard,
  MessageSquareCode,
  Plus,
  ShieldCheck,
  Sparkles,
  Terminal,
  Upload,
  Zap,
  ArrowRight,
  ScanSearch,
  History,
  GitBranch,
} from "lucide-react";

import { Link, NavLink } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";

type Feature = {
  title: string;
  description: string;
  icon: typeof FolderGit2;
  color: string;
  background: string;
  to: string;
  action: string;
};

const features: Feature[] = [
  {
    title: "Project Analysis",
    description:
      "Understand project structure, languages and frameworks.",
    icon: FolderGit2,
    color: "text-blue-400",
    background: "bg-blue-500/10",
    to: "/repositories",
    action: "Explore repositories",
  },
  {
    title: "Project Architecture",
    description:
      "Explore frontend, backend, project layers and file dependencies through an interactive architecture map.",
    icon: GitBranch,
    color: "text-violet-400",
    background: "bg-violet-500/10",
    to: "/repositories/3/architecture",
    action: "Explore project architecture",
  },
  {
    title: "Code Quality",
    description:
      "Review source code quality, readability and possible issues.",
    icon: Code2,
    color: "text-purple-400",
    background: "bg-purple-500/10",
    to: "/code-quality",
    action: "Analyze code quality",
  },
  {
    title: "AI Code Review",
    description:
      "Find bugs, security risks and performance problems using local AI.",
    icon: ScanSearch,
    color: "text-cyan-400",
    background: "bg-cyan-500/10",
    to: "/ai-code-review",
    action: "Review your code",
  },
  {
    title: "Review History",
    description:
      "View your previous AI code reviews and access saved review reports.",
    icon: History,
    color: "text-amber-400",
    background: "bg-amber-500/10",
    to: "/ai-code-review/history",
    action: "View review history",
  },
  {
    title: "Security Scanner",
    description:
      "Find potential security risks in your source code.",
    icon: ShieldCheck,
    color: "text-emerald-400",
    background: "bg-emerald-500/10",
    to: "/repositories",
    action: "Scan repository",
  },
  {
    title: "AI Code Chat",
    description:
      "Ask questions about your repository using local AI.",
    icon: BrainCircuit,
    color: "text-orange-400",
    background: "bg-orange-500/10",
    to: "/repositories",
    action: "Start AI conversation",
  },
];

function Dashboard() {
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-3 transition ${
      isActive
        ? "bg-blue-600/15 text-blue-400"
        : "text-gray-400 hover:bg-white/5 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#080b14] text-gray-100">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/10 bg-[#0c1020] p-5 lg:block">

        <Link to="/dashboard" className="mb-10 flex items-center gap-3">

          <div className="rounded-xl bg-blue-600 p-2">
            <BrainCircuit size={25} />
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-wide">
              CodePulse AI
            </h1>

            <p className="text-xs text-gray-500">
              Intelligent Code Analysis
            </p>
          </div>

        </Link>

        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
          Workspace
        </p>

        <nav className="space-y-2">

          <NavLink to="/dashboard" className={navClass}>
            <LayoutDashboard size={19} />
            Dashboard
          </NavLink>

          <NavLink to="/repositories" className={navClass}>
            <FolderGit2 size={19} />
            Repositories
          </NavLink>

          <NavLink to="/code-quality" className={navClass}>
            <Code2 size={19} />
            Code Quality
          </NavLink>

          {/* Project Architecture */}
          <NavLink
            to="/repositories/3/architecture"
            className={navClass}
          >
            <GitBranch size={19} />
            Project Architecture
          </NavLink>

          <NavLink to="/ai-code-review" className={navClass}>
            <ScanSearch size={19} />
            AI Code Review
          </NavLink>

          <NavLink
            to="/ai-code-review/history"
            className={navClass}
          >
            <History size={19} />
            Review History
          </NavLink>

          <NavLink to="/repositories" className={navClass}>
            <MessageSquareCode size={19} />
            AI Code Chat
          </NavLink>

          <NavLink to="/repositories" className={navClass}>
            <ShieldCheck size={19} />
            Security Analysis
          </NavLink>

        </nav>

        <div className="absolute bottom-5 left-5 right-5 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

          <div className="mb-2 flex items-center gap-2 text-blue-400">
            <Sparkles size={17} />

            <span className="text-sm font-semibold">
              Powered by AI
            </span>
          </div>

          <p className="text-xs leading-5 text-gray-400">
            Local intelligence with Ollama and Qwen 2.5.
          </p>

        </div>

      </aside>


      {/* Main Content */}
      <main className="lg:ml-64">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-5 md:px-10">

          <div>
            <p className="text-sm text-gray-500">
              Workspace / Overview
            </p>

            <h2 className="mt-1 text-xl font-bold">
              Dashboard
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <Link
              to="/repositories"
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-blue-500"
            >
              <Plus size={18} />
              New Repository
            </Link>

            <LogoutButton />

          </div>

        </header>


        <div className="space-y-8 p-6 md:p-10">

          {/* Hero Section */}
          <section className="relative overflow-hidden rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-950 via-[#111a35] to-[#111827] p-7 md:p-10">

            <div className="relative z-10 max-w-2xl">

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs text-blue-300">
                <Zap size={14} />
                AI-powered development workspace
              </div>

              <h2 className="text-3xl font-bold leading-tight md:text-4xl">
                Understand your codebase.

                <span className="block text-blue-400">
                  Build better software.
                </span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-6 text-gray-400">
                Analyze repositories, detect potential issues,
                understand architecture and chat with your code
                using local AI.
              </p>

              <Link
                to="/repositories"
                className="mt-7 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
              >
                <Upload size={17} />
                Upload Repository
              </Link>

            </div>

            <div className="pointer-events-none absolute -right-12 -top-12 hidden h-72 w-72 rounded-full border border-blue-400/10 md:block" />

            <div className="pointer-events-none absolute -right-2 -top-2 hidden h-52 w-52 rounded-full border border-blue-400/10 md:block" />

            <BrainCircuit
              className="pointer-events-none absolute bottom-8 right-12 hidden text-blue-400/10 md:block"
              size={170}
            />

          </section>


          {/* Features */}
          <section>

            <div className="mb-5 flex items-center justify-between">

              <div>
                <h3 className="text-lg font-bold">
                  Analysis Workspace
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Tools available in your development workspace
                </p>
              </div>

              <Activity className="text-blue-400" />

            </div>


            <div className="grid gap-4 sm:grid-cols-2">

              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <Link
                    key={feature.title}
                    to={feature.to}
                    className="group block rounded-xl border border-white/10 bg-[#101522] p-5 transition hover:-translate-y-1 hover:border-blue-400/40 hover:bg-[#141c2c]"
                  >

                    <div
                      className={`mb-4 inline-flex rounded-xl p-3 ${feature.background} ${feature.color}`}
                    >
                      <Icon size={23} />
                    </div>

                    <h4 className="font-semibold">
                      {feature.title}
                    </h4>

                    <p className="mt-2 text-sm leading-6 text-gray-400">
                      {feature.description}
                    </p>

                    <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-blue-400">
                      {feature.action}

                      <ArrowRight
                        size={16}
                        className="transition group-hover:translate-x-1"
                      />
                    </p>

                  </Link>
                );
              })}

            </div>

          </section>


          {/* Local AI Engine */}
          <section className="rounded-xl border border-white/10 bg-[#101522] p-6">

            <div className="flex items-center gap-3">

              <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
                <Terminal size={21} />
              </div>

              <div>
                <h3 className="font-semibold">
                  Local AI Engine
                </h3>

                <p className="text-sm text-gray-500">
                  Ollama · Qwen 2.5 · 1.5B
                </p>
              </div>

              <span className="ml-auto rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                Configured
              </span>

            </div>

          </section>


          {/* Footer */}
          <footer className="border-t border-white/10 pt-5 text-center text-xs text-gray-600">
            CodePulse AI · Intelligent Codebase Analyzer
          </footer>

        </div>

      </main>

    </div>
  );
}

export default Dashboard;
