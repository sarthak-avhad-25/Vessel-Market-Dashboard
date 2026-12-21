from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, HttpResponse
from django.urls import include, path, re_path
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.static import serve


def serve_client_asset(request, path):
    """Serve static assets built by Vite from client/dist."""
    return serve(request, path, document_root=settings.CLIENT_DIST_DIR)


@ensure_csrf_cookie
def spa_index(request):
    """Serve the built React SPA index.html for non-API, non-admin routes."""
    index_file = settings.CLIENT_DIST_DIR / 'index.html'
    if not index_file.is_file():
        return HttpResponse(
            'Frontend build not found. Run "pnpm run build" inside client/ '
            'or launch via ./start.sh.',
            status=503,
            content_type='text/plain; charset=utf-8',
        )
    return FileResponse(open(index_file, 'rb'), content_type='text/html; charset=utf-8')


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('market.urls')),
    re_path(r'^(?P<path>assets/.+)$', serve_client_asset),
    re_path(r'^(?!api(?:/|$)|admin(?:/|$)).*$', spa_index),
]
