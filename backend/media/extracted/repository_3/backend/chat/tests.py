
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from rest_framework.test import APIClient

from repositories.models import Repository
from chat.models import ChatConversation, ChatMessage
from chat.services import build_direct_file_answer


class ChatAPITestCase(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="testuser",
            password="TestPassword123"
        )

        self.other_user = User.objects.create_user(
            username="otheruser",
            password="TestPassword123"
        )

        self.repository = Repository.objects.create(
            user=self.user,
            name="Test Repository",
            description="Repository for chat testing",
            status="COMPLETED"
        )

        self.other_repository = Repository.objects.create(
            user=self.other_user,
            name="Other Repository",
            status="COMPLETED"
        )

        self.conversation = ChatConversation.objects.create(
            user=self.user,
            repository=self.repository,
            title="Test Conversation"
        )

        self.conversations_url = reverse(
            "repository-conversations",
            kwargs={"pk": self.repository.id}
        )

        self.ask_url = reverse(
            "conversation-ask",
            kwargs={"conversation_id": self.conversation.id}
        )

        self.history_url = reverse(
            "conversation-history",
            kwargs={"conversation_id": self.conversation.id}
        )

        self.detail_url = reverse(
            "conversation-detail",
            kwargs={"conversation_id": self.conversation.id}
        )

        self.repository_chat_url = reverse(
            "repository-chat",
            kwargs={"pk": self.repository.id}
        )

        self.repository_history_url = reverse(
            "chat-history",
            kwargs={"pk": self.repository.id}
        )

        self.client.force_authenticate(user=self.user)

    # ==================================================
    # AUTHENTICATION
    # ==================================================

    def test_unauthenticated_user_cannot_access_chat(self):
        self.client.force_authenticate(user=None)

        endpoints = [
            self.conversations_url,
            self.ask_url,
            self.history_url,
            self.detail_url,
            self.repository_chat_url,
            self.repository_history_url,
        ]

        for url in endpoints:
            response = self.client.get(url)
            self.assertEqual(response.status_code, 401)

    # ==================================================
    # CONVERSATION CREATION
    # ==================================================

    def test_create_conversation(self):
        response = self.client.post(
            self.conversations_url,
            {},
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        conversation = ChatConversation.objects.filter(
            user=self.user,
            repository=self.repository
        ).order_by("-id").first()

        self.assertIsNotNone(conversation)
        self.assertEqual(conversation.title, "New Chat")
        self.assertEqual(conversation.user, self.user)
        self.assertEqual(conversation.repository, self.repository)

    def test_list_repository_conversations(self):
        response = self.client.get(self.conversations_url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            ChatConversation.objects.filter(
                user=self.user,
                repository=self.repository
            ).count(),
            1
        )

    def test_user_cannot_create_conversation_for_another_users_repository(self):
        url = reverse(
            "repository-conversations",
            kwargs={"pk": self.other_repository.id}
        )

        response = self.client.post(
            url,
            {},
            format="json"
        )

        self.assertIn(response.status_code, [403, 404])

    # ==================================================
    # CONVERSATION CHAT
    # ==================================================

    @patch("chat.views.answer_repository_question")
    def test_send_question_and_receive_ai_answer(self, mock_answer):
        mock_answer.return_value = (
            "The project uses Django and Django REST Framework."
        )

        response = self.client.post(
            self.ask_url,
            {
                "question": "Explain this project."
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            ChatMessage.objects.filter(
                conversation=self.conversation
            ).count(),
            2
        )

        user_message = ChatMessage.objects.get(
            conversation=self.conversation,
            role="USER"
        )

        ai_message = ChatMessage.objects.get(
            conversation=self.conversation,
            role="AI"
        )

        self.assertEqual(
            user_message.message,
            "Explain this project."
        )

        self.assertEqual(
            ai_message.message,
            "The project uses Django and Django REST Framework."
        )

        mock_answer.assert_called_once()

    def test_question_is_required(self):
        response = self.client.post(
            self.ask_url,
            {
                "question": ""
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            ChatMessage.objects.filter(
                conversation=self.conversation
            ).count(),
            0
        )

    def test_question_maximum_length(self):
        response = self.client.post(
            self.ask_url,
            {
                "question": "A" * 2001
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

    @patch("chat.views.answer_repository_question")
    def test_ai_runtime_error_returns_service_unavailable(self, mock_answer):
        mock_answer.side_effect = RuntimeError(
            "AI service unavailable"
        )

        response = self.client.post(
            self.ask_url,
            {
                "question": "Explain the project."
            },
            format="json"
        )

        self.assertEqual(response.status_code, 503)

    @patch("chat.views.answer_repository_question")
    def test_ai_value_error_returns_bad_request(self, mock_answer):
        mock_answer.side_effect = ValueError(
            "Repository is not extracted"
        )

        response = self.client.post(
            self.ask_url,
            {
                "question": "Explain the project."
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

    @patch("chat.views.answer_repository_question")
    def test_ai_empty_answer_is_not_saved(self, mock_answer):
        mock_answer.return_value = ""

        response = self.client.post(
            self.ask_url,
            {
                "question": "Explain the project."
            },
            format="json"
        )

        self.assertIn(response.status_code, [400, 500])

        self.assertEqual(
            ChatMessage.objects.filter(
                conversation=self.conversation
            ).count(),
            0
        )

    # ==================================================
    # CONVERSATION HISTORY
    # ==================================================

    def test_get_conversation_history(self):
        ChatMessage.objects.create(
            user=self.user,
            repository=self.repository,
            conversation=self.conversation,
            role="USER",
            message="What is Django?"
        )

        ChatMessage.objects.create(
            user=self.user,
            repository=self.repository,
            conversation=self.conversation,
            role="AI",
            message="Django is a Python web framework."
        )

        response = self.client.get(self.history_url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            ChatMessage.objects.filter(
                conversation=self.conversation
            ).count(),
            2
        )

    def test_conversation_history_is_empty_initially(self):
        response = self.client.get(self.history_url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            ChatMessage.objects.filter(
                conversation=self.conversation
            ).count(),
            0
        )

    # ==================================================
    # CONVERSATION DELETION
    # ==================================================

    def test_delete_conversation(self):
        response = self.client.delete(self.detail_url)

        # Your current view returns HTTP 200.
        self.assertEqual(response.status_code, 200)

        self.assertFalse(
            ChatConversation.objects.filter(
                id=self.conversation.id
            ).exists()
        )

    def test_user_cannot_delete_another_users_conversation(self):
        other_conversation = ChatConversation.objects.create(
            user=self.other_user,
            repository=self.other_repository,
            title="Private Conversation"
        )

        url = reverse(
            "conversation-detail",
            kwargs={
                "conversation_id": other_conversation.id
            }
        )

        response = self.client.delete(url)

        self.assertIn(response.status_code, [403, 404])

        self.assertTrue(
            ChatConversation.objects.filter(
                id=other_conversation.id
            ).exists()
        )

    # ==================================================
    # USER DATA PROTECTION
    # ==================================================

    def test_user_cannot_access_another_users_conversation(self):
        other_conversation = ChatConversation.objects.create(
            user=self.other_user,
            repository=self.other_repository,
            title="Private Conversation"
        )

        url = reverse(
            "conversation-history",
            kwargs={
                "conversation_id": other_conversation.id
            }
        )

        response = self.client.get(url)

        self.assertIn(response.status_code, [403, 404])

    # ==================================================
    # LEGACY REPOSITORY CHAT
    # ==================================================

    @patch("chat.views.answer_repository_question")
    def test_legacy_repository_chat(self, mock_answer):
        mock_answer.return_value = "This is a test AI response."

        response = self.client.post(
            self.repository_chat_url,
            {
                "question": "Explain the repository."
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            ChatMessage.objects.filter(
                repository=self.repository,
                conversation__isnull=True
            ).count(),
            2
        )

    def test_legacy_repository_chat_rejects_empty_question(self):
        response = self.client.post(
            self.repository_chat_url,
            {
                "question": ""
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_legacy_chat_history(self):
        ChatMessage.objects.create(
            user=self.user,
            repository=self.repository,
            conversation=None,
            role="USER",
            message="Explain the backend."
        )

        ChatMessage.objects.create(
            user=self.user,
            repository=self.repository,
            conversation=None,
            role="AI",
            message="The backend uses Django."
        )

        response = self.client.get(self.repository_history_url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            ChatMessage.objects.filter(
                repository=self.repository,
                conversation__isnull=True
            ).count(),
            2
        )

    # ==================================================
    # REPOSITORY OWNERSHIP
    # ==================================================

    def test_user_cannot_access_another_users_repository_chat(self):
        url = reverse(
            "repository-chat",
            kwargs={"pk": self.other_repository.id}
        )

        response = self.client.post(
            url,
            {
                "question": "Explain this repository."
            },
            format="json"
        )

        self.assertIn(response.status_code, [403, 404])


class DirectRepositoryFileRetrievalTests(TestCase):

    # ==================================================
    # DIRECT FILE RETRIEVAL
    # ==================================================

    def test_retrieve_complete_repository_file(self):
        with tempfile.TemporaryDirectory() as temp_directory:
            extract_path = Path(temp_directory)

            file_path = (
                extract_path
                / "backend"
                / "accounts"
                / "views.py"
            )

            file_path.parent.mkdir(
                parents=True,
                exist_ok=True
            )

            expected_code = (
                "from rest_framework.views import APIView\n\n"
                "class ProfileView(APIView):\n"
                "    pass\n"
            )

            file_path.write_text(
                expected_code,
                encoding="utf-8"
            )

            answer = build_direct_file_answer(
                extract_path,
                "Send me the complete code of backend/accounts/views.py"
            )

            self.assertIsNotNone(answer)

            self.assertIn(
                "ProfileView",
                str(answer)
            )

            self.assertIn(
                "backend/accounts/views.py",
                str(answer)
            )

    def test_normal_question_does_not_trigger_direct_file_retrieval(self):
        with tempfile.TemporaryDirectory() as temp_directory:
            extract_path = Path(temp_directory)

            answer = build_direct_file_answer(
                extract_path,
                "Explain how authentication works in this project."
            )

            self.assertIsNone(answer)

    def test_missing_repository_file_returns_not_found_message(self):
        with tempfile.TemporaryDirectory() as temp_directory:
            extract_path = Path(temp_directory)

            answer = build_direct_file_answer(
                extract_path,
                "Send me the complete code of backend/accounts/views.py"
            )

            self.assertIsNotNone(answer)

            self.assertIn(
                "was not found",
                answer
            )
