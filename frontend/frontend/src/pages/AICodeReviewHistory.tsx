
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  ArrowLeft,
  CalendarDays,
  Code2,
  Eye,
  FileCode2,
  History,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
  BrainCircuit,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios";

interface ReviewHistoryItem {
  id: number;
  filename: string;
  model_name: string;
  created_at: string;
  review_preview: string;
}

interface ReviewHistoryResponse {
  total: number;
  results: ReviewHistoryItem[];
}

interface ReviewDetail {
  id: number;
  filename: string;
  code: string;
  review: string;
  model_name: string;
  created_at: string;
}

function AICodeReviewHistory() {
  const [history, setHistory] = useState<ReviewHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [selectedReview, setSelectedReview] =
    useState<ReviewDetail | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Fetch saved review history
  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ReviewHistoryResponse>(
        "/ai/review-history/"
      );

      setHistory(response.data.results || []);
      setTotal(response.data.total || 0);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.detail ||
            "Unable to load review history. Please try again."
        );
      } else {
        setError("Something went wrong while loading history.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial history loading
  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchHistory();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchHistory]);

  // Open a saved review
  const openReview = async (id: number) => {
    try {
      setDetailLoading(true);
      setSelectedReview(null);
      setError("");

      const response = await api.get<ReviewDetail>(
        `/ai/review-history/${id}/`
      );

      setSelectedReview(response.data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.detail ||
            "Unable to open this review."
        );
      } else {
        setError("Unable to open this review.");
      }
    } finally {
      setDetailLoading(false);
    }
  };

  // Delete a saved review
  const deleteReview = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await api.delete(`/ai/review-history/${id}/`);

      setHistory((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setTotal((previous) => Math.max(0, previous - 1));

      if (selectedReview?.id === id) {
        setSelectedReview(null);
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.detail ||
            "Unable to delete this review."
        );
      } else {
        setError("Unable to delete this review.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  // Search reviews by filename
  const filteredHistory = history.filter((item) =>
    item.filename.toLowerCase().includes(search.toLowerCase())
  );

  // Format date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-[#080b14] text-gray-100">

      {/* Header */}
      <header className="border-b border-white/10 bg-[#0c1020] px-6 py-5 md:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
              <History size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold">
                Review History
              </h1>

              <p className="text-sm text-gray-500">
                Your saved AI code review reports
              </p>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5"
          >
            <ArrowLeft size={17} />
            Dashboard
          </Link>

        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-6 md:p-10">

        {/* Overview */}
        <section className="rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-950/40 to-[#111827] p-6">

          <div className="flex flex-wrap items-center justify-between gap-5">

            <div>
              <p className="text-sm text-gray-400">
                Total saved reviews
              </p>

              <h2 className="mt-2 text-4xl font-bold text-amber-400">
                {total}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Access your previous code analysis reports.
              </p>
            </div>

            <div className="rounded-2xl bg-amber-500/10 p-5 text-amber-400">
              <BrainCircuit size={42} />
            </div>

          </div>
        </section>

        {/* Search and Refresh */}
        <section className="flex flex-col gap-4 sm:flex-row">

          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reviews by filename..."
              className="w-full rounded-xl border border-white/10 bg-[#101522] py-3 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-amber-500/50"
            />

          </div>

          <button
            onClick={() => void fetchHistory()}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#101522] px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <Link
            to="/ai-code-review"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
          >
            <Code2 size={17} />
            New Review
          </Link>

        </section>

        {/* Error */}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <span>{error}</span>

            <button onClick={() => setError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* History Content */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <div className="flex items-center gap-3 text-gray-400">
              <Loader2 className="animate-spin" size={22} />
              Loading review history...
            </div>
          </div>
        ) : filteredHistory.length === 0 ? (

          <div className="rounded-2xl border border-white/10 bg-[#101522] px-6 py-16 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
              <FileCode2 size={30} />
            </div>

            <h3 className="text-xl font-semibold">
              {search ? "No matching reviews" : "No review history yet"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              {search
                ? "Try searching with a different filename."
                : "Your completed AI code reviews will appear here. Start your first review to create your history."}
            </p>

            {!search && (
              <Link
                to="/ai-code-review"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
              >
                <Code2 size={17} />
                Start Code Review
              </Link>
            )}

          </div>

        ) : (

          <section className="space-y-4">

            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                Previous Reviews
              </h3>

              <span className="text-xs text-gray-500">
                Showing {filteredHistory.length} of {total}
              </span>
            </div>

            {filteredHistory.map((item) => (

              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-[#101522] p-5 transition hover:border-amber-500/30"
              >

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">

                  <div className="flex min-w-0 items-start gap-4">

                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                      <FileCode2 size={23} />
                    </div>

                    <div className="min-w-0">

                      <h4 className="break-all font-semibold text-white">
                        {item.filename}
                      </h4>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">

                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {formatDate(item.created_at)}
                        </span>

                        <span className="rounded-md bg-purple-500/10 px-2 py-1 text-purple-400">
                          {item.model_name}
                        </span>

                      </div>

                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-400">
                        {item.review_preview}
                      </p>

                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">

                    <button
                      onClick={() => void openReview(item.id)}
                      className="flex items-center gap-2 rounded-lg bg-blue-600/10 px-4 py-2.5 text-sm font-medium text-blue-400 transition hover:bg-blue-600/20"
                    >
                      <Eye size={16} />
                      View
                    </button>

                    <button
                      onClick={() => void deleteReview(item.id)}
                      disabled={deletingId === item.id}
                      className="rounded-lg bg-red-500/10 p-2.5 text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                      title="Delete review"
                    >
                      {deletingId === item.id ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>

                  </div>

                </div>

              </div>

            ))}

          </section>
        )}

      </main>

      {/* Review Detail Modal */}
      {(selectedReview || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">

          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0c1020]">

            <div className="flex items-center justify-between border-b border-white/10 p-5">

              <div>
                <h2 className="font-bold">
                  Review Details
                </h2>

                {selectedReview && (
                  <p className="mt-1 break-all text-xs text-gray-500">
                    {selectedReview.filename}
                  </p>
                )}
              </div>

              <button
                onClick={() => setSelectedReview(null)}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={21} />
              </button>

            </div>

            <div className="overflow-y-auto p-5">

              {detailLoading ? (
                <div className="flex min-h-64 items-center justify-center gap-3 text-gray-400">
                  <Loader2 size={22} className="animate-spin" />
                  Loading review...
                </div>
              ) : selectedReview && (

                <div className="space-y-6">

                  <div className="flex flex-wrap gap-3 text-xs text-gray-400">

                    <span className="rounded-lg bg-purple-500/10 px-3 py-2 text-purple-400">
                      {selectedReview.model_name}
                    </span>

                    <span className="rounded-lg bg-white/5 px-3 py-2">
                      {formatDate(selectedReview.created_at)}
                    </span>

                  </div>

                  <section>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-emerald-400">
                      <BrainCircuit size={19} />
                      AI Review Report
                    </h3>

                    <pre className="whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-[#101522] p-5 text-sm leading-7 text-gray-300">
                      {selectedReview.review}
                    </pre>
                  </section>

                  <section>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-blue-400">
                      <Code2 size={19} />
                      Original Source Code
                    </h3>

                    <pre className="max-h-96 overflow-auto rounded-xl border border-white/10 bg-[#101522] p-5 text-sm leading-6 text-gray-300">
                      <code>{selectedReview.code}</code>
                    </pre>
                  </section>

                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default AICodeReviewHistory;
