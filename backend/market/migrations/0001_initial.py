from decimal import Decimal

import django.core.validators
import django.db.models.deletion
import django.db.models.functions.text
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='VesselRate',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID',
                    ),
                ),
                ('vessel', models.CharField(max_length=120)),
                (
                    'region',
                    models.CharField(
                        choices=[
                            ('Southeast Asia', 'Southeast Asia'),
                            ('East Asia', 'East Asia'),
                            ('Middle East', 'Middle East'),
                            ('Europe', 'Europe'),
                            ('Americas', 'Americas'),
                        ],
                        max_length=60,
                    ),
                ),
                ('date', models.DateField(db_index=True)),
                (
                    'hire_rate',
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=12,
                        validators=[
                            django.core.validators.MinValueValidator(Decimal('0.00'))
                        ],
                    ),
                ),
                (
                    'market_rate',
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=12,
                        validators=[
                            django.core.validators.MinValueValidator(Decimal('0.00'))
                        ],
                    ),
                ),
                ('hs_code', models.CharField(max_length=64)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                (
                    'created_by',
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name='created_vessel_rates',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                'db_table': 'vessel_rates',
                'ordering': ['date', 'vessel'],
            },
        ),
        migrations.AddIndex(
            model_name='vesselrate',
            index=models.Index(
                fields=['region', 'date'],
                name='vessel_rate_region_date_idx',
            ),
        ),
        migrations.AddIndex(
            model_name='vesselrate',
            index=models.Index(
                fields=['vessel', 'region', 'date'],
                name='vessel_rate_lookup_idx',
            ),
        ),
        migrations.AddConstraint(
            model_name='vesselrate',
            constraint=models.UniqueConstraint(
                django.db.models.functions.text.Lower('vessel'),
                models.F('date'),
                name='unique_vessel_rate_per_day_ci',
            ),
        ),
        migrations.AddConstraint(
            model_name='vesselrate',
            constraint=models.CheckConstraint(
                condition=models.Q(('hire_rate__gte', 0)),
                name='hire_rate_non_negative',
            ),
        ),
        migrations.AddConstraint(
            model_name='vesselrate',
            constraint=models.CheckConstraint(
                condition=models.Q(('market_rate__gte', 0)),
                name='market_rate_non_negative',
            ),
        ),
    ]
