import math
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand
from django.db import transaction

from market.models import Region, VesselRate
from market.permissions import OFFICE_ADMIN_GROUP, OFFICE_USER_GROUP

VESSELS = [
    {
        'name': 'East Bangkok',
        'region': Region.SOUTHEAST_ASIA,
        'base_hire': 108,
        'hs_codes': ['HS1_38', 'HS1_42', 'HS1_45'],
        'phase': 0.2,
    },
    {
        'name': 'West Singapore',
        'region': Region.SOUTHEAST_ASIA,
        'base_hire': 94,
        'hs_codes': ['HS2_14', 'HS2_19', 'HS2_23'],
        'phase': 1.1,
    },
    {
        'name': 'Gulf Horizon',
        'region': Region.MIDDLE_EAST,
        'base_hire': 88,
        'hs_codes': ['HS3_21', 'HS3_27', 'HS3_31'],
        'phase': 2.3,
    },
    {
        'name': 'Nordic Star',
        'region': Region.EUROPE,
        'base_hire': 82,
        'hs_codes': ['HS4_08', 'HS4_11', 'HS4_15'],
        'phase': 3.4,
    },
    {
        'name': 'Pacific Meridian',
        'region': Region.EAST_ASIA,
        'base_hire': 78,
        'hs_codes': ['HS5_33', 'HS5_37', 'HS5_41'],
        'phase': 4.5,
    },
]


def _seeded_noise(seed: int) -> float:
    x = math.sin(seed * 12.9898 + 78.233) * 43758.5453
    return x - math.floor(x)


def build_seed_records() -> list[VesselRate]:
    start = date(2025, 5, 1)
    end = date(2025, 9, 30)
    total_days = (end - start).days + 1  # 153 days

    records: list[VesselRate] = []
    for d in range(total_days):
        current_date = start + timedelta(days=d)
        for v_idx, vessel in enumerate(VESSELS):
            trend = (d / total_days) * 4.0
            hire_wave = math.sin((d / 28.0) + vessel['phase']) * 1.6
            hire_rate = Decimal(str(round(vessel['base_hire'] + hire_wave))).quantize(
                Decimal('0.01')
            )

            market_swing = (
                math.sin((d / 7.0) + vessel['phase'] * 2.0) * 3.2
                + (_seeded_noise(d * 10 + v_idx) - 0.5) * 6.5
            )
            market_rate = Decimal(
                str(max(0, round(vessel['base_hire'] + trend + market_swing)))
            ).quantize(Decimal('0.01'))

            hs_index = (d // 51) % len(vessel['hs_codes'])
            hs_code = vessel['hs_codes'][hs_index]

            records.append(
                VesselRate(
                    vessel=vessel['name'],
                    region=vessel['region'],
                    date=current_date,
                    hire_rate=hire_rate,
                    market_rate=market_rate,
                    hs_code=hs_code,
                )
            )

    return records


class Command(BaseCommand):
    help = (
        'Idempotently seed role groups and daily sample vessel rates '
        '(5 vessels, 4 regions, 2025-05-01 to 2025-09-30). '
        'Existing records are preserved.'
    )

    def handle(self, *args, **options):
        Group.objects.get_or_create(name=OFFICE_ADMIN_GROUP)
        Group.objects.get_or_create(name=OFFICE_USER_GROUP)

        candidates = build_seed_records()
        existing_keys = {
            (vessel.lower(), dt)
            for vessel, dt in VesselRate.objects.values_list('vessel', 'date')
        }

        to_create = [
            rec
            for rec in candidates
            if (rec.vessel.lower(), rec.date) not in existing_keys
        ]

        with transaction.atomic():
            if to_create:
                VesselRate.objects.bulk_create(to_create, ignore_conflicts=True)

        skipped = len(candidates) - len(to_create)
        self.stdout.write(
            self.style.SUCCESS(
                f'Seed complete: {len(to_create)} inserted, {skipped} already existed '
                f'({len(VESSELS)} vessels, 2025-05-01 to 2025-09-30). '
                f'Role groups ensured: "{OFFICE_ADMIN_GROUP}", "{OFFICE_USER_GROUP}".'
            )
        )
