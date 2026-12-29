
from django.db import models
from django.contrib.auth.models import User


class CodeReviewHistory(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="code_review_history"
    )

    filename = models.CharField(max_length=255)

    code = models.TextField()

    review = models.TextField()

    model_name = models.CharField(
        max_length=100,
        default="qwen2.5:1.5b"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Code Review History"
        verbose_name_plural = "Code Review Histories"

    def __str__(self):
        return f"{self.filename} - {self.user.username}"
