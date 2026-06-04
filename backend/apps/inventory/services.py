"""
InventoryService — all stock business logic lives here, never in views.

Every mutating operation:
  * runs inside a DB transaction with row-level locking (select_for_update),
  * enforces the business rules,
  * writes an immutable StockMovement audit record,
  * re-evaluates the low-stock alert for the affected inventory row.
"""
from django.db import transaction

from .models import Inventory, MovementType, StockMovement


class InventoryError(Exception):
    """Raised when a stock operation violates a business rule."""


class InventoryService:
    # ------------------------------------------------------------------ utils
    @staticmethod
    def _get_locked_inventory(product, warehouse, create=True):
        qs = Inventory.objects.select_for_update()
        inv = qs.filter(product=product, warehouse=warehouse).first()
        if inv is None:
            if not create:
                raise InventoryError(
                    "No inventory record exists for this product in this warehouse."
                )
            inv = Inventory.objects.create(product=product, warehouse=warehouse)
            inv = qs.get(pk=inv.pk)
        return inv

    @staticmethod
    def _validate_qty(quantity):
        if quantity is None or int(quantity) <= 0:
            raise InventoryError("Quantity must be a positive integer.")
        return int(quantity)

    @staticmethod
    def _record(inv, movement_type, quantity, user=None, reference="", notes="", destination=None):
        movement = StockMovement.objects.create(
            product=inv.product,
            warehouse=inv.warehouse,
            destination_warehouse=destination,
            movement_type=movement_type,
            quantity=quantity,
            reference_number=reference,
            notes=notes,
            created_by=user,
        )
        InventoryService._evaluate_alert(inv)
        return movement

    @staticmethod
    def _evaluate_alert(inv):
        # Imported lazily to avoid a circular import with the alerts app.
        from apps.alerts.services import AlertService

        AlertService.sync_for_inventory(inv)

    # ------------------------------------------------------------- operations
    @classmethod
    @transaction.atomic
    def stock_in(cls, product, warehouse, quantity, user=None, reference="", notes=""):
        qty = cls._validate_qty(quantity)
        inv = cls._get_locked_inventory(product, warehouse)
        inv.current_stock += qty
        inv.save(update_fields=["current_stock", "updated_at"])
        cls._record(inv, MovementType.STOCK_IN, qty, user, reference, notes)
        return inv

    @classmethod
    @transaction.atomic
    def stock_out(cls, product, warehouse, quantity, user=None, reference="", notes=""):
        qty = cls._validate_qty(quantity)
        inv = cls._get_locked_inventory(product, warehouse, create=False)
        if qty > inv.available_stock:
            raise InventoryError(
                f"Cannot stock out {qty}: only {inv.available_stock} available."
            )
        inv.current_stock -= qty
        inv.save(update_fields=["current_stock", "updated_at"])
        cls._record(inv, MovementType.STOCK_OUT, qty, user, reference, notes)
        return inv

    @classmethod
    @transaction.atomic
    def reserve_stock(cls, product, warehouse, quantity, user=None, reference="", notes=""):
        qty = cls._validate_qty(quantity)
        inv = cls._get_locked_inventory(product, warehouse, create=False)
        if qty > inv.available_stock:
            raise InventoryError(
                f"Cannot reserve {qty}: only {inv.available_stock} available."
            )
        inv.reserved_stock += qty
        inv.save(update_fields=["reserved_stock", "updated_at"])
        cls._record(inv, MovementType.RESERVE, qty, user, reference, notes)
        return inv

    @classmethod
    @transaction.atomic
    def release_stock(cls, product, warehouse, quantity, user=None, reference="", notes=""):
        qty = cls._validate_qty(quantity)
        inv = cls._get_locked_inventory(product, warehouse, create=False)
        if qty > inv.reserved_stock:
            raise InventoryError(
                f"Cannot release {qty}: only {inv.reserved_stock} reserved."
            )
        inv.reserved_stock -= qty
        inv.save(update_fields=["reserved_stock", "updated_at"])
        cls._record(inv, MovementType.RELEASE, qty, user, reference, notes)
        return inv

    @classmethod
    @transaction.atomic
    def mark_damaged(cls, product, warehouse, quantity, user=None, reference="", notes=""):
        qty = cls._validate_qty(quantity)
        inv = cls._get_locked_inventory(product, warehouse, create=False)
        if qty > inv.available_stock:
            raise InventoryError(
                f"Cannot mark {qty} damaged: only {inv.available_stock} available."
            )
        inv.damaged_stock += qty
        inv.save(update_fields=["damaged_stock", "updated_at"])
        cls._record(inv, MovementType.DAMAGED, qty, user, reference, notes)
        return inv

    @classmethod
    @transaction.atomic
    def adjust(cls, product, warehouse, *, current=None, reserved=None, damaged=None,
               user=None, reference="", notes=""):
        """Absolute set of one or more counters; records an ADJUSTMENT movement."""
        inv = cls._get_locked_inventory(product, warehouse)
        new_current = inv.current_stock if current is None else int(current)
        new_reserved = inv.reserved_stock if reserved is None else int(reserved)
        new_damaged = inv.damaged_stock if damaged is None else int(damaged)

        if min(new_current, new_reserved, new_damaged) < 0:
            raise InventoryError("Stock values cannot be negative.")
        if new_reserved + new_damaged > new_current:
            raise InventoryError(
                "Reserved + Damaged cannot exceed Current stock "
                f"({new_reserved} + {new_damaged} > {new_current})."
            )

        delta = new_current - inv.current_stock
        inv.current_stock = new_current
        inv.reserved_stock = new_reserved
        inv.damaged_stock = new_damaged
        inv.save(update_fields=["current_stock", "reserved_stock", "damaged_stock", "updated_at"])
        cls._record(inv, MovementType.ADJUSTMENT, delta, user, reference, notes)
        return inv

    @classmethod
    @transaction.atomic
    def transfer_stock(cls, product, source_warehouse, destination_warehouse, quantity,
                       user=None, reference="", notes=""):
        qty = cls._validate_qty(quantity)
        if source_warehouse == destination_warehouse:
            raise InventoryError("Source and destination warehouses must differ.")

        source = cls._get_locked_inventory(product, source_warehouse, create=False)
        if qty > source.available_stock:
            raise InventoryError(
                f"Cannot transfer {qty}: only {source.available_stock} available at source."
            )
        dest = cls._get_locked_inventory(product, destination_warehouse)

        source.current_stock -= qty
        dest.current_stock += qty
        source.save(update_fields=["current_stock", "updated_at"])
        dest.save(update_fields=["current_stock", "updated_at"])

        # One TRANSFER record on the source row carrying the destination.
        StockMovement.objects.create(
            product=product,
            warehouse=source_warehouse,
            destination_warehouse=destination_warehouse,
            movement_type=MovementType.TRANSFER,
            quantity=qty,
            reference_number=reference,
            notes=notes,
            created_by=user,
        )
        cls._evaluate_alert(source)
        cls._evaluate_alert(dest)
        return {"source": source, "destination": dest}
