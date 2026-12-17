
import { useEffect, useState } from "react";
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
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  createRepository,
  deleteRepository,
  extractRepository,
  getRepositories,
} from "../api/repositories";

import type { Repository } from "../api/repositories";
import { getApiErrorMessage } from "../api/errors";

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

  // Load repositories after the component mounts.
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

  // Refresh repositories after an operation.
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

  const resetForm = () => {
    setName("");
    setDescription("");
    setGithubUrl("");
    setZipFile(null);
    setShowForm(false);
  };

  const handleCreate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!githubUrl.trim() && !zipFile) {
      setError("Please provide a GitHub URL or upload a ZIP file.");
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

      setMessage("Repository deleted successfully.");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to delete repository.")
      );
    }
  };

  const handleExtract = async (id: number) => {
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
    }
  };

  const statusColor: Record<Repository["status"], string> = {
    PENDING: "text-yellow-400 bg-yellow-400/10",
    ANALYZING: "text-blue-400 bg-blue-400/10",
    COMPLETED: "text-green-400 bg-green-400/10",
    FAILED: "text-red-400 bg-red-400/10",
  };

  return (
    <div className="min-h-screen bg-[#080b14] px-6 py-8 text-white">
      <div className="mx-auto max-w-7xl">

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

            <h1 className="text-3xl font-bold">Repositories</h1>

            <p className="mt-2 text-gray-400">
              Manage and analyze your code projects.
            </p>
          </div>

          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-500"
          >
            <Plus size={19} />
            Add Repository
          </button>
        </div>

        {/* Success Message */}
        {message && (
          <div className="mb-5 rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            {message}
          </div>
        )}

        {/* Error Message */}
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
                  onChange={(event) => setName(event.target.value)}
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

        {/* Repository Count and Refresh */}
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-gray-400">
            {repositories.length} repositories found
          </p>

          <button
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
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {repositories.map((repository) => (
              <div
                key={repository.id}
                className="rounded-2xl border border-white/10 bg-[#101624] p-6 transition hover:border-blue-500/40"
              >
                <div className="mb-5 flex items-start justify-between">
                  <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                    <FolderGit2 size={24} />
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      statusColor[repository.status]
                    }`}
                  >
                    {repository.status}
                  </span>
                </div>

                <h3 className="truncate text-lg font-bold">
                  {repository.name}
                </h3>

                <p className="mt-2 min-h-10 text-sm text-gray-400">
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

                <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5">
                  <button
                    onClick={() =>
                      void handleExtract(repository.id)
                    }
                    className="flex items-center gap-2 rounded-lg bg-blue-600/10 px-3 py-2 text-sm text-blue-400 hover:bg-blue-600/20"
                  >
                    <FileCode2 size={16} />
                    Extract
                  </button>

                  <button
                    onClick={() =>
                      void handleDelete(repository.id)
                    }
                    className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Repositories;
