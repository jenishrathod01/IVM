"""DashboardService — read-only analytics aggregations for the dashboard."""
from datetime import timedelta

from django.db.models import Count, F, IntegerField, Sum, Value
from django.db.models.functions import Coalesce, Greatest, TruncDate
from django.utils import timezone

from apps.alerts.models import AlertStatus, LowStockAlert
from apps.inventory.models import Inventory, StockMovement
from apps.products.models import Product
from apps.warehouses.models import Warehouse

def available_expr():
    """Fresh expression each call: max(current - reserved - damaged, 0).

    A new instance is returned every time because Django mutates expression
    objects while resolving them, so a shared module-level instance cannot be
    reused safely across multiple queries.
    """
    return Greatest(
        F("current_stock") - F("reserved_stock") - F("damaged_stock"),
        Value(0),
        output_field=IntegerField(),
    )


class DashboardService:
    @staticmethod
    def summary():
        agg = Inventory.objects.aggregate(
            current=Coalesce(Sum("current_stock"), 0),
            reserved=Coalesce(Sum("reserved_stock"), 0),
            damaged=Coalesce(Sum("damaged_stock"), 0),
        )
        available = (
            Inventory.objects.annotate(avail=available_expr()).aggregate(
                total=Coalesce(Sum("avail"), 0)
            )["total"]
        )
        return {
            "total_products": Product.objects.count(),
            "total_warehouses": Warehouse.objects.count(),
            "current_stock": agg["current"],
            "available_stock": available,
            "reserved_stock": agg["reserved"],
            "damaged_stock": agg["damaged"],
            "low_stock_items": LowStockAlert.objects.filter(
                status=AlertStatus.ACTIVE
            ).count(),
        }

    @staticmethod
    def movement_trends(days=14):
        since = timezone.now() - timedelta(days=days)
        rows = (
            StockMovement.objects.filter(created_at__gte=since)
            .annotate(day=TruncDate("created_at"))
            .values("day", "movement_type")
            .annotate(total=Count("id"))
            .order_by("day")
        )
        return list(rows)

    @staticmethod
    def top_products_by_stock(limit=10):
        rows = (
            Inventory.objects.values("product__sku", "product__name")
            .annotate(total_stock=Coalesce(Sum("current_stock"), 0))
            .order_by("-total_stock")[:limit]
        )
        return [
            {
                "sku": r["product__sku"],
                "name": r["product__name"],
                "total_stock": r["total_stock"],
            }
            for r in rows
        ]

    @staticmethod
    def low_stock_products(limit=10):
        rows = (
            LowStockAlert.objects.filter(status=AlertStatus.ACTIVE)
            .select_related("product", "warehouse")
            .order_by("available_stock")[:limit]
        )
        return [
            {
                "sku": a.product.sku,
                "name": a.product.name,
                "warehouse": a.warehouse.name,
                "available_stock": a.available_stock,
                "threshold": a.threshold,
            }
            for a in rows
        ]

    @staticmethod
    def warehouse_distribution():
        # NB: annotation names must NOT shadow the model fields referenced
        # inside available_expr() — otherwise F("current_stock") would resolve
        # to the Sum() aggregate instead of the raw column.
        rows = (
            Inventory.objects.values("warehouse__name")
            .annotate(
                total_current=Coalesce(Sum("current_stock"), 0),
                total_available=Coalesce(Sum(available_expr()), 0),
            )
            .order_by("-total_current")
        )
        return [
            {
                "warehouse": r["warehouse__name"],
                "current_stock": r["total_current"],
                "available_stock": r["total_available"],
            }
            for r in rows
        ]

    @classmethod
    def full(cls):
        return {
            "summary": cls.summary(),
            "movement_trends": cls.movement_trends(),
            "top_products_by_stock": cls.top_products_by_stock(),
            "low_stock_products": cls.low_stock_products(),
            "warehouse_distribution": cls.warehouse_distribution(),
        }
