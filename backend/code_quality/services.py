
import re
from pathlib import Path

from django.conf import settings


# ============================================================
# CONFIGURATION
# ============================================================

SUPPORTED_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx",
    ".html", ".css", ".scss", ".json",
    ".yaml", ".yml", ".toml", ".md",
    ".txt", ".sql", ".xml", ".cls",
    ".trigger", ".page", ".component",
    ".app", ".cmp",
}

IGNORED_DIRECTORIES = {
    "venv", ".venv", "__pycache__", "node_modules",
    ".git", ".idea", ".vscode", "dist", "build",
    "coverage", ".pytest_cache", ".mypy_cache",
    ".next", ".cache",
}

IGNORED_FILES = {
    ".env", ".env.local", ".env.production",
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
}

MAX_FILES = 100
MAX_FILE_CHARACTERS = 9000


# ============================================================
# INDIVIDUAL FILE ANALYSIS
# ============================================================

def analyze_code_quality(code, filename="unknown.py"):

    if not code or not code.strip():
        raise ValueError("Please provide source code.")

    lines = code.splitlines()

    total_lines = len(lines)

    non_empty_lines = [
        line for line in lines if line.strip()
    ]

    long_lines = []
    todo_comments = []
    duplicate_lines = []

    seen_lines = set()

    for line_number, line in enumerate(lines, start=1):

        if len(line) > 100:
            long_lines.append({
                "line": line_number,
                "length": len(line),
                "message": "Line exceeds 100 characters."
            })

        if "TODO" in line.upper() or "FIXME" in line.upper():
            todo_comments.append({
                "line": line_number,
                "message": line.strip()
            })

        cleaned_line = line.strip()

        if cleaned_line and len(cleaned_line) > 15:

            if cleaned_line in seen_lines:
                duplicate_lines.append({
                    "line": line_number,
                    "message": "Repeated source line detected.",
                    "code": cleaned_line
                })
            else:
                seen_lines.add(cleaned_line)

    functions = []

    for line_number, line in enumerate(lines, start=1):

        if re.match(
            r"^\s*(def|async\s+def|function)\s+",
            line
        ):
            functions.append({
                "line": line_number,
                "name": line.strip()
            })

    classes = []

    for line_number, line in enumerate(lines, start=1):

        if re.match(r"^\s*class\s+", line):
            classes.append({
                "line": line_number,
                "name": line.strip()
            })

    average_line_length = 0

    if non_empty_lines:
        average_line_length = round(
            sum(len(line) for line in non_empty_lines)
            / len(non_empty_lines),
            2
        )

    issues = []

    for item in long_lines:
        issues.append({
            "type": "Long Line",
            "severity": "Low",
            "line": item["line"],
            "message": item["message"]
        })

    for item in todo_comments:
        issues.append({
            "type": "Pending Task",
            "severity": "Medium",
            "line": item["line"],
            "message": item["message"]
        })

    for item in duplicate_lines:
        issues.append({
            "type": "Possible Duplication",
            "severity": "Low",
            "line": item["line"],
            "message": item["message"]
        })

    score = 100

    score -= len(long_lines) * 2
    score -= len(todo_comments) * 3
    score -= len(duplicate_lines) * 2

    score = max(0, min(100, score))

    if score >= 85:
        rating = "Excellent"
    elif score >= 70:
        rating = "Good"
    elif score >= 50:
        rating = "Needs Improvement"
    else:
        rating = "Poor"

    return {
        "filename": filename,
        "quality_score": score,
        "rating": rating,
        "metrics": {
            "total_lines": total_lines,
            "non_empty_lines": len(non_empty_lines),
            "average_line_length": average_line_length,
            "function_count": len(functions),
            "class_count": len(classes),
            "long_line_count": len(long_lines),
            "todo_count": len(todo_comments),
            "duplicate_line_count": len(duplicate_lines)
        },
        "functions": functions,
        "classes": classes,
        "issues": issues
    }


