
import ast
import re
from pathlib import Path


IGNORED_DIRS = {
    ".git",
    "node_modules",
    "venv",
    ".venv",
    "__pycache__",
    "dist",
    "build",
    ".next",
    "media",
    "migrations",
}

SUPPORTED_EXTENSIONS = {
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
}

MAX_FILES = 250
MAX_FILE_SIZE = 200 * 1024


def get_file_type(path):
    extension = path.suffix.lower()

    if extension == ".py":
        return "python"

    if extension in {".js", ".jsx", ".ts", ".tsx"}:
        return "javascript"

    return "unknown"


def detect_layer(relative_path):
    parts = relative_path.parts
    path_text = relative_path.as_posix().lower()

    if relative_path.name == "manage.py":
        return "backend-entry"

    if relative_path.name == "urls.py":
        return "backend-url"

    if relative_path.name == "models.py":
        return "backend-model"

    if relative_path.name == "views.py":
        return "backend-view"

    if "serializer" in path_text:
        return "backend-serializer"

    if "frontend" in parts or "client" in parts:
        if "api" in path_text or "service" in path_text:
            return "frontend-api"

        if "components" in parts:
            return "frontend-component"

        if "pages" in parts:
            return "frontend-page"

        return "frontend"

    if "backend" in parts or "server" in parts:
        return "backend"

    if relative_path.name in {
        "package.json",
        "requirements.txt",
        "vite.config.ts",
        "vite.config.js",
    }:
        return "configuration"

    return "source"


def extract_python_imports(code):
    imports = []

    try:
        tree = ast.parse(code)

        for item in ast.walk(tree):
            if isinstance(item, ast.Import):
                for alias in item.names:
                    imports.append({
                        "module": alias.name.replace(".", "/"),
                        "relative": False,
                    })

            elif isinstance(item, ast.ImportFrom):
                if item.module:
                    imports.append({
                        "module": item.module.replace(".", "/"),
                        "relative": False,
                    })

                elif item.level:
                    imports.append({
                        "module": "." * item.level,
                        "relative": True,
                    })

    except SyntaxError:
        pass

    return imports


def extract_javascript_imports(code):
    imports = []

    patterns = [
        r'import\s+(?:[^;]*?\s+from\s+)?["\']([^"\']+)["\']',
        r'import\s*\(\s*["\']([^"\']+)["\']\s*\)',
        r'require\s*\(\s*["\']([^"\']+)["\']\s*\)',
    ]

    for pattern in patterns:
        matches = re.findall(pattern, code)

        for match in matches:
            if match.startswith("."):
                imports.append(match)

    return list(set(imports))


def resolve_relative_import(source_path, import_path, file_lookup):
    source_directory = source_path.parent
    possible_path = (source_directory / import_path).as_posix()

    candidates = [
        possible_path,
        possible_path + ".py",
        possible_path + ".js",
        possible_path + ".jsx",
        possible_path + ".ts",
        possible_path + ".tsx",
        possible_path + "/index.js",
        possible_path + "/index.ts",
        possible_path + "/index.tsx",
        possible_path + "/__init__.py",
    ]

    for candidate in candidates:
        if candidate in file_lookup:
            return candidate

    return None


def resolve_python_import(import_path, file_lookup):
    candidates = [
        import_path + ".py",
        import_path + "/__init__.py",
    ]

    for candidate in candidates:
        if candidate in file_lookup:
            return candidate

    return None


def analyze_project_architecture(root_path):
    root = Path(root_path).resolve()

    if not root.exists() or not root.is_dir():
        raise ValueError("Project directory does not exist.")

    project_files = []

    for file_path in root.rglob("*"):
        if not file_path.is_file():
            continue

        relative_path = file_path.relative_to(root)

        if any(
            part in IGNORED_DIRS
            for part in relative_path.parts
        ):
            continue

        if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
            continue

        project_files.append((file_path, relative_path))

        if len(project_files) >= MAX_FILES:
            break

    file_lookup = {
        relative.as_posix(): file_path
        for file_path, relative in project_files
    }

    nodes = []
    edges = []
    detected_files = []

    layer_counts = {}
    language_counts = {}

    # Build architecture nodes.
    for file_path, relative_path in project_files:
        relative_name = relative_path.as_posix()

        layer = detect_layer(relative_path)
        file_type = get_file_type(file_path)

        layer_counts[layer] = (
            layer_counts.get(layer, 0) + 1
        )

        language_counts[file_type] = (
            language_counts.get(file_type, 0) + 1
        )

        node_type = (
            "python-file"
            if file_type == "python"
            else "javascript-file"
        )

        nodes.append({
            "id": relative_name,
            "label": file_path.name,
            "type": node_type,
            "layer": layer,
            "path": relative_name,
        })

        detected_files.append({
            "path": relative_name,
            "name": file_path.name,
            "language": file_type,
            "layer": layer,
        })

    # Detect file dependencies.
    for file_path, relative_path in project_files:
        relative_name = relative_path.as_posix()
        file_type = get_file_type(file_path)

        try:
            if file_path.stat().st_size > MAX_FILE_SIZE:
                continue

            code = file_path.read_text(
                encoding="utf-8",
                errors="ignore",
            )

        except OSError:
            continue

        if file_type == "python":
            imports = extract_python_imports(code)

            for import_data in imports:
                if import_data["relative"]:
                    continue

                target = resolve_python_import(
                    import_data["module"],
                    file_lookup,
                )

                if target and target != relative_name:
                    edges.append({
                        "id": f"{relative_name}->{target}",
                        "source": relative_name,
                        "target": target,
                        "type": "import",
                        "label": "imports",
                    })

        elif file_type == "javascript":
            imports = extract_javascript_imports(code)

            for import_name in imports:
                target = resolve_relative_import(
                    relative_path,
                    import_name,
                    file_lookup,
                )

                if target and target != relative_name:
                    edges.append({
                        "id": f"{relative_name}->{target}",
                        "source": relative_name,
                        "target": target,
                        "type": "import",
                        "label": "imports",
                    })

    # Remove duplicate connections.
    unique_edges = {
        edge["id"]: edge
        for edge in edges
    }

    edges = list(unique_edges.values())

    important_files = []

    for _, relative_path in project_files:
        if relative_path.name in {
            "manage.py",
            "urls.py",
            "views.py",
            "models.py",
            "settings.py",
            "package.json",
            "vite.config.ts",
            "vite.config.js",
        }:
            important_files.append(
                relative_path.as_posix()
            )

    return {
        "project_name": root.name,
        "total_files": len(nodes),
        "total_connections": len(edges),
        "nodes": nodes,
        "edges": edges,
        "layers": layer_counts,
        "languages": language_counts,
        "important_files": important_files,
        "files": detected_files,
        "limitations": [
            "Only Python and JavaScript/TypeScript files are included.",
            "Only resolvable local imports are shown.",
            "External packages are not shown as verified file connections.",
            "Dynamic imports and runtime API connections may not be detected.",
            "Python relative imports are currently skipped.",
        ],
    }
