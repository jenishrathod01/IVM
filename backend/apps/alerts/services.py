"""AlertService — keeps low-stock alerts in sync with inventory levels."""
from django.utils import timezone

from .models import AlertStatus, LowStockAlert


class AlertService:
    @staticmethod
    def sync_for_inventory(inventory):
        """
        Re-evaluate the low-stock condition for one inventory row.

        * available <= threshold  -> ensure an ACTIVE alert exists (refresh figures)
        * available  > threshold  -> resolve any open alert
        """
        product = inventory.product
        warehouse = inventory.warehouse
        available = inventory.available_stock
        threshold = product.low_stock_threshold

        active = LowStockAlert.objects.filter(
            product=product, warehouse=warehouse, status=AlertStatus.ACTIVE
        ).first()

        if available <= threshold:
            if active:
                active.available_stock = available
                active.threshold = threshold
                active.save(update_fields=["available_stock", "threshold", "updated_at"])
                return active
            return LowStockAlert.objects.create(
                product=product,
                warehouse=warehouse,
                available_stock=available,
                threshold=threshold,
                status=AlertStatus.ACTIVE,
            )

        if active:
            active.status = AlertStatus.RESOLVED
            active.resolved_at = timezone.now()
            active.save(update_fields=["status", "resolved_at", "updated_at"])
        return None
