
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  Code2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  User,
} from "lucide-react";

import {
  askRepositoryQuestion,
  getChatHistory,
  type ChatMessage,
} from "../api/chat";

import {
  getRepositories,
  type Repository,
} from "../api/repositories";

import { getApiErrorMessage } from "../api/errors";

function AIChat() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const repositoryId = Number(id);
  const validRepositoryId =
    id !== undefined &&
    Number.isInteger(repositoryId) &&
    repositoryId > 0;

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepository, setSelectedRepository] =
    useState<Repository | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");

  const [loadingRepositories, setLoadingRepositories] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Load repositories
  useEffect(() => {
    let active = true;

    async function loadRepositories() {
      try {
        if (!validRepositoryId) {
          setError("Invalid repository ID.");
          return;
        }

        const data = await getRepositories();

        if (!active) return;

        setRepositories(data);

        const repository = data.find(
          (item) => item.id === repositoryId
        );

        if (repository) {
          setSelectedRepository(repository);
        } else {
          setSelectedRepository(null);
          setError("Repository not found. Please select a valid repository.");
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(
              err,
              "Unable to load repositories. Please try again."
            )
          );
        }
      } finally {
        if (active) {
          setLoadingRepositories(false);
        }
      }
    }

    loadRepositories();

    return () => {
      active = false;
    };
  }, [repositoryId, validRepositoryId]);

  // Load chat history
  useEffect(() => {
    const repository = selectedRepository;

    if (!repository) return;

    let active = true;

    async function loadHistory() {
      setLoadingHistory(true);
      setError("");
      setMessages([]);

      try {
       if (!repository) {
  return;
}

const response = await getChatHistory(repository.id);

        if (active) {
          setMessages(response.history);
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(
              err,
              "Unable to load chat history. Please try again."
            )
          );
        }
      } finally {
        if (active) {
          setLoadingHistory(false);
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [selectedRepository]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  // Send question
  async function handleSend(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    const repository = selectedRepository;

    if (!trimmedQuestion || !repository || sending) {
      return;
    }

    setQuestion("");
    setError("");

    const temporaryMessage: ChatMessage = {
      id: Date.now(),
      role: "USER",
      message: trimmedQuestion,
      created_at: new Date().toISOString(),
    };

    setMessages((previous) => [
      ...previous,
      temporaryMessage,
    ]);

    setSending(true);

    try {
      const response = await askRepositoryQuestion(
        repository.id,
        trimmedQuestion
      );

      const aiMessage: ChatMessage = {
        id: Date.now() + 1,
        role: "AI",
        message: response.answer,
        created_at: new Date().toISOString(),
      };

      setMessages((previous) => [
        ...previous,
        aiMessage,
      ]);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to get an AI response. Please try again."
        )
      );

      setQuestion(trimmedQuestion);
    } finally {
      setSending(false);
    }
  }

  // Change repository
  function handleRepositoryChange(repositoryId: string) {
    if (!repositoryId) return;

    navigate(`/chat/${repositoryId}`);
  }

  // Loading screen
  if (loadingRepositories) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <Loader2 className="mr-3 h-5 w-5 animate-spin" />
        Loading repositories...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#080d19] text-slate-100">

      {/* Header */}
      <header className="flex items-center justify-between border-b border-white/10 bg-slate-950/80 px-5 py-4">
        <div className="flex items-center gap-3">

          <button
            onClick={() => navigate("/repositories")}
            className="rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/10"
            title="Back to repositories"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
            <Bot size={23} />
          </div>

          <div>
            <h1 className="text-lg font-bold">
              CodePulse AI Chat
            </h1>

            <p className="text-xs text-slate-400">
              Ask questions about your codebase
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          AI Assistant
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">

        {/* Repository Selector */}
        <section className="mb-5 rounded-2xl border border-white/10 bg-slate-900/60 p-4">

          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
            <Code2 size={16} className="text-violet-400" />
            Select Repository
          </label>

          <select
            value={selectedRepository?.id ?? ""}
            onChange={(event) =>
              handleRepositoryChange(event.target.value)
            }
            className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
          >
            <option value="" disabled>
              Choose a repository
            </option>

            {repositories.map((repository) => (
              <option
                key={repository.id}
                value={repository.id}
              >
                {repository.name}
              </option>
            ))}
          </select>

          {selectedRepository && (
            <p className="mt-2 text-xs text-slate-500">
              Chatting with: {selectedRepository.name}
            </p>
          )}
        </section>

        {/* Chat Window */}
        <section className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40">

          {/* Chat Header */}
          <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <Sparkles size={19} />
            </div>

            <div>
              <h2 className="text-sm font-semibold">
                Repository Assistant
              </h2>

              <p className="text-xs text-slate-500">
                Understand, explore and debug your project
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">

            {loadingHistory ? (
              <div className="flex items-center justify-center py-16 text-sm text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading chat history...
              </div>
            ) : messages.length === 0 ? (

              <div className="flex flex-col items-center justify-center py-16 text-center">

                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400">
                  <MessageSquare size={30} />
                </div>

                <h3 className="text-lg font-semibold">
                  Start a conversation
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
                  Ask CodePulse AI to explain your repository,
                  understand Python files, or help you investigate code.
                </p>

                <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">

                  {[
                    "Explain the project architecture",
                    "Explain the Django models",
                    "How does authentication work?",
                    "Find possible code improvements",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setQuestion(suggestion)}
                      className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-left text-xs text-slate-300 transition hover:border-violet-400/40 hover:bg-violet-500/10"
                    >
                      {suggestion}
                    </button>
                  ))}

                </div>
              </div>

            ) : (

              messages.map((message) => {
                const isUser = message.role === "USER";

                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >

                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isUser
                          ? "bg-blue-500/15 text-blue-400"
                          : "bg-violet-500/15 text-violet-400"
                      }`}
                    >
                      {isUser ? (
                        <User size={18} />
                      ) : (
                        <Bot size={19} />
                      )}
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                        isUser
                          ? "rounded-tr-sm bg-blue-600 text-white"
                          : "rounded-tl-sm border border-white/10 bg-slate-800 text-slate-200"
                      }`}
                    >

                      <p className="whitespace-pre-wrap break-words text-sm leading-7">
                        {message.message}
                      </p>

                      <p
                        className={`mt-2 text-[10px] ${
                          isUser
                            ? "text-blue-100/60"
                            : "text-slate-500"
                        }`}
                      >
                        {new Date(
                          message.created_at
                        ).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>

                    </div>
                  </div>
                );
              })
            )}

            {/* AI Thinking */}
            {sending && (
              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                  <Bot size={19} />
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-800 px-4 py-3 text-sm text-slate-400">
                  <Loader2 size={15} className="animate-spin" />
                  CodePulse AI is thinking...
                </div>

              </div>
            )}

            <div ref={bottomRef} />

          </div>

          {/* Error */}
          {error && (
            <div className="mx-4 mb-3 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Message Input */}
          <form
            onSubmit={handleSend}
            className="border-t border-white/10 bg-slate-950/50 p-4"
          >

            <div className="flex items-end gap-3 rounded-2xl border border-white/10 bg-slate-900 p-2 focus-within:border-violet-500/60">

              <textarea
                value={question}
                onChange={(event) =>
                  setQuestion(event.target.value)
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey
                  ) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Ask something about your code..."
                rows={2}
                maxLength={2000}
                disabled={
                  !selectedRepository ||
                  sending ||
                  loadingHistory
                }
                className="max-h-32 min-h-[48px] flex-1 resize-y bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={
                  !question.trim() ||
                  !selectedRepository ||
                  sending ||
                  loadingHistory
                }
                className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                title="Send message"
              >
                {sending ? (
                  <Loader2 size={19} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>

            </div>

            <p className="mt-2 text-center text-[11px] text-slate-500">
              Enter to send · Shift + Enter for a new line · Maximum 2000 characters
            </p>

          </form>
        </section>
      </main>
    </div>
  );
}

export default AIChat;
