
from django.db import models
from django.contrib.auth.models import User
from repositories.models import Repository


class ChatMessage(models.Model):
    ROLE_CHOICES = [
        ('USER', 'User'),
        ('AI', 'AI'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='chat_messages'
    )

    repository = models.ForeignKey(
        Repository,
        on_delete=models.CASCADE,
        related_name='chat_messages'
    )

    role = models.CharField(
        max_length=10,
        choices=ROLE_CHOICES
    )

    message = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.role} - {self.repository.name}"
