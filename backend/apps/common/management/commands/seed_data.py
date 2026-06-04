"""
Seed the database with demo users, products, warehouses and stock.

Usage:
    python manage.py seed_data
"""
import random

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import Role
from apps.inventory.services import InventoryService
from apps.products.models import Brand, Category, Product, ProductStatus
from apps.warehouses.models import Warehouse, WarehouseStatus

User = get_user_model()

DEMO_USERS = [
    ("admin", "admin123", Role.SUPER_ADMIN, True),
    ("manager", "manager123", Role.INVENTORY_MANAGER, False),
    ("staff", "staff123", Role.WAREHOUSE_STAFF, False),
]

CATEGORIES = ["Electronics", "Home & Kitchen", "Toys", "Stationery", "Fashion"]
BRANDS = ["DeoDap", "Acme", "Globex", "Initech", "Umbrella"]

PRODUCTS = [
    ("SKU-1001", "Wireless Mouse", "Electronics", "Acme", 250, 499),
    ("SKU-1002", "USB-C Cable 1m", "Electronics", "Globex", 60, 149),
    ("SKU-1003", "Stainless Water Bottle", "Home & Kitchen", "DeoDap", 120, 299),
    ("SKU-1004", "Building Blocks Set", "Toys", "Initech", 300, 699),
    ("SKU-1005", "Gel Pen Pack (10)", "Stationery", "DeoDap", 40, 99),
    ("SKU-1006", "Cotton T-Shirt", "Fashion", "Umbrella", 180, 399),
    ("SKU-1007", "LED Desk Lamp", "Electronics", "Acme", 350, 799),
    ("SKU-1008", "Ceramic Mug", "Home & Kitchen", "Globex", 90, 199),
    ("SKU-1009", "Sticky Notes", "Stationery", "DeoDap", 25, 59),
    ("SKU-1010", "Toy Car", "Toys", "Initech", 110, 249),
]

WAREHOUSES = [
    ("Mumbai Central WH", "WH-MUM", "Mumbai, MH"),
    ("Surat Hub", "WH-SUR", "Surat, GJ"),
    ("Delhi North WH", "WH-DEL", "Delhi, DL"),
]


class Command(BaseCommand):
    help = "Seed demo data for the Inventory Management System."

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write("Seeding users...")
        admin_user = None
        for username, password, role, is_super in DEMO_USERS:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={"role": role, "is_staff": is_super, "is_superuser": is_super},
            )
            if created:
                user.set_password(password)
                user.role = role
                user.is_staff = is_super
                user.is_superuser = is_super
                user.save()
            if role == Role.SUPER_ADMIN:
                admin_user = user

        self.stdout.write("Seeding categories & brands...")
        cats = {name: Category.objects.get_or_create(name=name)[0] for name in CATEGORIES}
        brands = {name: Brand.objects.get_or_create(name=name)[0] for name in BRANDS}

        self.stdout.write("Seeding products...")
        products = []
        for sku, name, cat, brand, cost, sell in PRODUCTS:
            p, _ = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "category": cats[cat],
                    "brand": brands[brand],
                    "cost_price": cost,
                    "selling_price": sell,
                    "barcode": f"890{random.randint(1000000, 9999999)}",
                    "low_stock_threshold": random.choice([5, 10, 15]),
                    "status": ProductStatus.ACTIVE,
                },
            )
            products.append(p)

        self.stdout.write("Seeding warehouses...")
        warehouses = []
        for name, code, location in WAREHOUSES:
            w, _ = Warehouse.objects.get_or_create(
                name=name,
                defaults={
                    "code": code,
                    "location": location,
                    "manager_name": "Warehouse Manager",
                    "status": WarehouseStatus.ACTIVE,
                },
            )
            warehouses.append(w)

        self.stdout.write("Seeding stock (via InventoryService)...")
        for product in products:
            for warehouse in warehouses:
                qty = random.randint(0, 120)
                if qty:
                    InventoryService.stock_in(
                        product=product,
                        warehouse=warehouse,
                        quantity=qty,
                        user=admin_user,
                        reference="SEED",
                        notes="Initial seed stock",
                    )
                    # Random reservations / damages to make the demo realistic.
                    if qty > 20 and random.random() < 0.4:
                        InventoryService.reserve_stock(
                            product=product, warehouse=warehouse,
                            quantity=random.randint(1, min(10, qty)),
                            user=admin_user, reference="SEED-RES",
                        )
                    if qty > 10 and random.random() < 0.3:
                        InventoryService.mark_damaged(
                            product=product, warehouse=warehouse,
                            quantity=random.randint(1, 5),
                            user=admin_user, reference="SEED-DMG",
                        )

        self.stdout.write(self.style.SUCCESS("Done! Demo logins:"))
        self.stdout.write("  admin / admin123      (Super Admin)")
        self.stdout.write("  manager / manager123  (Inventory Manager)")
        self.stdout.write("  staff / staff123      (Warehouse Staff)")
