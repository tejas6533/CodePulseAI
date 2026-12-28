
from pathlib import Path

from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from analyzer.services import detect_project_structure

from .models import Repository
from .serializers import RepositorySerializer
from .services import extract_repository_zip


def extract_and_analyze_repository(repository):

    try:

        repository.status = "ANALYZING"
        repository.save(
            update_fields=["status", "updated_at"]
        )

        # Extract repository ZIP.
        extracted_path = extract_repository_zip(repository)

        # Analyze extracted project structure.
        analysis_result = detect_project_structure(
            extracted_path
        )

        # Mark repository as completed.
        repository.status = "COMPLETED"
        repository.save(
            update_fields=["status", "updated_at"]
        )

        return {
            "extracted_path": str(extracted_path),
            "analysis": analysis_result
        }

    except Exception:

        repository.status = "FAILED"
        repository.save(
            update_fields=["status", "updated_at"]
        )

        raise


class RepositoryListCreateView(generics.ListCreateAPIView):

    serializer_class = RepositorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):

        return Repository.objects.filter(
            user=self.request.user
        ).order_by("-created_at")

    def perform_create(self, serializer):

        repository = serializer.save(
            user=self.request.user
        )

        # Automatically extract and analyze ZIP uploads.
        if repository.zip_file:

            try:

                extract_and_analyze_repository(
                    repository
                )

            except Exception:
                # Repository remains saved with FAILED status.
                pass


class RepositoryDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = RepositorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):

        return Repository.objects.filter(
            user=self.request.user
        )


class RepositoryExtractView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):

        try:

            repository = Repository.objects.get(
                id=pk,
                user=request.user
            )

        except Repository.DoesNotExist:

            return Response(
                {"error": "Repository not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not repository.zip_file:

            return Response(
                {"error": "Please upload a ZIP file first."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            result = extract_and_analyze_repository(
                repository
            )

            return Response(
                {
                    "message": (
                        "Repository extracted and analyzed successfully."
                    ),
                    "repository_id": repository.id,
                    "repository_name": repository.name,
                    "status": repository.status,
                    "extracted_path": result["extracted_path"],
                    "analysis": result["analysis"],
                },
                status=status.HTTP_200_OK
            )

        except Exception as error:

            return Response(
                {
                    "error": str(error),
                    "repository_id": repository.id,
                    "status": repository.status,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

