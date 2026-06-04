from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsManagerOrReadOnly
from apps.products.models import Product
from apps.warehouses.models import Warehouse

from .models import Inventory, StockMovement
from .serializers import (
    AdjustSerializer,
    DamagedSerializer,
    InventorySerializer,
    ReleaseSerializer,
    ReserveSerializer,
    StockInSerializer,
    StockMovementSerializer,
    StockOutSerializer,
    TransferSerializer,
)
from .services import InventoryService, InventoryError


class InventoryViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only inventory view; mutations happen through the action endpoints."""

    queryset = Inventory.objects.select_related("product", "warehouse").all()
    serializer_class = InventorySerializer
    permission_classes = [IsManagerOrReadOnly]
    filterset_fields = ["warehouse", "product"]
    search_fields = ["product__sku", "product__name", "warehouse__name"]
    ordering_fields = ["current_stock", "updated_at"]


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.select_related(
        "product", "warehouse", "destination_warehouse", "created_by"
    ).all()
    serializer_class = StockMovementSerializer
    permission_classes = [IsManagerOrReadOnly]
    filterset_fields = ["movement_type", "warehouse", "product"]
    search_fields = ["product__sku", "product__name", "reference_number"]
    ordering_fields = ["created_at", "quantity"]


# --------------------------------------------------------------------------
# Action endpoints — thin wrappers that delegate to InventoryService.
# --------------------------------------------------------------------------
class _BaseInventoryActionView(APIView):
    permission_classes = [IsManagerOrReadOnly]
    serializer_class = None

    def _resolve(self, data):
        product = get_object_or_404(Product, pk=data["product"])
        warehouse = get_object_or_404(Warehouse, pk=data["warehouse"])
        return product, warehouse

    def _run(self, request, service_method):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product, warehouse = self._resolve(data)
        try:
            inv = service_method(
                product=product,
                warehouse=warehouse,
                quantity=data["quantity"],
                user=request.user,
                reference=data.get("reference_number", ""),
                notes=data.get("notes", ""),
            )
        except InventoryError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(InventorySerializer(inv).data, status=status.HTTP_200_OK)


class StockInView(_BaseInventoryActionView):
    serializer_class = StockInSerializer

    def post(self, request):
        return self._run(request, InventoryService.stock_in)


class StockOutView(_BaseInventoryActionView):
    serializer_class = StockOutSerializer

    def post(self, request):
        return self._run(request, InventoryService.stock_out)


class ReserveView(_BaseInventoryActionView):
    serializer_class = ReserveSerializer

    def post(self, request):
        return self._run(request, InventoryService.reserve_stock)


class ReleaseView(_BaseInventoryActionView):
    serializer_class = ReleaseSerializer

    def post(self, request):
        return self._run(request, InventoryService.release_stock)


class DamagedView(_BaseInventoryActionView):
    serializer_class = DamagedSerializer

    def post(self, request):
        return self._run(request, InventoryService.mark_damaged)


class AdjustView(APIView):
    permission_classes = [IsManagerOrReadOnly]

    def post(self, request):
        serializer = AdjustSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = get_object_or_404(Product, pk=data["product"])
        warehouse = get_object_or_404(Warehouse, pk=data["warehouse"])
        try:
            inv = InventoryService.adjust(
                product=product,
                warehouse=warehouse,
                current=data.get("current_stock"),
                reserved=data.get("reserved_stock"),
                damaged=data.get("damaged_stock"),
                user=request.user,
                reference=data.get("reference_number", ""),
                notes=data.get("notes", ""),
            )
        except InventoryError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(InventorySerializer(inv).data, status=status.HTTP_200_OK)


class TransferView(APIView):
    permission_classes = [IsManagerOrReadOnly]

    def post(self, request):
        serializer = TransferSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = get_object_or_404(Product, pk=data["product"])
        source = get_object_or_404(Warehouse, pk=data["source_warehouse"])
        destination = get_object_or_404(Warehouse, pk=data["destination_warehouse"])
        try:
            result = InventoryService.transfer_stock(
                product=product,
                source_warehouse=source,
                destination_warehouse=destination,
                quantity=data["quantity"],
                user=request.user,
                reference=data.get("reference_number", ""),
                notes=data.get("notes", ""),
            )
        except InventoryError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                "source": InventorySerializer(result["source"]).data,
                "destination": InventorySerializer(result["destination"]).data,
            },
            status=status.HTTP_200_OK,
        )
