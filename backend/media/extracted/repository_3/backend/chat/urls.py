
from django.urls import path

from .views import (
    RepositoryConversationListView,
    ConversationChatView,
    ConversationHistoryView,
    ConversationDetailView,
    RepositoryChatView,
    ChatHistoryView,
)

urlpatterns = [
    # New conversation system
    path(
        "repositories/<int:pk>/conversations/",
        RepositoryConversationListView.as_view(),
        name="repository-conversations"
    ),

    path(
        "conversations/<int:conversation_id>/ask/",
        ConversationChatView.as_view(),
        name="conversation-ask"
    ),

    path(
        "conversations/<int:conversation_id>/history/",
        ConversationHistoryView.as_view(),
        name="conversation-history"
    ),

    path(
        "conversations/<int:conversation_id>/",
        ConversationDetailView.as_view(),
        name="conversation-detail"
    ),

    # Existing endpoints
    path(
        "<int:pk>/ask/",
        RepositoryChatView.as_view(),
        name="repository-chat"
    ),

    path(
        "<int:pk>/history/",
        ChatHistoryView.as_view(),
        name="chat-history"
    ),
]
