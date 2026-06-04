from django.contrib import admin

from .models import Warehouse


@admin.register(Warehouse)
class WarehouseAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "location", "manager_name", "status")
    list_filter = ("status",)
    search_fields = ("name", "code", "location")
