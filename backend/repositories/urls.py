
from django.urls import path

from .views import (
    RepositoryListCreateView,
    RepositoryDetailView,
    RepositoryExtractView,
)

urlpatterns = [
    path('', RepositoryListCreateView.as_view(), name='repository-list-create'),

    path('<int:pk>/', RepositoryDetailView.as_view(), name='repository-detail'),

    path('<int:pk>/extract/', RepositoryExtractView.as_view(), name='repository-extract'),
]
