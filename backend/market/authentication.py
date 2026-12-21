from rest_framework.authentication import SessionAuthentication


class SessionAuthentication401(SessionAuthentication):
    """
    SessionAuthentication subclass that emits a WWW-Authenticate header so DRF
    returns 401 Unauthorized for anonymous requests and 403 Forbidden for
    authenticated users lacking the required role.
    """

    def authenticate_header(self, request):
        return 'Session realm="api"'
