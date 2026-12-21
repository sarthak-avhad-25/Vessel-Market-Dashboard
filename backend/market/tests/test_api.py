import json
from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase
from rest_framework.test import APIClient

from market.models import Region, VesselRate
from market.permissions import OFFICE_ADMIN_GROUP, OFFICE_USER_GROUP


class VesselMarketApiTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin_group, _ = Group.objects.get_or_create(name=OFFICE_ADMIN_GROUP)
        self.user_group, _ = Group.objects.get_or_create(name=OFFICE_USER_GROUP)

        self.admin_user = user_model.objects.create_user(
            username='admin_tester',
            password='StrongAdminPassword!123',
            is_staff=True,
        )
        self.admin_user.groups.add(self.admin_group)

        self.office_user = user_model.objects.create_user(
            username='office_tester',
            password='StrongUserPassword!123',
            is_staff=False,
        )
        self.office_user.groups.add(self.user_group)

        self.rate_1 = VesselRate.objects.create(
            vessel='East Bangkok',
            region=Region.SOUTHEAST_ASIA,
            date=date(2025, 5, 16),
            hire_rate=Decimal('108.00'),
            market_rate=Decimal('109.00'),
            hs_code='HS1_38',
            created_by=self.admin_user,
        )
        self.rate_2 = VesselRate.objects.create(
            vessel='West Singapore',
            region=Region.SOUTHEAST_ASIA,
            date=date(2025, 5, 16),
            hire_rate=Decimal('94.50'),
            market_rate=Decimal('96.00'),
            hs_code='HS2_14',
            created_by=self.admin_user,
        )
        self.rate_3 = VesselRate.objects.create(
            vessel='Nordic Star',
            region=Region.EUROPE,
            date=date(2025, 5, 17),
            hire_rate=Decimal('82.00'),
            market_rate=Decimal('85.00'),
            hs_code='HS4_08',
            created_by=self.admin_user,
        )

    def _login_client(self, username: str, password: str) -> APIClient:
        client = APIClient(enforce_csrf_checks=True)
        csrf_res = client.get('/api/auth/csrf')
        token = csrf_res.json()['csrfToken']
        res = client.post(
            '/api/auth/login',
            {'username': username, 'password': password},
            format='json',
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(res.status_code, 200)
        client.credentials(HTTP_X_CSRFTOKEN=res.json()['csrfToken'])
        return client

    def test_health_endpoint_returns_ok(self):
        client = APIClient()
        res = client.get('/api/health')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['status'], 'ok')
        self.assertEqual(res.json()['database'], 'ok')

    def test_unauthenticated_read_allowed_but_admin_endpoints_rejected(self):
        client = APIClient()
        spoofed = {'HTTP_X_ROLE': 'admin'}

        # Public read-only dashboard views load directly without a login wall.
        self.assertEqual(client.get('/api/regions').status_code, 200)
        self.assertEqual(client.get('/api/vessels').status_code, 200)
        self.assertEqual(client.get('/api/rates?vessel=East%20Bangkok').status_code, 200)

        # Admin-only endpoints remain strictly blocked even with spoofed x-role header.
        self.assertEqual(client.get('/api/rates/aggregate', **spoofed).status_code, 401)
        self.assertEqual(
            client.post(
                '/api/rates',
                {
                    'vessel': 'Spoofed Ship',
                    'region': 'Europe',
                    'date': '2025-05-20',
                    'hireRate': 100,
                    'marketRate': 102,
                    'hsCode': 'HS9_99',
                },
                format='json',
                **spoofed,
            ).status_code,
            401,
        )

    def test_login_and_write_enforce_csrf(self):
        client = APIClient(enforce_csrf_checks=True)
        # Missing CSRF token on login must fail with 403.
        res = client.post(
            '/api/auth/login',
            {'username': 'admin_tester', 'password': 'StrongAdminPassword!123'},
            format='json',
        )
        self.assertEqual(res.status_code, 403)

        # Authenticated session without CSRF header on POST /api/rates must fail with 403.
        authed = self._login_client('admin_tester', 'StrongAdminPassword!123')
        authed.credentials()  # clear CSRF header
        res_write = authed.post(
            '/api/rates',
            {
                'vessel': 'No Csrf Vessel',
                'region': 'Europe',
                'date': '2025-05-21',
                'hireRate': 100,
                'marketRate': 105,
                'hsCode': 'HS4_99',
            },
            format='json',
        )
        self.assertEqual(res_write.status_code, 403)

    def test_invalid_login_returns_401(self):
        client = APIClient(enforce_csrf_checks=True)
        token = client.get('/api/auth/csrf').json()['csrfToken']
        res = client.post(
            '/api/auth/login',
            {'username': 'admin_tester', 'password': 'wrong-password'},
            format='json',
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(res.status_code, 401)

    def test_logout_clears_session(self):
        client = self._login_client('office_tester', 'StrongUserPassword!123')
        self.assertTrue(client.get('/api/auth/me').json()['authenticated'])
        res = client.post('/api/auth/logout')
        self.assertEqual(res.status_code, 200)
        self.assertFalse(client.get('/api/auth/me').json()['authenticated'])

    def test_office_user_can_view_rates_but_cannot_write_or_view_aggregate(self):
        client = self._login_client('office_tester', 'StrongUserPassword!123')

        res_regions = client.get('/api/regions')
        self.assertEqual(res_regions.status_code, 200)
        self.assertIn('Southeast Asia', res_regions.json()['regions'])

        res_vessels = client.get('/api/vessels')
        self.assertEqual(res_vessels.status_code, 200)
        self.assertEqual(
            res_vessels.json()['vessels'],
            ['East Bangkok', 'Nordic Star', 'West Singapore'],
        )

        res_rates = client.get('/api/rates?vessel=East%20Bangkok')
        self.assertEqual(res_rates.status_code, 200)
        self.assertEqual(len(res_rates.json()['data']), 1)
        self.assertEqual(res_rates.json()['data'][0]['hsCode'], 'HS1_38')

        # Even if client spoofs x-role: admin, server rejects writes and aggregate.
        res_write = client.post(
            '/api/rates',
            {
                'vessel': 'Blocked Ship',
                'region': 'Europe',
                'date': '2025-05-20',
                'hireRate': 100,
                'marketRate': 102,
                'hsCode': 'HS4_20',
            },
            format='json',
            HTTP_X_ROLE='admin',
        )
        self.assertEqual(res_write.status_code, 403)
        self.assertFalse(VesselRate.objects.filter(vessel='Blocked Ship').exists())

        res_agg = client.get('/api/rates/aggregate', HTTP_X_ROLE='admin')
        self.assertEqual(res_agg.status_code, 403)

    def test_admin_can_create_rate_record(self):
        client = self._login_client('admin_tester', 'StrongAdminPassword!123')
        res = client.post(
            '/api/rates',
            {
                'vessel': '  Gulf Horizon  ',
                'region': 'Middle East',
                'date': '2025-05-18',
                'hireRate': 88.25,
                'marketRate': 91,
                'hsCode': 'HS3_21',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        body = res.json()
        self.assertEqual(body['vessel'], 'Gulf Horizon')
        self.assertEqual(body['region'], 'Middle East')
        self.assertEqual(body['date'], '2025-05-18')
        self.assertEqual(body['hireRate'], 88.25)
        self.assertEqual(body['marketRate'], 91)
        self.assertEqual(body['hsCode'], 'HS3_21')

        record = VesselRate.objects.get(id=body['id'])
        self.assertEqual(record.created_by, self.admin_user)

    def test_duplicate_vessel_and_date_rejected_case_insensitively(self):
        client = self._login_client('admin_tester', 'StrongAdminPassword!123')
        res = client.post(
            '/api/rates',
            {
                'vessel': 'east bangkok',
                'region': 'Southeast Asia',
                'date': '2025-05-16',
                'hireRate': 120,
                'marketRate': 122,
                'hsCode': 'HS1_99',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 409)

        # Verify database constraint enforces uniqueness directly as well.
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                VesselRate.objects.create(
                    vessel='EAST BANGKOK',
                    region=Region.SOUTHEAST_ASIA,
                    date=date(2025, 5, 16),
                    hire_rate=Decimal('120.00'),
                    market_rate=Decimal('122.00'),
                    hs_code='HS1_99',
                )

    def test_validation_rejects_invalid_payloads_and_query_params(self):
        client = self._login_client('admin_tester', 'StrongAdminPassword!123')

        bad_payloads = [
            {},
            {
                'vessel': 'Test Vessel',
                'region': 'Mars',
                'date': '2025-05-20',
                'hireRate': 100,
                'marketRate': 100,
                'hsCode': 'HS1_01',
            },
            {
                'vessel': 'Test Vessel',
                'region': 'Europe',
                'date': '2025-02-30',
                'hireRate': 100,
                'marketRate': 100,
                'hsCode': 'HS1_01',
            },
            {
                'vessel': 'Test Vessel',
                'region': 'Europe',
                'date': '2025-05-20',
                'hireRate': -5,
                'marketRate': 100,
                'hsCode': 'HS1_01',
            },
            {
                'vessel': 'Test Vessel',
                'region': 'Europe',
                'date': '2025-05-20',
                'hireRate': True,
                'marketRate': '',
                'hsCode': 'HS1_01',
            },
        ]

        for payload in bad_payloads:
            res = client.post('/api/rates', payload, format='json')
            self.assertEqual(res.status_code, 400, f'Expected 400 for {payload}')

        # Bad query parameters
        self.assertEqual(client.get('/api/rates?region=Unknown').status_code, 400)
        self.assertEqual(
            client.get('/api/rates?from=2025-06-01&to=2025-05-01').status_code,
            400,
        )
        self.assertEqual(client.get('/api/rates?from=05/01/2025').status_code, 400)
        self.assertEqual(client.get('/api/vessels?region=Unknown').status_code, 400)

    def test_vessel_list_has_no_duplicates(self):
        VesselRate.objects.create(
            vessel='East Bangkok',
            region=Region.SOUTHEAST_ASIA,
            date=date(2025, 5, 18),
            hire_rate=Decimal('110.00'),
            market_rate=Decimal('112.00'),
            hs_code='HS1_42',
        )
        self.assertEqual(
            APIClient().get('/api/vessels').json()['vessels'],
            ['East Bangkok', 'Nordic Star', 'West Singapore'],
        )
        self.assertEqual(
            APIClient().get('/api/vessels?region=Southeast%20Asia').json()['vessels'],
            ['East Bangkok', 'West Singapore'],
        )

    def test_filtering_by_region_vessel_and_dates(self):
        client = self._login_client('office_tester', 'StrongUserPassword!123')

        res_sea_vessels = client.get('/api/vessels?region=Southeast%20Asia')
        self.assertEqual(res_sea_vessels.status_code, 200)
        self.assertEqual(
            res_sea_vessels.json()['vessels'],
            ['East Bangkok', 'West Singapore'],
        )

        res_eu_rates = client.get('/api/rates?region=Europe')
        self.assertEqual(res_eu_rates.status_code, 200)
        self.assertEqual(len(res_eu_rates.json()['data']), 1)
        self.assertEqual(res_eu_rates.json()['data'][0]['vessel'], 'Nordic Star')

        res_range = client.get('/api/rates?from=2025-05-16&to=2025-05-16')
        self.assertEqual(res_range.status_code, 200)
        self.assertEqual(len(res_range.json()['data']), 2)

    def test_aggregation_sums_and_never_exposes_hs_codes(self):
        client = self._login_client('admin_tester', 'StrongAdminPassword!123')

        res = client.get('/api/rates/aggregate?from=2025-05-16&to=2025-05-17')
        self.assertEqual(res.status_code, 200)
        rows = res.json()['data']
        self.assertEqual(len(rows), 2)

        # 2025-05-16: East Bangkok (108/109) + West Singapore (94.5/96) = 202.5 / 205
        self.assertEqual(rows[0]['date'], '2025-05-16')
        self.assertEqual(rows[0]['hireRateSum'], 202.5)
        self.assertEqual(rows[0]['marketRateSum'], 205)

        # 2025-05-17: Nordic Star (82 / 85)
        self.assertEqual(rows[1]['date'], '2025-05-17')
        self.assertEqual(rows[1]['hireRateSum'], 82)
        self.assertEqual(rows[1]['marketRateSum'], 85)

        raw = json.dumps(res.json())
        self.assertNotIn('hsCode', raw)
        self.assertNotIn('hs_code', raw)
        self.assertNotIn('HS1_38', raw)
        self.assertNotIn('HS2_14', raw)
        self.assertNotIn('HS4_08', raw)

        # Verify region filter on aggregate
        res_eu = client.get('/api/rates/aggregate?region=Europe')
        self.assertEqual(res_eu.status_code, 200)
        self.assertEqual(len(res_eu.json()['data']), 1)
        self.assertEqual(res_eu.json()['data'][0]['hireRateSum'], 82)

    def test_seed_rates_command_is_idempotent_and_preserves_existing_records(self):
        # Preserve existing East Bangkok 2025-05-16 (hs_code HS1_38, hire 108)
        call_command('seed_rates')
        count_first = VesselRate.objects.count()
        # 5 vessels * 153 days (2025-05-01..2025-09-30) = 765
        self.assertEqual(count_first, 765)

        # Running a second time must not duplicate or overwrite existing records.
        self.rate_2.hire_rate = Decimal('999.00')
        self.rate_2.save()
        call_command('seed_rates')
        self.assertEqual(VesselRate.objects.count(), 765)
        self.rate_2.refresh_from_db()
        self.assertEqual(self.rate_2.hire_rate, Decimal('999.00'))
