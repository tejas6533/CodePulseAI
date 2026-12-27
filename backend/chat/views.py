
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status

from repositories.models import Repository

from .models import ChatMessage, ChatConversation
from .serializers import ChatQuestionSerializer
from .services import answer_repository_question


class RepositoryConversationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        repository = get_object_or_404(
            Repository,
            id=pk,
            user=request.user
        )

        conversations = ChatConversation.objects.filter(
            repository=repository,
            user=request.user
        )

        results = []

        for conversation in conversations:
            results.append({
                "id": conversation.id,
                "title": conversation.title,
                "repository_id": repository.id,
                "created_at": conversation.created_at,
                "updated_at": conversation.updated_at,
                "total_messages": conversation.messages.count()
            })

        return Response({
            "repository_id": repository.id,
            "repository_name": repository.name,
            "total": len(results),
            "results": results
        })

    def post(self, request, pk):
        repository = get_object_or_404(
            Repository,
            id=pk,
            user=request.user
        )

        conversation = ChatConversation.objects.create(
            user=request.user,
            repository=repository,
            title="New Chat"
        )

        return Response({
            "message": "New conversation created successfully.",
            "id": conversation.id,
            "title": conversation.title,
            "repository_id": repository.id,
            "created_at": conversation.created_at
        }, status=status.HTTP_201_CREATED)


class ConversationChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, conversation_id):
        serializer = ChatQuestionSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        question = serializer.validated_data["question"].strip()

        conversation = get_object_or_404(
            ChatConversation,
            id=conversation_id,
            user=request.user
        )

        repository = conversation.repository

        try:
            ai_answer = answer_repository_question(
                repository,
                question
            )

            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                conversation=conversation,
                role="USER",
                message=question
            )

            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                conversation=conversation,
                role="AI",
                message=ai_answer
            )

            if conversation.title == "New Chat":
                conversation.title = question[:60]
                if len(question) > 60:
                    conversation.title += "..."

            conversation.save()

            return Response({
                "message": "AI response generated successfully.",
                "conversation_id": conversation.id,
                "repository_id": repository.id,
                "question": question,
                "answer": ai_answer
            }, status=status.HTTP_200_OK)

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except RuntimeError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        except Exception:
            return Response(
                {"error": "AI response generation failed. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ConversationHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, conversation_id):
        conversation = get_object_or_404(
            ChatConversation,
            id=conversation_id,
            user=request.user
        )

        messages = conversation.messages.filter(
            user=request.user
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
            "conversation_id": conversation.id,
            "title": conversation.title,
            "repository_id": conversation.repository.id,
            "repository_name": conversation.repository.name,
            "total_messages": len(history),
            "history": history
        })


class ConversationDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, conversation_id):
        conversation = get_object_or_404(
            ChatConversation,
            id=conversation_id,
            user=request.user
        )

        conversation.delete()

        return Response({
            "message": "Conversation deleted successfully."
        }, status=status.HTTP_200_OK)


# ============================================================
# LEGACY CHAT ENDPOINTS
# Keep these for existing frontend compatibility.
# ============================================================

class RepositoryChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        serializer = ChatQuestionSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        question = serializer.validated_data["question"].strip()

        repository = get_object_or_404(
            Repository,
            id=pk,
            user=request.user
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
                status=status.HTTP_400_BAD_REQUEST
            )

        except RuntimeError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )


class ChatHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        repository = get_object_or_404(
            Repository,
            id=pk,
            user=request.user
        )

        messages = ChatMessage.objects.filter(
            user=request.user,
            repository=repository,
            conversation__isnull=True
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
