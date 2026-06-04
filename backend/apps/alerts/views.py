from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsManagerOrReadOnly

from .models import AlertStatus, LowStockAlert
from .serializers import LowStockAlertSerializer


class LowStockAlertViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = LowStockAlert.objects.select_related("product", "warehouse").all()
    serializer_class = LowStockAlertSerializer
    permission_classes = [IsManagerOrReadOnly]
    filterset_fields = ["status", "warehouse", "product"]
    search_fields = ["product__sku", "product__name", "warehouse__name"]
    ordering_fields = ["created_at", "available_stock"]

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        alert.status = AlertStatus.RESOLVED
        alert.resolved_at = timezone.now()
        alert.save(update_fields=["status", "resolved_at", "updated_at"])
        return Response(self.get_serializer(alert).data, status=status.HTTP_200_OK)
