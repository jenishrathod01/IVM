from django.contrib import admin

from .models import Inventory, StockMovement


@admin.register(Inventory)
class InventoryAdmin(admin.ModelAdmin):
    list_display = (
        "product",
        "warehouse",
        "current_stock",
        "reserved_stock",
        "damaged_stock",
        "available_stock",
    )
    list_filter = ("warehouse",)
    search_fields = ("product__sku", "product__name", "warehouse__name")

    @admin.display(description="Available")
    def available_stock(self, obj):
        return obj.available_stock


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = (
        "created_at",
        "movement_type",
        "product",
        "warehouse",
        "quantity",
        "created_by",
    )
    list_filter = ("movement_type", "warehouse")
    search_fields = ("product__sku", "reference_number")
    date_hierarchy = "created_at"
