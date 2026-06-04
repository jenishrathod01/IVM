from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import LowStockAlertViewSet

router = DefaultRouter()
router.register("alerts", LowStockAlertViewSet, basename="alert")

urlpatterns = [path("", include(router.urls))]
