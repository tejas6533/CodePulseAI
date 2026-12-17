
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ExternalLink,
  FolderGit2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
  FileCode2,
  BarChart3,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Bug,
  Clock,
  MessageSquareCode,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  createRepository,
  deleteRepository,
  extractRepository,
  getRepositories,
} from "../api/repositories";

import type { Repository } from "../api/repositories";

import {
  analyzeCodeQuality,
  scanProjectSecurity,
} from "../api/analyzer";

import { getApiErrorMessage } from "../api/errors";

type Report = {
  title: string;
  type: "quality" | "security";
  data: unknown;
};

type FileEntry = {
  file: string;
  issues: unknown[];
  status?: string;
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function collectFileEntries(data: unknown): FileEntry[] {
  const entries: FileEntry[] = [];

  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) return;

    if (typeof value.file === "string") {
      entries.push({
        file: value.file,
        issues: Array.isArray(value.issues) ? value.issues : [],
        status:
          typeof value.status === "string"
            ? value.status
            : undefined,
      });
    }

    Object.values(value).forEach(visit);
  };

  visit(data);

  return entries;
}

function getIssueText(issue: unknown): string {
  if (typeof issue === "string") return issue;

  if (isRecord(issue)) {
    const message =
      issue.message ??
      issue.description ??
      issue.title ??
      issue.rule ??
      issue.issue;

    if (typeof message === "string") return message;

    return JSON.stringify(issue);
  }

  return String(issue);
}

function getIssueLine(issue: unknown): string | null {
  if (!isRecord(issue)) return null;

  const line = issue.line ?? issue.line_number;

  return typeof line === "number" || typeof line === "string"
    ? String(line)
    : null;
}

function getIssueSeverity(issue: unknown): string {
  if (!isRecord(issue)) return "Finding";

  const severity =
    issue.severity ?? issue.level ?? issue.risk;

  return typeof severity === "string"
    ? severity
    : "Finding";
}

function getIssueRecommendation(issue: unknown): string | null {
  if (!isRecord(issue)) return null;

  const recommendation =
    issue.recommendation ??
    issue.remediation ??
    issue.fix ??
    issue.solution;

  return typeof recommendation === "string"
    ? recommendation
    : null;
}

function severityStyle(severity: string): string {
  const value = severity.toLowerCase();

  if (value.includes("critical")) {
    return "border-red-500/30 bg-red-500/10 text-red-400";
  }

  if (value.includes("high")) {
    return "border-orange-500/30 bg-orange-500/10 text-orange-400";
  }

  if (value.includes("medium")) {
    return "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";
  }

  if (value.includes("low")) {
    return "border-blue-500/30 bg-blue-500/10 text-blue-400";
  }

  return "border-gray-500/30 bg-gray-500/10 text-gray-400";
}

