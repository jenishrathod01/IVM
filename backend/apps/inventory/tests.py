from django.test import TestCase

from apps.alerts.models import AlertStatus, LowStockAlert
from apps.products.models import Product
from apps.warehouses.models import Warehouse

from .models import Inventory, MovementType, StockMovement
from .services import InventoryError, InventoryService


class InventoryServiceTests(TestCase):
    def setUp(self):
        self.product = Product.objects.create(
            sku="T-1", name="Test Widget", cost_price=10, selling_price=20,
            low_stock_threshold=10,
        )
        self.wh1 = Warehouse.objects.create(name="WH1")
        self.wh2 = Warehouse.objects.create(name="WH2")

    def _inv(self, wh):
        return Inventory.objects.get(product=self.product, warehouse=wh)

    def test_available_stock_formula(self):
        InventoryService.stock_in(self.product, self.wh1, 100)
        InventoryService.reserve_stock(self.product, self.wh1, 20)
        InventoryService.mark_damaged(self.product, self.wh1, 5)
        inv = self._inv(self.wh1)
        self.assertEqual(inv.current_stock, 100)
        self.assertEqual(inv.reserved_stock, 20)
        self.assertEqual(inv.damaged_stock, 5)
        self.assertEqual(inv.available_stock, 75)  # 100 - 20 - 5

    def test_every_action_creates_a_movement(self):
        InventoryService.stock_in(self.product, self.wh1, 50)
        InventoryService.reserve_stock(self.product, self.wh1, 10)
        InventoryService.release_stock(self.product, self.wh1, 5)
        self.assertEqual(StockMovement.objects.count(), 3)
        self.assertTrue(
            StockMovement.objects.filter(movement_type=MovementType.STOCK_IN).exists()
        )

    def test_cannot_reserve_more_than_available(self):
        InventoryService.stock_in(self.product, self.wh1, 10)
        with self.assertRaises(InventoryError):
            InventoryService.reserve_stock(self.product, self.wh1, 11)

    def test_cannot_stock_out_more_than_available(self):
        InventoryService.stock_in(self.product, self.wh1, 10)
        InventoryService.reserve_stock(self.product, self.wh1, 8)
        with self.assertRaises(InventoryError):
            InventoryService.stock_out(self.product, self.wh1, 5)  # only 2 available

    def test_transfer_moves_stock_between_warehouses(self):
        InventoryService.stock_in(self.product, self.wh1, 30)
        InventoryService.transfer_stock(self.product, self.wh1, self.wh2, 10)
        self.assertEqual(self._inv(self.wh1).current_stock, 20)
        self.assertEqual(self._inv(self.wh2).current_stock, 10)
        self.assertTrue(
            StockMovement.objects.filter(
                movement_type=MovementType.TRANSFER, destination_warehouse=self.wh2
            ).exists()
        )

    def test_transfer_requires_distinct_warehouses(self):
        InventoryService.stock_in(self.product, self.wh1, 30)
        with self.assertRaises(InventoryError):
            InventoryService.transfer_stock(self.product, self.wh1, self.wh1, 5)

    def test_low_stock_alert_created_and_resolved(self):
        # 8 available <= threshold 10 -> alert
        InventoryService.stock_in(self.product, self.wh1, 8)
        self.assertEqual(
            LowStockAlert.objects.filter(status=AlertStatus.ACTIVE).count(), 1
        )
        # restock above threshold -> alert resolved
        InventoryService.stock_in(self.product, self.wh1, 20)  # now 28 available
        self.assertEqual(
            LowStockAlert.objects.filter(status=AlertStatus.ACTIVE).count(), 0
        )
        self.assertEqual(
            LowStockAlert.objects.filter(status=AlertStatus.RESOLVED).count(), 1
        )

    def test_adjust_rejects_reserved_plus_damaged_over_current(self):
        InventoryService.stock_in(self.product, self.wh1, 100)
        with self.assertRaises(InventoryError):
            InventoryService.adjust(
                self.product, self.wh1, current=10, reserved=8, damaged=5
            )
