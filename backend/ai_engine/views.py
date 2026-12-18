
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from django.shortcuts import get_object_or_404

from ai_engine.services import (
    generate_code_explanation,
    generate_code_review,
)

from ai_engine.models import CodeReviewHistory


# ============================================================
# CODE EXPLANATION
# ============================================================

class CodeExplanationView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        code = request.data.get("code", "")
        filename = request.data.get("filename", "unknown")
        question = request.data.get("question")

        if not isinstance(code, str) or not code.strip():
            return Response(
                {"error": "Please provide source code."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            result = generate_code_explanation(
                code=code,
                filename=filename,
                question=question
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ============================================================
# AI CODE REVIEW
# ============================================================

class AICodeReviewView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        code = request.data.get("code", "")
        filename = request.data.get("filename", "unknown")

        if not isinstance(code, str) or not code.strip():
            return Response(
                {"error": "Please provide source code for review."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(filename, str) or not filename.strip():
            return Response(
                {"error": "Please provide a valid filename."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            result = generate_code_review(
                code=code,
                filename=filename
            )

            # Save review in database
            history = CodeReviewHistory.objects.create(
                user=request.user,
                filename=filename,
                code=code,
                review=result["review"],
                model_name=result.get("model", "unknown")
            )

            return Response(
                {
                    **result,
                    "history_id": history.id,
                    "created_at": history.created_at,
                },
                status=status.HTTP_200_OK
            )

        except Exception:
            return Response(
                {
                    "error": (
                        "AI Code Review failed. "
                        "Please check that Ollama is running."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ============================================================
# CODE REVIEW HISTORY LIST
# ============================================================

class CodeReviewHistoryListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        history_records = CodeReviewHistory.objects.filter(
            user=request.user
        )[:50]

        data = []

        for item in history_records:

            data.append({
                "id": item.id,
                "filename": item.filename,
                "model_name": item.model_name,
                "created_at": item.created_at,
                "review_preview": item.review[:250],
            })

        return Response(
            {
                "total": CodeReviewHistory.objects.filter(
                    user=request.user
                ).count(),
                "results": data,
            },
            status=status.HTTP_200_OK
        )


# ============================================================
# SINGLE REVIEW DETAILS AND DELETE
# ============================================================

class CodeReviewHistoryDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get_history(self, request, pk):

        return get_object_or_404(
            CodeReviewHistory,
            id=pk,
            user=request.user
        )

    def get(self, request, pk):

        history = self.get_history(request, pk)

        return Response(
            {
                "id": history.id,
                "filename": history.filename,
                "code": history.code,
                "review": history.review,
                "model_name": history.model_name,
                "created_at": history.created_at,
            },
            status=status.HTTP_200_OK
        )

    def delete(self, request, pk):

        history = self.get_history(request, pk)
        history.delete()

        return Response(
            {"message": "Code review history deleted successfully."},
            status=status.HTTP_200_OK
        )
