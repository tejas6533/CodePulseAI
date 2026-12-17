
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions

from repositories.models import Repository
from .models import ChatMessage
from .serializers import ChatQuestionSerializer
from .services import answer_repository_question


class RepositoryChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):

        serializer = ChatQuestionSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=400
            )

        question = serializer.validated_data["question"].strip()

        try:
            repository = Repository.objects.get(
                id=pk,
                user=request.user
            )
        except Repository.DoesNotExist:
            return Response(
                {"error": "Repository not found."},
                status=404
            )

        try:
            ai_answer = answer_repository_question(
                repository,
                question
            )

            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                role="USER",
                message=question
            )

            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                role="AI",
                message=ai_answer
            )

            return Response({
                "message": "AI response generated successfully.",
                "repository_id": repository.id,
                "question": question,
                "answer": ai_answer
            })

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=400
            )

        except RuntimeError as error:
            return Response(
                {"error": str(error)},
                status=503
            )

class ChatHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):

        try:
            repository = Repository.objects.get(
                id=pk,
                user=request.user
            )
        except Repository.DoesNotExist:
            return Response(
                {"error": "Repository not found."},
                status=404
            )

        messages = ChatMessage.objects.filter(
            user=request.user,
            repository=repository
        ).order_by("created_at")

        history = []

        for message in messages:
            history.append({
                "id": message.id,
                "role": message.role,
                "message": message.message,
                "created_at": message.created_at
            })

        return Response({
            "repository_id": repository.id,
            "repository_name": repository.name,
            "total_messages": len(history),
            "history": history
        })
