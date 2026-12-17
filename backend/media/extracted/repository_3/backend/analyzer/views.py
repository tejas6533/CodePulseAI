
from pathlib import Path

from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions

from repositories.models import Repository
from .services import detect_project_structure
from .quality import analyze_project_quality
from .security import scan_project_security
from ai_engine.services import generate_code_explanation


class ProjectAnalysisView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            repository = Repository.objects.get(id=pk, user=request.user)
        except Repository.DoesNotExist:
            return Response({"error": "Repository not found."}, status=404)

        extract_path = Path(settings.MEDIA_ROOT) / "extracted" / f"repository_{repository.id}"

        if not extract_path.exists():
            return Response({"error": "Please extract the repository first."}, status=400)

        try:
            result = detect_project_structure(extract_path)
            return Response({
                "message": "Project analysis completed.",
                "repository_id": repository.id,
                "repository_name": repository.name,
                "analysis": result,
            })
        except (ValueError, OSError) as error:
            return Response({"error": str(error)}, status=400)


class CodeQualityView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            repository = Repository.objects.get(id=pk, user=request.user)
        except Repository.DoesNotExist:
            return Response({"error": "Repository not found."}, status=404)

        extract_path = Path(settings.MEDIA_ROOT) / "extracted" / f"repository_{repository.id}"

        if not extract_path.exists():
            return Response({"error": "Please extract the repository first."}, status=400)

        try:
            result = analyze_project_quality(extract_path)
            return Response({
                "message": "Code quality analysis completed.",
                "repository_id": repository.id,
                "repository_name": repository.name,
                "quality_analysis": result,
            })
        except (ValueError, OSError) as error:
            return Response({"error": str(error)}, status=400)


class SecurityScanView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            repository = Repository.objects.get(id=pk, user=request.user)
        except Repository.DoesNotExist:
            return Response({"error": "Repository not found."}, status=404)

        extract_path = Path(settings.MEDIA_ROOT) / "extracted" / f"repository_{repository.id}"

        if not extract_path.exists():
            return Response({"error": "Please extract the repository first."}, status=400)

        try:
            result = scan_project_security(extract_path)
            return Response({
                "message": "Security scan completed.",
                "repository_id": repository.id,
                "repository_name": repository.name,
                "security_analysis": result,
            })
        except (ValueError, OSError) as error:
            return Response({"error": str(error)}, status=400)


class AIExplanationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            repository = Repository.objects.get(id=pk, user=request.user)
        except Repository.DoesNotExist:
            return Response({"error": "Repository not found."}, status=404)

        extract_path = Path(settings.MEDIA_ROOT) / "extracted" / f"repository_{repository.id}"

        if not extract_path.exists():
            return Response({"error": "Please extract the repository first."}, status=400)

        filename = request.data.get("filename", "main.py")

        if not isinstance(filename, str) or not filename.strip():
            return Response({"error": "Invalid filename."}, status=400)

        relative_path = Path(filename)

        if relative_path.is_absolute() or ".." in relative_path.parts:
            return Response({"error": "Invalid file path."}, status=400)

        if relative_path.suffix.lower() != ".py":
            return Response({"error": "Only Python files are supported."}, status=400)

        file_path = (extract_path / relative_path).resolve()

        if not file_path.is_relative_to(extract_path.resolve()):
            return Response({"error": "Invalid file path."}, status=400)

        if not file_path.is_file():
            return Response({"error": "Python file not found."}, status=404)

        if file_path.stat().st_size > 100 * 1024:
            return Response({"error": "File exceeds the 100 KB AI analysis limit."}, status=400)

        try:
            code = file_path.read_text(encoding="utf-8")
            result = generate_code_explanation(
                code,
                filename=relative_path.name
            )

            return Response({
                "message": "AI code explanation completed.",
                "repository_id": repository.id,
                "repository_name": repository.name,
                "ai_analysis": result,
            })

        except (UnicodeDecodeError, ValueError) as error:
            return Response({"error": str(error)}, status=400)

        except RuntimeError as error:
            return Response({"error": str(error)}, status=503)
