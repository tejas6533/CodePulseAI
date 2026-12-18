
import { useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  FileCode2,
  GitBranch,
  History,
  Info,
  Lightbulb,
  Loader2,
  MessageSquareCode,
  ShieldAlert,
  Sparkles,
  Target,
  Terminal,
  Zap,
} from "lucide-react";

import {
  reviewCode,
  type AICodeReviewResponse,
  type ReviewFinding,
} from "../api/aiCodeReview";

type StructureNode = {
  name: string;
  type: string;
};

type ReviewCategory = {
  title: string;
  description: string;
  icon: typeof AlertCircle;
  keywords: string[];
};

const categories: ReviewCategory[] = [
  {
    title: "Bugs & Errors",
    description: "Potential bugs, runtime errors, and incorrect logic.",
    icon: AlertCircle,
    keywords: ["bug", "error", "exception", "crash", "zero"],
  },
  {
    title: "Security",
    description: "Security risks and unsafe coding practices.",
    icon: ShieldAlert,
    keywords: ["security", "sql injection", "password", "token", "unsafe"],
  },
  {
    title: "Performance",
    description: "Performance problems and optimization opportunities.",
    icon: Zap,
    keywords: ["performance", "slow", "memory", "optimization"],
  },
  {
    title: "Code Quality",
    description: "Readability, maintainability, and code structure.",
    icon: Code2,
    keywords: ["quality", "readability", "maintainability", "duplicate"],
  },
  {
    title: "Recommendations",
    description: "Suggested improvements and best practices.",
    icon: Lightbulb,
    keywords: ["recommendation", "suggest", "improve", "should"],
  },
];

function extractStructure(code: string): StructureNode[] {
  const nodes: StructureNode[] = [];

  const imports = code.match(
    /^\s*(?:import\s+.+|from\s+.+\s+import\s+.+)/gm
  ) || [];

  const classes = code.match(
    /^\s*(?:export\s+)?class\s+[A-Za-z_$][\w$]*/gm
  ) || [];

  const functions = code.match(
    /^\s*(?:(?:export\s+)?(?:async\s+)?function\s+[A-Za-z_$][\w$]*|(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(?:async\s*)?\([^)]*\)\s*=>)/gm
  ) || [];

  const variables = code.match(
    /^\s*(?:const|let|var)\s+[A-Za-z_$][\w$]*|^\s*[A-Za-z_]\w*\s*=/gm
  ) || [];

  imports.forEach((item) => {
    nodes.push({
      name: item.trim().slice(0, 45),
      type: "Import",
    });
  });

  classes.forEach((item) => {
    nodes.push({
      name: item.trim(),
      type: "Class",
    });
  });

  functions.forEach((item) => {
    nodes.push({
      name: item.trim().slice(0, 45),
      type: "Function",
    });
  });

  variables.forEach((item) => {
    nodes.push({
      name: item.trim().slice(0, 45),
      type: "Variable",
    });
  });

  return nodes.slice(0, 30);
}

function getSeverityColor(severity: string): string {
  switch (severity.toLowerCase()) {
    case "critical":
      return "bg-red-500/15 text-red-400 border-red-500/30";
    case "high":
      return "bg-orange-500/15 text-orange-400 border-orange-500/30";
    case "medium":
      return "bg-yellow-500/15 text-yellow-400 border-yellow-500/30";
    case "low":
      return "bg-blue-500/15 text-blue-400 border-blue-500/30";
    default:
      return "bg-gray-500/15 text-gray-400 border-gray-500/30";
  }
}

function getRatingColor(rating?: string): string {
  switch (rating?.toLowerCase()) {
    case "excellent":
      return "text-green-400";
    case "good":
      return "text-emerald-400";
    case "average":
      return "text-yellow-400";
    case "poor":
      return "text-red-400";
    default:
      return "text-blue-400";
  }
}

