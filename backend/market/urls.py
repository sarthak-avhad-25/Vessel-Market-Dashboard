from django.urls import re_path

from .views import (
    AuthMeView,
    CsrfView,
    HealthView,
    LoginView,
    LogoutView,
    RateAggregateView,
    RateListCreateView,
    RegionListView,
    VesselListView,
)

urlpatterns = [
    re_path(r'^health/?$', HealthView.as_view(), name='health'),
    re_path(r'^auth/csrf/?$', CsrfView.as_view(), name='auth-csrf'),
    re_path(r'^auth/me/?$', AuthMeView.as_view(), name='auth-me'),
    re_path(r'^auth/login/?$', LoginView.as_view(), name='auth-login'),
    re_path(r'^auth/logout/?$', LogoutView.as_view(), name='auth-logout'),
    re_path(r'^regions/?$', RegionListView.as_view(), name='region-list'),
    re_path(r'^vessels/?$', VesselListView.as_view(), name='vessel-list'),
    re_path(r'^rates/aggregate/?$', RateAggregateView.as_view(), name='rate-aggregate'),
    re_path(r'^rates/?$', RateListCreateView.as_view(), name='rate-list-create'),
]
