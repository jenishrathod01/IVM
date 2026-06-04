from django.contrib.auth import get_user_model
from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .permissions import IsSuperAdmin
from .serializers import LoginSerializer, UserCreateSerializer, UserSerializer

User = get_user_model()


class LoginView(TokenObtainPairView):
    """POST username/password -> access + refresh tokens + user payload."""

    serializer_class = LoginSerializer
    permission_classes = [AllowAny]


class LogoutView(APIView):
    """Blacklist-free logout: client drops tokens; refresh optionally rotated out."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Stateless JWT: simply acknowledge. (Blacklist app can be added later.)
        try:
            refresh = request.data.get("refresh")
            if refresh:
                RefreshToken(refresh)  # validate shape; no-op if not blacklisting
        except Exception:
            pass
        return Response({"detail": "Logged out."}, status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class UserViewSet(viewsets.ModelViewSet):
    """User administration — restricted to Super Admin."""

    queryset = User.objects.all().order_by("username")
    permission_classes = [IsSuperAdmin]
    filterset_fields = ["role", "is_active"]
    search_fields = ["username", "email", "first_name", "last_name"]
    ordering_fields = ["username", "created_at"]

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return UserCreateSerializer
        return UserSerializer
