from rest_framework import viewsets

from apps.accounts.permissions import IsManagerOrReadOnly

from .models import Warehouse
from .serializers import WarehouseSerializer


class WarehouseViewSet(viewsets.ModelViewSet):
    queryset = Warehouse.objects.all()
    serializer_class = WarehouseSerializer
    permission_classes = [IsManagerOrReadOnly]
    filterset_fields = ["status"]
    search_fields = ["name", "code", "location", "manager_name"]
    ordering_fields = ["name", "created_at"]
