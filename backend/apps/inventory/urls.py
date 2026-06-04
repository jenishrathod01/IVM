from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdjustView,
    DamagedView,
    InventoryViewSet,
    ReleaseView,
    ReserveView,
    StockInView,
    StockMovementViewSet,
    StockOutView,
    TransferView,
)

router = DefaultRouter()
router.register("inventory", InventoryViewSet, basename="inventory")
router.register("movements", StockMovementViewSet, basename="movement")

urlpatterns = [
    path("inventory/stock-in/", StockInView.as_view(), name="stock-in"),
    path("inventory/stock-out/", StockOutView.as_view(), name="stock-out"),
    path("inventory/reserve/", ReserveView.as_view(), name="reserve"),
    path("inventory/release/", ReleaseView.as_view(), name="release"),
    path("inventory/damaged/", DamagedView.as_view(), name="damaged"),
    path("inventory/adjust/", AdjustView.as_view(), name="adjust"),
    path("inventory/transfer/", TransferView.as_view(), name="transfer"),
    path("", include(router.urls)),
]
