
from django.db import models
from django.contrib.auth.models import User


class Repository(models.Model):

    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ANALYZING', 'Analyzing'),
        ('COMPLETED', 'Completed'),
        ('FAILED', 'Failed'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='repositories'
    )

    name = models.CharField(max_length=255)

    description = models.TextField(blank=True, null=True)

    github_url = models.URLField(blank=True, null=True)

    zip_file = models.FileField(
        upload_to='repositories/',
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

