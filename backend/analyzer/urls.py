
from django.urls import path

from .views import (
    ProjectAnalysisView,
    CodeQualityView,
    SecurityScanView,
    AIExplanationView,
    ProjectArchitectureView,
)

urlpatterns = [
    path(
        "<int:pk>/analyze/",
        ProjectAnalysisView.as_view(),
        name="project-analysis",
    ),
    path(
        "<int:pk>/quality/",
        CodeQualityView.as_view(),
        name="code-quality",
    ),
    path(
        "<int:pk>/security/",
        SecurityScanView.as_view(),
        name="security-scan",
    ),
    path(
        "<int:pk>/ai-explain/",
        AIExplanationView.as_view(),
        name="ai-explanation",
    ),
    path(
        "<int:pk>/architecture/",
        ProjectArchitectureView.as_view(),
        name="project-architecture",
    ),
]