function AnalysisReport({
  report,
  onClose,
}: {
  report: Report;
  onClose: () => void;
}) {
  const fileEntries = collectFileEntries(report.data);

  const totalIssues = fileEntries.reduce(
    (total, entry) => total + entry.issues.length,
    0
  );

  const filesWithIssues = fileEntries.filter(
    (entry) => entry.issues.length > 0
  ).length;

  const cleanFiles = Math.max(
    0,
    fileEntries.length - filesWithIssues
  );

  const isSecurity = report.type === "security";

  return (
    <div className="mt-6 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#080d19] shadow-xl">

      {/* Report Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] p-5">

        <div className="flex items-center gap-3">
          <div
            className={`rounded-xl p-3 ${
              isSecurity
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-purple-500/10 text-purple-400"
            }`}
          >
            {isSecurity ? (
              <ShieldCheck size={22} />
            ) : (
              <FileCode2 size={22} />
            )}
          </div>

          <div>
            <h3 className="font-bold text-white">
              {report.title}
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Detailed repository analysis results
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close report"
        >
          <X size={19} />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 p-5 lg:grid-cols-4">

        <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.07] p-4">
          <FileSearch className="mb-3 text-blue-400" size={21} />

          <p className="text-2xl font-bold text-white">
            {fileEntries.length}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Files analyzed
          </p>
        </div>

        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.07] p-4">
          <Bug className="mb-3 text-red-400" size={21} />

          <p className="text-2xl font-bold text-white">
            {totalIssues}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Total findings
          </p>
        </div>

        <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/[0.07] p-4">
          <AlertTriangle
            className="mb-3 text-yellow-400"
            size={21}
          />

          <p className="text-2xl font-bold text-white">
            {filesWithIssues}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Files with findings
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] p-4">
          <CheckCircle2
            className="mb-3 text-emerald-400"
            size={21}
          />

          <p className="text-2xl font-bold text-white">
            {cleanFiles}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Files without findings
          </p>
        </div>

      </div>

      {/* File Results */}
      <div className="px-5 pb-5">

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold text-white">
            File-by-file results
          </h4>

          <span className="text-xs text-gray-500">
            {fileEntries.length} file records
          </span>
        </div>

        {fileEntries.length > 0 ? (

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

            {fileEntries.map((entry, index) => (

              <div
                key={`${entry.file}-${index}`}
                className="min-w-0 rounded-xl border border-white/10 bg-[#101827] p-4"
              >

                <div className="flex items-start justify-between gap-3">

                  <div className="flex min-w-0 items-start gap-3">

                    <div className="rounded-lg bg-white/5 p-2 text-blue-400">
                      <FileCode2 size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="break-all text-sm font-semibold text-white">
                        {entry.file}
                      </p>

                      {entry.status && (
                        <p className="mt-1 text-xs text-gray-500">
                          Status: {entry.status}
                        </p>
                      )}
                    </div>

                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                      entry.issues.length > 0
                        ? "bg-yellow-500/10 text-yellow-400"
                        : "bg-emerald-500/10 text-emerald-400"
                    }`}
                  >
                    {entry.issues.length > 0
                      ? `${entry.issues.length} finding(s)`
                      : "Clean"}
                  </span>

                </div>

                {entry.issues.length > 0 && (
                  <div className="mt-4 space-y-3">

                    {entry.issues.map((issue, issueIndex) => {

                      const severity = getIssueSeverity(issue);
                      const line = getIssueLine(issue);

                      const recommendation =
                        getIssueRecommendation(issue);

                      return (
                        <div
                          key={`${entry.file}-issue-${issueIndex}`}
                          className="rounded-lg border border-white/10 bg-[#080d19] p-3"
                        >

                          <div className="mb-2 flex flex-wrap items-center gap-2">

                            <span
                              className={`rounded-md border px-2 py-1 text-[10px] font-bold uppercase ${severityStyle(severity)}`}
                            >
                              {severity}
                            </span>

                            {line && (
                              <span className="flex items-center gap-1 text-xs text-gray-500">
                                <Clock size={12} />
                                Line {line}
                              </span>
                            )}

                          </div>

                          <p className="break-words text-sm leading-6 text-gray-300">
                            {getIssueText(issue)}
                          </p>

                          {recommendation && (
                            <div className="mt-3 rounded-lg border border-blue-500/10 bg-blue-500/[0.05] p-3">

                              <p className="mb-1 text-xs font-semibold text-blue-400">
                                Recommendation
                              </p>

                              <p className="text-xs leading-5 text-gray-400">
                                {recommendation}
                              </p>

                            </div>
                          )}

                        </div>
                      );
                    })}

                  </div>
                )}

              </div>
            ))}

          </div>

        ) : (

          <div className="rounded-xl border border-white/10 bg-[#101827] p-6 text-center">

            <FileSearch
              className="mx-auto mb-3 text-gray-500"
              size={30}
            />

            <p className="font-medium text-white">
              No file-level records found
            </p>

            <p className="mt-2 text-sm text-gray-500">
              The backend response does not contain file records in
              the expected format. You can inspect the raw response below.
            </p>

            <details className="mt-4 text-left">
              <summary className="cursor-pointer text-sm text-blue-400">
                View raw report data
              </summary>

              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#080b14] p-3 text-xs leading-5 text-gray-300">
                {JSON.stringify(report.data, null, 2)}
              </pre>
            </details>

          </div>
        )}

      </div>

      <div className="border-t border-white/10 px-5 py-3">
        <p className="text-xs leading-5 text-gray-500">
          {isSecurity
            ? "Security results are based on the checks implemented by the backend. This scan is not a substitute for a complete security audit."
            : "Code quality results are based on the checks implemented by the backend. Review each finding before making code changes."}
        </p>
      </div>

    </div>
  );
}

function Repositories() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [zipFile, setZipFile] = useState<File | null>(null);

  const [runningAction, setRunningAction] = useState<string | null>(null);

  const [reports, setReports] = useState<Record<number, Report>>({});

  // Initial repository loading
  useEffect(() => {
    let isMounted = true;

    const fetchRepositories = async () => {
      try {
        const data = await getRepositories();

        if (isMounted) {
          setRepositories(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            getApiErrorMessage(err, "Unable to load repositories.")
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void fetchRepositories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refresh repositories
  const loadRepositories = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getRepositories();
      setRepositories(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to load repositories.")
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setName("");
    setDescription("");
    setGithubUrl("");
    setZipFile(null);
    setShowForm(false);
  };

  // Create repository
  const handleCreate = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!githubUrl.trim() && !zipFile) {
      setError(
        "Please provide a GitHub URL or upload a ZIP file."
      );
      return;
    }

    setSaving(true);

    try {
      await createRepository({
        name,
        description,
        github_url: githubUrl.trim(),
        zip_file: zipFile,
      });

      setMessage("Repository added successfully.");

      resetForm();

      await loadRepositories();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to create repository.")
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete repository
  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this repository?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await deleteRepository(id);

      setRepositories((current) =>
        current.filter((repository) => repository.id !== id)
      );

      setReports((current) => {
        const updated = { ...current };
        delete updated[id];
        return updated;
      });

      setMessage("Repository deleted successfully.");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to delete repository.")
      );
    }
  };

  // Extract repository
  const handleExtract = async (id: number) => {
    setRunningAction(`${id}-extract`);
    setError("");
    setMessage("");

    try {
      await extractRepository(id);

      setMessage("Repository extracted successfully.");

      await loadRepositories();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to extract repository.")
      );
    } finally {
      setRunningAction(null);
    }
  };

  // Run code quality or security analysis
  const handleAnalysis = async (
    id: number,
    type: "quality" | "security"
  ) => {
    const actionKey = `${id}-${type}`;

    setRunningAction(actionKey);
    setError("");
    setMessage("");

    try {
      if (type === "quality") {
        const result = await analyzeCodeQuality(id);

        setReports((current) => ({
          ...current,
          [id]: {
            title: "Code Quality Report",
            type: "quality",
            data: result.quality_analysis,
          },
        }));

        setMessage("Code quality analysis completed.");
      } else {
        const result = await scanProjectSecurity(id);

        setReports((current) => ({
          ...current,
          [id]: {
            title: "Security Scan Report",
            type: "security",
            data: result.security_analysis,
          },
        }));

        setMessage("Security scan completed.");
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Analysis failed. Make sure the repository has been extracted."
        )
      );
    } finally {
      setRunningAction(null);
    }
  };

  const statusColor: Record<Repository["status"], string> = {
    PENDING: "text-yellow-400 bg-yellow-400/10",
    ANALYZING: "text-blue-400 bg-blue-400/10",
    COMPLETED: "text-green-400 bg-green-400/10",
    FAILED: "text-red-400 bg-red-400/10",
  };

  return (
    <div className="min-h-screen bg-[#080b14] px-4 py-8 text-white sm:px-6">

      <div className="mx-auto max-w-[1600px]">

        {/* Header */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">

          <div>

            <Link
              to="/dashboard"
              className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-3xl font-bold">
              Repositories
            </h1>

            <p className="mt-2 text-gray-400">
              Manage, analyze and improve your code projects.
            </p>

          </div>

          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-500"
          >
            <Plus size={19} />
            Add Repository
          </button>

        </div>

        {/* Messages */}
        {message && (
          <div className="mb-5 rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Add Repository Form */}
        {showForm && (
          <div className="mb-8 rounded-2xl border border-white/10 bg-[#101624] p-6">

            <div className="mb-6 flex items-center justify-between">

              <h2 className="text-xl font-bold">
                Add New Repository
              </h2>

              <button
                type="button"
                onClick={resetForm}
                className="text-gray-400 hover:text-white"
              >
                <X size={22} />
              </button>

            </div>

            <form
              onSubmit={handleCreate}
              className="grid gap-5 md:grid-cols-2"
            >

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Repository Name
                </label>

                <input
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  required
                  placeholder="My Django Project"
                  className="w-full rounded-lg border border-white/10 bg-[#080b14] px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  GitHub Repository URL
                </label>

                <input
                  type="url"
                  value={githubUrl}
                  onChange={(event) =>
                    setGithubUrl(event.target.value)
                  }
                  placeholder="https://github.com/username/project"
                  className="w-full rounded-lg border border-white/10 bg-[#080b14] px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div className="md:col-span-2">

                <label className="mb-2 block text-sm text-gray-300">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="Describe your project..."
                  rows={3}
                  className="w-full rounded-lg border border-white/10 bg-[#080b14] px-4 py-3 outline-none focus:border-blue-500"
                />

              </div>

              <div className="md:col-span-2">

                <label className="mb-2 block text-sm text-gray-300">
                  Upload ZIP File (optional)
                </label>

                <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-white/20 bg-[#080b14] p-6 text-center transition hover:border-blue-500">

                  <Upload
                    className="mb-2 text-blue-400"
                    size={26}
                  />

                  <span className="text-sm text-gray-300">
                    {zipFile
                      ? zipFile.name
                      : "Choose a ZIP file"}
                  </span>

                  <span className="mt-1 text-xs text-gray-500">
                    Maximum file size: 100 MB
                  </span>

                  <input
                    type="file"
                    accept=".zip,application/zip"
                    className="hidden"
                    onChange={(event) =>
                      setZipFile(
                        event.target.files?.[0] ?? null
                      )
                    }
                  />

                </label>

              </div>

              <div className="flex flex-wrap gap-3 md:col-span-2">

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
                >
                  {saving ? "Adding..." : "Add Repository"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-white/10 px-6 py-3 text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </button>

              </div>

            </form>
          </div>
        )}

        {/* Repository Count */}
        <div className="mb-6 flex items-center justify-between">

          <p className="text-sm text-gray-400">
            {repositories.length} repositories found
          </p>

          <button
            type="button"
            onClick={() => void loadRepositories()}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {/* Repository List */}
        {loading ? (

          <div className="py-20 text-center text-gray-400">
            Loading repositories...
          </div>

        ) : repositories.length === 0 ? (

          <div className="rounded-2xl border border-dashed border-white/10 bg-[#101624] py-20 text-center">

            <FolderGit2
              className="mx-auto mb-4 text-gray-500"
              size={45}
            />

            <h2 className="text-xl font-semibold">
              No repositories yet
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Add your first project to start analyzing it.
            </p>

          </div>

        ) : (

          <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">

            {repositories.map((repository) => {

              const isExtracted =
                repository.status === "COMPLETED";

              const qualityLoading =
                runningAction === `${repository.id}-quality`;

              const securityLoading =
                runningAction === `${repository.id}-security`;

              const extractLoading =
                runningAction === `${repository.id}-extract`;

              const hasReport =
                Boolean(reports[repository.id]);

              return (

                <div
                  key={repository.id}
                  className={`min-w-0 rounded-2xl border border-white/10 bg-[#101624] p-6 transition hover:border-blue-500/40 ${
                    hasReport
                      ? "w-full md:col-span-2 xl:col-span-3"
                      : ""
                  }`}
                >

                  {/* Repository Information */}
                  <div className="mb-5 flex items-start justify-between">

                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                      <FolderGit2 size={24} />
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor[repository.status]}`}
                    >
                      {repository.status}
                    </span>

                  </div>

                  <h3 className="truncate text-lg font-bold">
                    {repository.name}
                  </h3>

                  {/* Repository ID */}
                  <div className="mt-3 flex items-center justify-between rounded-lg border border-blue-500/20 bg-blue-500/[0.07] px-3 py-2">
                    <span className="text-xs font-medium text-gray-400">
                      Repository ID
                    </span>

                    <span className="rounded-md bg-blue-500/15 px-3 py-1 text-sm font-bold text-blue-400">
                      #{repository.id}
                    </span>
                  </div>

                  <p className="mt-3 min-h-10 text-sm text-gray-400">
                    {repository.description ||
                      "No description provided."}
                  </p>

                  {repository.github_url && (
                    <a
                      href={repository.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
                    >
                      GitHub Repository
                      <ExternalLink size={14} />
                    </a>
                  )}

                  {/* Analysis Actions */}
                  <div className="mt-6 space-y-2 border-t border-white/10 pt-5">

                    <Link
                      to={`/repositories/${repository.id}/analysis`}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600/15 px-3 py-2.5 text-sm font-semibold text-blue-400 transition hover:bg-blue-600/25"
                    >
                      <BarChart3 size={17} />
                      Analyze Project
                    </Link>

                    {/* AI Chat Button */}
                    <Link
                      to={`/chat/${repository.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-500/10 px-3 py-2.5 text-sm font-semibold text-violet-400 transition hover:bg-violet-500/20"
                    >
                      <MessageSquareCode size={17} />
                      Chat with AI
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        void handleAnalysis(repository.id, "quality")
                      }
                      disabled={!isExtracted || runningAction !== null}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-500/10 px-3 py-2.5 text-sm font-semibold text-purple-400 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {qualityLoading ? (
                        <Loader2
                          size={17}
                          className="animate-spin"
                        />
                      ) : (
                        <FileCode2 size={17} />
                      )}

                      {qualityLoading
                        ? "Analyzing..."
                        : "Code Analyzer"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleAnalysis(repository.id, "security")
                      }
                      disabled={!isExtracted || runningAction !== null}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {securityLoading ? (
                        <Loader2
                          size={17}
                          className="animate-spin"
                        />
                      ) : (
                        <ShieldCheck size={17} />
                      )}

                      {securityLoading
                        ? "Scanning..."
                        : "Security Scan"}
                    </button>

                    {!isExtracted && (
                      <p className="text-center text-xs text-yellow-400">
                        Extract and analyze the repository before running
                        these checks.
                      </p>
                    )}

                  </div>

                  {/* Full Width Report */}
                  {reports[repository.id] && (
                    <AnalysisReport
                      report={reports[repository.id]}
                      onClose={() =>
                        setReports((current) => {
                          const updated = { ...current };

                          delete updated[repository.id];

                          return updated;
                        })
                      }
                    />
                  )}

                  {/* Repository Actions */}
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-5">

                    <button
                      type="button"
                      onClick={() =>
                        void handleExtract(repository.id)
                      }
                      disabled={runningAction !== null}
                      className="flex items-center gap-2 rounded-lg bg-blue-600/10 px-3 py-2 text-sm text-blue-400 hover:bg-blue-600/20 disabled:opacity-40"
                    >
                      {extractLoading ? (
                        <Loader2
                          size={16}
                          className="animate-spin"
                        />
                      ) : (
                        <FileCode2 size={16} />
                      )}

                      {extractLoading
                        ? "Extracting..."
                        : "Extract"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleDelete(repository.id)
                      }
                      disabled={runningAction !== null}
                      className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400 hover:bg-red-500/20 disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>

                  </div>

                </div>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}

export default Repositories;
