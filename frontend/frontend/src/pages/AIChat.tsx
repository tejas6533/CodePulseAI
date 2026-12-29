
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  Code2,
  Copy,
  Check,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
  FileCode2,
} from "lucide-react";

import {
  askConversationQuestion,
  createConversation,
  deleteConversation,
  getConversationHistory,
  getConversations,
  type ChatConversation,
  type ChatMessage,
} from "../api/chat";

import {
  getRepositories,
  type Repository,
} from "../api/repositories";

import { getApiErrorMessage } from "../api/errors";

// ============================================================
// CODE MESSAGE COMPONENT
// ============================================================

interface MessagePart {
  type: "text" | "code";
  content: string;
  language?: string;
  key: number;
}

function CodeMessageContent({ message }: { message: string }) {
  const [copiedBlock, setCopiedBlock] = useState<number | null>(null);

  const codeBlockPattern =
    /```([a-zA-Z0-9_+#.-]*)[ \t]*\n?([\s\S]*?)```/g;

  const parts: MessagePart[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockPattern.exec(message)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: "text",
        content: message.slice(lastIndex, match.index),
        key: parts.length,
      });
    }

    parts.push({
      type: "code",
      language: match[1] || "text",
      content: match[2].replace(/\n$/, ""),
      key: parts.length,
    });

    lastIndex = codeBlockPattern.lastIndex;
  }

  if (lastIndex < message.length || parts.length === 0) {
    parts.push({
      type: "text",
      content: message.slice(lastIndex),
      key: parts.length,
    });
  }

  async function handleCopy(code: string, key: number) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedBlock(key);

      window.setTimeout(() => {
        setCopiedBlock((current) =>
          current === key ? null : current
        );
      }, 1800);
    } catch {
      setCopiedBlock(null);
    }
  }

  return (
    <div className="space-y-4 text-sm leading-7">
      {parts.map((part) => {
        if (part.type === "text") {
          if (!part.content) return null;

          return (
            <p
              key={part.key}
              className="whitespace-pre-wrap break-words"
            >
              {part.content}
            </p>
          );
        }

        const lines = part.content.split("\n");

        return (
          <div
            key={part.key}
            className="overflow-hidden rounded-xl border border-white/10 bg-[#080d19]"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/80 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <FileCode2
                  size={15}
                  className="shrink-0 text-violet-400"
                />

                <span className="truncate text-xs font-semibold uppercase tracking-wide text-violet-300">
                  {part.language || "text"}
                </span>

                <span className="text-[10px] text-slate-500">
                  {lines.length} lines
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleCopy(part.content, part.key)}
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
                title="Copy complete code"
              >
                {copiedBlock === part.key ? (
                  <>
                    <Check size={14} className="text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    Copy code
                  </>
                )}
              </button>
            </div>

            <div className="max-h-[650px] overflow-auto">
              <table className="w-full border-collapse text-left">
                <tbody>
                  {lines.map((line, index) => (
                    <tr
                      key={index}
                      className="transition hover:bg-white/[0.03]"
                    >
                      <td className="w-12 select-none border-r border-white/5 px-3 py-0.5 text-right align-top text-[11px] leading-6 text-slate-600">
                        {index + 1}
                      </td>

                      <td className="px-4 py-0.5 align-top">
                        <pre className="whitespace-pre text-xs leading-6 text-slate-200 sm:text-sm">
                          <code>{line || " "}</code>
                        </pre>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================
// MAIN AI CHAT COMPONENT
// ============================================================

function AIChat() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const repositoryId = Number(id);

  const validRepositoryId =
    id !== undefined &&
    Number.isInteger(repositoryId) &&
    repositoryId > 0;

  const conversationParam = searchParams.get("conversation");

  const activeConversationId =
    conversationParam && /^\d+$/.test(conversationParam)
      ? Number(conversationParam)
      : null;

  // ============================================================
  // STATE
  // ============================================================

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepository, setSelectedRepository] =
    useState<Repository | null>(null);

  const [conversations, setConversations] =
    useState<ChatConversation[]>([]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");

  const [loadingRepositories, setLoadingRepositories] = useState(true);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);

  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // ============================================================
  // LOAD REPOSITORIES
  // ============================================================

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setLoadingRepositories(true);
      setError("");

      try {
        const repositoryData = await getRepositories();

        if (!active) return;

        setRepositories(repositoryData);

        if (!validRepositoryId) {
          setSelectedRepository(null);
          setConversations([]);
          setMessages([]);
          return;
        }

        const repository = repositoryData.find(
          (item) => item.id === repositoryId
        );

        if (!repository) {
          setSelectedRepository(null);
          setConversations([]);
          setError("Repository not found.");
          return;
        }

        setSelectedRepository(repository);
        setLoadingConversations(true);

        const conversationData = await getConversations(repository.id);

        if (!active) return;

        setConversations(conversationData.results);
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
          setLoadingConversations(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, [repositoryId, validRepositoryId]);

  // ============================================================
  // LOAD SELECTED CONVERSATION HISTORY
  // ============================================================

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      if (!validRepositoryId || !activeConversationId) {
        setMessages([]);
        setLoadingHistory(false);
        return;
      }

      setLoadingHistory(true);
      setError("");
      setMessages([]);

      try {
        const response = await getConversationHistory(
          activeConversationId
        );

        if (active) {
          if (response.repository_id !== repositoryId) {
            setError("This conversation belongs to another repository.");
            setSearchParams({});
            return;
          }

          setMessages(response.history);
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(
              err,
              "Unable to load conversation history."
            )
          );
        }
      } finally {
        if (active) {
          setLoadingHistory(false);
        }
      }
    }

    void loadHistory();

    return () => {
      active = false;
    };
  }, [
    activeConversationId,
    repositoryId,
    validRepositoryId,
    setSearchParams,
  ]);

  // ============================================================
  // AUTO SCROLL
  // ============================================================

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  // ============================================================
  // REFRESH CONVERSATIONS
  // ============================================================

  async function refreshConversations() {
    if (!selectedRepository) return;

    const response = await getConversations(selectedRepository.id);
    setConversations(response.results);
  }

  // ============================================================
  // CREATE NEW CONVERSATION
  // ============================================================

  async function handleNewChat() {
    if (!selectedRepository || creatingConversation) return;

    setCreatingConversation(true);
    setError("");

    try {
      const response = await createConversation(selectedRepository.id);

      await refreshConversations();

      setQuestion("");
      setMessages([]);

      setSearchParams({
        conversation: String(response.id),
      });

      setSidebarOpen(false);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to create a new conversation."
        )
      );
    } finally {
      setCreatingConversation(false);
    }
  }

  // ============================================================
  // SELECT CONVERSATION
  // ============================================================

  function handleSelectConversation(conversationId: number) {
    setQuestion("");

    setSearchParams({
      conversation: String(conversationId),
    });

    setSidebarOpen(false);
  }

  // ============================================================
  // DELETE CONVERSATION
  // ============================================================

  async function handleDeleteConversation(
    conversationId: number,
    event: React.MouseEvent<HTMLButtonElement>
  ) {
    event.stopPropagation();

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      await deleteConversation(conversationId);

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationId)
      );

      if (activeConversationId === conversationId) {
        setSearchParams({});
        setMessages([]);
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to delete this conversation."
        )
      );
    }
  }

  // ============================================================
  // CHANGE REPOSITORY
  // ============================================================

  function handleRepositoryChange(value: string) {
    const nextRepositoryId = Number(value);

    if (!Number.isInteger(nextRepositoryId) || nextRepositoryId <= 0) {
      return;
    }

    setMessages([]);
    setConversations([]);
    setQuestion("");
    setError("");

    navigate(`/chat/${nextRepositoryId}`);

    setSidebarOpen(true);
  }

  // ============================================================
  // SEND MESSAGE
  // ============================================================

  async function handleSend(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (
      !trimmedQuestion ||
      !activeConversationId ||
      !selectedRepository ||
      sending
    ) {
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
      const response = await askConversationQuestion(
        activeConversationId,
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

      await refreshConversations();
    } catch (err) {
      setMessages((previous) =>
        previous.filter(
          (message) => message.id !== temporaryMessage.id
        )
      );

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

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId
  );

  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (loadingRepositories) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d19] text-slate-300">
        <Loader2 className="mr-3 h-5 w-5 animate-spin" />
        Loading repositories...
      </div>
    );
  }

  // ============================================================
  // MAIN UI
  // ============================================================

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#080d19] text-slate-100">

      {/* HEADER */}

      <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-white/10 bg-slate-950/80 px-4 sm:px-6">
        <div className="flex items-center gap-3">

          <button
            onClick={() => navigate("/dashboard")}
            className="rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/10"
            title="Back to dashboard"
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
              Separate conversations for your repositories
            </p>
          </div>

        </div>

        <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          AI Assistant
        </div>
      </header>

      {/* MAIN LAYOUT */}

      <div className="flex min-h-0 flex-1">

        {/* SIDEBAR */}

        <aside
          className={`${
            sidebarOpen ? "flex" : "hidden"
          } w-full shrink-0 flex-col border-r border-white/10 bg-slate-950/60 md:flex md:w-[290px]`}
        >

          <div className="border-b border-white/10 p-4">
            <button
              onClick={() => void handleNewChat()}
              disabled={!selectedRepository || creatingConversation}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
            >
              {creatingConversation ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Plus size={18} />
              )}

              New Chat
            </button>
          </div>

          {/* SELECT REPOSITORY */}

          <div className="border-b border-white/10 p-4">
            <label className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
              <Code2 size={15} className="text-violet-400" />
              SELECT REPOSITORY
            </label>

            <select
              value={selectedRepository?.id ?? ""}
              onChange={(event) =>
                handleRepositoryChange(event.target.value)
              }
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-3 text-sm text-white outline-none focus:border-violet-500"
            >
              <option value="" disabled>
                {repositories.length === 0
                  ? "No repositories available"
                  : "Choose repository"}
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

            {repositories.length === 0 && (
              <p className="mt-2 text-xs text-amber-400">
                Upload or add a repository before starting a chat.
              </p>
            )}
          </div>

          {/* CONVERSATION TITLE */}

          <div className="flex items-center justify-between px-4 pb-2 pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent conversations
            </h2>

            <MessageSquare size={15} className="text-slate-500" />
          </div>

          {/* CONVERSATION LIST */}

          <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">

            {loadingConversations ? (
              <div className="flex justify-center py-8 text-slate-400">
                <Loader2 size={19} className="animate-spin" />
              </div>
            ) : conversations.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs leading-6 text-slate-500">
                No conversations yet.
                <br />
                Click New Chat to start.
              </p>
            ) : (
              conversations.map((conversation) => {
                const isActive =
                  conversation.id === activeConversationId;

                return (
                  <div
                    key={conversation.id}
                    onClick={() =>
                      handleSelectConversation(conversation.id)
                    }
                    className={`group flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 transition ${
                      isActive
                        ? "border-violet-500/30 bg-violet-500/10"
                        : "border-transparent hover:bg-white/[0.05]"
                    }`}
                  >
                    <MessageSquare
                      size={16}
                      className="shrink-0 text-violet-400"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">
                        {conversation.title}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {conversation.total_messages} messages
                      </p>
                    </div>

                    <button
                      onClick={(event) =>
                        void handleDeleteConversation(
                          conversation.id,
                          event
                        )
                      }
                      className="rounded-lg p-2 text-slate-500 opacity-100 transition hover:bg-red-500/10 hover:text-red-400 md:opacity-0 md:group-hover:opacity-100"
                      title="Delete conversation"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })
            )}

          </div>
        </aside>

        {/* CHAT AREA */}

        <main className="flex min-w-0 flex-1 flex-col">

          {/* CHAT HEADER */}

          <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-6">

            <button
              onClick={() => setSidebarOpen((previous) => !previous)}
              className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/10 md:hidden"
              title="Toggle sidebar"
            >
              {sidebarOpen ? (
                <X size={17} />
              ) : (
                <MessageSquare size={17} />
              )}
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <Sparkles size={19} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">
                {activeConversation?.title || "New Conversation"}
              </h2>

              <p className="text-xs text-slate-500">
                {selectedRepository?.name || "Select a repository to begin"}
              </p>
            </div>

          </div>

          {/* MESSAGES */}

          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">

            {loadingHistory ? (
              <div className="flex items-center justify-center py-16 text-sm text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading conversation...
              </div>
            ) : !selectedRepository ? (
              <div className="flex min-h-full flex-col items-center justify-center py-12 text-center">

                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
                  <Bot size={38} />
                </div>

                <h2 className="text-2xl font-bold">
                  Welcome to AI Code Chat
                </h2>

                <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
                  Select a repository from the sidebar to start
                  asking questions about your source code.
                </p>

                <button
                  onClick={() => navigate("/repositories")}
                  className="mt-7 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  Explore repositories
                </button>

              </div>

            ) : !activeConversationId ? (
              <div className="flex min-h-full flex-col items-center justify-center py-12 text-center">

                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
                  <Bot size={38} />
                </div>

                <h2 className="text-2xl font-bold">
                  Your AI coding assistant
                </h2>

                <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
                  Start a new conversation to explore your codebase.
                  Your previous conversations will remain saved in the sidebar.
                </p>

                <button
                  onClick={() => void handleNewChat()}
                  disabled={!selectedRepository || creatingConversation}
                  className="mt-7 flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                >
                  {creatingConversation ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Plus size={18} />
                  )}

                  Start New Chat
                </button>

              </div>

            ) : messages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center py-12 text-center">

                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400">
                  <MessageSquare size={30} />
                </div>

                <h3 className="text-lg font-semibold">
                  Start a conversation
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
                  Ask CodePulse AI to explain your repository,
                  understand Python files, or help investigate code.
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
                      className={`min-w-0 max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${
                        isUser
                          ? "rounded-tr-sm bg-blue-600 text-white"
                          : "rounded-tl-sm border border-white/10 bg-slate-800 text-slate-200"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words text-sm leading-7">
                          {message.message}
                        </p>
                      ) : (
                        <CodeMessageContent message={message.message} />
                      )}

                      <p
                        className={`mt-2 text-[10px] ${
                          isUser
                            ? "text-blue-100/60"
                            : "text-slate-500"
                        }`}
                      >
                        {new Date(message.created_at).toLocaleTimeString(
                          [],
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </p>
                    </div>
                  </div>
                );
              })
            )}

            {/* AI THINKING */}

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

          {/* ERROR MESSAGE */}

          {error && (
            <div className="mx-4 mb-3 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* CHAT INPUT */}

          <form
            onSubmit={handleSend}
            className="shrink-0 border-t border-white/10 bg-slate-950/50 p-4"
          >

            <div className="mx-auto flex max-w-5xl items-end gap-3 rounded-2xl border border-white/10 bg-slate-900 p-2 focus-within:border-violet-500/60">

              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={
                  activeConversationId
                    ? "Ask something about your code..."
                    : "Create a new chat to start asking questions..."
                }
                rows={2}
                maxLength={2000}
                disabled={
                  !activeConversationId ||
                  sending ||
                  loadingHistory
                }
                className="max-h-32 min-h-[48px] flex-1 resize-y bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={
                  !question.trim() ||
                  !activeConversationId ||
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

        </main>
      </div>
    </div>
  );
}

export default AIChat;
