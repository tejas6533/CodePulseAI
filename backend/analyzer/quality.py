
import ast
from pathlib import Path


def analyze_python_file(file_path):
    path = Path(file_path)

    result = {
        "file": path.name,
        "status": "Analyzed",
        "lines": 0,
        "functions": 0,
        "classes": 0,
        "issues": [],
    }

    try:
        source_code = path.read_text(encoding="utf-8")
        result["lines"] = len(source_code.splitlines())

        try:
            tree = ast.parse(source_code, filename=path.name)
        except SyntaxError as error:
            result["status"] = "Syntax Error"
            result["issues"].append({
                "type": "Syntax Error",
                "line": error.lineno,
                "message": error.msg,
            })
            return result

        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                result["functions"] += 1

            elif isinstance(node, ast.ClassDef):
                result["classes"] += 1

            elif isinstance(node, ast.Import):
                for alias in node.names:
                    if alias.name == "os":
                        result["issues"].append({
                            "type": "Unused Import Candidate",
                            "line": node.lineno,
                            "message": "Check whether the os import is used.",
                        })

            elif isinstance(node, ast.Call):
                if isinstance(node.func, ast.Name) and node.func.id == "eval":
                    result["issues"].append({
                        "type": "Security Warning",
                        "line": node.lineno,
                        "message": "Use of eval() can execute unsafe code.",
                    })

                elif isinstance(node.func, ast.Name) and node.func.id == "exec":
                    result["issues"].append({
                        "type": "Security Warning",
                        "line": node.lineno,
                        "message": "Use of exec() can execute dynamically supplied code.",
                    })

        return result

    except UnicodeDecodeError:
        result["status"] = "Skipped"
        result["issues"].append({
            "type": "File Encoding",
            "line": None,
            "message": "File is not valid UTF-8 text.",
        })
        return result

    except OSError as error:
        result["status"] = "Failed"
        result["issues"].append({
            "type": "File Error",
            "line": None,
            "message": str(error),
        })
        return result


def analyze_project_quality(root_path):
    root = Path(root_path)

    if not root.exists() or not root.is_dir():
        raise ValueError("Project directory does not exist.")

    results = []

    for file_path in root.rglob("*.py"):
        if any(
            part in {".git", "venv", ".venv", "__pycache__", "node_modules"}
            for part in file_path.relative_to(root).parts[:-1]
        ):
            continue

        results.append(analyze_python_file(file_path))

    return {
        "total_python_files": len(results),
        "files": results,
        "total_issues": sum(
            len(item["issues"]) for item in results
        ),
    }