function getCategoryColor(category: string): string {
  switch (category.toLowerCase()) {
    case "bug":
    case "bugs & errors":
      return "text-red-400";
    case "security":
      return "text-orange-400";
    case "performance":
      return "text-yellow-400";
    case "code quality":
      return "text-blue-400";
    case "recommendations":
      return "text-purple-400";
    default:
      return "text-gray-400";
  }
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      "Unable to review the code."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export default function AICodeReview() {
  const [filename, setFilename] = useState("sample.py");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<AICodeReviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCode, setShowCode] = useState(false);

  const structureNodes = useMemo(
    () => extractStructure(code),
    [code]
  );

  const structuredFindings = useMemo<ReviewFinding[]>(
    () =>
      result?.structured_analysis
        ? result.findings || []
        : [],
    [result]
  );

  const issueCounts = useMemo(() => {
    if (result?.structured_analysis && result.issue_counts) {
      return result.issue_counts;
    }

    return {
      total: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
  }, [result]);

  const reviewCategories = useMemo(() => {
    if (!result) {
      return [];
    }

    return categories.map((category) => {
      const matchingFindings = structuredFindings.filter((finding) => {
        const text = `${finding.category} ${finding.description}`.toLowerCase();

        return category.keywords.some((keyword) =>
          text.includes(keyword)
        );
      });

      return {
        ...category,
        findings: matchingFindings,
      };
    });
  }, [result, structuredFindings]);

  const handleReview = async () => {
    if (!code.trim()) {
      setError("Please enter your code before starting the review.");
      return;
    }

    if (!filename.trim()) {
      setError("Please enter a filename.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await reviewCode({
        filename: filename.trim(),
        code: code,
      });

      setResult(response);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setCode("");
    setResult(null);
    setError("");
    setFilename("sample.py");
    setShowCode(false);
  };

  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-purple-500/15 p-3">
                <MessageSquareCode
                  size={28}
                  className="text-purple-400"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  AI Code Review
                </h1>
                <p className="mt-1 text-sm text-gray-400">
                  Analyze your code with AI and static analysis.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/ai-code-review-history"
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/10"
            >
              <History size={17} />
              Review History
            </Link>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium transition hover:bg-purple-500"
            >
              Dashboard
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Input Section */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-[#101522] p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-blue-500/15 p-2.5">
              <Terminal className="text-blue-400" size={22} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Submit Your Code
              </h2>
              <p className="text-sm text-gray-400">
                Enter your source code for detailed analysis.
              </p>
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Filename
            </label>

            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="example.py"
              className="w-full rounded-lg border border-white/10 bg-[#080d18] px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500"
            />
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Source Code
            </label>

            <textarea
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setResult(null);
              }}
              placeholder={"def example():\n    print('Hello CodePulse AI')"}
              spellCheck={false}
              className="min-h-[280px] w-full resize-y rounded-xl border border-white/10 bg-[#080d18] p-4 font-mono text-sm leading-6 text-green-300 outline-none transition placeholder:text-gray-600 focus:border-purple-500"
            />
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleReview}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-6 py-3 text-sm font-semibold transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Analyzing Code...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Start AI Code Review
                </>
              )}
            </button>

            <button
              onClick={handleClear}
              disabled={loading}
              className="rounded-lg border border-white/10 px-6 py-3 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="mb-8 rounded-2xl border border-purple-500/20 bg-purple-500/5 p-10 text-center">
            <Loader2
              size={38}
              className="mx-auto mb-4 animate-spin text-purple-400"
            />
            <h3 className="text-lg font-semibold">
              Analyzing Your Code
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              CodePulse AI is checking your code. This may take a few moments.
            </p>
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <div className="space-y-8">

            {/* Result Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    size={23}
                    className="text-green-400"
                  />
                  <h2 className="text-2xl font-bold">
                    Review Results
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-400">
                  Analysis completed for {result.filename}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs text-purple-300">
                  Model: {result.model}
                </span>

                <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-300">
                  {result.analysis_type === "static"
                    ? "Static Analysis"
                    : "AI Analysis"}
                </span>
              </div>
            </div>

            {/* Rating and Summary */}
            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#101522] p-6">
                <div className="mb-3 flex items-center gap-2 text-gray-400">
                  <Target size={19} />
                  <span className="text-sm">Code Rating</span>
                </div>

                <h3
                  className={`text-3xl font-bold ${getRatingColor(result.rating)}`}
                >
                  {result.rating || "Not classified"}
                </h3>

                <p className="mt-2 text-xs text-gray-500">
                  Based on the available analysis.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101522] p-6 md:col-span-2">
                <div className="mb-3 flex items-center gap-2 text-gray-400">
                  <Info size={19} />
                  <span className="text-sm">Review Summary</span>
                </div>

                <p className="text-sm leading-7 text-gray-300">
                  {result.summary ||
                    "AI review completed. See the full report below."}
                </p>
              </div>
            </div>

            {/* Severity Counts */}
            <section>
              <div className="mb-4">
                <h3 className="text-xl font-semibold">
                  Issue Overview
                </h3>
                <p className="mt-1 text-sm text-gray-400">
                  {result.structured_analysis
                    ? "Verified findings returned by the backend."
                    : "Structured severity counts are not available for this AI-only review."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {[
                  {
                    label: "Total",
                    value: issueCounts.total,
                    color: "text-white",
                  },
                  {
                    label: "Critical",
                    value: issueCounts.critical,
                    color: "text-red-400",
                  },
                  {
                    label: "High",
                    value: issueCounts.high,
                    color: "text-orange-400",
                  },
                  {
                    label: "Medium",
                    value: issueCounts.medium,
                    color: "text-yellow-400",
                  },
                  {
                    label: "Low",
                    value: issueCounts.low,
                    color: "text-blue-400",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/10 bg-[#101522] p-5"
                  >
                    <p className="text-xs text-gray-400">
                      {item.label}
                    </p>
                    <p className={`mt-2 text-3xl font-bold ${item.color}`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Structured Findings */}
            {result.structured_analysis && (
              <section>
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-lg bg-red-500/15 p-2.5">
                    <ShieldAlert
                      size={22}
                      className="text-red-400"
                    />
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold">
                      Verified Findings
                    </h3>
                    <p className="text-sm text-gray-400">
                      Issues detected by the backend analysis.
                    </p>
                  </div>
                </div>

                {structuredFindings.length === 0 ? (
                  <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-6 text-center">
                    <CheckCircle2
                      size={30}
                      className="mx-auto mb-3 text-green-400"
                    />
                    <h4 className="font-semibold text-green-300">
                      No structured issues found
                    </h4>
                    <p className="mt-1 text-sm text-gray-400">
                      The analysis did not return any structured findings.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {structuredFindings.map((finding, index) => (
                      <div
                        key={`${finding.category}-${finding.line}-${index}`}
                        className="rounded-xl border border-white/10 bg-[#101522] p-5"
                      >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-sm font-semibold ${getCategoryColor(finding.category)}`}>
                              {finding.category}
                            </span>

                            <span className={`rounded-full border px-3 py-1 text-xs font-medium ${getSeverityColor(finding.severity)}`}>
                              {finding.severity}
                            </span>
                          </div>

                          <span className="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-gray-400">
                            Line {finding.line || "N/A"}
                          </span>
                        </div>

                        <h4 className="mb-3 font-semibold text-white">
                          {finding.description}
                        </h4>

                        {finding.evidence && (
                          <div className="mb-3 rounded-lg bg-[#080d18] p-3">
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                              Evidence
                            </p>
                            <p className="text-sm text-gray-300">
                              {finding.evidence}
                            </p>
                          </div>
                        )}

                        {finding.impact && (
                          <div className="mb-3">
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-orange-400">
                              Impact
                            </p>
                            <p className="text-sm leading-6 text-gray-400">
                              {finding.impact}
                            </p>
                          </div>
                        )}

                        {finding.recommendation && (
                          <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-3">
                            <div className="mb-1 flex items-center gap-2 text-green-400">
                              <Lightbulb size={16} />
                              <span className="text-xs font-semibold uppercase tracking-wide">
                                Recommendation
                              </span>
                            </div>
                            <p className="text-sm leading-6 text-gray-300">
                              {finding.recommendation}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Recommendations */}
            {result.structured_analysis && (
              <section>
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-lg bg-yellow-500/15 p-2.5">
                    <Lightbulb
                      size={22}
                      className="text-yellow-400"
                    />
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold">
                      Improvement Recommendations
                    </h3>
                    <p className="text-sm text-gray-400">
                      Suggested actions based on the findings.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {structuredFindings.filter(
                    (finding) => finding.recommendation
                  ).map((finding, index) => (
                    <div
                      key={`recommendation-${index}`}
                      className="rounded-xl border border-white/10 bg-[#101522] p-5"
                    >
                      <div className="mb-2 flex items-center gap-2 text-purple-400">
                        <Sparkles size={17} />
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          Recommendation {index + 1}
                        </span>
                      </div>

                      <p className="mb-2 text-sm font-medium text-gray-200">
                        {finding.description}
                      </p>

                      <p className="text-sm leading-6 text-gray-400">
                        {finding.recommendation}
                      </p>
                    </div>
                  ))}

                  {structuredFindings.every(
                    (finding) => !finding.recommendation
                  ) && (
                    <div className="rounded-xl border border-white/10 bg-[#101522] p-5 text-sm text-gray-400">
                      No separate recommendations were returned.
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Category Analysis */}
            <section>
              <div className="mb-5">
                <h3 className="text-xl font-semibold">
                  AI Review Mind Map
                </h3>
                <p className="mt-1 text-sm text-gray-400">
                  Review findings grouped by category.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {reviewCategories.map((category) => {
                  const Icon = category.icon;

                  return (
                    <div
                      key={category.title}
                      className="rounded-xl border border-white/10 bg-[#101522] p-5"
                    >
                      <div className="mb-3 flex items-center gap-3">
                        <div className="rounded-lg bg-purple-500/10 p-2">
                          <Icon
                            size={20}
                            className="text-purple-400"
                          />
                        </div>

                        <h4 className="font-semibold">
                          {category.title}
                        </h4>
                      </div>

                      <p className="mb-3 text-sm leading-6 text-gray-400">
                        {category.description}
                      </p>

                      <p className="text-xs text-gray-500">
                        {result.structured_analysis
                          ? `${category.findings.length} matching finding(s)`
                          : "See the AI report for details."}
                      </p>

                      {category.findings.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {category.findings.map((finding, index) => (
                            <div
                              key={`${category.title}-${index}`}
                              className="rounded-lg bg-white/5 p-3"
                            >
                              <p className="text-xs text-gray-300">
                                {finding.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Code Structure Map */}
            <section>
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-lg bg-blue-500/15 p-2.5">
                  <GitBranch
                    size={22}
                    className="text-blue-400"
                  />
                </div>

                <div>
                  <h3 className="text-xl font-semibold">
                    Code Structure Map
                  </h3>
                  <p className="text-sm text-gray-400">
                    Basic structure extracted from your submitted source.
                  </p>
                </div>
              </div>

              {structureNodes.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#101522] p-6 text-center text-sm text-gray-400">
                  No recognizable imports, classes, functions, or variables found.
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#101522] p-5">
                  <div className="mb-5 flex items-center justify-center">
                    <div className="flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 px-5 py-3">
                      <FileCode2
                        size={20}
                        className="text-purple-400"
                      />
                      <span className="font-semibold text-purple-300">
                        {filename}
                      </span>
                    </div>
                  </div>

                  <div className="mb-5 flex justify-center">
                    <div className="h-8 w-px bg-white/20" />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {structureNodes.map((node, index) => (
                      <div
                        key={`${node.type}-${index}`}
                        className="rounded-lg border border-white/10 bg-[#080d18] p-3"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-400">
                            {node.type}
                          </span>
                          <span className="text-xs text-gray-600">
                            #{index + 1}
                          </span>
                        </div>

                        <p className="break-all font-mono text-xs text-gray-300">
                          {node.name}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-center text-xs text-gray-500">
                    {structureNodes.length} structure element(s) detected.
                  </p>
                </div>
              )}
            </section>

            {/* Final Verdict */}
            {result.verdict && (
              <section className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-6">
                <div className="mb-3 flex items-center gap-3">
                  <Target
                    size={22}
                    className="text-purple-400"
                  />
                  <h3 className="text-lg font-semibold">
                    Final Verdict
                  </h3>
                </div>

                <p className="text-sm leading-7 text-gray-300">
                  {result.verdict}
                </p>
              </section>
            )}

            {/* AI Report */}
            <section className="rounded-2xl border border-white/10 bg-[#101522] p-5 sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-lg bg-purple-500/15 p-2.5">
                  <Sparkles
                    size={22}
                    className="text-purple-400"
                  />
                </div>

                <div>
                  <h3 className="text-xl font-semibold">
                    Complete AI Review Report
                  </h3>
                  <p className="text-sm text-gray-400">
                    Full review returned by the backend.
                  </p>
                </div>
              </div>

              <div className="max-h-[650px] overflow-y-auto rounded-xl border border-white/10 bg-[#080d18] p-5">
                <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-gray-300">
                  {result.review}
                </pre>
              </div>
            </section>

            {/* Original Code */}
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101522]">
              <button
                onClick={() => setShowCode(!showCode)}
                className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <Code2
                    size={21}
                    className="text-blue-400"
                  />
                  <div>
                    <h3 className="font-semibold">
                      Original Source Code
                    </h3>
                    <p className="text-xs text-gray-400">
                      {filename}
                    </p>
                  </div>
                </div>

                {showCode ? (
                  <ChevronUp size={20} className="text-gray-400" />
                ) : (
                  <ChevronDown size={20} className="text-gray-400" />
                )}
              </button>

              {showCode && (
                <div className="border-t border-white/10 bg-[#080d18] p-5">
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-sm leading-6 text-green-300">
                    {code}
                  </pre>
                </div>
              )}
            </section>

            {/* Footer Actions */}
            <div className="flex flex-wrap justify-between gap-3">
              <button
                onClick={handleClear}
                className="rounded-lg border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5"
              >
                Review Another File
              </button>

              <Link
                to="/ai-code-review-history"
                className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-5 py-3 text-sm font-semibold transition hover:bg-purple-500"
              >
                View Review History
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
