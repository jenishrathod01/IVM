from django.urls import path

from .views import DashboardSummaryView, DashboardView

urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("dashboard/summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
]
