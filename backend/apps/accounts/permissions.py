"""Role-based DRF permission classes."""
from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Role


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_super_admin)


class IsInventoryManager(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and (u.is_super_admin or u.is_inventory_manager))


class IsManagerOrReadOnly(BasePermission):
    """Read for any authenticated user, write for Super Admin / Inventory Manager."""

    def has_permission(self, request, view):
        u = request.user
        if not (u and u.is_authenticated):
            return False
        if request.method in SAFE_METHODS:
            return True
        return u.is_super_admin or u.is_inventory_manager


class IsSuperAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        if not (u and u.is_authenticated):
            return False
        if request.method in SAFE_METHODS:
            return True
        return u.is_super_admin
