
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import Repository
from .serializers import RepositorySerializer
from .services import extract_repository_zip


class RepositoryListCreateView(generics.ListCreateAPIView):

    serializer_class = RepositorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Repository.objects.filter(
            user=self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class RepositoryDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = RepositorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Repository.objects.filter(
            user=self.request.user
        )


class RepositoryExtractView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):

        try:
            repository = Repository.objects.get(
                id=pk,
                user=request.user
            )

        except Repository.DoesNotExist:
            return Response(
                {"error": "Repository not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not repository.zip_file:
            return Response(
                {"error": "Please upload a ZIP file first."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            extracted_path = extract_repository_zip(repository)

            # Extraction is complete.
            # Analysis will start through the analyzer API.
            repository.status = 'PENDING'
            repository.save(
                update_fields=['status', 'updated_at']
            )

            return Response(
                {
                    "message": "Repository extracted successfully.",
                    "repository_id": repository.id,
                    "repository_name": repository.name,
                    "status": repository.status,
                    "extracted_path": str(extracted_path),
                },
                status=status.HTTP_200_OK
            )

        except Exception as error:

            repository.status = 'FAILED'
            repository.save(
                update_fields=['status', 'updated_at']
            )

            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )
