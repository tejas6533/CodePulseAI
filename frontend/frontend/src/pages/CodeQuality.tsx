
import { useState } from "react";
import type { ReactNode } from "react";

import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Code2,
  FileCode2,
  FolderGit2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  analyzeCodeQuality,
  analyzeRepositoryQuality,
  type CodeQualityResult,
  type RepositoryQualityResult,
} from "../api/codeQuality";

import {
  getRepositories,
  type Repository,
} from "../api/repositories";

import LogoutButton from "../components/LogoutButton";

type Mode = "file" | "repository";

function CodeQuality() {
  const [mode, setMode] = useState<Mode>("file");

  const [code, setCode] = useState("");
  const [filename, setFilename] = useState("example.py");

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repositoryId, setRepositoryId] = useState("");

  const [repositoriesLoading, setRepositoriesLoading] = useState(false);
  const [repositoryLoadError, setRepositoryLoadError] = useState("");

  const [fileResult, setFileResult] =
    useState<CodeQualityResult | null>(null);

  const [repositoryResult, setRepositoryResult] =
    useState<RepositoryQualityResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const currentResult = fileResult || repositoryResult;

  // Load repositories from the logged-in user's account.
  const loadRepositories = async () => {
    setRepositoriesLoading(true);
    setRepositoryLoadError("");

    try {
      const data = await getRepositories();

      setRepositories(data);

      setRepositoryId((currentId) => {
        if (
          currentId &&
          data.some(
            (repository) => String(repository.id) === currentId
          )
        ) {
          return currentId;
        }

        return data.length > 0
          ? String(data[0].id)
          : "";
      });
    } catch (err: unknown) {
      setRepositoryLoadError(
        err instanceof Error
          ? err.message
          : "Unable to load repositories."
      );
    } finally {
      setRepositoriesLoading(false);
    }
  };

  const openRepositoryMode = () => {
    setMode("repository");
    resetResults();

    if (repositories.length === 0 && !repositoriesLoading) {
      loadRepositories();
    }
  };

  const handleFileAnalysis = async () => {
    if (!code.trim()) {
      setError("Please enter your source code first.");
      return;
    }

    setLoading(true);
    setError("");
    setFileResult(null);
    setRepositoryResult(null);

    try {
      const result = await analyzeCodeQuality({
        code,
        filename,
      });

      setFileResult(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to analyze code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRepositoryAnalysis = async () => {
    const id = Number(repositoryId);

    if (!repositoryId || !Number.isInteger(id) || id <= 0) {
      setError("Please select a valid repository.");
      return;
    }

    setLoading(true);
    setError("");
    setFileResult(null);
    setRepositoryResult(null);

    try {
      const result = await analyzeRepositoryQuality(id);
      setRepositoryResult(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Repository analysis failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetResults = () => {
    setFileResult(null);
    setRepositoryResult(null);
    setError("");
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-emerald-400";
    if (score >= 70) return "text-blue-400";
    if (score >= 50) return "text-yellow-400";
    return "text-red-400";
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case "High":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      case "Medium":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      default:
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }
  };

  const results = repositoryResult
    ? repositoryResult.files
    : fileResult
      ? [fileResult]
      : [];

  const selectedRepository = repositories.find(
    (repository) => String(repository.id) === repositoryId
  );

  return (
    <div className="min-h-screen bg-[#080b14] text-gray-100">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/10 bg-[#0c1020] p-5 lg:block">

        <Link
          to="/dashboard"
          className="mb-10 flex items-center gap-3"
        >
          <div className="rounded-xl bg-blue-600 p-2">
            <Activity size={24} />
          </div>

          <div>
            <h1 className="text-lg font-bold">CodePulse AI</h1>
            <p className="text-xs text-gray-500">
              Intelligent Code Analysis
            </p>
          </div>
        </Link>

        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
          Workspace
        </p>

        <nav className="space-y-2">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 rounded-lg px-3 py-3 text-gray-400 transition hover:bg-white/5 hover:text-white"
          >
            <Activity size={19} />
            Dashboard
          </Link>

          <Link
            to="/repositories"
            className="flex items-center gap-3 rounded-lg px-3 py-3 text-gray-400 transition hover:bg-white/5 hover:text-white"
          >
            <FolderGit2 size={19} />
            Repositories
          </Link>

          <div className="flex items-center gap-3 rounded-lg bg-blue-600/15 px-3 py-3 text-blue-400">
            <Code2 size={19} />
            Code Quality
          </div>
        </nav>

        <div className="absolute bottom-5 left-5 right-5 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-blue-400">
            <Sparkles size={17} />
            <span className="text-sm font-semibold">
              Code Analysis
            </span>
          </div>

          <p className="text-xs leading-5 text-gray-400">
            Static source-code quality checks.
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="lg:ml-64">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-5 md:px-10">

          <div>
            <Link
              to="/dashboard"
              className="mb-2 flex items-center gap-2 text-xs text-gray-500 hover:text-blue-400"
            >
              <ArrowLeft size={14} />
              Back to Dashboard
            </Link>

            <h2 className="text-xl font-bold">
              Code Quality Analyzer
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Inspect source code and review quality indicators.
            </p>
          </div>

          <LogoutButton />
        </header>

        <div className="space-y-7 p-6 md:p-10">

          {/* Hero */}
          <section className="rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-950/50 via-[#111a35] to-[#111827] p-7">

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-purple-500/15 p-3 text-purple-400">
                <ShieldCheck size={27} />
              </div>

              <div>
                <h3 className="text-xl font-bold">
                  Code Quality Inspection
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  Analyze code structure, readability and basic issues.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {[
                "Long Lines",
                "TODO / FIXME",
                "Repeated Lines",
                "Code Metrics",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>

          {/* Mode Selection */}
          <section className="grid gap-4 sm:grid-cols-2">

            <button
              onClick={() => {
                setMode("file");
                resetResults();
              }}
              className={`rounded-xl border p-5 text-left transition ${
                mode === "file"
                  ? "border-blue-500/50 bg-blue-500/10"
                  : "border-white/10 bg-[#101522] hover:border-white/20"
              }`}
            >
              <FileCode2 className="mb-3 text-blue-400" size={25} />

              <h3 className="font-semibold">
                Individual File Analysis
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                Paste source code and inspect a single file.
              </p>
            </button>

            <button
              onClick={openRepositoryMode}
              className={`rounded-xl border p-5 text-left transition ${
                mode === "repository"
                  ? "border-purple-500/50 bg-purple-500/10"
                  : "border-white/10 bg-[#101522] hover:border-white/20"
              }`}
            >
              <FolderGit2 className="mb-3 text-purple-400" size={25} />

              <h3 className="font-semibold">
                Repository Analysis
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                Analyze supported files from an uploaded repository.
              </p>
            </button>

          </section>

          {/* Analysis Form */}
          <section className="rounded-xl border border-white/10 bg-[#101522] p-6">

            {mode === "file" ? (
              <>
                <div className="mb-5 flex items-center gap-2">
                  <Terminal size={19} className="text-blue-400" />

                  <h3 className="font-semibold">
                    Source Code Input
                  </h3>
                </div>

                <label className="mb-2 block text-sm text-gray-400">
                  Filename
                </label>

                <input
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  placeholder="example.py"
                  className="mb-5 w-full rounded-lg border border-white/10 bg-[#080b14] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <label className="mb-2 block text-sm text-gray-400">
                  Paste your code
                </label>

                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Paste your Python, JavaScript, TypeScript or other supported source code here..."
                  spellCheck={false}
                  className="min-h-[280px] w-full resize-y rounded-lg border border-white/10 bg-[#080b14] p-4 font-mono text-sm leading-6 text-gray-200 outline-none focus:border-blue-500"
                />

                <button
                  onClick={handleFileAnalysis}
                  disabled={loading}
                  className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Activity size={18} />
                  )}

                  {loading ? "Analyzing..." : "Analyze Code"}
                </button>
              </>
            ) : (
              <>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <FolderGit2 size={19} className="text-purple-400" />

                    <h3 className="font-semibold">
                      Select Repository
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={loadRepositories}
                    disabled={repositoriesLoading}
                    className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      className={repositoriesLoading ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>

                <label className="mb-2 block text-sm text-gray-400">
                  Your Repositories
                </label>

                <select
                  value={repositoryId}
                  onChange={(e) => {
                    setRepositoryId(e.target.value);
                    setError("");
                    setRepositoryResult(null);
                  }}
                  disabled={repositoriesLoading || repositories.length === 0}
                  className="w-full rounded-lg border border-white/10 bg-[#080b14] px-4 py-3 text-sm text-white outline-none focus:border-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">
                    {repositoriesLoading
                      ? "Loading repositories..."
                      : repositories.length === 0
                        ? "No repositories available"
                        : "Select a repository"}
                  </option>

                  {repositories.map((repository) => (
                    <option
                      key={repository.id}
                      value={String(repository.id)}
                    >
                      {repository.name} (ID: {repository.id})
                    </option>
                  ))}
                </select>

                {selectedRepository && (
                  <div className="mt-4 rounded-lg border border-purple-500/20 bg-purple-500/5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-gray-500">
                          Selected Repository
                        </p>

                        <p className="mt-1 font-semibold text-white">
                          {selectedRepository.name}
                        </p>
                      </div>

                      <div className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wider text-purple-300">
                          Repository ID
                        </p>

                        <p className="font-mono text-lg font-bold text-purple-400">
                          {selectedRepository.id}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          selectedRepository.status === "COMPLETED"
                            ? "bg-emerald-400"
                            : selectedRepository.status === "FAILED"
                              ? "bg-red-400"
                              : selectedRepository.status === "ANALYZING"
                                ? "bg-yellow-400"
                                : "bg-gray-400"
                        }`}
                      />

                      Status: {selectedRepository.status}
                    </div>
                  </div>
                )}

                {repositoriesLoading && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-gray-400">
                    <Loader2 size={16} className="animate-spin" />
                    Loading your repositories...
                  </div>
                )}

                {repositoryLoadError && (
                  <div className="mt-4 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />

                    <div>
                      <p>{repositoryLoadError}</p>

                      <button
                        type="button"
                        onClick={loadRepositories}
                        className="mt-2 font-semibold underline"
                      >
                        Try again
                      </button>
                    </div>
                  </div>
                )}

                {!repositoriesLoading &&
                  !repositoryLoadError &&
                  repositories.length === 0 && (
                    <p className="mt-3 text-sm text-yellow-400">
                      No repositories found. Upload a repository first.
                    </p>
                  )}

                <p className="mt-3 text-xs leading-5 text-gray-500">
                  Your repositories are loaded automatically from your
                  account. Select one to start quality analysis.
                </p>

                <button
                  onClick={handleRepositoryAnalysis}
                  disabled={
                    loading ||
                    repositoriesLoading ||
                    !repositoryId ||
                    repositories.length === 0
                  }
                  className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-3 text-sm font-semibold transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <FolderGit2 size={18} />
                  )}

                  {loading
                    ? "Analyzing Repository..."
                    : "Analyze Repository"}
                </button>
              </>
            )}

            {error && (
              <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

          </section>

          {/* Results */}
          {currentResult && (
            <section className="space-y-6">

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">
                    Analysis Results
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {repositoryResult
                      ? repositoryResult.repository
                      : fileResult?.filename}
                  </p>
                </div>

                <button
                  onClick={resetResults}
                  className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-400 transition hover:bg-white/5 hover:text-white"
                >
                  <RefreshCw size={15} />
                  Clear Results
                </button>
              </div>

              {/* Score */}
              <div className="grid gap-4 md:grid-cols-3">

                <div className="rounded-xl border border-white/10 bg-[#101522] p-6 md:col-span-1">
                  <p className="text-sm text-gray-500">
                    Overall Quality Score
                  </p>

                  <div className={`mt-3 text-5xl font-bold ${getScoreColor(currentResult.quality_score)}`}>
                    {currentResult.quality_score}
                    <span className="text-xl text-gray-500">/100</span>
                  </div>

                  <p className="mt-3 text-sm text-gray-300">
                    {currentResult.rating}
                  </p>

                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all"
                      style={{
                        width: `${currentResult.quality_score}%`,
                      }}
                    />
                  </div>
                </div>

                {repositoryResult ? (
                  <>
                    <MetricCard
                      title="Analyzed Files"
                      value={repositoryResult.summary.analyzed_files}
                      icon={<FileCode2 size={20} />}
                    />

                    <MetricCard
                      title="Total Issues"
                      value={repositoryResult.summary.total_issues}
                      icon={<AlertTriangle size={20} />}
                    />
                  </>
                ) : (
                  <>
                    <MetricCard
                      title="Total Lines"
                      value={fileResult!.metrics.total_lines}
                      icon={<Code2 size={20} />}
                    />

                    <MetricCard
                      title="Functions"
                      value={fileResult!.metrics.function_count}
                      icon={<Activity size={20} />}
                    />
                  </>
                )}

              </div>

              {/* Repository Summary */}
              {repositoryResult && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                  <MetricCard
                    title="Total Lines"
                    value={repositoryResult.summary.total_lines}
                    icon={<Code2 size={19} />}
                  />

                  <MetricCard
                    title="Functions"
                    value={repositoryResult.summary.total_functions}
                    icon={<Activity size={19} />}
                  />

                  <MetricCard
                    title="Classes"
                    value={repositoryResult.summary.total_classes}
                    icon={<Terminal size={19} />}
                  />

                  <MetricCard
                    title="High Severity"
                    value={repositoryResult.summary.severity_counts.High}
                    icon={<AlertTriangle size={19} />}
                  />

                </div>
              )}

              {/* Severity */}
              {repositoryResult && (
                <div className="rounded-xl border border-white/10 bg-[#101522] p-6">
                  <h3 className="mb-5 font-semibold">
                    Issue Severity Summary
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-3">
                    {[
                      {
                        name: "High",
                        count: repositoryResult.summary.severity_counts.High,
                        color: "text-red-400",
                      },
                      {
                        name: "Medium",
                        count: repositoryResult.summary.severity_counts.Medium,
                        color: "text-yellow-400",
                      },
                      {
                        name: "Low",
                        count: repositoryResult.summary.severity_counts.Low,
                        color: "text-blue-400",
                      },
                    ].map((item) => (
                      <div
                        key={item.name}
                        className="rounded-lg border border-white/10 bg-[#080b14] p-4"
                      >
                        <p className="text-sm text-gray-500">
                          {item.name}
                        </p>

                        <p className={`mt-2 text-3xl font-bold ${item.color}`}>
                          {item.count}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {repositoryResult && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-6">
                  <div className="mb-4 flex items-center gap-2 text-blue-400">
                    <Sparkles size={19} />
                    <h3 className="font-semibold">
                      Recommendations
                    </h3>
                  </div>

                  <ul className="space-y-3">
                    {repositoryResult.recommendations.map(
                      (recommendation, index) => (
                        <li
                          key={index}
                          className="flex gap-3 text-sm leading-6 text-gray-300"
                        >
                          <CheckCircle2
                            size={17}
                            className="mt-1 shrink-0 text-blue-400"
                          />
                          {recommendation}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {/* File Results */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold">
                  File Analysis Details
                </h3>

                {results.map((file, index) => (
                  <div
                    key={`${file.filename}-${index}`}
                    className="overflow-hidden rounded-xl border border-white/10 bg-[#101522]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
                      <div className="flex items-center gap-3">
                        <FileCode2 className="text-blue-400" size={21} />

                        <div>
                          <h4 className="text-sm font-semibold">
                            {file.filename}
                          </h4>

                          <p className="mt-1 text-xs text-gray-500">
                            {file.metrics.total_lines} lines ·{" "}
                            {file.metrics.function_count} functions ·{" "}
                            {file.metrics.class_count} classes
                          </p>
                        </div>
                      </div>

                      <span className={`text-xl font-bold ${getScoreColor(file.quality_score)}`}>
                        {file.quality_score}/100
                      </span>
                    </div>

                    <div className="grid gap-3 p-5 sm:grid-cols-4">
                      <SmallMetric
                        label="Long Lines"
                        value={file.metrics.long_line_count}
                      />

                      <SmallMetric
                        label="TODO / FIXME"
                        value={file.metrics.todo_count}
                      />

                      <SmallMetric
                        label="Repeated Lines"
                        value={file.metrics.duplicate_line_count}
                      />

                      <SmallMetric
                        label="Avg. Line Length"
                        value={file.metrics.average_line_length}
                      />
                    </div>

                    <div className="border-t border-white/10 p-5">
                      <h5 className="mb-4 text-sm font-semibold">
                        Detected Issues ({file.issues.length})
                      </h5>

                      {file.issues.length === 0 ? (
                        <div className="flex items-center gap-2 text-sm text-emerald-400">
                          <CheckCircle2 size={17} />
                          No issues detected by the current checks.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {file.issues.map((issue, issueIndex) => (
                            <div
                              key={`${issue.line}-${issueIndex}`}
                              className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-white/5 bg-[#080b14] p-4"
                            >
                              <div className="flex gap-3">
                                <AlertTriangle
                                  size={17}
                                  className="mt-1 shrink-0 text-yellow-400"
                                />

                                <div>
                                  <p className="text-sm font-semibold">
                                    {issue.type}
                                  </p>

                                  <p className="mt-1 text-sm text-gray-400">
                                    {issue.message}
                                  </p>

                                  <p className="mt-2 text-xs text-gray-600">
                                    Line {issue.line}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`rounded-full border px-3 py-1 text-xs ${getSeverityStyle(issue.severity)}`}
                              >
                                {issue.severity}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

            </section>
          )}

          {/* Empty State */}
          {!currentResult && (
            <section className="rounded-xl border border-dashed border-white/10 bg-[#101522]/50 px-6 py-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <Code2 size={28} />
              </div>

              <h3 className="font-semibold">
                Ready to Analyze
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                Choose an analysis mode, provide your source code or
                select a repository, and start your quality inspection.
              </p>
            </section>
          )}

          <footer className="border-t border-white/10 pt-5 text-center text-xs text-gray-600">
            CodePulse AI · Code Quality Analyzer
          </footer>

        </div>
      </main>
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#101522] p-5">
      <div className="mb-3 flex items-center justify-between text-gray-400">
        <span className="text-sm">{title}</span>
        {icon}
      </div>

      <p className="text-3xl font-bold">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function SmallMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg bg-[#080b14] p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </div>
  );
}

export default CodeQuality;
