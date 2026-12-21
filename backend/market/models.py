from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q
from django.db.models.functions import Lower


class Region(models.TextChoices):
    SOUTHEAST_ASIA = 'Southeast Asia', 'Southeast Asia'
    EAST_ASIA = 'East Asia', 'East Asia'
    MIDDLE_EAST = 'Middle East', 'Middle East'
    EUROPE = 'Europe', 'Europe'
    AMERICAS = 'Americas', 'Americas'


class VesselRate(models.Model):
    vessel = models.CharField(max_length=120)
    region = models.CharField(max_length=60, choices=Region.choices)
    date = models.DateField(db_index=True)
    hire_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    market_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    hs_code = models.CharField(max_length=64)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_vessel_rates',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'vessel_rates'
        ordering = ['date', 'vessel']
        constraints = [
            models.UniqueConstraint(
                Lower('vessel'),
                models.F('date'),
                name='unique_vessel_rate_per_day_ci',
            ),
            models.CheckConstraint(
                condition=Q(hire_rate__gte=0),
                name='hire_rate_non_negative',
            ),
            models.CheckConstraint(
                condition=Q(market_rate__gte=0),
                name='market_rate_non_negative',
            ),
        ]
        indexes = [
            models.Index(fields=['region', 'date'], name='vessel_rate_region_date_idx'),
            models.Index(
                fields=['vessel', 'region', 'date'],
                name='vessel_rate_lookup_idx',
            ),
        ]

    def __str__(self):
        return f'{self.vessel} ({self.region}) — {self.date}'
