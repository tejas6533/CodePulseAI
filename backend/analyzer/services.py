
import json
from pathlib import Path

IGNORED_DIRS = {
    ".git", "node_modules", "venv", ".venv",
    "__pycache__", "dist", "build", ".next", "media",
}

LANGUAGE_EXTENSIONS = {
    ".py": "Python",
    ".js": "JavaScript",
    ".jsx": "JavaScript React",
    ".ts": "TypeScript",
    ".tsx": "TypeScript React",
    ".java": "Java",
    ".cpp": "C++",
    ".c": "C",
    ".cs": "C#",
    ".go": "Go",
    ".rs": "Rust",
    ".php": "PHP",
    ".rb": "Ruby",
    ".html": "HTML",
    ".css": "CSS",
    ".sql": "SQL",
}

FRAMEWORK_FILES = {
    "manage.py": "Django",
    "requirements.txt": "Python project",
    "package.json": "Node.js",
    "vite.config.ts": "Vite",
    "vite.config.js": "Vite",
    "next.config.js": "Next.js",
    "next.config.ts": "Next.js",
    "angular.json": "Angular",
    "pom.xml": "Maven",
    "Cargo.toml": "Rust Cargo",
    "composer.json": "Composer",
}


def detect_project_structure(root_path):
    root = Path(root_path)

    if not root.exists() or not root.is_dir():
        raise ValueError("Project directory does not exist.")

    languages = {}
    frameworks = set()
    scanned_files = []

    for file_path in root.rglob("*"):
        relative_path = file_path.relative_to(root)

        if any(part in IGNORED_DIRS for part in relative_path.parts[:-1]):
            continue

        if not file_path.is_file():
            continue

        scanned_files.append(str(relative_path))

        extension = file_path.suffix.lower()

        if extension in LANGUAGE_EXTENSIONS:
            language = LANGUAGE_EXTENSIONS[extension]
            languages[language] = languages.get(language, 0) + 1

        if file_path.name in FRAMEWORK_FILES:
            frameworks.add(FRAMEWORK_FILES[file_path.name])

        if file_path.name == "package.json":
            try:
                data = json.loads(
                    file_path.read_text(encoding="utf-8-sig")
                )

                dependencies = {
                    **data.get("dependencies", {}),
                    **data.get("devDependencies", {}),
                }

                if "react" in dependencies:
                    frameworks.add("React")

                if "django" in dependencies:
                    frameworks.add("Django")

                if "express" in dependencies:
                    frameworks.add("Express")

                if "vue" in dependencies:
                    frameworks.add("Vue.js")

                if "next" in dependencies:
                    frameworks.add("Next.js")

            except (json.JSONDecodeError, OSError):
                pass

    return {
        "project_name": root.name,
        "total_files": len(scanned_files),
        "languages": languages,
        "frameworks": sorted(frameworks),
        "files": scanned_files,
    }
