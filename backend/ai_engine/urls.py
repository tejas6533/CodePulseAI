
from django.urls import path

from ai_engine.views import (
    CodeExplanationView,
    AICodeReviewView,
    CodeReviewHistoryListView,
    CodeReviewHistoryDetailView,
)

urlpatterns = [

    # Existing features
    path(
        "explain/",
        CodeExplanationView.as_view(),
        name="code-explanation",
    ),

    path(
        "review/",
        AICodeReviewView.as_view(),
        name="ai-code-review",
    ),

    # Review history
    path(
        "review-history/",
        CodeReviewHistoryListView.as_view(),
        name="code-review-history",
    ),

    path(
        "review-history/<int:pk>/",
        CodeReviewHistoryDetailView.as_view(),
        name="code-review-history-detail",
    ),
]
