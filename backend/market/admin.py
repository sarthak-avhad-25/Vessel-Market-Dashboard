from django.contrib import admin

from .models import VesselRate


@admin.register(VesselRate)
class VesselRateAdmin(admin.ModelAdmin):
    list_display = ('date', 'vessel', 'region', 'hire_rate', 'market_rate', 'hs_code')
    list_filter = ('region', 'date')
    search_fields = ('vessel', 'hs_code')
    ordering = ('-date', 'vessel')
    readonly_fields = ('created_by', 'created_at', 'updated_at')
