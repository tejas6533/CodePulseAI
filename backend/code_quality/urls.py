
from django.urls import path

from .views import (
    CodeQualityAnalysisView,
    RepositoryQualityAnalysisView,
)


urlpatterns = [
    path(
        "analyze/",
        CodeQualityAnalysisView.as_view(),
        name="code-quality-analysis"
    ),

    path(
        "repository/",
        RepositoryQualityAnalysisView.as_view(),
        name="repository-quality-analysis"
    ),
]
