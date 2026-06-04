from rest_framework import serializers

from .models import LowStockAlert


class LowStockAlertSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = LowStockAlert
        fields = [
            "id",
            "product",
            "product_sku",
            "product_name",
            "warehouse",
            "warehouse_name",
            "available_stock",
            "threshold",
            "status",
            "status_display",
            "resolved_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields
