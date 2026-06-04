from django.db import models

from apps.common.models import BaseModel


class AlertStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Active"
    RESOLVED = "RESOLVED", "Resolved"


class LowStockAlert(BaseModel):
    """Raised when available stock for a product in a warehouse hits its threshold."""

    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="alerts"
    )
    warehouse = models.ForeignKey(
        "warehouses.Warehouse", on_delete=models.CASCADE, related_name="alerts"
    )
    available_stock = models.IntegerField()
    threshold = models.IntegerField()
    status = models.CharField(
        max_length=16, choices=AlertStatus.choices, default=AlertStatus.ACTIVE
    )
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["product", "warehouse"],
                condition=models.Q(status="ACTIVE"),
                name="uniq_active_alert_per_product_warehouse",
            )
        ]

    def __str__(self):
        return f"LOW STOCK: {self.product.sku} @ {self.warehouse.name} ({self.available_stock})"
