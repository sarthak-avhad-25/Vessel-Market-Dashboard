import getpass
import os

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

from market.permissions import OFFICE_ADMIN_GROUP, OFFICE_USER_GROUP


class Command(BaseCommand):
    help = (
        'Create or update a Vessel Market Dashboard user with real Django '
        'password hashing and role group assignment (no hardcoded passwords).'
    )

    def add_arguments(self, parser):
        parser.add_argument('--username', required=True, help='Username to create or update')
        parser.add_argument(
            '--role',
            required=True,
            choices=['admin', 'user'],
            help='Role: "admin" (Office Admin) or "user" (Office User)',
        )
        parser.add_argument('--email', default='', help='Optional email address')
        parser.add_argument(
            '--password-env',
            default='',
            help='Optional environment variable name holding the password (avoids shell history)',
        )

    def handle(self, *args, **options):
        username = options['username'].strip()
        role = options['role']
        email = options['email'].strip()
        password_env = options['password_env'].strip()

        if not username:
            raise CommandError('Username cannot be empty.')

        if password_env:
            password = os.environ.get(password_env, '')
            if not password:
                raise CommandError(f'Environment variable {password_env} is empty or unset.')
        else:
            password = getpass.getpass(f'Password for {username}: ')
            confirm = getpass.getpass('Confirm password: ')
            if password != confirm:
                raise CommandError('Passwords do not match.')

        user_model = get_user_model()
        user, created = user_model.objects.get_or_create(
            username=username,
            defaults={'email': email},
        )

        try:
            validate_password(password, user=user)
        except ValidationError as exc:
            raise CommandError('Password validation failed: ' + '; '.join(exc.messages)) from exc

        admin_group, _ = Group.objects.get_or_create(name=OFFICE_ADMIN_GROUP)
        user_group, _ = Group.objects.get_or_create(name=OFFICE_USER_GROUP)

        if email:
            user.email = email
        user.is_active = True
        user.set_password(password)

        if role == 'admin':
            user.is_staff = True
            user.groups.add(admin_group)
            user.groups.remove(user_group)
        else:
            user.is_staff = False
            user.is_superuser = False
            user.groups.add(user_group)
            user.groups.remove(admin_group)

        user.save()

        action = 'Created' if created else 'Updated'
        label = OFFICE_ADMIN_GROUP if role == 'admin' else OFFICE_USER_GROUP
        self.stdout.write(
            self.style.SUCCESS(f'{action} user "{username}" with role "{label}".')
        )
