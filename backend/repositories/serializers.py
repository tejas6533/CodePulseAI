
from rest_framework import serializers
from .models import Repository


class RepositorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Repository
        fields = [
            'id',
            'name',
            'description',
            'github_url',
            'zip_file',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'status',
            'created_at',
            'updated_at',
        ]

    def validate_zip_file(self, value):
        if value:
            if not value.name.lower().endswith('.zip'):
                raise serializers.ValidationError(
                    "Only ZIP files are allowed."
                )

            if value.size > 100 * 1024 * 1024:
                raise serializers.ValidationError(
                    "ZIP file size cannot exceed 100 MB."
                )

        return value
