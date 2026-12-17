
from rest_framework import serializers


class ChatQuestionSerializer(serializers.Serializer):
    question = serializers.CharField(
        required=True,
        max_length=2000,
        allow_blank=False
    )
