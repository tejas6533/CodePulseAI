
import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { analyzeProject } from "../api/analyzer";
import type { ProjectAnalysis as ProjectAnalysisData } from "../api/analyzer";
import { getApiErrorMessage } from "../api/errors";

function ProjectAnalysis() {
  const { id } = useParams<{ id: string }>();

  const [analysis, setAnalysis] = useState<ProjectAnalysisData | null>(null);
  const [repositoryName, setRepositoryName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAnalysis() {
      if (!id || !/^\d+$/.test(id)) {
        setError("Invalid repository ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result = await analyzeProject(Number(id));

        if (active) {
          setAnalysis(result.analysis);
          setRepositoryName(result.repository_name);
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, "Unable to analyze this repository.")
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAnalysis();

    return () => {
      active = false;
    };
  }, [id]);

  const filteredFiles = useMemo(() => {
    if (!analysis) return [];

    return analysis.files.filter((file) =>
      file.toLowerCase().includes(search.toLowerCase())
    );
  }, [analysis, search]);

  const totalLanguageFiles = analysis
    ? Object.values(analysis.languages).reduce(
        (total, count) => total + count,
        0
      )
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          <p className="text-slate-300">Analyzing your project...</p>
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 text-white">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-slate-900 p-8">
          <h2 className="mb-3 text-xl font-bold text-red-400">
            Analysis Failed
          </h2>
          <p className="mb-6 text-slate-300">
            {error || "No analysis data available."}
          </p>
          <Link
            to="/repositories"
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
          >
            Back to Repositories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/repositories"
              className="mb-3 inline-block text-sm text-blue-400 hover:text-blue-300"
            >
              ← Back to Repositories
            </Link>

            <h1 className="text-3xl font-bold tracking-tight">
              Project Analysis
            </h1>

            <p className="mt-2 text-slate-400">
              Analysis report for {repositoryName}
            </p>
          </div>

          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400">
            Analysis Completed
          </span>
        </div>

        {/* Overview Cards */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Total Files</p>
            <h2 className="mt-3 text-4xl font-bold">
              {analysis.total_files}
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              Files detected in repository
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Languages Detected</p>
            <h2 className="mt-3 text-4xl font-bold">
              {Object.keys(analysis.languages).length}
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              Programming and markup categories
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Frameworks Detected</p>
            <h2 className="mt-3 text-4xl font-bold">
              {analysis.frameworks.length}
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              Technologies identified
            </p>
          </div>
        </div>

        {/* Languages and Frameworks */}
        <div className="mb-8 grid gap-6 lg:grid-cols-2">

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-6 text-lg font-bold">
              Language Distribution
            </h2>

            <div className="space-y-5">
              {Object.entries(analysis.languages).map(
                ([language, count]) => {
                  const percentage =
                    totalLanguageFiles > 0
                      ? (count / totalLanguageFiles) * 100
                      : 0;

                  return (
                    <div key={language}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-300">{language}</span>
                        <span className="text-slate-400">
                          {count} files ({percentage.toFixed(1)}%)
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-6 text-lg font-bold">
              Detected Frameworks
            </h2>

            {analysis.frameworks.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {analysis.frameworks.map((framework) => (
                  <div
                    key={framework}
                    className="rounded-xl border border-slate-700 bg-slate-800/70 p-5"
                  >
                    <div className="mb-3 text-2xl">⚙️</div>
                    <p className="font-semibold">{framework}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Detected technology
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400">
                No frameworks detected.
              </p>
            )}
          </section>
        </div>

        {/* File Explorer */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">Project File Explorer</h2>
              <p className="mt-1 text-sm text-slate-400">
                {filteredFiles.length} of {analysis.files.length} files
              </p>
            </div>

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search project files..."
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 sm:w-72"
            />
          </div>

          <div className="max-h-[500px] overflow-y-auto">
            {filteredFiles.length > 0 ? (
              <div className="divide-y divide-slate-800">
                {filteredFiles.map((file) => (
                  <div
                    key={file}
                    className="flex items-center gap-3 py-3 text-sm"
                  >
                    <span>📄</span>
                    <span className="break-all text-slate-300">
                      {file}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-slate-500">
                No matching files found.
              </p>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}

export default ProjectAnalysis;
