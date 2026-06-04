from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.accounts.models import Role
from apps.products.models import Product
from apps.warehouses.models import Warehouse

User = get_user_model()


class APIFlowTests(APITestCase):
    def setUp(self):
        self.manager = User.objects.create_user(
            "manager", password="pass1234", role=Role.INVENTORY_MANAGER
        )
        self.staff = User.objects.create_user(
            "staff", password="pass1234", role=Role.WAREHOUSE_STAFF
        )
        self.product = Product.objects.create(
            sku="API-1", name="API Widget", cost_price=5, selling_price=12,
            low_stock_threshold=10,
        )
        self.wh = Warehouse.objects.create(name="Main")

    def auth(self, username):
        res = self.client.post(
            "/api/auth/login/", {"username": username, "password": "pass1234"}
        )
        self.assertEqual(res.status_code, 200, res.content)
        token = res.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        return res.data

    def test_login_returns_user_and_role(self):
        data = self.auth("manager")
        self.assertEqual(data["user"]["role"], Role.INVENTORY_MANAGER)
        self.assertIn("refresh", data)

    def test_stock_in_then_inventory_reflects_available(self):
        self.auth("manager")
        res = self.client.post(
            "/api/inventory/stock-in/",
            {"product": str(self.product.id), "warehouse": str(self.wh.id), "quantity": 50},
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.data["available_stock"], 50)

        inv = self.client.get("/api/inventory/")
        self.assertEqual(inv.data["count"], 1)
        self.assertEqual(inv.data["results"][0]["available_stock"], 50)

    def test_staff_cannot_mutate_inventory(self):
        self.auth("staff")
        res = self.client.post(
            "/api/inventory/stock-in/",
            {"product": str(self.product.id), "warehouse": str(self.wh.id), "quantity": 5},
            format="json",
        )
        self.assertEqual(res.status_code, 403)

    def test_business_rule_error_returns_400(self):
        self.auth("manager")
        res = self.client.post(
            "/api/inventory/reserve/",
            {"product": str(self.product.id), "warehouse": str(self.wh.id), "quantity": 5},
            format="json",
        )
        self.assertEqual(res.status_code, 400)  # nothing available to reserve

    def test_dashboard_aggregates(self):
        self.auth("manager")
        self.client.post(
            "/api/inventory/stock-in/",
            {"product": str(self.product.id), "warehouse": str(self.wh.id), "quantity": 8},
            format="json",
        )  # 8 <= threshold 10 -> low stock alert
        res = self.client.get("/api/dashboard/")
        self.assertEqual(res.status_code, 200, res.content)
        summary = res.data["summary"]
        self.assertEqual(summary["total_products"], 1)
        self.assertEqual(summary["current_stock"], 8)
        self.assertEqual(summary["available_stock"], 8)
        self.assertEqual(summary["low_stock_items"], 1)
        self.assertEqual(len(res.data["warehouse_distribution"]), 1)

    def test_transfer_endpoint(self):
        wh2 = Warehouse.objects.create(name="Second")
        self.auth("manager")
        self.client.post(
            "/api/inventory/stock-in/",
            {"product": str(self.product.id), "warehouse": str(self.wh.id), "quantity": 20},
            format="json",
        )
        res = self.client.post(
            "/api/inventory/transfer/",
            {
                "product": str(self.product.id),
                "source_warehouse": str(self.wh.id),
                "destination_warehouse": str(wh2.id),
                "quantity": 5,
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.data["source"]["current_stock"], 15)
        self.assertEqual(res.data["destination"]["current_stock"], 5)
