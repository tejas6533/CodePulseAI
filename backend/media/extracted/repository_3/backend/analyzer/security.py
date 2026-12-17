
import ast
import re
from pathlib import Path


SECRET_PATTERNS = [
    re.compile(
        r"""(?i)\b(password|passwd|secret_key|api_key|access_token)\b\s*=\s*["'][^"']{4,}["']"""
    ),
]

SQL_PATTERN = re.compile(
    r"""(?i)(execute|executemany)\s*\(\s*(f["']|["'][^"']*%s)"""
)

DEBUG_PATTERN = re.compile(
    r"\b(print|breakpoint|pdb\.set_trace)\s*\("
)


def scan_python_file(file_path):
    path = Path(file_path)

    result = {
        "file": path.name,
        "issues": [],
        "status": "Scanned",
    }

    try:
        source = path.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        result["status"] = "Skipped"
        return result

    lines = source.splitlines()

    # Check Python syntax
    try:
        tree = ast.parse(source, filename=path.name)
    except SyntaxError as error:
        result["status"] = "Syntax Error"
        result["issues"].append({
            "type": "Syntax Error",
            "severity": "High",
            "line": error.lineno,
            "message": error.msg,
        })
        return result

    # Check potentially dangerous function calls
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name):
                function_name = node.func.id

                if function_name == "eval":
                    result["issues"].append({
                        "type": "Dangerous Function",
                        "severity": "High",
                        "line": node.lineno,
                        "message": "eval() can execute dynamically supplied code.",
                    })

                elif function_name == "exec":
                    result["issues"].append({
                        "type": "Dangerous Function",
                        "severity": "High",
                        "line": node.lineno,
                        "message": "exec() can execute dynamically supplied code.",
                    })

        # Check suspicious SQL construction
        if isinstance(node, ast.Call):
            function_name = ""

            if isinstance(node.func, ast.Attribute):
                function_name = node.func.attr

            elif isinstance(node.func, ast.Name):
                function_name = node.func.id

            if function_name in ("execute", "executemany") and node.args:
                first_argument = node.args[0]

                if isinstance(first_argument, (ast.JoinedStr, ast.BinOp)):
                    result["issues"].append({
                        "type": "Possible SQL Injection",
                        "severity": "High",
                        "line": node.lineno,
                        "message": "SQL query may use dynamic string construction. Use parameterized queries.",
                    })

    # Check suspicious patterns line by line
    for line_number, line in enumerate(lines, start=1):

        for pattern in SECRET_PATTERNS:
            if pattern.search(line):
                result["issues"].append({
                    "type": "Possible Hardcoded Secret",
                    "severity": "High",
                    "line": line_number,
                    "message": "Possible hardcoded password, API key, or secret.",
                })
                break

        if DEBUG_PATTERN.search(line):
            result["issues"].append({
                "type": "Debug Statement",
                "severity": "Low",
                "line": line_number,
                "message": "Debugging statement found. Review before production.",
            })

    return result


def scan_project_security(root_path):
    root = Path(root_path)

    if not root.exists() or not root.is_dir():
        raise ValueError("Project directory does not exist.")

    ignored_dirs = {
        ".git", "venv", ".venv",
        "__pycache__", "node_modules",
    }

    results = []

    for file_path in root.rglob("*.py"):
        relative_path = file_path.relative_to(root)

        if any(
            part in ignored_dirs
            for part in relative_path.parts[:-1]
        ):
            continue

        results.append(scan_python_file(file_path))

    total_issues = sum(
        len(item["issues"]) for item in results
    )

    return {
        "total_python_files": len(results),
        "total_issues": total_issues,
        "files": results,
    }
