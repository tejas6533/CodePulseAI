
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Position,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";

import type {
  Node,
  Edge,
  NodeMouseHandler,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import {
  ArrowLeft,
  Boxes,
  BrainCircuit,
  CheckCircle2,
  FileCode2,
  FolderTree,
  GitBranch,
  Layers3,
  LoaderCircle,
  RefreshCw,
  Search,
  Server,
  X,
  Zap,
  ChevronDown,
} from "lucide-react";

import {
  getProjectArchitecture,
  type ArchitectureData,
  type ArchitectureNode,
} from "../api/architecture";

import {
  getRepositories,
  type Repository,
} from "../api/repositories";

interface ArchitectureNodeData extends Record<string, unknown> {
  label: string;
  layer: string;
  path: string;
}

type ArchitectureGroup = "frontend" | "backend" | "shared";

const getLayerColor = (layer: string): string => {
  if (layer.startsWith("frontend")) return "#a78bfa";
  if (layer.startsWith("backend")) return "#22d3ee";
  if (layer === "configuration") return "#fbbf24";
  return "#94a3b8";
};

const getLayerLabel = (layer: string): string => {
  const labels: Record<string, string> = {
    "frontend-page": "Frontend Pages",
    "frontend-component": "Frontend Components",
    "frontend-api": "Frontend API",
    frontend: "Frontend",
    "backend-entry": "Backend Entry",
    "backend-url": "Backend URLs",
    "backend-view": "Backend Views",
    "backend-model": "Backend Models",
    "backend-serializer": "Backend Serializers",
    backend: "Backend",
    configuration: "Configuration",
    source: "Source Files",
  };

  return labels[layer] || layer;
};

const getArchitectureGroup = (layer: string): ArchitectureGroup => {
  if (layer.startsWith("frontend")) return "frontend";
  if (layer.startsWith("backend")) return "backend";
  return "shared";
};

const getStatusLabel = (status: Repository["status"]): string => {
  const labels: Record<Repository["status"], string> = {
    PENDING: "Pending",
    ANALYZING: "Analyzing",
    COMPLETED: "Completed",
    FAILED: "Failed",
  };

  return labels[status];
};

const ArchitectureVisualizer = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repositoriesLoading, setRepositoriesLoading] = useState(true);
  const [repositoriesError, setRepositoriesError] = useState("");

  const [architecture, setArchitecture] =
    useState<ArchitectureData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedFile, setSelectedFile] =
    useState<ArchitectureNode | null>(null);

  const [nodes, setNodes, onNodesChange] =
    useNodesState<Node<ArchitectureNodeData>>([]);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState<Edge>([]);

  const currentRepositoryId = Number(id);

  const selectedRepository = repositories.find(
    (repository) => repository.id === currentRepositoryId
  );

  // Load all repositories belonging to the logged-in user.
  const loadRepositories = async () => {
    try {
      setRepositoriesLoading(true);
      setRepositoriesError("");

      const data = await getRepositories();
      setRepositories(data);
    } catch (err) {
      console.error("Repository loading error:", err);
      setRepositoriesError("Unable to load your repositories.");
    } finally {
      setRepositoriesLoading(false);
    }
  };

  // Load architecture for the selected repository.
  const loadArchitecture = async () => {
    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
      setError("Invalid repository ID.");
      setArchitecture(null);
      setNodes([]);
      setEdges([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setArchitecture(null);
      setSelectedFile(null);
      setNodes([]);
      setEdges([]);

      const response = await getProjectArchitecture(Number(id));
      const data = response.architecture;

      setArchitecture(data);

      const groupIndexes: Record<ArchitectureGroup, number> = {
        frontend: 0,
        backend: 0,
        shared: 0,
      };

      const groupedNodes: Node<ArchitectureNodeData>[] =
        data.nodes.map((item) => {
          const group = getArchitectureGroup(item.layer);
          const index = groupIndexes[group];

          groupIndexes[group] += 1;

          const groupPosition = {
            frontend: 0,
            backend: 1,
            shared: 2,
          }[group];

          const column = index % 3;
          const row = Math.floor(index / 3);
          const color = getLayerColor(item.layer);

          return {
            id: item.id,
            position: {
              x: groupPosition * 1050 + column * 320,
              y: row * 155,
            },
            sourcePosition: Position.Right,
            targetPosition: Position.Left,
            data: {
              label: item.label,
              layer: item.layer,
              path: item.path,
            },
            style: {
              width: 280,
              minHeight: 100,
              padding: "16px",
              borderRadius: "14px",
              border: `1px solid ${color}`,
              background: "#111c30",
              color: "#f8fafc",
              fontSize: "13px",
              boxShadow: `0 8px 25px ${color}18`,
            },
          };
        });

      const graphEdges: Edge[] = data.edges.map((item) => ({
        id: item.id,
        source: item.source,
        target: item.target,
        type: "smoothstep",
        animated: true,
        label: item.label,
        style: {
          stroke: "#64748b",
          strokeWidth: 2,
        },
        labelStyle: {
          fill: "#cbd5e1",
          fontSize: 11,
        },
        labelBgStyle: {
          fill: "#0c1322",
          fillOpacity: 0.9,
        },
      }));

      setNodes(groupedNodes);
      setEdges(graphEdges);
    } catch (err) {
      console.error("Architecture loading error:", err);

      setError(
        "Unable to load project architecture. Check that the repository is extracted and analyzed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch repositories when the page opens.
  useEffect(() => {
    void loadRepositories();
  }, []);

  // Reload architecture whenever the URL repository ID changes.
  useEffect(() => {
    void loadArchitecture();
  }, [id]);

  const handleRepositoryChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const repositoryId = event.target.value;

    if (repositoryId) {
      navigate(`/repositories/${repositoryId}/architecture`);
    }
  };

  const filteredFiles = useMemo(() => {
    if (!architecture) return [];

    return architecture.files.filter((file) =>
      file.path.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [architecture, searchTerm]);

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    const file = architecture?.files.find(
      (item) => item.path === node.id
    );

    if (file) {
      setSelectedFile({
        id: file.path,
        label: file.name,
        path: file.path,
        type: file.language,
        layer: file.layer,
      });
    }
  };

  const selectFile = (file: {
    path: string;
    name: string;
    language: string;
    layer: string;
  }) => {
    setSelectedFile({
      id: file.path,
      label: file.name,
      path: file.path,
      type: file.language,
      layer: file.layer,
    });
  };

  // Repository loading state.
  if (repositoriesLoading && repositories.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] text-white">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto mb-4 animate-spin text-violet-400"
            size={42}
          />
          <p className="text-slate-300">Loading repositories...</p>
        </div>
      </div>
    );
  }

  // Repository loading error.
  if (repositoriesError && repositories.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-slate-900 p-8 text-center">
          <X className="mx-auto mb-4 text-red-400" size={40} />

          <h2 className="text-xl font-semibold text-white">
            Repositories unavailable
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            {repositoriesError}
          </p>

          <button
            onClick={() => void loadRepositories()}
            className="mt-6 rounded-lg bg-violet-600 px-5 py-2.5 text-white hover:bg-violet-500"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // No repositories available.
  if (repositories.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0c1322] p-8 text-center">
          <FolderTree
            className="mx-auto mb-4 text-violet-400"
            size={42}
          />

          <h2 className="text-xl font-semibold text-white">
            No repositories found
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            Add a repository before viewing its architecture.
          </p>

          <Link
            to="/repositories"
            className="mt-6 inline-block rounded-lg bg-violet-600 px-5 py-2.5 text-white hover:bg-violet-500"
          >
            Go to repositories
          </Link>
        </div>
      </div>
    );
  }

  // Repository ID does not belong to the current user's repository list.
  if (!selectedRepository) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0c1322] p-8 text-center">
          <X className="mx-auto mb-4 text-amber-400" size={40} />

          <h2 className="text-xl font-semibold text-white">
            Repository not found
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            Select one of your repositories to view its architecture.
          </p>

          <Link
            to="/repositories"
            className="mt-6 inline-block rounded-lg bg-violet-600 px-5 py-2.5 text-white hover:bg-violet-500"
          >
            Back to repositories
          </Link>
        </div>
      </div>
    );
  }

  // Architecture loading state.
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] text-white">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto mb-4 animate-spin text-violet-400"
            size={42}
          />

          <p className="text-slate-300">
            Loading {selectedRepository.name} architecture...
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Discovering files and dependencies
          </p>
        </div>
      </div>
    );
  }

  // Architecture unavailable state.
  if (error || !architecture) {
    let statusMessage = error || "Architecture data was not found.";

    if (selectedRepository.status === "PENDING") {
      statusMessage =
        "This repository is pending analysis. Extract and analyze it first.";
    } else if (selectedRepository.status === "ANALYZING") {
      statusMessage =
        "This repository is currently being analyzed. Please try again shortly.";
    } else if (selectedRepository.status === "FAILED") {
      statusMessage =
        "Repository analysis failed. Check the repository extraction and analysis logs.";
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-slate-900 p-8 text-center">
          <X className="mx-auto mb-4 text-red-400" size={40} />

          <h2 className="text-xl font-semibold text-white">
            Architecture unavailable
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            {statusMessage}
          </p>

          <p className="mt-3 text-xs text-slate-500">
            Repository: {selectedRepository.name}
          </p>

          <button
            onClick={() => void loadArchitecture()}
            className="mt-6 rounded-lg bg-violet-600 px-5 py-2.5 text-white hover:bg-violet-500"
          >
            Try Again
          </button>

          <div>
            <Link
              to="/repositories"
              className="mt-4 inline-block text-sm text-slate-400 hover:text-white"
            >
              Back to repositories
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080d18] text-white">

      {/* Header */}

      <header className="border-b border-slate-800 bg-[#0c1322] px-5 py-4 md:px-8">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <Link
              to="/repositories"
              className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="rounded-xl bg-violet-500/15 p-2.5 text-violet-400">
              <BrainCircuit size={24} />
            </div>

            <div>
              <h1 className="text-lg font-bold md:text-xl">
                Project Architecture
              </h1>

              <p className="text-xs text-slate-400">
                Visual Code Intelligence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <span className="hidden items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-400 sm:inline-flex">
              <CheckCircle2 size={14} className="mr-1.5" />
              Analysis completed
            </span>

            <button
              onClick={() => void loadArchitecture()}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1800px] space-y-6 p-5 md:p-8">

        {/* Repository Selector */}

        <section className="rounded-2xl border border-slate-800 bg-[#0c1322] p-5">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-violet-400">
                <FolderTree size={18} />
                Select Repository
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Switch between your analyzed projects.
              </p>
            </div>

            <div className="relative w-full sm:max-w-md">

              <select
                value={String(selectedRepository.id)}
                onChange={handleRepositoryChange}
                className="w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 pr-11 text-sm text-white outline-none transition focus:border-violet-500"
              >
                {repositories.map((repository) => (
                  <option
                    key={repository.id}
                    value={String(repository.id)}
                  >
                    {repository.name} — {getStatusLabel(repository.status)}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={18}
                className="pointer-events-none absolute right-4 top-3.5 text-slate-400"
              />

            </div>

          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">

            <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-400">
              Repository ID: #{selectedRepository.id}
            </span>

            <span
              className={`rounded-lg border px-3 py-2 ${
                selectedRepository.status === "COMPLETED"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                  : selectedRepository.status === "FAILED"
                    ? "border-red-500/20 bg-red-500/10 text-red-400"
                    : "border-amber-500/20 bg-amber-500/10 text-amber-400"
              }`}
            >
              Status: {getStatusLabel(selectedRepository.status)}
            </span>

          </div>

        </section>

        {/* Project Overview */}

        <section>
          <div className="flex items-center gap-2 text-sm text-violet-400">
            <FolderTree size={16} />
            Architecture overview
          </div>

          <h2 className="mt-2 text-2xl font-bold md:text-3xl">
            {architecture.project_name}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Explore the detected project files and their local import dependencies.
          </p>
        </section>

        {/* Statistics */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Total Files"
            value={architecture.total_files}
            icon={<FileCode2 size={20} />}
            color="violet"
          />

          <StatCard
            title="Connections"
            value={architecture.total_connections}
            icon={<GitBranch size={20} />}
            color="cyan"
          />

          <StatCard
            title="Architecture Layers"
            value={Object.keys(architecture.layers).length}
            icon={<Layers3 size={20} />}
            color="emerald"
          />

          <StatCard
            title="Languages"
            value={Object.keys(architecture.languages).length}
            icon={<Zap size={20} />}
            color="amber"
          />

        </section>

        {/* Architecture Map */}

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0c1322]">

          <div className="border-b border-slate-800 px-5 py-5">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>
                <h3 className="flex items-center gap-2 font-semibold">
                  <GitBranch size={19} className="text-violet-400" />
                  Interactive Architecture Map
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select a node to inspect its file information. Drag nodes and use the controls to explore.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                <Legend color="#a78bfa" label="Frontend" />
                <Legend color="#22d3ee" label="Backend" />
                <Legend color="#fbbf24" label="Configuration" />
                <Legend color="#94a3b8" label="Other" />
              </div>

            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">

              <GroupCard
                title="Frontend"
                description="Pages, components and API services"
                color="#a78bfa"
                icon={<Boxes size={19} />}
              />

              <GroupCard
                title="Backend"
                description="Entry points, URLs, views and models"
                color="#22d3ee"
                icon={<Server size={19} />}
              />

              <GroupCard
                title="Shared & Configuration"
                description="Configuration and other source files"
                color="#fbbf24"
                icon={<Layers3 size={19} />}
              />

            </div>
          </div>

          {nodes.length > 0 ? (
            <div className="h-[800px] w-full bg-[#080d18]">

              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={handleNodeClick}
                fitView
                fitViewOptions={{
                  padding: 0.2,
                  minZoom: 0.15,
                  maxZoom: 0.85,
                }}
                minZoom={0.1}
                maxZoom={2}
                defaultEdgeOptions={{
                  type: "smoothstep",
                }}
                proOptions={{
                  hideAttribution: true,
                }}
              >
                <Background
                  color="#334155"
                  gap={25}
                  size={1}
                />

                <Controls
                  showZoom
                  showFitView
                  showInteractive
                />

                <MiniMap
                  nodeColor={(node) =>
                    getLayerColor(
                      String(node.data.layer || "source")
                    )
                  }
                  maskColor="rgba(8, 13, 24, 0.8)"
                  className="!border !border-slate-700 !bg-slate-900"
                />
              </ReactFlow>

            </div>
          ) : (
            <div className="flex h-80 items-center justify-center text-center">
              <div>
                <Boxes
                  className="mx-auto mb-3 text-slate-500"
                  size={38}
                />

                <p className="font-medium text-slate-300">
                  No architecture files detected
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Check the extracted repository files.
                </p>
              </div>
            </div>
          )}

          <div className="border-t border-slate-800 px-5 py-3">
            <p className="text-xs text-slate-500">
              Tip: Use your mouse wheel to zoom, drag the canvas to move around, and click nodes to view details.
            </p>
          </div>

        </section>

        {/* File Explorer and Details */}

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

          {/* File Explorer */}

          <div className="rounded-2xl border border-slate-800 bg-[#0c1322] p-5">

            <div className="flex items-center gap-2">
              <FolderTree size={19} className="text-violet-400" />

              <h3 className="font-semibold">
                Project Files
              </h3>
            </div>

            <div className="relative mt-5">
              <Search
                size={17}
                className="absolute left-3 top-3 text-slate-500"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search project files..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
              />
            </div>

            <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto">

              {filteredFiles.length > 0 ? (
                filteredFiles.map((file) => (
                  <button
                    key={file.path}
                    onClick={() => selectFile(file)}
                    className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                      selectedFile?.path === file.path
                        ? "border-violet-500/50 bg-violet-500/10"
                        : "border-slate-800 bg-slate-950/50 hover:border-slate-600"
                    }`}
                  >
                    <FileCode2
                      size={18}
                      className="shrink-0 text-violet-400"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">
                        {file.name}
                      </p>

                      <p className="truncate text-xs text-slate-500">
                        {file.path}
                      </p>
                    </div>

                    <span className="shrink-0 text-[10px] text-slate-500">
                      {file.language}
                    </span>
                  </button>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-slate-500">
                  No matching files found.
                </p>
              )}

            </div>

            <p className="mt-3 text-xs text-slate-500">
              Showing {filteredFiles.length} of {architecture.files.length} files
            </p>

          </div>

          {/* File Details */}

          <div className="rounded-2xl border border-slate-800 bg-[#0c1322] p-5">

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server size={19} className="text-cyan-400" />

                <h3 className="font-semibold">
                  Architecture Details
                </h3>
              </div>

              {selectedFile && (
                <button
                  onClick={() => setSelectedFile(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white"
                  aria-label="Clear selected file"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            {selectedFile ? (
              <div className="mt-6 space-y-4">

                <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">
                    SELECTED FILE
                  </p>

                  <h4 className="mt-2 break-all text-lg font-semibold text-white">
                    {selectedFile.label}
                  </h4>

                  <p className="mt-2 break-all text-xs text-slate-400">
                    {selectedFile.path}
                  </p>
                </div>

                <DetailRow
                  label="Language"
                  value={selectedFile.type}
                />

                <DetailRow
                  label="Architecture Layer"
                  value={getLayerLabel(selectedFile.layer)}
                />

                <DetailRow
                  label="File Path"
                  value={selectedFile.path}
                />

                <p className="text-xs leading-5 text-slate-500">
                  This file was detected by the static project architecture analyzer.
                </p>

              </div>
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                <Boxes
                  size={40}
                  className="mb-4 text-slate-600"
                />

                <h4 className="font-medium text-slate-300">
                  Select an architecture node
                </h4>

                <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                  Click a graph node or a file in the project explorer to see its details.
                </p>
              </div>
            )}

          </div>

        </section>

        {/* Architecture Layer Distribution */}

        <section className="rounded-2xl border border-slate-800 bg-[#0c1322] p-5">

          <h3 className="mb-5 font-semibold">
            Architecture Layer Distribution
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

            {Object.entries(architecture.layers).map(
              ([layer, count]) => (
                <div
                  key={layer}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-300">
                      {getLayerLabel(layer)}
                    </span>

                    <span
                      className="text-lg font-bold"
                      style={{
                        color: getLayerColor(layer),
                      }}
                    >
                      {count}
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${
                          architecture.total_files > 0
                            ? (count / architecture.total_files) * 100
                            : 0
                        }%`,
                        backgroundColor: getLayerColor(layer),
                      }}
                    />
                  </div>
                </div>
              )
            )}

          </div>
        </section>

        {/* Important Files */}

        <section className="rounded-2xl border border-slate-800 bg-[#0c1322] p-5">

          <h3 className="mb-4 font-semibold">
            Important Project Files
          </h3>

          <div className="flex flex-wrap gap-2">
            {architecture.important_files.length > 0 ? (
              architecture.important_files.map((file) => (
                <span
                  key={file}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-300"
                >
                  {file}
                </span>
              ))
            ) : (
              <p className="text-sm text-slate-500">
                No important files detected.
              </p>
            )}
          </div>

        </section>

        {/* Limitations */}

        {architecture.limitations.length > 0 && (
          <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <h3 className="text-sm font-semibold text-amber-400">
              Analysis limitations
            </h3>

            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-400">
              {architecture.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

      </main>
    </div>
  );
};

// Statistics Card

interface StatCardProps {
  title: string;
  value: number;
  icon: ReactNode;
  color: "violet" | "cyan" | "emerald" | "amber";
}

const StatCard = ({
  title,
  value,
  icon,
  color,
}: StatCardProps) => {
  const colorClasses = {
    violet: "text-violet-400 bg-violet-500/10",
    cyan: "text-cyan-400 bg-cyan-500/10",
    emerald: "text-emerald-400 bg-emerald-500/10",
    amber: "text-amber-400 bg-amber-500/10",
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0c1322] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-lg p-2 ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-white">
        {value}
      </p>
    </div>
  );
};

// Architecture Group Card

const GroupCard = ({
  title,
  description,
  color,
  icon,
}: {
  title: string;
  description: string;
  color: string;
  icon: ReactNode;
}) => (
  <div
    className="rounded-xl border bg-slate-950/60 p-4"
    style={{
      borderColor: `${color}55`,
    }}
  >
    <div
      className="flex items-center gap-2 font-semibold"
      style={{ color }}
    >
      {icon}
      {title}
    </div>

    <p className="mt-2 text-xs text-slate-500">
      {description}
    </p>
  </div>
);

// Legend

const Legend = ({
  color,
  label,
}: {
  color: string;
  label: string;
}) => (
  <div className="flex items-center gap-1.5">
    <span
      className="h-2.5 w-2.5 rounded-full"
      style={{ backgroundColor: color }}
    />
    {label}
  </div>
);

// File Details Row

const DetailRow = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div className="border-b border-slate-800 pb-3">
    <p className="text-xs text-slate-500">
      {label}
    </p>

    <p className="mt-1 break-all text-sm text-slate-200">
      {value}
    </p>
  </div>
);

export default ArchitectureVisualizer;
