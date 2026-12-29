
import traceback

from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status

from repositories.models import Repository

from .models import ChatMessage, ChatConversation
from .serializers import ChatQuestionSerializer
from .services import answer_repository_question


# ============================================================
# AI RESPONSE VALIDATION
# ============================================================

def validate_ai_answer(answer):
    """
    Validate the AI response.

    Empty or invalid responses are rejected so they
    cannot be saved as successful AI messages.
    """

    if answer is None:
        raise ValueError("AI returned an empty response.")

    if not isinstance(answer, str):
        answer = str(answer)

    answer = answer.strip()

    if not answer:
        raise ValueError("AI returned an empty response.")

    return answer


# ============================================================
# CONVERSATION LIST AND CREATION
# ============================================================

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
        ).order_by("-updated_at")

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
        }, status=status.HTTP_200_OK)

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


# ============================================================
# CONVERSATION CHAT
# ============================================================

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

        if not question:

            return Response(
                {"error": "Question cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        conversation = get_object_or_404(
            ChatConversation,
            id=conversation_id,
            user=request.user
        )

        repository = conversation.repository

        try:

            # Get previous conversation messages.
            previous_messages = list(
                ChatMessage.objects.filter(
                    conversation=conversation,
                    user=request.user
                ).order_by("-created_at", "-id")[:10]
            )

            previous_messages.reverse()

            # Generate AI response.
            ai_answer = answer_repository_question(
                repository,
                question,
                conversation_history=previous_messages
            )

            # Validate AI response before database insertion.
            ai_answer = validate_ai_answer(ai_answer)

            # Save user question.
            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                conversation=conversation,
                role="USER",
                message=question
            )

            # Save AI response.
            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                conversation=conversation,
                role="AI",
                message=ai_answer
            )

            # Update conversation title.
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

            print(f"Chat validation error: {error}")

            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except RuntimeError as error:

            print(f"Chat runtime error: {error}")
            traceback.print_exc()

            return Response(
                {"error": str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        except Exception as error:

            print("\n========== CODEPULSE CHAT ERROR ==========")
            print(f"Error: {error}")
            traceback.print_exc()
            print("==========================================\n")

            return Response(
                {
                    "error": str(error),
                    "message": "AI response generation failed."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ============================================================
# CONVERSATION HISTORY
# ============================================================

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
        ).order_by("created_at", "id")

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
        }, status=status.HTTP_200_OK)


# ============================================================
# CONVERSATION DELETE
# ============================================================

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
# LEGACY REPOSITORY CHAT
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

        if not question:

            return Response(
                {"error": "Question cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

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

            ai_answer = validate_ai_answer(ai_answer)

            # Save user question.
            ChatMessage.objects.create(
                user=request.user,
                repository=repository,
                role="USER",
                message=question
            )

            # Save AI response.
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
            }, status=status.HTTP_200_OK)

        except ValueError as error:

            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except RuntimeError as error:

            print(f"Legacy chat runtime error: {error}")
            traceback.print_exc()

            return Response(
                {"error": str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        except Exception as error:

            print("\n========== LEGACY CHAT ERROR ==========")
            print(f"Error: {error}")
            traceback.print_exc()
            print("=======================================\n")

            return Response(
                {
                    "error": str(error),
                    "message": "AI response generation failed."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ============================================================
# LEGACY CHAT HISTORY
# ============================================================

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
        ).order_by("created_at", "id")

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
        }, status=status.HTTP_200_OK)
