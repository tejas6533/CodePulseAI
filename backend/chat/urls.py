
from django.urls import path

from .views import (
    RepositoryChatView,
    ChatHistoryView,
)

urlpatterns = [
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
