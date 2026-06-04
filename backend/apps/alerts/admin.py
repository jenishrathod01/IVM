from django.contrib import admin

from .models import LowStockAlert


@admin.register(LowStockAlert)
class LowStockAlertAdmin(admin.ModelAdmin):
    list_display = ("product", "warehouse", "available_stock", "threshold", "status", "created_at")
    list_filter = ("status", "warehouse")
    search_fields = ("product__sku", "product__name")
