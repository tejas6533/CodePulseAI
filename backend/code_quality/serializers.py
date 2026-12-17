
from rest_framework import serializers


class CodeQualitySerializer(serializers.Serializer):
    code = serializers.CharField(
        required=True,
        allow_blank=False
    )

    filename = serializers.CharField(
        required=False,
        default="unknown.py"
    )
