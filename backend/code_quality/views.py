
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from repositories.models import Repository

from .serializers import CodeQualitySerializer
from .services import (
    analyze_code_quality,
    analyze_repository_quality,
)


class CodeQualityAnalysisView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = CodeQualitySerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        code = serializer.validated_data["code"]
        filename = serializer.validated_data.get(
            "filename",
            "unknown.py"
        )

        try:
            result = analyze_code_quality(
                code=code,
                filename=filename
            )

            return Response(
                {
                    "success": True,
                    "message": "Code quality analysis completed.",
                    "result": result
                },
                status=status.HTTP_200_OK
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:
            return Response(
                {"error": "Code quality analysis failed."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class RepositoryQualityAnalysisView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        repository_id = request.data.get("repository_id")

        if not repository_id:
            return Response(
                {"error": "repository_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            repository_id = int(repository_id)

            if repository_id <= 0:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid repository_id."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            repository = Repository.objects.get(
                id=repository_id,
                user=request.user
            )

        except Repository.DoesNotExist:
            return Response(
                {"error": "Repository not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            result = analyze_repository_quality(repository)

            return Response(
                {
                    "success": True,
                    "message": "Repository quality analysis completed.",
                    "result": result
                },
                status=status.HTTP_200_OK
            )

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception as error:
            print("Repository quality analysis error:", str(error))

            return Response(
                {"error": "Repository quality analysis failed."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
