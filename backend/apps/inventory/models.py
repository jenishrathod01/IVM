from django.db import models

from apps.common.models import BaseModel


class Inventory(BaseModel):
    """Warehouse-specific stock for a single product."""

    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="inventories"
    )
    warehouse = models.ForeignKey(
        "warehouses.Warehouse", on_delete=models.CASCADE, related_name="inventories"
    )
    current_stock = models.PositiveIntegerField(default=0)
    reserved_stock = models.PositiveIntegerField(default=0)
    damaged_stock = models.PositiveIntegerField(default=0)

    class Meta(BaseModel.Meta):
        verbose_name_plural = "inventories"
        constraints = [
            models.UniqueConstraint(
                fields=["product", "warehouse"], name="uniq_product_warehouse"
            )
        ]
        indexes = [models.Index(fields=["product", "warehouse"])]

    def __str__(self):
        return f"{self.product.sku} @ {self.warehouse.name}: {self.available_stock} avail"

    @property
    def available_stock(self):
        """Available = Current - Reserved - Damaged (never negative)."""
        return max(self.current_stock - self.reserved_stock - self.damaged_stock, 0)

    @property
    def is_low_stock(self):
        return self.available_stock <= self.product.low_stock_threshold


class MovementType(models.TextChoices):
    STOCK_IN = "STOCK_IN", "Stock In"
    STOCK_OUT = "STOCK_OUT", "Stock Out"
    RESERVE = "RESERVE", "Reserve"
    RELEASE = "RELEASE", "Release"
    TRANSFER = "TRANSFER", "Transfer"
    DAMAGED = "DAMAGED", "Damaged"
    ADJUSTMENT = "ADJUSTMENT", "Adjustment"


class StockMovement(BaseModel):
    """Immutable audit record for every stock change."""

    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="movements"
    )
    warehouse = models.ForeignKey(
        "warehouses.Warehouse", on_delete=models.CASCADE, related_name="movements"
    )
    # For TRANSFER: the destination warehouse (source is `warehouse`).
    destination_warehouse = models.ForeignKey(
        "warehouses.Warehouse",
        on_delete=models.SET_NULL,
        related_name="incoming_movements",
        null=True,
        blank=True,
    )
    movement_type = models.CharField(max_length=16, choices=MovementType.choices)
    quantity = models.IntegerField()
    reference_number = models.CharField(max_length=64, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        related_name="movements",
        null=True,
        blank=True,
    )

    class Meta(BaseModel.Meta):
        indexes = [
            models.Index(fields=["product", "created_at"]),
            models.Index(fields=["warehouse", "created_at"]),
            models.Index(fields=["movement_type"]),
        ]

    def __str__(self):
        return f"{self.movement_type} {self.quantity} — {self.product.sku}"
