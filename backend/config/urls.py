
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static


urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/accounts/', include('accounts.urls')),

    path('api/repositories/', include('repositories.urls')),

    path('api/analyzer/', include('analyzer.urls')),

    path('api/chat/', include('chat.urls')),

    path('api/code-quality/', include('code_quality.urls')),

    path('api/ai/', include('ai_engine.urls')),
]


if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
