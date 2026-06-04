from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import DashboardService


class DashboardView(APIView):
    """GET /api/dashboard/ — cards + chart datasets in a single payload."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(DashboardService.full())


class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(DashboardService.summary())
