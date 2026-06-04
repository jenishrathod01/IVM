import re
import uuid

from django.db import models

from apps.common.models import BaseModel


class WarehouseStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Active"
    INACTIVE = "INACTIVE", "Inactive"


class Warehouse(BaseModel):
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=32, unique=True, blank=True)
    location = models.CharField(max_length=255, blank=True)
    manager_name = models.CharField(max_length=150, blank=True)
    status = models.CharField(
        max_length=16, choices=WarehouseStatus.choices, default=WarehouseStatus.ACTIVE
    )

    def save(self, *args, **kwargs):
        if not self.code:
            self.code = self._generate_code()
        super().save(*args, **kwargs)

    def _generate_code(self):
        prefix = re.sub(r"[^A-Z0-9]", "", (self.name or "WH").upper())[:4] or "WH"
        return f"{prefix}-{uuid.uuid4().hex[:6].upper()}"

    def __str__(self):
        return self.name