# ============================================================
# REPOSITORY FILE COLLECTION
# ============================================================

def collect_quality_files(extract_path):

    files = []

    for file_path in extract_path.rglob("*"):

        if not file_path.is_file():
            continue

        try:
            relative_path = file_path.relative_to(extract_path)
        except ValueError:
            continue

        if any(
            part.lower() in IGNORED_DIRECTORIES
            for part in relative_path.parts
        ):
            continue

        filename = file_path.name.lower()

        if filename in IGNORED_FILES:
            continue

        if filename.startswith(".env"):
            continue

        if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
            continue

        try:
            content = file_path.read_text(
                encoding="utf-8",
                errors="strict"
            )
        except (OSError, UnicodeDecodeError):
            continue

        if not content.strip():
            continue

        if len(content) > MAX_FILE_CHARACTERS:
            content = content[:MAX_FILE_CHARACTERS]

        files.append({
            "path": str(relative_path).replace("\\", "/"),
            "content": content
        })

        if len(files) >= MAX_FILES:
            break

    return files


# ============================================================
# REPOSITORY QUALITY ANALYSIS
# ============================================================

def analyze_repository_quality(repository):

    extract_path = (
        Path(settings.MEDIA_ROOT)
        / "extracted"
        / f"repository_{repository.id}"
    )

    if not extract_path.exists():
        raise ValueError(
            "Repository files have not been extracted."
        )

    if not extract_path.is_dir():
        raise ValueError(
            "The repository extraction path is invalid."
        )

    files = collect_quality_files(extract_path)

    if not files:
        raise ValueError(
            "No supported source files were found."
        )

    file_results = []

    total_score = 0
    total_lines = 0
    total_functions = 0
    total_classes = 0
    total_issues = 0

    severity_counts = {
        "High": 0,
        "Medium": 0,
        "Low": 0
    }

    for file_data in files:

        result = analyze_code_quality(
            code=file_data["content"],
            filename=file_data["path"]
        )

        file_score = result["quality_score"]

        total_score += file_score

        metrics = result["metrics"]

        total_lines += metrics["total_lines"]
        total_functions += metrics["function_count"]
        total_classes += metrics["class_count"]

        total_issues += len(result["issues"])

        for issue in result["issues"]:
            severity = issue["severity"]

            if severity in severity_counts:
                severity_counts[severity] += 1

        file_results.append({
            "filename": file_data["path"],
            "quality_score": file_score,
            "rating": result["rating"],
            "metrics": result["metrics"],
            "issues": result["issues"],
            "functions": result["functions"],
            "classes": result["classes"]
        })

    average_score = round(
        total_score / len(file_results)
    )

    if average_score >= 85:
        overall_rating = "Excellent"
    elif average_score >= 70:
        overall_rating = "Good"
    elif average_score >= 50:
        overall_rating = "Needs Improvement"
    else:
        overall_rating = "Poor"

    recommendations = []

    if severity_counts["Medium"] > 0:
        recommendations.append(
            "Review TODO and FIXME comments and complete pending tasks."
        )

    if any(
        result["metrics"]["long_line_count"] > 0
        for result in file_results
    ):
        recommendations.append(
            "Split long lines into smaller, more readable statements."
        )

    if any(
        result["metrics"]["duplicate_line_count"] > 0
        for result in file_results
    ):
        recommendations.append(
            "Review repeated lines and consider extracting reusable code."
        )

    if not recommendations:
        recommendations.append(
            "No issues were detected by the current basic quality checks."
        )

    return {
        "repository": repository.name,
        "repository_id": repository.id,
        "quality_score": average_score,
        "rating": overall_rating,
        "summary": {
            "analyzed_files": len(file_results),
            "total_lines": total_lines,
            "total_functions": total_functions,
            "total_classes": total_classes,
            "total_issues": total_issues,
            "severity_counts": severity_counts
        },
        "recommendations": recommendations,
        "files": file_results
    }
