from rest_framework.permissions import BasePermission

OFFICE_ADMIN_GROUP = 'Office Admin'
OFFICE_USER_GROUP = 'Office User'


def is_office_admin(user) -> bool:
    """Return True if the authenticated user has Office Admin privileges."""
    if not user or not user.is_authenticated:
        return False
    return bool(
        user.is_staff
        or user.is_superuser
        or user.groups.filter(name=OFFICE_ADMIN_GROUP).exists()
    )


class IsOfficeAdmin(BasePermission):
    message = 'Forbidden: Office Admin permissions required.'

    def has_permission(self, request, view):
        return is_office_admin(request.user)
