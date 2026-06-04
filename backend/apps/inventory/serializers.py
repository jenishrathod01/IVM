from rest_framework import serializers

from .models import Inventory, StockMovement


class InventorySerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)
    available_stock = serializers.IntegerField(read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)
    low_stock_threshold = serializers.IntegerField(
        source="product.low_stock_threshold", read_only=True
    )

    class Meta:
        model = Inventory
        fields = [
            "id",
            "product",
            "product_sku",
            "product_name",
            "warehouse",
            "warehouse_name",
            "current_stock",
            "reserved_stock",
            "damaged_stock",
            "available_stock",
            "low_stock_threshold",
            "is_low_stock",
            "updated_at",
        ]
        read_only_fields = fields


class StockMovementSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)
    destination_warehouse_name = serializers.CharField(
        source="destination_warehouse.name", read_only=True, default=None
    )
    movement_type_display = serializers.CharField(
        source="get_movement_type_display", read_only=True
    )
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True, default=None
    )

    class Meta:
        model = StockMovement
        fields = [
            "id",
            "product",
            "product_sku",
            "product_name",
            "warehouse",
            "warehouse_name",
            "destination_warehouse",
            "destination_warehouse_name",
            "movement_type",
            "movement_type_display",
            "quantity",
            "reference_number",
            "notes",
            "created_by",
            "created_by_username",
            "created_at",
        ]
        read_only_fields = fields


# ---- Action payload serializers -------------------------------------------
class _BaseStockActionSerializer(serializers.Serializer):
    product = serializers.UUIDField()
    warehouse = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1)
    reference_number = serializers.CharField(required=False, allow_blank=True, default="")
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class StockInSerializer(_BaseStockActionSerializer):
    pass


class StockOutSerializer(_BaseStockActionSerializer):
    pass


class ReserveSerializer(_BaseStockActionSerializer):
    pass


class ReleaseSerializer(_BaseStockActionSerializer):
    pass


class DamagedSerializer(_BaseStockActionSerializer):
    pass


class AdjustSerializer(serializers.Serializer):
    product = serializers.UUIDField()
    warehouse = serializers.UUIDField()
    current_stock = serializers.IntegerField(required=False, min_value=0)
    reserved_stock = serializers.IntegerField(required=False, min_value=0)
    damaged_stock = serializers.IntegerField(required=False, min_value=0)
    reference_number = serializers.CharField(required=False, allow_blank=True, default="")
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class TransferSerializer(serializers.Serializer):
    product = serializers.UUIDField()
    source_warehouse = serializers.UUIDField()
    destination_warehouse = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1)
    reference_number = serializers.CharField(required=False, allow_blank=True, default="")
    notes = serializers.CharField(required=False, allow_blank=True, default="")
