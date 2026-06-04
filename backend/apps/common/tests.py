from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase

from apps.inventory.models import Inventory, StockMovement
from apps.products.models import Product
from apps.warehouses.models import Warehouse

User = get_user_model()


class SeedCommandTests(TestCase):
    def test_seed_data_populates_database(self):
        call_command("seed_data", stdout=StringIO())
        self.assertTrue(User.objects.filter(username="admin").exists())
        self.assertEqual(Product.objects.count(), 10)
        self.assertEqual(Warehouse.objects.count(), 3)
        self.assertTrue(Inventory.objects.exists())
        self.assertTrue(StockMovement.objects.exists())

    def test_seed_data_is_idempotent(self):
        call_command("seed_data", stdout=StringIO())
        call_command("seed_data", stdout=StringIO())  # second run must not crash
        self.assertEqual(Product.objects.count(), 10)
