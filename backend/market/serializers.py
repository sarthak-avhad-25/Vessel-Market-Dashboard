import re
from datetime import date as date_cls
from decimal import Decimal, InvalidOperation

from rest_framework import serializers

from .models import Region, VesselRate

ISO_DATE_RE = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def parse_iso_date(value: str, param_name: str) -> date_cls:
    """Strictly parse YYYY-MM-DD strings into date objects."""
    if not isinstance(value, str) or not ISO_DATE_RE.match(value.strip()):
        raise serializers.ValidationError(
            f'Invalid "{param_name}" date. Expected YYYY-MM-DD.'
        )
    try:
        return date_cls.fromisoformat(value.strip())
    except ValueError as exc:
        raise serializers.ValidationError(
            f'Invalid "{param_name}" date. Expected a valid YYYY-MM-DD calendar date.'
        ) from exc


def format_numeric(value: Decimal | None):
    """Return int for whole numbers and rounded float otherwise for clean JSON charts."""
    if value is None:
        return 0
    quantized = Decimal(value).quantize(Decimal('0.01'))
    if quantized == quantized.to_integral_value():
        return int(quantized)
    return float(quantized)


def _parse_rate_decimal(value, field_name: str) -> Decimal:
    if isinstance(value, bool) or value is None:
        raise serializers.ValidationError(
            f'{field_name} must be a non-negative number.'
        )
    if isinstance(value, str) and value.strip() == '':
        raise serializers.ValidationError(
            f'{field_name} must be a non-negative number.'
        )
    try:
        dec = Decimal(str(value).strip())
    except (InvalidOperation, ValueError) as exc:
        raise serializers.ValidationError(
            f'{field_name} must be a non-negative number.'
        ) from exc

    if not dec.is_finite() or dec < 0:
        raise serializers.ValidationError(
            f'{field_name} must be a non-negative number.'
        )

    exponent = dec.as_tuple().exponent
    if isinstance(exponent, int) and exponent < -2:
        raise serializers.ValidationError(
            f'{field_name} can have at most 2 decimal places.'
        )

    if dec >= Decimal('10000000000'):
        raise serializers.ValidationError(
            f'{field_name} exceeds the maximum allowed value.'
        )

    return dec.quantize(Decimal('0.01'))


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150, trim_whitespace=True)
    password = serializers.CharField(max_length=128, trim_whitespace=False, write_only=True)


class VesselRateCreateSerializer(serializers.Serializer):
    vessel = serializers.CharField(max_length=120, trim_whitespace=True)
    region = serializers.ChoiceField(choices=Region.values)
    date = serializers.CharField()
    hireRate = serializers.JSONField()
    marketRate = serializers.JSONField()
    hsCode = serializers.CharField(max_length=64, trim_whitespace=True)

    def validate_vessel(self, value: str) -> str:
        if not value:
            raise serializers.ValidationError('vessel is required.')
        return value

    def validate_hsCode(self, value: str) -> str:
        if not value:
            raise serializers.ValidationError('hsCode is required.')
        return value

    def validate_date(self, value: str) -> date_cls:
        return parse_iso_date(value, 'date')

    def validate_hireRate(self, value) -> Decimal:
        return _parse_rate_decimal(value, 'hireRate')

    def validate_marketRate(self, value) -> Decimal:
        return _parse_rate_decimal(value, 'marketRate')

    def to_model_kwargs(self) -> dict:
        data = self.validated_data
        return {
            'vessel': data['vessel'],
            'region': data['region'],
            'date': data['date'],
            'hire_rate': data['hireRate'],
            'market_rate': data['marketRate'],
            'hs_code': data['hsCode'],
        }


def serialize_rate(record: VesselRate) -> dict:
    return {
        'id': record.id,
        'vessel': record.vessel,
        'region': record.region,
        'date': record.date.isoformat(),
        'hireRate': format_numeric(record.hire_rate),
        'marketRate': format_numeric(record.market_rate),
        'hsCode': record.hs_code,
    }


def serialize_aggregated_row(row: dict) -> dict:
    """Explicitly omit hs_code / hsCode from aggregated API responses."""
    return {
        'date': row['date'].isoformat(),
        'hireRateSum': format_numeric(row['hire_rate_sum']),
        'marketRateSum': format_numeric(row['market_rate_sum']),
    }
