from django.contrib.auth import authenticate, login, logout
from django.db import IntegrityError, connection
from django.db.models import Sum
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Region, VesselRate
from .permissions import IsOfficeAdmin, is_office_admin
from .serializers import (
    LoginSerializer,
    VesselRateCreateSerializer,
    parse_iso_date,
    serialize_aggregated_row,
    serialize_rate,
)


def _serialize_user(user) -> dict:
    admin_flag = is_office_admin(user)
    return {
        'id': user.id,
        'username': user.get_username(),
        'role': 'admin' if admin_flag else 'user',
        'isAdmin': admin_flag,
    }


def _parse_date_and_region_filters(query_params):
    region = (query_params.get('region') or '').strip()
    if region and region not in Region.values:
        return None, {
            'error': f'Invalid "region". Must be one of: {", ".join(Region.values)}.'
        }

    from_raw = (query_params.get('from') or '').strip()
    to_raw = (query_params.get('to') or '').strip()

    from_date = None
    to_date = None

    try:
        if from_raw:
            from_date = parse_iso_date(from_raw, 'from')
        if to_raw:
            to_date = parse_iso_date(to_raw, 'to')
    except serializers.ValidationError as exc:
        detail = exc.detail[0] if isinstance(exc.detail, list) else exc.detail
        return None, {'error': str(detail)}

    if from_date and to_date and from_date > to_date:
        return None, {'error': '"from" date must be on or before "to" date.'}

    return {
        'region': region or None,
        'from_date': from_date,
        'to_date': to_date,
    }, None


class HealthView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1')
            return Response({'status': 'ok', 'database': 'ok'})
        except Exception:
            return Response(
                {'status': 'error', 'database': 'unreachable'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


@method_decorator(ensure_csrf_cookie, name='dispatch')
class CsrfView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({'csrfToken': get_token(request)})


@method_decorator(ensure_csrf_cookie, name='dispatch')
class AuthMeView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        if request.user.is_authenticated:
            return Response({
                'authenticated': True,
                'user': _serialize_user(request.user),
                'csrfToken': get_token(request),
            })
        return Response({
            'authenticated': False,
            'user': None,
            'csrfToken': get_token(request),
        })


@method_decorator(csrf_protect, name='dispatch')
class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {
                    'error': 'Username and password are required.',
                    'details': serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(
            request,
            username=serializer.validated_data['username'],
            password=serializer.validated_data['password'],
        )
        if user is None or not user.is_active:
            return Response(
                {'error': 'Invalid username or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, user)
        return Response({
            'authenticated': True,
            'user': _serialize_user(user),
            # Return rotated CSRF token after session login.
            'csrfToken': get_token(request),
        })


@method_decorator(csrf_protect, name='dispatch')
class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response({
            'authenticated': False,
            'user': None,
            'csrfToken': get_token(request),
        })


class RegionListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({'regions': list(Region.values)})


class VesselListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        region = (request.query_params.get('region') or '').strip()
        qs = VesselRate.objects.all()

        if region:
            if region not in Region.values:
                return Response(
                    {
                        'error': (
                            f'Invalid "region". Must be one of: '
                            f'{", ".join(Region.values)}.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            qs = qs.filter(region=region)

        vessels = sorted(
            qs.order_by('vessel').values_list('vessel', flat=True).distinct(),
            key=lambda name: name.lower(),
        )
        return Response({'vessels': vessels})


class RateListCreateView(APIView):
    """
    GET /api/rates — Public read-only access for Office User view.
        Supports vessel, region, from, and to query filters.
    POST /api/rates — Office Admin only (server-enforced).
    """

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsOfficeAdmin()]
        return [AllowAny()]

    def get(self, request):
        filters, error = _parse_date_and_region_filters(request.query_params)
        if error:
            return Response(error, status=status.HTTP_400_BAD_REQUEST)

        vessel = (request.query_params.get('vessel') or '').strip()

        qs = VesselRate.objects.all()
        if vessel:
            qs = qs.filter(vessel__iexact=vessel)
        if filters['region']:
            qs = qs.filter(region=filters['region'])
        if filters['from_date']:
            qs = qs.filter(date__gte=filters['from_date'])
        if filters['to_date']:
            qs = qs.filter(date__lte=filters['to_date'])

        qs = qs.order_by('date', 'vessel')
        data = [serialize_rate(record) for record in qs]

        return Response({
            'vessel': vessel or None,
            'region': filters['region'],
            'data': data,
        })

    def post(self, request):
        serializer = VesselRateCreateSerializer(data=request.data)
        if not serializer.is_valid():
            messages = []
            for field, errs in serializer.errors.items():
                if isinstance(errs, list):
                    for err in errs:
                        messages.append(f'{field}: {err}')
                else:
                    messages.append(f'{field}: {errs}')
            return Response(
                {'error': 'Validation failed.', 'details': messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        kwargs = serializer.to_model_kwargs()

        if VesselRate.objects.filter(
            vessel__iexact=kwargs['vessel'],
            date=kwargs['date'],
        ).exists():
            return Response(
                {'error': 'A rate entry for this vessel and date already exists.'},
                status=status.HTTP_409_CONFLICT,
            )

        try:
            record = VesselRate.objects.create(**kwargs, created_by=request.user)
        except IntegrityError:
            return Response(
                {'error': 'A rate entry for this vessel and date already exists.'},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(serialize_rate(record), status=status.HTTP_201_CREATED)


class RateAggregateView(APIView):
    """
    GET /api/rates/aggregate — Office Admin only.
    Returns daily SUM of hire_rate and market_rate without HS codes.
    """

    permission_classes = [IsAuthenticated, IsOfficeAdmin]

    def get(self, request):
        filters, error = _parse_date_and_region_filters(request.query_params)
        if error:
            return Response(error, status=status.HTTP_400_BAD_REQUEST)

        qs = VesselRate.objects.all()
        if filters['region']:
            qs = qs.filter(region=filters['region'])
        if filters['from_date']:
            qs = qs.filter(date__gte=filters['from_date'])
        if filters['to_date']:
            qs = qs.filter(date__lte=filters['to_date'])

        aggregated = (
            qs.values('date')
            .annotate(
                hire_rate_sum=Sum('hire_rate'),
                market_rate_sum=Sum('market_rate'),
            )
            .order_by('date')
        )

        return Response({
            'region': filters['region'],
            'data': [serialize_aggregated_row(row) for row in aggregated],
        })
