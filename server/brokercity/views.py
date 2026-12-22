from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.views import APIView    # ← NOT viewsets
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.contrib.auth.models import User
from .models import Profile, CashBox, Bank, Transaction, Account, AccountCategory, Customer, WhatsAppMessage, Owner, Building, Unit, Slider, Rental, Developer, Offersale, PaymentPlan, Monitor, Rent, MonthlyPayment, get_or_create_today_log, Property, Permission, PropertyColdCalls, PropertyWantedArea, AdLead, LandingPageConfig, Lead,  CrmOwner, CrmListing, ListingImage, ArchiveOwner, PermitNo, ArchiveProperty, Maintenance, Visit, AdZone, Area, Zone, Sector, Ownership, Interviews, CrmAgentListing, ListingRequest, View, ListingSource
from rest_framework.response import Response
from rest_framework import status, generics, filters
from django.shortcuts import render, get_object_or_404

from django.db.models import Q, Sum, Count, Value, DecimalField
from django.db.models.functions import Coalesce


# image upload: 
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
###############
import inspect

# Dashboard
from django.db.models import Sum, Count, Q
from django.utils import timezone
from datetime import timedelta, datetime
from django.db.models.functions import TruncDate, TruncWeek, TruncMonth
from decimal import Decimal
################
# Twilio
################
from rest_framework import viewsets
from rest_framework.decorators import action
from twilio.base.exceptions import TwilioRestException
from twilio.rest import Client
from django.conf import settings
import logging
import traceback
from rest_framework_simplejwt.views import TokenObtainPairView
###############
# Backup
##############
import os
import subprocess
from django.http import JsonResponse

##############
# Website
#############
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser  #

##############
# Email
##############
from datetime import datetime
from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from django.core.mail import send_mail  

###############
# Filter
###############
# pip install django-filter
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

################
# Openpy xl | Bulk Create | pip install pandas openpyxl
################
import pandas as pd
from decimal import Decimal, InvalidOperation
from collections import Counter
from django.db import transaction
from rest_framework import serializers, status
from rest_framework.parsers import FormParser, MultiPartParser
from django.db.models import Q, CharField
# For search
from django.db.models.functions import Cast
from rest_framework import generics, filters

from .serializers import (
    UserSerializer,
    UserListSerializer,
    RegisterSerializer,
    LoginSerializer,
    BankSerializer,
    BankListSerializer,
    BankCreateUpdateSerializer,
    BankPagination,
    ManagerUserUpdateSerializer,
    SelfUserUpdateSerializer,

    CashBoxSerializer,
    CashBoxCreateUpdateSerializer,
    CashBoxListSerializer,
    
    AccountCategorySerializer, 
    AccountSerializer, 
    AccountListSerializer,

    TransactionListSerializer,
    TransactionDetailSerializer,
    TransactionCreateUpdateSerializer,

    DashboardSummarySerializer, 
    DashboardChartSerializer,
    DashboardTransactionSerializer,

    CustomerSerializer,
    # Twilio
    WhatsAppMessageSerializer,
    SendWhatsAppSerializer,


    # Properties Management 
    OwnerSerializer,
    BuildingSerializer,
    UnitSerializer,
    RentalSerializer,
    RentSerializer, RentalListSerializer, MonthlyPaymentSerializer,
    MaintenanceSerializer,
    # Website
    SliderSerializer,
    
    # Developer
    DeveloperSerializer, DeveloperDetailSerializer, SendEmailSerializer, 

    # OfferSale
    OffersaleListSerializer,
    OffersaleDetailSerializer,
    OffersaleWriteSerializer,
    PaymentPlanSerializer,
    PaymentPlanSerializer,

    # Monitoring
    MonitorSerializer,
    MonitorCreateSerializer,
    PropertySerializer,
    PermissionSerializer,
    VisitSerializer,
    InterviewsSerializer,

    PropertyColdCallsSerializer,
    PropertyWantedAreaSerializer,
    AdLeadSerializer, LandingPageConfigSerializer, 

    # CRM
    LeadSerializer, 

    # CRM Listing
    CrmOwnerSerializer,
    CrmListingSerializer,
    ArchiveOwnerSerializer,
    # Listing Areas
    AdZoneSerializer, AreaSerializer, ZoneSerializer,
    SectorSerializer, OwnershipSerializer, 

    PermitNoSerializer,
    ArchivePropertySerializer,
    CrmAgentListingSerializer,
    ListingRequestSerializer,
    ListingRequestBulkItemSerializer,
    ListingSourceSerializer, ViewSerializer, 
    )

# Dashboard

# Pagination
# from .pagination import ProjectPagination
from rest_framework.pagination import PageNumberPagination

# Login solve Login issue 
from rest_framework_simplejwt.tokens import RefreshToken   # ⬅️ ADD THIS
# crm 
from rest_framework import status as drf_status
# Work log
from calendar import monthrange


# Create your views here.
# manual database backup

# Restrict user usage Helper
def _user_can_view_worklog(user):
    """
    True if:
      - superuser / staff → always allowed
      - OR has Permission row with ListWorkLog=True
      - OR profile.can_view_users = True  (keep your existing rule)
    """
    if not user or not user.is_authenticated:
        return False

    if user.is_staff or user.is_superuser:
        return True

    # ✅ NEW: check Permission model
    perm = getattr(user, "custom_permission", None)   # related_name from OneToOneField
    if perm and perm.ListWorkLog:
        return True

    # keep existing fallback
    me_profile = getattr(user, "profile", None)
    if me_profile and me_profile.can_view_users:
        return True

    return False



@api_view(["POST"])
@permission_classes([IsAuthenticated])
def database_backup_view(request):

    # Only admin users
    if not request.user.is_staff:
        return JsonResponse(
            {
                "success": False,
                "message": "Permission denied."
            },
            status=403
        )

    try:
        database_url = os.getenv("DATABASE_URL")

        if not database_url:
            return JsonResponse(
                {
                    "success": False,
                    "message": "DATABASE_URL is not configured."
                },
                status=500
            )

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        backup_dir = os.path.join(
            settings.BASE_DIR,
            "backups"
        )

        os.makedirs(
            backup_dir,
            exist_ok=True
        )

        backup_file = os.path.join(
            backup_dir,
            f"database_backup_{timestamp}.sql"
        )

        subprocess.run(
            [
                "pg_dump",
                database_url,
                "-f",
                backup_file,
            ],
            check=True
        )

        return JsonResponse(
            {
                "success": True,
                "message": "Database backup created successfully.",
                "filename": os.path.basename(backup_file),
            }
        )

    except subprocess.CalledProcessError as error:

        return JsonResponse(
            {
                "success": False,
                "message": f"Database backup failed: {error}"
            },
            status=500
        )

    except Exception as error:

        return JsonResponse(
            {
                "success": False,
                "message": str(error)
            },
            status=500
        )

#==============================================================================
# CRM
#==============================================================================
# Start Permissions
#==============================================================================
# views.py
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_permissions(request):
    """
    GET /api/permissions/me/
    Returns the current user's permission flags.
    If the user has no permission row, returns all false.
    """
    try:
        perm = Permission.objects.get(user=request.user)
    except Permission.DoesNotExist:
        # If no permissions row exists, return all False
        return Response({
            "ListWorkLog": False,
            "monitoring": False,
            "add_monitor": False,
            "property_management": False,
            "financials": False,
            "can_view_users": False,
            "can_manage_users": False,
            "can_manage_permissions": False,
            "ads": False,
            "leads": False,

            # CRM Lead 
            "view_all_lead": False,
            "view_my_lead": False,
            "create_new_lead": False,
            "update_lead": False,
            "update_lead_stage": False,
            "update_lead_responsible": False,
            "delete_lead": False,

            # CRM Locations
            "view_all_AdZone": False,
            "view_all_area": False,
            "view_all_zone": False,
            "view_all_sector": False,
            "view_all_ownership": False,
           

            # CRM Listing
            "view_all_listing": False,
            "view_my_listing": False,
            "create_new_listing": False,
            "update_listing": False,
            "delete_listing": False,
            "confirm_listing": False,
            
            "dashboard_all_listing": False,
            "dashboard_my_listing": False,

            # Sammary Listing 
            "view_all_agent_listing": False,
            "view_all_agent_listing_summary": False,
            "create_new_listing_agent": False,
            "update_listing_agent": False,
            "delete_listing_agent": False,


            "view_all_listing_owners": False,
            "view_my_listing_owners": False,
            "create_new_listing_owners": False,
            "update_listing_owners": False,
            "delete_listing_owners": False,

            

            "view_all_archive_owners": False,
            "view_my_archive_owners": False,
            "create_bulk_archive_owners": False,
            "update_bulk_responsibility_archive_owners": False,
            "delete_bulk_archive_owners": False,

            "view_all_archive_properties": False,
            "view_my_archive_properties": False,
            "create_bulk_archive_properties": False,
            "update_bulk_responsibility_archive_properties": False,
            "delete_bulk_archive_properties": False,

            "view_all_permit_numbers": False,
            "create_new_permit_number": False,
            "update_permit_number": False,
            "delete_permit_number": False,

            "view_all_interviews": False,
            "create_new_interview": False,
            "update_interview": False,
            "delete_interview": False,
            
        })

    # ✅ FIXED: Added all fields to the success response
    return Response({
        "ListWorkLog": perm.ListWorkLog,
        "monitoring": perm.monitoring,
        "add_monitor": perm.add_monitor,
        "property_management": perm.property_management,
        "financials": perm.financials,
        "can_view_users": perm.can_view_users,
        "can_manage_users": perm.can_manage_users,
        "can_manage_permissions": perm.can_manage_permissions,
        "ads": perm.ads,
        "leads": perm.leads,

        # CRM Lead 
        "view_all_lead": perm.view_all_lead,
        "view_my_lead": perm.view_my_lead,
        "create_new_lead": perm.create_new_lead,
        "update_lead": perm.update_lead,
        "update_lead_stage": perm.update_lead_stage,
        "update_lead_responsible": perm.update_lead_responsible,
        "delete_lead": perm.delete_lead,
        
        # Crm Locations
        "view_all_AdZone": perm.view_all_AdZone,
        "view_all_area": perm.view_all_area,
        "view_all_zone": perm.view_all_zone ,
        "view_all_sector": perm.view_all_sector,
        "view_all_ownership": perm.view_all_ownership,

        # CRM Listing
        "view_all_listing": perm.view_all_listing,
        "view_my_listing": perm.view_my_listing,
        "create_new_listing": perm.create_new_listing,
        "update_listing": perm.update_listing,
        "delete_listing": perm.delete_listing,
        "confirm_listing": perm.confirm_listing,

        "dashboard_all_listing": perm.dashboard_all_listing,
        "dashboard_my_listing": perm.dashboard_my_listing,

        # Sammary Listing 
        "view_all_agent_listing": perm.view_all_agent_listing,
        "view_all_agent_listing_summary": perm.view_all_agent_listing_summary,
        "create_new_listing_agent": perm.create_new_listing_agent,
        "update_listing_agent": perm.update_listing_agent,
        "delete_listing_agent": perm.delete_listing_agent,


        "view_all_listing_owners": perm.view_all_listing_owners,
        "view_my_listing_owners": perm.view_my_listing_owners,
        "create_new_listing_owners": perm.create_new_listing_owners,
        "update_listing_owners": perm.update_listing_owners,
        "delete_listing_owners": perm.delete_listing_owners,

        "view_all_archive_owners": perm.view_all_archive_owners,
        "view_my_archive_owners": perm.view_my_archive_owners,
        "create_bulk_archive_owners": perm.create_bulk_archive_owners,
        "update_bulk_responsibility_archive_owners": perm.update_bulk_responsibility_archive_owners,
        "delete_bulk_archive_owners": perm.delete_bulk_archive_owners,
       
    })

# ---------- CREATE ----------
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def permission_create(request):
    """
    POST /api/permissions/create/
    Body: {
        "user": <id>,
        "ListWorkLog": true,
        "monitoring": false,
        "add_monitor": true
    }
    """
    serializer = PermissionSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(
            {
                "message": "تم إضافة الصلاحيات بنجاح.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ---------- UPDATE (full or partial) ----------
@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def permission_update(request, pk):
    """
    PUT/PATCH /api/permissions/<pk>/update/
    Body (partial ok): { "ListWorkLog": false, "monitoring": true }
    """
    try:
        obj = Permission.objects.get(pk=pk)
    except Permission.DoesNotExist:
        return Response(
            {"error": "الصلاحيات غير موجودة."},
            status=status.HTTP_404_NOT_FOUND,
        )

    partial = request.method == "PATCH"
    serializer = PermissionSerializer(obj, data=request.data, partial=partial)
    if serializer.is_valid():
        serializer.save()
        return Response(
            {
                "message": "تم تحديث الصلاحيات بنجاح.",
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ---------- LIST ----------
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def permission_list(request):
    """
    GET /api/permissions/
    Returns all permission rows.
    Optional: ?user=<id> to filter by user.
    Optional: ?search=<text> to search by username/email.
    """
    queryset = (
        Permission.objects.select_related("user")
        .all()
        .order_by("-created_at")
    )

    user_id = request.query_params.get("user")
    if user_id:
        queryset = queryset.filter(user_id=user_id)

    search = request.query_params.get("search")
    if search:
        queryset = queryset.filter(
            user__username__icontains=search
        ) | queryset.filter(
            user__email__icontains=search
        )

    serializer = PermissionSerializer(queryset, many=True)
    return Response(
        {
            "count": queryset.count(),
            "results": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# ---------- DELETE (optional, useful for UI) ----------
@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def permission_delete(request, pk):
    """
    DELETE /api/permissions/<pk>/delete/
    """
    try:
        obj = Permission.objects.get(pk=pk)
    except Permission.DoesNotExist:
        return Response(
            {"error": "الصلاحيات غير موجودة."},
            status=status.HTTP_404_NOT_FOUND,
        )

    obj.delete()
    return Response(
        {"message": "تم حذف الصلاحيات بنجاح."},
        status=status.HTTP_200_OK,
    )


# ###########################
# Start Authentication
# ##########################
# =========================================================
# USERS — LIST ALL WITH STATUS
# =========================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def users_list_view(request):
    """
    List all users with their profile status.

    Permission gating is handled by the frontend via
    GET /api/permissions/me/ — see PermissionsContext.
    This endpoint only requires authentication.
    """
    qs = User.objects.select_related("profile").all().order_by("username")

    # ---------- Filters ----------
    status_filter = request.query_params.get("status")
    if status_filter:
        qs = qs.filter(profile__status=status_filter)

    role_filter = request.query_params.get("role")
    if role_filter:
        qs = qs.filter(profile__role=role_filter)

    active_filter = request.query_params.get("active")
    if active_filter is not None:
        active_filter = active_filter.lower()
        if active_filter in ("true", "1", "yes"):
            qs = qs.filter(is_active=True)
        elif active_filter in ("false", "0", "no"):
            qs = qs.filter(is_active=False)

    search = request.query_params.get("search")
    if search:
        qs = qs.filter(
            Q(username__icontains=search) | Q(email__icontains=search)
        )

    serializer = UserListSerializer(qs, many=True)

    # ---------- Summary counts ----------
    # ✅ UPDATED: Removed logged_in and logged_out, kept only online, pause, offline
    summary = {
        "total": qs.count(),
        "online": qs.filter(profile__status=Profile.ONLINE).count(),
        "pause": qs.filter(profile__status=Profile.PAUSE).count(),
        "offline": qs.filter(profile__status=Profile.OFFLINE).count(),
        "active": qs.filter(is_active=True).count(),
        "inactive": qs.filter(is_active=False).count(),
    }

    return Response(
        {
            "count": qs.count(),
            "summary": summary,
            "users": serializer.data,
        },
        status=drf_status.HTTP_200_OK,
    )


# =========================================================
# USERS — DETAIL
# GET /api/users/<id>/
# =========================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def user_detail_view(request, pk):
    """
    Retrieve a single user with profile info.
    Requires: can_view_users (on Permission) OR staff.
    """
    # ✅ FIXED: Read from Permission model instead of Profile
    permission = getattr(request.user, "custom_permission", None)
    can_view_users = bool(getattr(permission, "can_view_users", False))

    has_permission = request.user.is_staff or can_view_users
    
    if not has_permission:
        return Response(
            {"message": "ليس لديك صلاحية لعرض المستخدمين."},
            status=drf_status.HTTP_403_FORBIDDEN,
        )

    try:
        # ✅ Removed select_related to prevent FieldError crashes
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response(
            {"message": "المستخدم غير موجود."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    # Assuming UserSerializer is the one we updated earlier
    serializer = UserSerializer(user)
    
    return Response(
        {"user": serializer.data},
        status=drf_status.HTTP_200_OK,
    )

# =========================================================
# USERS — REMOVE
# DELETE /api/users/<id>/delete/
# =========================================================
@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def user_delete_view(request, pk):
    """
    Delete a user (profile cascades).
    Requires: can_manage_users (on Permission) OR staff.
    """
    # ✅ FIXED: Read from Permission model instead of Profile
    permission = getattr(request.user, "custom_permission", None)
    can_manage_users = bool(getattr(permission, "can_manage_users", False))

    has_permission = request.user.is_staff or can_manage_users
    
    if not has_permission:
        return Response(
            {"message": "ليس لديك صلاحية لحذف المستخدمين."},
            status=drf_status.HTTP_403_FORBIDDEN,
        )

    # Prevent self-delete
    if request.user.id == pk:
        return Response(
            {"message": "لا يمكنك حذف حسابك الخاص."},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response(
            {"message": "المستخدم غير موجود."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    username = user.username
    user.delete()

    return Response(
        {"message": f"تم حذف المستخدم {username} بنجاح."},
        status=drf_status.HTTP_200_OK,
    )



# =========================================================
# PROFILE — STATUS ENDPOINTS | Helper / Utility Function
# =========================================================

def _profile_response(user, message):
    """Helper to build a consistent response."""
    profile = getattr(user, "profile", None)
    return Response(
        {
            "message": message,
            "status": profile.status if profile else None,
            "status_display": profile.get_status_display() if profile else None,
            "last_seen_at": profile.last_seen_at if profile else None,
        },
        status=drf_status.HTTP_200_OK,
    )


# ---------------------------------------------------------
# HEARTBEAT → ONLINE  | Refresh from Db
# ---------------------------------------------------------
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def profile_heartbeat_view(request):
    """
    Called periodically by the frontend while the user is active.
    Sets status to ONLINE and updates last_seen_at.
    If the current status is PAUSE, it stays PAUSE (no override).
    """
    
    user = request.user
    profile = getattr(user, "profile", None)
    if not profile:
        return Response(
            {"message": "لا يوجد ملف شخصي لهذا المستخدم."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    log = get_or_create_today_log(user)
    now = timezone.now()

    # ✅ 1. Handle PAUSE state safely
    if profile.status == profile.PAUSE:
        profile.last_seen_at = now
        
        if profile.last_pause_at:
            delta = (now - profile.last_pause_at).total_seconds()
            log.break_seconds += int(delta)
            log.save(update_fields=["break_seconds"])
            
            # 🔥 CRITICAL FIX: Reset last_pause_at so it doesn't double-count next heartbeat
            profile.last_pause_at = now
            
        profile.save(update_fields=["last_seen_at", "last_pause_at"])
        
        profile.refresh_from_db()
        return _profile_response(user, "لا يزال في حالة الإيقاف المؤقت.")

    # ✅ 2. Handle ONLINE state
    profile.mark_online()

    if log.clock_in:
        elapsed = (now - log.clock_in).total_seconds()
        log.total_work_seconds = max(0, int(elapsed - log.break_seconds))
        log.save(update_fields=["total_work_seconds"])

    # ✅ 3. Force refresh so the response returns the exact new status
    profile.refresh_from_db()

    return _profile_response(user, "تم تحديث الحالة إلى متصل.")


# ---------------------------------------------------------
# PAUSE | refresh_from_db
# ---------------------------------------------------------
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def profile_pause_view(request):
    """
    User manually pauses their session.
    """
    user = request.user
    profile = getattr(user, "profile", None)
    if not profile:
        return Response(
            {"message": "لا يوجد ملف شخصي لهذا المستخدم."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    # ✅ 1. Mark the profile as paused
    profile.mark_pause()

    # ✅ 2. Get today's log and update the work timer up to this exact moment
    log = get_or_create_today_log(user)
    
    if log.clock_in:
        # Calculate how much work they did BEFORE they hit pause
        elapsed = (timezone.now() - log.clock_in).total_seconds()
        log.total_work_seconds = max(0, int(elapsed - log.break_seconds))
        log.save(update_fields=["total_work_seconds"])

    # ✅ 3. FORCE REFRESH so the response returns the new "pause" status
    profile.refresh_from_db()

    return _profile_response(user, "تم إيقاف النشاط مؤقتاً.")


# ---------------------------------------------------------
# RESUME (from pause → online) | refresh_from_db 
# ---------------------------------------------------------
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def profile_resume_view(request):
    """
    Resume from pause → back to ONLINE.
    """
    user = request.user
    profile = getattr(user, "profile", None)
    if not profile:
        return Response(
            {"message": "لا يوجد ملف شخصي لهذا المستخدم."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    # ✅ 1. Before marking online, capture the break time if they were paused
    if profile.status == profile.PAUSE and profile.last_pause_at:
        log = get_or_create_today_log(user)
        now = timezone.now()
        
        # Calculate how long they were on pause
        delta = (now - profile.last_pause_at).total_seconds()
        
        # Add it to the daily log's break time
        log.break_seconds += int(delta)
        log.save(update_fields=["break_seconds"])
        
        # Clear last_pause_at so it doesn't double-count
        profile.last_pause_at = None
        profile.save(update_fields=["last_pause_at"])

    # ✅ 2. Mark the profile as online
    profile.mark_online()

    # ✅ 3. FORCE REFRESH so the response returns the new "online" status
    profile.refresh_from_db()

    return _profile_response(user, "تم استئناف النشاط.")


# ---------------------------------------------------------
# OFFLINE
# ---------------------------------------------------------
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def profile_offline_view(request):
    """
    Manually set to offline (usually triggered by inactivity or logout).
    """
    user = request.user
    profile = getattr(user, "profile", None)
    if not profile:
        return Response(
            {"message": "لا يوجد ملف شخصي لهذا المستخدم."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    # ✅ 1. Get today's log
    log = get_or_create_today_log(user)
    now = timezone.now()

    # ✅ 2. If they were on a pause, capture that final break time
    if profile.status == profile.PAUSE and profile.last_pause_at:
        delta = (now - profile.last_pause_at).total_seconds()
        log.break_seconds += int(delta)
        profile.last_pause_at = None
        profile.save(update_fields=["last_pause_at"])

    # ✅ 3. Calculate the final total work seconds
    if log.clock_in:
        elapsed = (now - log.clock_in).total_seconds()
        log.total_work_seconds = max(0, int(elapsed - log.break_seconds))

    # ✅ 4. Set the clock_out time
    log.clock_out = now
    log.save(update_fields=["break_seconds", "total_work_seconds", "clock_out"])

    # ✅ 5. Mark the profile offline
    profile.mark_offline()

    # ✅ 6. FORCE REFRESH so the response returns the new "offline" status
    profile.refresh_from_db()

    return _profile_response(user, "تم تعيين الحالة إلى غير متصل.")


# ---------------------------------------------------------
# LOGGED IN (optional — usually set by login_view)
# ---------------------------------------------------------

# @api_view(["POST"])
# @permission_classes([IsAuthenticated])
# def profile_logged_in_view(request):
#     """
#     Explicitly mark as ONLINE.
#     Normally handled by /api/login/ automatically.
#     """
#     user = request.user
#     profile = getattr(user, "profile", None)
#     if not profile:
#         return Response(
#             {"message": "لا يوجد ملف شخصي لهذا المستخدم."},
#             status=drf_status.HTTP_404_NOT_FOUND,
#         )

#     session_key = (
#         request.session.session_key
#         if hasattr(request, "session") and request.session.session_key
#         else None
#     )
    
#     # 1. Mark Online
#     profile.mark_online(session_key=session_key)
    
#     # 2. Ensure today's work log is ready
#     get_or_create_today_log(user)
    
#     # ✅ 3. Force a database refresh so `_profile_response` returns the exact new status
#     profile.refresh_from_db()
    
#     return _profile_response(user, "تم تسجيل الدخول.")




# ---------------------------------------------------------
# User Status 
# ---------------------------------------------------------
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def profile_status_view(request):
    """
    Quick read of the current user's status.
    """
    user = request.user
    profile = getattr(user, "profile", None)
    if not profile:
        return Response(
            {"message": "لا يوجد ملف شخصي لهذا المستخدم."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    return Response(
        {
            "status": profile.status,
            "status_display": profile.get_status_display(),
            "last_login_at": profile.last_login_at,
            "last_logout_at": profile.last_logout_at,
            "last_seen_at": profile.last_seen_at,
            "last_pause_at": profile.last_pause_at,
            "total_online_days": profile.total_online_days,
            "total_pause_days": profile.total_pause_days,
            "total_offline_days": profile.total_offline_days,
            # ✅ REMOVED: total_logged_out_days (because the status was removed)
        },
        status=drf_status.HTTP_200_OK,
    )


# =========================================================
# REGISTER
# =========================================================

@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):

    serializer = RegisterSerializer(
        data=request.data
    )

    if serializer.is_valid():

        user = serializer.save()

        return Response(
            {
                "message": "User Created Successfully",
                "user": UserSerializer(user).data
            },
            status=status.HTTP_201_CREATED
        )

    print("REGISTER ERRORS:", serializer.errors)

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )

##################################
# Get currently logged-in user
##################################
# =========================================================
# SELF — UPDATE OWN PROFILE
# PATCH /api/users/me/update/
# =========================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    """Read the logged-in user's profile."""
    serializer = UserSerializer(request.user)
    return Response(serializer.data, status=drf_status.HTTP_200_OK)

    
# def me_view(request):
#     serializer = UserSerializer(request.user)
#     return Response(
#         serializer.data,
#         status=status.HTTP_200_OK)


@api_view(["PATCH", "PUT"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def user_self_update_view(request):

    user = request.user
    partial = request.method == "PATCH"

    serializer = SelfUserUpdateSerializer(
        user,
        data=request.data,
        partial=partial,
    )

    # ==========================================================
    # DEBUG: CHECK THE ACTUAL SERIALIZER AND USERNAME VALIDATORS
    # ==========================================================
    username_field = serializer.fields["username"]

    print("\n" + "=" * 70)
    print("SERIALIZER CLASS:", serializer.__class__)
    print("SERIALIZER MODULE:", serializer.__class__.__module__)
    print("SERIALIZER FILE:", inspect.getfile(serializer.__class__))
    print("USERNAME FIELD TYPE:", type(username_field))
    print("USERNAME VALIDATORS:", username_field.validators)
    print("RECEIVED USERNAME:", repr(request.data.get("username")))
    print("=" * 70)

    # ==========================================================
    # VALIDATION
    # ==========================================================
    if not serializer.is_valid():

        print("VALIDATION ERRORS:", serializer.errors)

        return Response(
            {
                "message": "فشل التحديث.",
                "errors": serializer.errors,
            },
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    # ==========================================================
    # SAVE PROFILE
    # ==========================================================
    serializer.save()
    user.refresh_from_db()

    return Response(
        {
            "message": "تم تحديث الملف الشخصي بنجاح.",
            "user": UserSerializer(user).data,
        },
        status=drf_status.HTTP_200_OK,
    )


# =========================================================
# MANAGER — UPDATE USER (role + permissions)
# PATCH /api/users/<id>/update/
# =========================================================
@api_view(["PATCH", "PUT"])
@permission_classes([IsAuthenticated])
def user_update_by_manager_view(request, pk):
    """
    Manager updates another user's role and is_active.
    Requires: can_manage_users (on Permission) OR is_staff.
    """
    # ✅ FIXED: Read from Permission model, NOT Profile
    permission = getattr(request.user, "custom_permission", None)
    can_manage_users = bool(getattr(permission, "can_manage_users", False))

    has_permission = request.user.is_staff or can_manage_users
    if not has_permission:
        return Response(
            {"message": "ليس لديك صلاحية لتعديل المستخدمين."},
            status=drf_status.HTTP_403_FORBIDDEN,
        )

    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response(
            {"message": "المستخدم غير موجود."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    partial = request.method == "PATCH"
    serializer = ManagerUserUpdateSerializer(
        user,
        data=request.data,
        partial=partial,
        context={"request": request},
    )

    if not serializer.is_valid():
        return Response(
            {"message": "فشل التحديث.", "errors": serializer.errors},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    serializer.save()
    user.refresh_from_db()

    return Response(
        {
            "message": "تم تحديث المستخدم بنجاح.",
            "user": UserSerializer(user).data,
        },
        status=drf_status.HTTP_200_OK,
    )



###Add temporary debug to login_view
@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    print("🔥🔥🔥 LOGIN VIEW CALLED 🔥🔥🔥", flush=True)
    print("Payload:", request.data, flush=True)

    serializer = LoginSerializer(data=request.data, context={"request": request})

    if not serializer.is_valid():
        print("SERIALIZER ERRORS:", serializer.errors, flush=True)
        return Response(serializer.errors, status=400)

    user = serializer.validated_data["user"]

    # ✅ FIXED: Update profile status to ONLINE and start the work log
    if hasattr(user, "profile"):
        session_key = (
            request.session.session_key
            if hasattr(request, "session") and request.session.session_key
            else None
        )
        # 1. Mark status as ONLINE
        user.profile.mark_online(session_key=session_key)
        
        # 2. Ensure today's work log is created
        get_or_create_today_log(user)

    refresh = RefreshToken.for_user(user)
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user).data,
    })

    
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    user = request.user
    profile = getattr(user, "profile", None)
    
    if profile:
        # ✅ 1. Get today's log and capture the current time
        log = get_or_create_today_log(user)
        now = timezone.now()
        
        # ✅ 2. Capture final break time if they were on pause
        if profile.status == profile.PAUSE and profile.last_pause_at:
            delta = (now - profile.last_pause_at).total_seconds()
            log.break_seconds += int(delta)
            profile.last_pause_at = None
            profile.save(update_fields=["last_pause_at"])

        # ✅ 3. Calculate final work time
        if log.clock_in:
            elapsed = (now - log.clock_in).total_seconds()
            log.total_work_seconds = max(0, int(elapsed - log.break_seconds))

        # ✅ 4. Set clock_out and save the log
        log.clock_out = now
        log.save(update_fields=["break_seconds", "total_work_seconds", "clock_out"])

        # ✅ 5. Mark the profile as OFFLINE (this replaces mark_logged_out)
        profile.mark_offline()

    return Response({"message": "تم تسجيل الخروج."}, status=200)


#####################
# End Authentication
#####################

#####################
# Start WorkLog
#####################
# Monthly grid
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def attendance_grid_view(request):
    """
    GET /api/reports/attendance/?year=2026&month=10
    Optional: department (not implemented yet), user_id
    Returns all users × all days of the month.
    """
    me_profile = getattr(request.user, "profile", None)

    # if not (request.user.is_staff or (me_profile and me_profile.can_view_users)):
    #     return Response(
    #         {"message": "ليس لديك صلاحية لعرض التقارير."},
    #         status=drf_status.HTTP_403_FORBIDDEN,
    #     )

    if not _user_can_view_worklog(request.user):
        return Response(                                   # ✅ correctly indented
            {"message": "ليس لديك صلاحية لعرض تقرير الحضور والانصراف."},
            status=drf_status.HTTP_403_FORBIDDEN,
        )

    try:
        year = int(request.query_params.get("year", date.today().year))
        month = int(request.query_params.get("month", date.today().month))
    except ValueError:
        return Response(
            {"message": "year/month غير صحيحين."},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])

    # All users
    users = User.objects.select_related("profile").order_by("username")

    # All logs for this month
    logs = DailyWorkLog.objects.filter(
        date__gte=first_day, date__lte=last_day
    ).select_related("user")

    # Build lookup: {user_id: {date: log}}
    log_map = {}
    for log in logs:
        log_map.setdefault(log.user_id, {})[log.date] = log

    # Build days list
    days = []
    d = first_day
    while d <= last_day:
        days.append(d)
        d += timedelta(days=1)

    # Build rows
    rows = []
    for user in users:
        user_logs = log_map.get(user.id, {})
        day_cells = {}
        for d in days:
            log = user_logs.get(d)
            if log:
                day_cells[d.isoformat()] = {
                    "log_id": log.id,
                    "total_work_seconds": log.total_work_seconds,
                    "total_work_hours": log.total_work_hours,
                    "has_error": log.total_work_seconds == 0,
                }
            else:
                day_cells[d.isoformat()] = None

        rows.append({
            "user_id": user.id,
            "username": user.username,
            "role_display": (
                user.profile.get_role_display()
                if hasattr(user, "profile") else ""
            ),
            "user_image": (
                user.profile.image.url
                if hasattr(user, "profile") and user.profile.image else None
            ),
            "days": day_cells,
        })

    return Response({
        "year": year,
        "month": month,
        "days": [d.isoformat() for d in days],
        "rows": rows,
        "total": len(rows),
    })

# Single day details (for the modal)
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def worklog_detail_view(request, user_id, date_str):
    """
    GET /api/reports/worklog/<user_id>/<YYYY-MM-DD>/
    Returns the daily log + comments, or 404 if not found.
    """
    me_profile = getattr(request.user, "profile", None)
    if not (request.user.is_staff or (me_profile and me_profile.can_view_users)):
        return Response(
            {"message": "ليس لديك صلاحية."},
            status=drf_status.HTTP_403_FORBIDDEN,
        )

    try:
        target_date = date.fromisoformat(date_str)
    except ValueError:
        return Response(
            {"message": "التاريخ غير صحيح."},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    log = DailyWorkLog.objects.filter(
        user_id=user_id, date=target_date
    ).select_related("user", "user__profile").first()

    if not log:
        return Response(
            {"message": "لا يوجد سجل لهذا اليوم."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    return Response({
        "log": DailyWorkLogSerializer(log).data,
    })



@api_view(["POST"])
@permission_classes([IsAuthenticated])
def worklog_add_comment_view(request, log_id):
    """
    POST /api/reports/worklog/<log_id>/comments/
    Body: {"text": "..."}
    """
    me_profile = getattr(request.user, "profile", None)
    if not (request.user.is_staff or (me_profile and me_profile.can_manage_users)):
        return Response(
            {"message": "ليس لديك صلاحية للتعليق."},
            status=drf_status.HTTP_403_FORBIDDEN,
        )

    try:
        log = DailyWorkLog.objects.get(pk=log_id)
    except DailyWorkLog.DoesNotExist:
        return Response(
            {"message": "السجل غير موجود."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    text = (request.data.get("text") or "").strip()
    if not text:
        return Response(
            {"message": "النص مطلوب."},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    comment = WorkLogComment.objects.create(
        log=log, author=request.user, text=text
    )
    return Response(
        WorkLogCommentSerializer(comment).data,
        status=drf_status.HTTP_201_CREATED,
    )


######################
# End WorkLog
#####################
######################
# Start Ad Lead
#######################
# ✅ 1. Endpoint for your React Frontend (Custom Landing Page)

# ==========================================
# 1. LANDING PAGE CONFIG (For Admin & Public)
# ==========================================

@api_view(['GET'])
@permission_classes([AllowAny])
def get_landing_config(request, pk):
    try:
        config = LandingPageConfig.objects.get(pk=pk)
        serializer = LandingPageConfigSerializer(config)
        return Response(serializer.data)
    except LandingPageConfig.DoesNotExist:
        return Response({"error": "Config not found"}, status=status.HTTP_404_NOT_FOUND)

@api_view(['POST'])
@permission_classes([IsAuthenticated]) # Admin only

# ✅ ADDED: Parsers to handle file uploads
@parser_classes([MultiPartParser, FormParser]) 
def create_landing_config(request):
    serializer = LandingPageConfigSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# ==========================================
# 2. Ad_LEADS (For Frontend & Facebook)
# ==========================================

@api_view(['POST'])
@permission_classes([AllowAny])
def create_ad_lead(request):
    serializer = AdLeadSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response({"message": "Lead saved successfully!"}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([AllowAny])
def facebook_webhook(request):
    try:
        data = request.data
        lead = AdLead.objects.create(
            first_name=data.get('first_name', 'Unknown'),
            last_name=data.get('last_name', ''),
            email=data.get('email', ''),
            phone_number=data.get('phone_number', ''),
            fb_lead_id=data.get('id', None)
        )
        return Response({"status": "success"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ✅ 1. List all Ad_leads (for the dashboard)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_leads(request):
    leads = AdLead.objects.all().order_by('-created_at')
    serializer = AdLeadSerializer(leads, many=True)
    return Response({"count": leads.count(), "leads": serializer.data})

# ✅ 2. Update a lead's status (e.g., from "New" to "Contacted")
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_lead_status(request, pk):
    try:
        lead = AdLead.objects.get(pk=pk)
    except AdLead.DoesNotExist:
        return Response({"error": "Lead not found"}, status=status.HTTP_404_NOT_FOUND)

    if 'status' in request.data:
        lead.status = request.data['status']
        lead.save()
        return Response({"message": "Status updated successfully"})
    
    return Response({"error": "No status provided"}, status=status.HTTP_400_BAD_REQUEST)


################################
# LEAD / CRM
################################
# class LeadViewSet(viewsets.ModelViewSet):
#     """
#     A ViewSet that provides CRUD operations for Leads.
#     """
#     queryset = Lead.objects.all().order_by('-created_at')
#     serializer_class = LeadSerializer
#     permission_classes = [IsAuthenticated] # Requires user to be logged in

#     # Enables searching by name, phone, or email
#     filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
#     search_fields = ['name', 'phone', 'phone1', 'phone2', 'email']
    
#     # Enables filtering by stage, responsible, or source (e.g., /api/leads/?stage=fresh_lead)
#     filterset_fields = ['stage', 'responsible', 'source', 'type']
    
#     # Enables ordering (e.g., /api/leads/?ordering=name)
#     ordering_fields = ['created_at', 'last_communication_date', 'name']

#     def perform_create(self, serializer):
#         # Optional: Automatically assign the logged-in user as the 'responsible' 
#         # person if not provided in the request.
#         if 'responsible' not in self.request.data:
#             serializer.save(responsible=self.request.user.profile)
#         else:
#             serializer.save()

#     def perform_destroy(self, instance):
#         # Optional: Instead of deleting the lead, you could just mark it as "Closed" or "Deleted"
#         # For now, it will permanently delete the lead.
#         instance.delete()


# Permissions in React are only for the UI (User Interface). A hacker can use Postman or CURL to call your Django API directly. Your backend must also check permissions.

# 1. INSERT (Create)
# ==========================================
# 5. Create Lead (Secured)
# ==========================================
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_lead(request):
    # ✅ BACKEND SECURITY CHECK: Does user have create_new_lead?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.create_new_lead:
            return Response(
                {"error": "ليس لديك صلاحية لإنشاء ليد جديد."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response({"error": "ليس لديك صلاحيات."}, status=status.HTTP_403_FORBIDDEN)

    serializer = LeadSerializer(data=request.data)
    if serializer.is_valid():
        if 'responsible' not in request.data:
            serializer.save(responsible=request.user.profile)
        else:
            serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)




# 2. FETCH ALL (List)

# ==========================================
# 1. Fetch All Leads (Secured)
# ==========================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def lead_list(request):
    # ✅ BACKEND SECURITY CHECK: Does user have view_all_lead?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.view_all_lead:
            return Response(
                {"error": "ليس لديك صلاحية لعرض جميع الليدز (View All Leads permission required)."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response(
            {"error": "ليس لديك أي صلاحيات مخصصة في النظام."}, 
            status=status.HTTP_403_FORBIDDEN
        )

    # If they pass the check, proceed
    leads = Lead.objects.all().order_by('-created_at')
    
    # Optional: Filtering by stage
    stage = request.query_params.get('stage', None)
    if stage is not None:
        leads = leads.filter(stage=stage)
        
    serializer = LeadSerializer(leads, many=True)
    return Response(serializer.data)


# ==========================================
# 2. Fetch My Leads (Secured)
# ==========================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_leads(request):
    # ✅ BACKEND SECURITY CHECK: Does user have view_my_lead?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.view_my_lead and not perm.view_all_lead:
            return Response(
                {"error": "ليس لديك صلاحية لعرض الليدز الخاصة بك (View My Leads permission required)."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response(
            {"error": "ليس لديك أي صلاحيات مخصصة في النظام."}, 
            status=status.HTTP_403_FORBIDDEN
        )

    # Get the profile of the currently logged-in user
    user_profile = request.user.profile 
    
    # Filter leads where responsible = logged-in user
    leads = Lead.objects.filter(responsible=user_profile).order_by('-created_at')
    
    # Keep the stage filter for Kanban drag-and-drop functionality
    stage = request.query_params.get('stage', None)
    if stage is not None:
        leads = leads.filter(stage=stage)
        
    serializer = LeadSerializer(leads, many=True)
    return Response(serializer.data)

##########
# Update :
##########
# ==========================================
# 6. Full Edit Lead (Secured)
# ==========================================
@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_lead(request, pk):
    # ✅ BACKEND SECURITY CHECK: Does user have update_lead?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.update_lead:
            return Response(
                {"error": "ليس لديك صلاحية لتعديل بيانات الليد."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response({"error": "ليس لديك صلاحيات."}, status=status.HTTP_403_FORBIDDEN)

    lead = get_object_or_404(Lead, pk=pk)
    
    partial = request.method == 'PATCH'
    serializer = LeadSerializer(lead, data=request.data, partial=partial)
    
    if serializer.is_valid():
        new_responsible = request.data.get('responsible')
        if new_responsible and int(new_responsible) != lead.responsible_id:
            lead.reassigned_at = timezone.now()
            
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)



# ==========================================
# 3. Change Lead Stage (Secured)
# ==========================================
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def change_lead_stage(request, pk):
    # ✅ BACKEND SECURITY CHECK: Does user have update_lead_stage?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.update_lead_stage:
            return Response(
                {"error": "ليس لديك صلاحية لتعديل مرحلة الليد."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response({"error": "ليس لديك صلاحيات."}, status=status.HTTP_403_FORBIDDEN)

    lead = get_object_or_404(Lead, pk=pk)
    new_stage = request.data.get('stage')
    
    if not new_stage:
        return Response({"error": "Stage field is required"}, status=status.HTTP_400_BAD_REQUEST)
        
    lead.stage = new_stage
    lead.save()
    
    return Response({
        "message": "Stage updated successfully", 
        "stage": lead.stage
    }, status=status.HTTP_200_OK)


# ==========================================
# 4. Change Lead Responsible (Secured)
# ==========================================
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def change_lead_responsible(request, pk):
    # ✅ BACKEND SECURITY CHECK: Does user have update_lead_responsible?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.update_lead_responsible:
            return Response(
                {"error": "ليس لديك صلاحية لتعديل المسؤول عن الليد."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response({"error": "ليس لديك صلاحيات."}, status=status.HTTP_403_FORBIDDEN)

    lead = get_object_or_404(Lead, pk=pk)
    new_responsible_id = request.data.get('responsible')
    
    if not new_responsible_id:
        return Response({"error": "Responsible field is required"}, status=status.HTTP_400_BAD_REQUEST)
        
    from .models import Profile # Assuming Profile is in models
    try:
        new_profile = Profile.objects.get(id=new_responsible_id)
    except Profile.DoesNotExist:
        return Response({"error": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)
        
    lead.responsible = new_profile
    lead.reassigned_at = timezone.now() 
    lead.save()
    
    return Response({
        "message": "Responsible person updated successfully", 
        "responsible_id": lead.responsible.id,
        "responsible_name": lead.responsible.name, 
        "reassigned_at": lead.reassigned_at
    }, status=status.HTTP_200_OK)


# ==========================================
# 7. Delete Lead (Secured)
# ==========================================
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_lead(request, pk):
    # ✅ BACKEND SECURITY CHECK: Does user have delete_lead?
    try:
        perm = Permission.objects.get(user=request.user)
        if not perm.delete_lead:
            return Response(
                {"error": "ليس لديك صلاحية لحذف الليد."}, 
                status=status.HTTP_403_FORBIDDEN
            )
    except Permission.DoesNotExist:
        return Response({"error": "ليس لديك صلاحيات."}, status=status.HTTP_403_FORBIDDEN)

    lead = get_object_or_404(Lead, pk=pk)
    lead.delete()
    return Response({"message": "Lead deleted successfully"}, status=status.HTTP_204_NO_CONTENT)



# 3. FETCH DETAIL (Retrieve)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def lead_detail(request, pk):
    lead = get_object_or_404(Lead, pk=pk)
    serializer = LeadSerializer(lead)
    return Response(serializer.data)

# If managers need to see all leads via /lead/list/, but regular users need a separate page for their leads, you can create a dedicated URL





#==========================================================
# CashBox View
#=========================================================
# =========================================================
# List CashBoxes (No pagination)
# =========================================================

class CashBoxListView(generics.ListAPIView):
    """List all cash boxes (no pagination)"""
    queryset = CashBox.objects.all().order_by('name')
    serializer_class = CashBoxListSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter queryset"""
        queryset = super().get_queryset()
        
        # Search by name
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(name__icontains=search)
        
        return queryset


# =========================================================
# Get CashBox Details
# =========================================================

class CashBoxDetailView(generics.RetrieveAPIView):
    """Get cash box details by ID"""
    queryset = CashBox.objects.all()
    serializer_class = CashBoxSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'


# =========================================================
# Create CashBox
# =========================================================

class CashBoxCreateView(generics.CreateAPIView):
    """Create a new cash box"""
    queryset = CashBox.objects.all()
    serializer_class = CashBoxCreateUpdateSerializer
    permission_classes = [IsAuthenticated]
    
    def perform_create(self, serializer):
        """Create with additional logic"""
        serializer.save()


# =========================================================
# Update CashBox
# =========================================================

class CashBoxUpdateView(generics.UpdateAPIView):
    """Update an existing cash box"""
    queryset = CashBox.objects.all()
    serializer_class = CashBoxCreateUpdateSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'


# =========================================================
# Delete CashBox
# =========================================================

class CashBoxDeleteView(generics.DestroyAPIView):
    """Delete a cash box"""
    queryset = CashBox.objects.all()
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response(
            {"message": "Cash box deleted successfully"},
            status=status.HTTP_200_OK
        )


# =========================================================
# Deposit/Withdraw CashBox
# =========================================================

class CashBoxTransactionView(generics.GenericAPIView):
    """Handle deposit and withdraw operations"""
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def post(self, request, id):
        cashbox = get_object_or_404(CashBox, id=id)
        
        transaction_type = request.data.get('type')
        amount = request.data.get('amount')
        
        if not transaction_type or not amount:
            return Response(
                {"error": "Type and amount are required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            amount = float(amount)
        except ValueError:
            return Response(
                {"error": "Invalid amount"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            if transaction_type == 'deposit':
                new_balance = cashbox.deposit(amount)
                message = f"Deposited {amount} successfully"
            elif transaction_type == 'withdraw':
                new_balance = cashbox.withdraw(amount)
                message = f"Withdrew {amount} successfully"
            else:
                return Response(
                    {"error": "Invalid transaction type. Use 'deposit' or 'withdraw'"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            return Response({
                "message": message,
                "new_balance": new_balance
            })
            
        except ValueError as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )


# =========================================================
# CashBox Summary (Total balance of all cash boxes)
# =========================================================

class CashBoxSummaryView(generics.GenericAPIView):
    """Get summary of all cash boxes"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        cashboxes = CashBox.objects.all()
        
        total_balance = sum(cashbox.balance for cashbox in cashboxes)
        total_opening = sum(cashbox.balance_opening for cashbox in cashboxes)
        total_growth = total_balance - total_opening
        
        return Response({
            "total_cashboxes": cashboxes.count(),
            "total_balance": total_balance,
            "total_opening_balance": total_opening,
            "total_growth": total_growth,
        })


#==========================================================
# Bank View
#==========================================================

class BankListView(generics.ListAPIView):
    """List all banks with pagination"""
    queryset = Bank.objects.all().order_by('name')
    serializer_class = BankListSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = BankPagination
    
    def get_queryset(self):
        """Filter queryset"""
        queryset = super().get_queryset()
        
        # Search by name
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(name__icontains=search)
        
        # Filter by currency
        currency = self.request.query_params.get('currency')
        if currency:
            queryset = queryset.filter(currency=currency)
        
        # Filter by active status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        return queryset


# =========================================================
# Create Bank
# =========================================================

class BankCreateView(generics.CreateAPIView):
    """Create a new bank"""
    queryset = Bank.objects.all()
    serializer_class = BankCreateUpdateSerializer
    permission_classes = [IsAuthenticated]


# =========================================================
# Get Bank Details
# =========================================================

class BankDetailView(generics.RetrieveAPIView):
    """Get bank details by ID"""
    queryset = Bank.objects.all()
    serializer_class = BankSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'


# =========================================================
# Update Bank
# =========================================================

class BankUpdateView(generics.UpdateAPIView):
    """Update an existing bank"""
    queryset = Bank.objects.all()
    serializer_class = BankCreateUpdateSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'


# =========================================================
# Delete Bank
# =========================================================

class BankDeleteView(generics.DestroyAPIView):
    """Delete a bank"""
    queryset = Bank.objects.all()
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response(
            {"message": "Bank deleted successfully"},
            status=status.HTTP_200_OK
        )


# =========================================================
# Toggle Bank Status
# =========================================================

class BankToggleStatusView(generics.GenericAPIView):
    """Toggle bank active status"""
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def patch(self, request, id):
        bank = get_object_or_404(Bank, id=id)
        bank.is_active = not bank.is_active
        bank.save()
        
        return Response({
            "id": bank.id,
            "name": bank.name,
            "is_active": bank.is_active,
            "message": f"Bank {'activated' if bank.is_active else 'deactivated'}"
        })


# =========================================================
# Deposit/Withdraw
# =========================================================

class BankTransactionView(generics.GenericAPIView):
    """Handle deposit and withdraw operations"""
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def post(self, request, id):
        bank = get_object_or_404(Bank, id=id)
        
        transaction_type = request.data.get('type')
        amount = request.data.get('amount')
        
        if not transaction_type or not amount:
            return Response(
                {"error": "Type and amount are required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            amount = float(amount)
        except ValueError:
            return Response(
                {"error": "Invalid amount"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            if transaction_type == 'deposit':
                new_balance = bank.deposit(amount)
                message = f"Deposited {amount} successfully"
            elif transaction_type == 'withdraw':
                new_balance = bank.withdraw(amount)
                message = f"Withdrew {amount} successfully"
            else:
                return Response(
                    {"error": "Invalid transaction type"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            return Response({
                "message": message,
                "new_balance": new_balance,
                "formatted_balance": bank.get_formatted_balance()
            })
            
        except ValueError as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )



#=====================================================
#AccountCategories and Accounts views
#=====================================================
class AccountCategoryListView(APIView):
    """List all account categories"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            categories = AccountCategory.objects.all().order_by('name')
            serializer = AccountCategorySerializer(categories, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"Error in AccountCategoryListView: {e}")
            return Response(
                {"error": str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class AccountCategoryCreateView(generics.CreateAPIView):
    """Create a new account category"""
    queryset = AccountCategory.objects.all()
    serializer_class = AccountCategorySerializer
    permission_classes = [IsAuthenticated]

class AccountCategoryUpdateView(generics.UpdateAPIView):
    """Update an existing account category"""
    queryset = AccountCategory.objects.all()
    serializer_class = AccountCategorySerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'

class AccountCategoryDeleteView(generics.DestroyAPIView):
    """Delete an account category"""
    queryset = AccountCategory.objects.all()
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def destroy(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            instance.delete()
            return Response(
                {"message": "Account category deleted successfully"},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            if 'ProtectedError' in str(type(e)):
                return Response(
                    {"error": "Cannot delete category because it has associated accounts"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            raise e


class AccountListView(generics.ListAPIView):
    """List all accounts (no pagination)"""
    queryset = Account.objects.all().select_related('category').order_by('name')
    serializer_class = AccountListSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter queryset with debugging"""
        print("=== AccountListView called ===")
        print(f"User: {self.request.user}")
        print(f"Query params: {self.request.query_params}")
        
        queryset = super().get_queryset()
        print(f"Initial queryset count: {queryset.count()}")
        
        # Search by name
        search = self.request.query_params.get('search')
        if search:
            print(f"Filtering by search: {search}")
            queryset = queryset.filter(name__icontains=search)
            print(f"After search filter count: {queryset.count()}")
        
        # Filter by type
        account_type = self.request.query_params.get('type')
        if account_type:
            print(f"Filtering by type: {account_type}")
            queryset = queryset.filter(type=account_type)
            print(f"After type filter count: {queryset.count()}")
        
        # Filter by category
        category_id = self.request.query_params.get('category_id')
        if category_id:
            print(f"Filtering by category_id: {category_id}")
            try:
                # Check if category exists
                category = AccountCategory.objects.get(id=category_id)
                print(f"Category found: {category.name}")
                queryset = queryset.filter(category_id=category_id)
                print(f"After category filter count: {queryset.count()}")
            except AccountCategory.DoesNotExist:
                print(f"⚠️ Category with ID {category_id} does not exist!")
                # Return empty queryset if category doesn't exist
                return Account.objects.none()
        
        print(f"Final queryset count: {queryset.count()}")
        print(f"Final SQL: {str(queryset.query)}")
        
        return queryset
    
    def list(self, request, *args, **kwargs):
        """Override list method for additional debugging"""
        print("=== AccountListView.list() called ===")
        print(f"Request path: {request.path}")
        print(f"Request method: {request.method}")
        
        try:
            # Get the filtered queryset
            queryset = self.get_queryset()
            
            # Check if there are any accounts in the database
            total_accounts = Account.objects.all().count()
            print(f"Total accounts in database: {total_accounts}")
            
            # Serialize the data
            serializer = self.get_serializer(queryset, many=True)
            
            print(f"Serialized data length: {len(serializer.data)}")
            if len(serializer.data) > 0:
                print(f"First item sample: {serializer.data[0]}")
            
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"❌ ERROR in AccountListView: {e}")
            import traceback
            print(traceback.format_exc())
            return Response(
                {"error": str(e), "traceback": traceback.format_exc()},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

            
class AccountCreateView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        print("=== AccountCreateView called ===")
        print(f"User: {request.user}")
        print(f"Request data: {request.data}")
        
        serializer = AccountSerializer(data=request.data)
        
        if serializer.is_valid():
            print("Data is valid, saving...")
            serializer.save()
            print("Account created successfully!")
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        
        print("Validation errors:", serializer.errors)
        print("Invalid data:", request.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class AccountUpdateView(generics.UpdateAPIView):
    """Update an existing account"""
    queryset = Account.objects.all()
    serializer_class = AccountSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'

class AccountDeleteView(generics.DestroyAPIView):
    """Delete an account"""
    queryset = Account.objects.all()
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response(
            {"message": "Account deleted successfully"},
            status=status.HTTP_200_OK
        )



# Transaction
# Bulk Transaction 
# NEW: Bulk insertion configuration
BATCH_SIZE = 500
MAX_ERRORS_RETURNED = 100

@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def transaction_bulk_create(request):

    # --------------------------------------------------
    # 1. Validate uploaded file
    # --------------------------------------------------

    file_obj = request.FILES.get("file")

    if not file_obj:
        return Response(
            {"error": "No file uploaded. Please upload an Excel or CSV file."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:

        # --------------------------------------------------
        # 2. Helper functions
        # --------------------------------------------------

        def _clean(value):
            """Convert empty Excel/CSV values into None."""

            if value is None or pd.isna(value):
                return None

            value = str(value).strip()

            if value.lower() in ("", "nan", "none", "null"):
                return None

            return value

        def _to_decimal(value):
            """Safely convert Excel values into Decimal."""

            value = _clean(value)

            if value is None:
                return Decimal("0.00")

            try:
                # Remove common number formatting
                value = value.replace(",", "").replace("AED", "").strip()

                return Decimal(value).quantize(Decimal("0.01"))

            except (InvalidOperation, ValueError):
                raise ValueError(f"Invalid monetary value: {value}")

        def _to_date(value):
            """Convert Excel/CSV date values into Python dates."""

            value = _clean(value)

            if value is None:
                return None

            parsed = pd.to_datetime(value, errors="coerce")

            if pd.isna(parsed):
                raise ValueError(f"Invalid date: {value}")

            return parsed.date()

        def _to_bool(value):
            """Convert Excel/CSV values into Boolean values."""

            value = _clean(value)

            if value is None:
                return False

            value = value.lower()

            if value in ("true", "1", "yes", "y"):
                return True

            if value in ("false", "0", "no", "n"):
                return False

            raise ValueError(f"Invalid Boolean value: {value}")

        def _to_fk_id(value, field_name):
            """Convert optional Bank/CashBox IDs into integers."""

            value = _clean(value)

            if value is None:
                return None

            try:
                return int(float(value))

            except (ValueError, TypeError):
                raise ValueError(
                    f"Invalid {field_name} ID: {value}"
                )

        def _db_message(exc):
            """Return a readable database error."""

            message = str(exc)

            if hasattr(exc, "args") and exc.args:
                message = str(exc.args[0])

            return message[:1000]

        # --------------------------------------------------
        # 3. Read Excel / CSV dynamically
        # --------------------------------------------------

        filename = file_obj.name.lower()

        if filename.endswith(".csv"):

            raw_df = pd.read_csv(
                file_obj,
                dtype=str,
                header=None,
            )

        elif filename.endswith((".xls", ".xlsx")):

            raw_df = pd.read_excel(
                file_obj,
                dtype=str,
                header=None,
            )

        else:

            return Response(
                {
                    "error": (
                        "Unsupported file format. "
                        "Please upload .xlsx, .xls, or .csv"
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if raw_df.empty:

            return Response(
                {"error": "The uploaded file is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # --------------------------------------------------
        # 4. Dynamically detect header row
        # --------------------------------------------------

        header_row_index = 0

        for i in range(min(20, len(raw_df))):

            row_values = [
                str(val).strip().lower().replace(" ", "_")
                for val in raw_df.iloc[i].values
                if pd.notna(val)
            ]

            if (
                "transaction_no" in row_values
                or "statement" in row_values
            ):
                header_row_index = i
                break

        # Re-read file using detected header
        file_obj.seek(0)

        if filename.endswith(".csv"):

            df = pd.read_csv(
                file_obj,
                dtype=str,
                header=header_row_index,
            )

        else:

            df = pd.read_excel(
                file_obj,
                dtype=str,
                header=header_row_index,
            )

        # Clean headers
        df.columns = (
            df.columns
            .str.strip()
            .str.lower()
            .str.replace(" ", "_")
        )

        records = df.to_dict("records")

        # --------------------------------------------------
        # 5. Initialize counters and duplicate checking
        # --------------------------------------------------

        existing_transaction_nos = set(
            Transaction.objects.values_list(
                "transaction_no",
                flat=True,
            )
        )

        seen_transaction_nos = set()

        success_count = 0
        error_count = 0
        skipped_count = 0

        errors = []

        # Model objects stored in memory before insertion
        objects = []
        row_numbers = []
        row_labels = []

        # --------------------------------------------------
        # 6. Validate rows and build Transaction objects
        # --------------------------------------------------

        valid_transaction_types = {
            Transaction.DEPOSIT,
            Transaction.WITHDRAW,
        }

        valid_payment_methods = {
            choice[0]
            for choice in Transaction.PAYMENT_METHOD_CHOICES
        }

        for index, row in enumerate(records):

            row_num = index + header_row_index + 2

            transaction_no = _clean(
                row.get("transaction_no")
            )

            label = transaction_no or f"Row {row_num}"

            try:

                # ------------------------------------------
                # Skip completely empty rows
                # ------------------------------------------

                if not any(_clean(value) for value in row.values()):
                    skipped_count += 1
                    continue

                # ------------------------------------------
                # Required fields
                # ------------------------------------------

                transaction_date = _to_date(
                    row.get("transaction_date")
                )

                transaction_type = (
                    _clean(row.get("transaction_type")) or ""
                ).lower()

                # payment_method = (
                #     _clean(row.get("payment_method")) or ""
                # ).lower()
                
                payment_method = _clean(
                    row.get("payment_method")
                )
                if payment_method:
                    payment_method = payment_method.lower()

                statement = _clean(
                    row.get("statement")
                )

                if not transaction_no:
                    raise ValueError("Transaction number is required.")

                if not transaction_date:
                    raise ValueError("Transaction date is required.")

                if transaction_type not in valid_transaction_types:
                    raise ValueError(
                        "Invalid transaction_type. "
                        "Allowed values: deposit, withdraw."
                    )

                # if payment_method not in valid_payment_methods:
                #     raise ValueError(
                #         "Invalid payment_method. "
                #         "Allowed values: bank_transfer, cash, card, wallet, cheque."
                #     )
                if (
                    payment_method is not None
                    and payment_method not in valid_payment_methods
                ):
                    raise ValueError(
                        "Invalid payment_method. "
                        "Allowed values: bank_transfer, cash, card, wallet, cheque."
                )

                if not statement:
                    raise ValueError("Transaction statement is required.")

                # ------------------------------------------
                # Check duplicate transaction numbers
                # ------------------------------------------

                if transaction_no in existing_transaction_nos:

                    skipped_count += 1

                    errors.append({
                        "row": row_num,
                        "transaction": label,
                        "error": (
                            f"Skipped: Transaction number "
                            f"'{transaction_no}' already exists."
                        ),
                    })

                    continue

                if transaction_no in seen_transaction_nos:

                    skipped_count += 1

                    errors.append({
                        "row": row_num,
                        "transaction": label,
                        "error": (
                            f"Skipped: Duplicate transaction number "
                            f"'{transaction_no}' in uploaded file."
                        ),
                    })

                    continue

                # ------------------------------------------
                # Amount calculations
                # ------------------------------------------

                subtotal = _to_decimal(
                    row.get("subtotal")
                )

                vat = _to_decimal(
                    row.get("vat")
                )

                if subtotal < 0 or vat < 0:
                    raise ValueError(
                        "Subtotal and VAT cannot be negative."
                    )

                amount = subtotal + vat

                # Calculate deposit / withdraw automatically
                if transaction_type == Transaction.DEPOSIT:

                    amount_deposit = amount
                    amount_withdraw = Decimal("0.00")

                else:

                    amount_withdraw = amount
                    amount_deposit = Decimal("0.00")

                # ------------------------------------------
                # Check fields
                # ------------------------------------------

                has_check = _to_bool(
                    row.get("has_check")
                )

                check_no = _clean(
                    row.get("check_no")
                ) or ""

                check_bank = _clean(
                    row.get("check_bank")
                ) or ""

                check_date = _to_date(
                    row.get("check_date")
                )

                if not has_check:

                    check_no = ""
                    check_bank = ""
                    check_date = None

                # ------------------------------------------
                # Transaction month
                # ------------------------------------------

                transaction_month = (
                    _clean(row.get("transaction_month"))
                    or transaction_date.strftime("%B")
                )

                if len(transaction_month) > 10:
                    raise ValueError(
                        "Transaction month cannot exceed 10 characters."
                    )

                # ------------------------------------------
                # Foreign keys
                # Expected columns: bank_id, cashbox_id
                # ------------------------------------------

                bank_id = _to_fk_id(
                    row.get("bank_id"),
                    "Bank",
                )

                cashbox_id = _to_fk_id(
                    row.get("cashbox_id"),
                    "CashBox",
                )

                # ------------------------------------------
                # Build Transaction object
                # ------------------------------------------

                obj = Transaction(

                    transaction_no=transaction_no,

                    transaction_date=transaction_date,

                    transaction_month=transaction_month,

                    transaction_type=transaction_type,

                    subtotal=subtotal,

                    vat=vat,

                    amount=amount,

                    amount_deposit=amount_deposit,

                    amount_withdraw=amount_withdraw,

                    currency=(
                        _clean(row.get("currency")) or "AED"
                    ).upper(),

                    payment_method=payment_method,

                    account_from=(
                        _clean(row.get("account_from")) or ""
                    ),

                    account_to=(
                        _clean(row.get("account_to")) or ""
                    ),

                    bank_id=bank_id,

                    cashbox_id=cashbox_id,

                    has_check=has_check,

                    check_no=check_no,

                    check_bank=check_bank,

                    check_date=check_date,

                    statement=statement,

                    person_receipt=_clean(
                        row.get("person_receipt")
                    ),

                    person_deliver=(
                        _clean(row.get("person_deliver")) or ""
                    ),

                    notes=_clean(
                        row.get("notes")
                    ),

                    # --------------------------------------
                    # NEW: Assign logged-in user
                    # --------------------------------------

                    transaction_user=request.user,

                    confirmation=True,

                    confirmation_user=request.user,

                )

                # ------------------------------------------
                # Validate model fields and foreign keys
                # before adding to bulk insert list.
                # ------------------------------------------

                obj.full_clean()

                # Mark transaction number as seen
                seen_transaction_nos.add(transaction_no)

                objects.append(obj)

                row_numbers.append(row_num)

                row_labels.append(label)

            except Exception as exc:

                error_count += 1

                errors.append({
                    "row": row_num,
                    "transaction": label,
                    "error": _db_message(exc),
                })

                continue

        # --------------------------------------------------
        # 7. Bulk insert in batches
        # --------------------------------------------------

        for start in range(0, len(objects), BATCH_SIZE):

            chunk = objects[start:start + BATCH_SIZE]

            chunk_rows = row_numbers[start:start + BATCH_SIZE]

            chunk_labels = row_labels[start:start + BATCH_SIZE]

            try:

                with transaction.atomic():

                    Transaction.objects.bulk_create(
                        chunk,
                        batch_size=BATCH_SIZE,
                    )

                success_count += len(chunk)

            except Exception as batch_exc:

                logger.warning(
                    "Transaction bulk insert failed for rows %s-%s: %s. "
                    "Retrying row by row.",
                    chunk_rows[0],
                    chunk_rows[-1],
                    _db_message(batch_exc),
                )

                # ------------------------------------------
                # Retry individually if batch fails
                # ------------------------------------------

                for obj, row_num, label in zip(
                    chunk,
                    chunk_rows,
                    chunk_labels,
                ):

                    try:

                        with transaction.atomic():

                            obj.save()

                        success_count += 1

                    except Exception as exc:

                        error_count += 1

                        errors.append({
                            "row": row_num,
                            "transaction": label,
                            "error": _db_message(exc),
                        })

        # --------------------------------------------------
        # 8. Prepare import summary
        # --------------------------------------------------

        errors.sort(
            key=lambda item: item["row"]
        )

        error_summary = [
            {
                "error": message,
                "count": count,
            }
            for message, count in Counter(
                item["error"] for item in errors
            ).most_common(5)
        ]

        message = (
            f"Import completed. "
            f"Imported: {success_count}, "
            f"Failed: {error_count}, "
            f"Skipped: {skipped_count}"
        )

        # --------------------------------------------------
        # 9. Return response
        # --------------------------------------------------

        return Response(
            {
                "message": message,

                "total_rows": len(records),

                "success_count": success_count,

                "error_count": error_count,

                "skipped_count": skipped_count,

                "error_summary": error_summary,

                "errors": errors[:MAX_ERRORS_RETURNED],
            },
            status=status.HTTP_200_OK,
        )

    except Exception as exc:

        logger.exception(
            "Failed to process transaction bulk import."
        )

        return Response(
            {
                "error": (
                    f"Failed to process transaction file: "
                    f"{_db_message(exc)}"
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )



# Bulk Delete 
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db import transaction
from django.db.models import Q
import logging

logger = logging.getLogger(__name__)

# Assuming Transaction is imported at the top of your file
# from .models import Transaction


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def transaction_bulk_delete(request):
    """
    Bulk delete transactions by ID.

    Payload:
        {
            "ids": [1, 2, 3]
        }

    Permissions:
        - Admin / Manager: can delete any transaction.
        - Other users: can only delete transactions they created.
    """

    # --------------------------------------------------
    # 1. Resolve user role
    # --------------------------------------------------

    user_profile = getattr(request.user, "profile", None)

    user_role = (
        getattr(user_profile, "role", "user")
        if user_profile
        else "user"
    )

    user_role = str(user_role).lower()

    # --------------------------------------------------
    # 2. Validate incoming IDs
    # --------------------------------------------------

    ids_to_delete = request.data.get("ids", [])

    if not ids_to_delete:
        return Response(
            {"error": "No transaction IDs provided for deletion."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not isinstance(ids_to_delete, (list, tuple)):
        return Response(
            {"error": "The 'ids' field must be a list of transaction IDs."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Normalize and validate IDs are integers
    try:
        ids_to_delete = [
            int(pk) for pk in ids_to_delete if str(pk).strip() != ""
        ]
    except (ValueError, TypeError):
        return Response(
            {"error": "All transaction IDs must be valid integers."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not ids_to_delete:
        return Response(
            {"error": "No valid transaction IDs provided for deletion."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:

        # --------------------------------------------------
        # 3. Filter only the selected IDs
        # --------------------------------------------------

        queryset = Transaction.objects.filter(id__in=ids_to_delete)

        # --------------------------------------------------
        # 4. Scope to creator for non-admin / non-manager
        # --------------------------------------------------

        if user_role not in ("admin", "manager"):
            queryset = queryset.filter(transaction_user=request.user)

        count = queryset.count()

        if count == 0:
            return Response(
                {
                    "message": (
                        "No matching transactions found to delete. "
                        "They may already be deleted, or you may not "
                        "have permission to remove them."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # --------------------------------------------------
        # 5. Perform the delete atomically
        # --------------------------------------------------

        with transaction.atomic():
            deleted_count, _ = queryset.delete()

        logger.info(
            "User %s deleted %s transaction(s) (requested %s).",
            request.user.id,
            deleted_count,
            len(ids_to_delete),
        )

        return Response(
            {
                "message": (
                    f"Successfully deleted {deleted_count} transaction(s)."
                ),
                "deleted_count": deleted_count,
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:

        logger.exception("Transaction bulk delete failed.")

        return Response(
            {"error": f"Failed to delete transactions: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )




# TRDashboard

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def transaction_dashboard_stats(request):

    # -----------------------------------
    # 1. Transaction queryset and filters
    # -----------------------------------
    queryset = Transaction.objects.all()

    transaction_type = request.query_params.get("transaction_type")
    payment_method = request.query_params.get("payment_method")
    currency = request.query_params.get("currency")
    has_check = request.query_params.get("has_check")
    transaction_month = request.query_params.get("transaction_month")

    date_after = request.query_params.get("transaction_date_after")
    date_before = request.query_params.get("transaction_date_before")

    search = request.query_params.get("search", "").strip()

    if transaction_type:
        if transaction_type not in ["deposit", "withdraw"]:
            return Response(
                {"detail": "Invalid transaction_type."},
                status=400
            )
        queryset = queryset.filter(transaction_type=transaction_type)

    if payment_method:
        queryset = queryset.filter(payment_method=payment_method)

    if currency:
        queryset = queryset.filter(currency=currency)

    if has_check is not None:
        if has_check.lower() not in ["true", "false"]:
            return Response(
                {"detail": "has_check must be true or false."},
                status=400
            )

        queryset = queryset.filter(
            has_check=(has_check.lower() == "true")
        )

    if transaction_month:
        queryset = queryset.filter(
            transaction_month=transaction_month
        )

    if date_after:
        queryset = queryset.filter(
            transaction_date__gte=date_after
        )

    if date_before:
        queryset = queryset.filter(
            transaction_date__lte=date_before
        )

    if search:
        queryset = queryset.filter(
            Q(transaction_no__icontains=search)
            | Q(statement__icontains=search)
            | Q(check_no__icontains=search)
            | Q(person_receipt__icontains=search)
            | Q(transaction_month__icontains=search)
        )

    # -----------------------------------
    # 2. Transaction counts
    # -----------------------------------
    total_count = queryset.count()

    deposit_count = queryset.filter(
        transaction_type="deposit"
    ).count()

    withdraw_count = queryset.filter(
        transaction_type="withdraw"
    ).count()

    # -----------------------------------
    # 3. Amount totals grouped by currency
    # -----------------------------------
    amount_field = DecimalField(
        max_digits=20,
        decimal_places=2
    )

    zero_amount = Value(
        Decimal("0.00"),
        output_field=amount_field
    )

    currency_totals = (
        queryset.values("currency")
        .annotate(
            deposit_count=Count(
                "id",
                filter=Q(transaction_type="deposit")
            ),

            withdraw_count=Count(
                "id",
                filter=Q(transaction_type="withdraw")
            ),

            # Total income
            deposit_total=Coalesce(
                Sum(
                    "amount",
                    filter=Q(transaction_type="deposit")
                ),
                zero_amount,
                output_field=amount_field
            ),

            # Total expenses
            withdraw_total=Coalesce(
                Sum(
                    "amount",
                    filter=Q(transaction_type="withdraw")
                ),
                zero_amount,
                output_field=amount_field
            ),

            # Total transaction volume
            amount_total=Coalesce(
                Sum("amount"),
                zero_amount,
                output_field=amount_field
            ),
        )
        .order_by("currency")
    )

    currency_data = []

    for item in currency_totals:
        deposit_total = item["deposit_total"] or Decimal("0.00")
        withdraw_total = item["withdraw_total"] or Decimal("0.00")

        currency_data.append({
            "currency": item["currency"],

            "deposit_count": item["deposit_count"],
            "withdraw_count": item["withdraw_count"],

            "deposit_total": deposit_total,
            "withdraw_total": withdraw_total,

            "net_total": deposit_total - withdraw_total,

            "amount_total": item["amount_total"],
        })

    # -----------------------------------
    # 4. Active banks and cash boxes
    # -----------------------------------
    active_banks_count = Bank.objects.filter(
        is_active=True
    ).count()

    active_cashboxes_count = CashBox.objects.filter(
        is_active=True
    ).count()

    # -----------------------------------
    # 5. Final response
    # -----------------------------------
    return Response({
        "total_count": total_count,

        "deposit_count": deposit_count,
        "withdraw_count": withdraw_count,

        "currency_totals": currency_data,

        "active_banks_count": active_banks_count,
        "active_cashboxes_count": active_cashboxes_count,

    }, status=200)


class TransactionPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


# ============================================================
# 1. LIST
# ============================================================
class TransactionListView(generics.ListAPIView):
    """
    GET /api/transactions/

    Query parameters:
    - page, page_size
    - search: transaction_no, statement, check_no, person_receipt, transaction_month
    - transaction_type: deposit | withdraw
    - payment_method: bank_transfer | cash | card | wallet | cheque
    - currency: AED | USD | EUR | SAR
    - has_check: true | false
    - transaction_month: YYYY-MM                       # ✅ NEW
    - transaction_date_after / transaction_date_before: YYYY-MM-DD
    - ordering: transaction_date | transaction_month | created_at | amount
    """
    serializer_class = TransactionListSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = TransactionPagination

    filter_backends = [
        DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter,
    ]
    filterset_fields = [
        'transaction_type',
        'payment_method',
        'currency',
        'has_check',
        'transaction_month',           # ✅ NEW — exact match on YYYY-MM
    ]
    search_fields = [
        'transaction_no',
        'statement',
        'check_no',
        'person_receipt',
        'transaction_month',           # ✅ NEW — lets search match "2024-03"
    ]
    ordering_fields = [
        'transaction_date',
        'transaction_month',           # ✅ NEW
        'created_at',
        'amount',
    ]
    ordering = ['-transaction_date']

    def get_queryset(self):
        queryset = Transaction.objects.select_related(
            'transaction_user', 'confirmation_user', 'bank', 'cashbox',
        )

        date_after = self.request.query_params.get('transaction_date_after')
        date_before = self.request.query_params.get('transaction_date_before')

        if date_after:
            queryset = queryset.filter(transaction_date__gte=date_after)
        if date_before:
            queryset = queryset.filter(transaction_date__lte=date_before)

        return queryset


# ============================================================
# 2. DETAIL
# ============================================================
class TransactionDetailView(generics.RetrieveAPIView):
    """
    GET /api/transactions/{id}/
    """
    serializer_class = TransactionDetailSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        return Transaction.objects.select_related(
            'transaction_user', 'confirmation_user', 'bank', 'cashbox',
        )


# ============================================================
# 3. CREATE
# ============================================================
class TransactionCreateView(generics.CreateAPIView):
    """
    POST /api/transactions/
    Create a new transaction.

    Required fields depend on transaction_type + payment_method:
    - deposit + bank_transfer:  transaction_no, transaction_date, account_from, bank
    - deposit + cash:           transaction_no, transaction_date, account_from, cashbox
    - withdraw + bank_transfer: transaction_no, transaction_date, account_to, bank
    - withdraw + cash:          transaction_no, transaction_date, account_to, cashbox

    Example (deposit via bank transfer):
    {
        "transaction_no": "TRX-000001",
        "transaction_date": "2024-01-15",
        "transaction_type": "deposit",
        "payment_method": "bank_transfer",
        "account_from": 1,
        "bank": 1,
        "subtotal": "1304.35",
        "vat": "195.65",
        "statement": "Salary deposit",
        "currency": "AED"
    }

    Notes:
    - `amount` is computed server-side as subtotal + vat.
    - `transaction_month` is computed server-side from transaction_date (YYYY-MM).
    """
    queryset = Transaction.objects.all()
    serializer_class = TransactionCreateUpdateSerializer
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def perform_create(self, serializer):
        serializer.save(transaction_user=self.request.user)


# ============================================================
# 4. UPDATE
# ============================================================
class TransactionUpdateView(generics.UpdateAPIView):
    """
    PUT / PATCH /api/transactions/{id}/update/

    Notes:
    - If `transaction_date` changes, `transaction_month` is recomputed automatically.
    - If `transaction_date` is not sent (PATCH), `transaction_month` is preserved.
    """
    serializer_class = TransactionCreateUpdateSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        return Transaction.objects.select_related(
            'transaction_user', 'confirmation_user', 'bank', 'cashbox',
        )

    @transaction.atomic
    def perform_update(self, serializer):
        serializer.save()


# 5. Delete Transaction
class TransactionDeleteView(generics.DestroyAPIView):
    """
    DELETE /api/transactions/{id}/delete/
    Delete a transaction.
    """
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        return Transaction.objects.all()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        transaction_no = instance.transaction_no
        self.perform_destroy(instance)
        return Response({
            'message': f'Transaction {transaction_no} deleted successfully'
        }, status=status.HTTP_200_OK)


# 6. Combined View (All-in-One - Recommended)
class TransactionViewSet(generics.GenericAPIView):
    """
    Combined view for all transaction operations.

    GET    /api/transactions/          - List with pagination
    POST   /api/transactions/          - Create
    GET    /api/transactions/{id}/     - Detail
    PUT    /api/transactions/{id}/     - Update
    PATCH  /api/transactions/{id}/     - Partial update
    DELETE /api/transactions/{id}/     - Delete
    """
    permission_classes = [IsAuthenticated]
    pagination_class = TransactionPagination

    def get_serializer_class(self):
        if self.request.method == 'GET':
            if self.kwargs.get('id'):
                return TransactionDetailSerializer
            return TransactionListSerializer
        return TransactionCreateUpdateSerializer

    def get_queryset(self):
        return Transaction.objects.all()

    def get(self, request, *args, **kwargs):
        """GET /api/transactions/ - List all transactions"""
        if kwargs.get('id'):
            # Detail view
            instance = self.get_queryset().filter(id=kwargs['id']).first()
            if not instance:
                return Response(
                    {'error': 'Transaction not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            serializer = TransactionDetailSerializer(instance)
            return Response(serializer.data)

        # List view with pagination
        queryset = self.get_queryset()

        # Apply filters from query params
        date_after = request.query_params.get('transaction_date_after')
        date_before = request.query_params.get('transaction_date_before')
        transaction_type = request.query_params.get('type')
        payment_method = request.query_params.get('payment_method')

        if date_after:
            queryset = queryset.filter(transaction_date__gte=date_after)
        if date_before:
            queryset = queryset.filter(transaction_date__lte=date_before)
        if transaction_type:
            queryset = queryset.filter(type=transaction_type)
        if payment_method:
            queryset = queryset.filter(payment_method=payment_method)

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = TransactionListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = TransactionListSerializer(queryset, many=True)
        return Response(serializer.data)

    def post(self, request, *args, **kwargs):
        """POST /api/transactions/ - Create a new transaction"""
        serializer = TransactionCreateUpdateSerializer(data=request.data,  context={'request': request},)
        
        if serializer.is_valid():
            serializer.save(transaction_user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, *args, **kwargs):
        """PUT /api/transactions/{id}/ - Update a transaction"""
        instance = self.get_queryset().filter(id=kwargs.get('id')).first()
        if not instance:
            return Response(
                {'error': 'Transaction not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = TransactionCreateUpdateSerializer(instance, data=request.data, context={'request': request},)

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, *args, **kwargs):
        """PATCH /api/transactions/{id}/ - Partial update"""
        return self.put(request, *args, **kwargs)

    def delete(self, request, *args, **kwargs):
        """DELETE /api/transactions/{id}/ - Delete a transaction"""
        instance = self.get_queryset().filter(id=kwargs.get('id')).first()
        if not instance:
            return Response(
                {'error': 'Transaction not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        transaction_no = instance.transaction_no
        instance.delete()
        return Response({
            'message': f'Transaction {transaction_no} deleted successfully'
        }, status=status.HTTP_200_OK)



#=======================================
# Dashbord :-
#=====================================
class DashboardSummaryView(APIView):
    """View to get dashboard summary statistics"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            # Get date range (last 30 days by default)
            days = request.query_params.get('days', 30)
            try:
                days = int(days)
            except ValueError:
                days = 30
                
            end_date = timezone.now().date()  # Use date, not datetime
            start_date = end_date - timedelta(days=days)
            
            # Get all transactions in date range
            transactions = Transaction.objects.filter(
                transaction_date__gte=start_date,
                transaction_date__lte=end_date
            )
            
            # Calculate totals
            total_deposits = transactions.filter(type='deposit').aggregate(
                total=Sum('amount')
            )['total'] or Decimal('0')
            
            total_withdraws = transactions.filter(type='withdraw').aggregate(
                total=Sum('amount')
            )['total'] or Decimal('0')
            
            total_balance = total_deposits - total_withdraws
            
            deposit_count = transactions.filter(type='deposit').count()
            withdraw_count = transactions.filter(type='withdraw').count()
            total_transactions = transactions.count()
            
            data = {
                'total_deposits': float(total_deposits),
                'total_withdraws': float(total_withdraws),
                'total_balance': float(total_balance),
                'total_transactions': total_transactions,
                'deposit_count': deposit_count,
                'withdraw_count': withdraw_count,
            }
            
            return Response(data, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error in DashboardSummaryView: {str(e)}")
            return Response(
                {'error': 'Failed to fetch dashboard summary'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class DashboardChartView(APIView):
    """View to get chart data for dashboard"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            # Get period and days
            period = request.query_params.get('period', 'daily')
            days = request.query_params.get('days', 30)
            
            try:
                days = int(days)
            except ValueError:
                days = 30
                
            end_date = timezone.now().date()
            start_date = end_date - timedelta(days=days)
            
            # Get all transactions in date range
            transactions = Transaction.objects.filter(
                transaction_date__gte=start_date,
                transaction_date__lte=end_date
            )
            
            # Group by period
            if period == 'daily':
                # Group by date
                deposits = transactions.filter(type='deposit').annotate(
                    period_date=TruncDate('transaction_date')
                ).values('period_date').annotate(
                    total=Sum('amount')
                ).order_by('period_date')
                
                withdraws = transactions.filter(type='withdraw').annotate(
                    period_date=TruncDate('transaction_date')
                ).values('period_date').annotate(
                    total=Sum('amount')
                ).order_by('period_date')
                
            elif period == 'weekly':
                # Group by week
                deposits = transactions.filter(type='deposit').annotate(
                    period_date=TruncWeek('transaction_date')
                ).values('period_date').annotate(
                    total=Sum('amount')
                ).order_by('period_date')
                
                withdraws = transactions.filter(type='withdraw').annotate(
                    period_date=TruncWeek('transaction_date')
                ).values('period_date').annotate(
                    total=Sum('amount')
                ).order_by('period_date')
                
            else:  # monthly
                # Group by month
                deposits = transactions.filter(type='deposit').annotate(
                    period_date=TruncMonth('transaction_date')
                ).values('period_date').annotate(
                    total=Sum('amount')
                ).order_by('period_date')
                
                withdraws = transactions.filter(type='withdraw').annotate(
                    period_date=TruncMonth('transaction_date')
                ).values('period_date').annotate(
                    total=Sum('amount')
                ).order_by('period_date')
            
            # Create dictionaries for easy lookup
            deposits_dict = {item['period_date']: float(item['total']) for item in deposits}
            withdraws_dict = {item['period_date']: float(item['total']) for item in withdraws}
            
            # Generate full date range
            labels = []
            deposits_data = []
            withdraws_data = []
            balance_data = []
            
            current_date = start_date
            running_balance = 0.0
            
            while current_date <= end_date:
                # Get the period key based on period
                if period == 'daily':
                    period_key = current_date
                    label = current_date.strftime('%Y-%m-%d')
                elif period == 'weekly':
                    # Get the week start date
                    week_start = current_date - timedelta(days=current_date.weekday())
                    period_key = week_start
                    label = f"الأسبوع {current_date.isocalendar()[1]}"
                else:  # monthly
                    # Get the month start date
                    month_start = current_date.replace(day=1)
                    period_key = month_start
                    label = current_date.strftime('%Y-%m')
                
                labels.append(label)
                
                # Get data for this period
                deposit_amount = deposits_dict.get(period_key, 0.0)
                withdraw_amount = withdraws_dict.get(period_key, 0.0)
                
                deposits_data.append(deposit_amount)
                withdraws_data.append(withdraw_amount)
                
                running_balance += deposit_amount - withdraw_amount
                balance_data.append(running_balance)
                
                # Move to next day
                current_date += timedelta(days=1)
            
            data = {
                'labels': labels,
                'deposits': deposits_data,
                'withdraws': withdraws_data,
                'balance': balance_data,
            }
            
            return Response(data, status=status.HTTP_200_OK)
            
        except Exception as e:
            import traceback
            error_details = traceback.format_exc()
            logger.error(f"Error in DashboardChartView: {str(e)}\n{error_details}")
            return Response(
                {'error': f'Failed to fetch chart data: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class DashboardRecentTransactionsView(APIView):
    """View to get recent transactions for dashboard"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            limit = request.query_params.get('limit', 10)
            try:
                limit = int(limit)
            except ValueError:
                limit = 10
                
            transactions = Transaction.objects.all().order_by('-transaction_date')[:limit]
            
            serializer = DashboardTransactionSerializer(transactions, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error in DashboardRecentTransactionsView: {str(e)}")
            return Response(
                {'error': 'Failed to fetch recent transactions'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

# -------------------------------------
# Customer-Twilio
#----------------------------------------

class CustomerViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Customer CRUD operations with custom SMS action
    """
    queryset = Customer.objects.all().order_by('-created_at')
    serializer_class = CustomerSerializer

    @action(detail=False, methods=['post'], url_path='send-sms')
    def send_sms(self, request):
        """
        Custom endpoint to send SMS to a customer
        POST /api/customers/send-sms/
        Body: {"customer_id": 1, "message": "Broker City Properties. Your integrated digital real estate platform!"}
        """
        serializer = SMSSendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        customer_id = serializer.validated_data['customer_id']
        message_body = serializer.validated_data['message']
        
        try:
            customer = Customer.objects.get(id=customer_id)
            message_sid = self._send_twilio_sms(customer.phone_number, message_body)
            
            return Response({
                'success': True,
                'message': f'SMS sent to {customer.name}',
                'message_sid': message_sid
            }, status=status.HTTP_200_OK)
            
        except Customer.DoesNotExist:
            return Response({
                'success': False,
                'error': 'Customer not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _send_twilio_sms(self, phone_number, message_body):
        """
        Helper method to send SMS via Twilio
        """
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        message = client.messages.create(
            body=message_body,
            from_=settings.TWILIO_PHONE_NUMBER,
            to=phone_number
        )
        return message.sid

    # Optional: Send SMS automatically when creating a customer
    def perform_create(self, serializer):
        """Override create to send welcome SMS when customer is added"""
        customer = serializer.save()
        try:
            self._send_twilio_sms(
                customer.phone_number,
                f"Welcome {customer.name}! You're now registered."
            )
        except Exception as e:
            # Log error but don't fail the creation
            print(f"Welcome SMS failed: {e}")


#############################################################
# Properties Management
#############################################################


# ============================================================
# CREATE OWNER
# POST /api/owners/create/
# ============================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_owner(request):

    serializer = OwnerSerializer(data=request.data)

    if serializer.is_valid():
        owner = serializer.save()

        return Response(
            {
                'message': 'Owner created successfully.',
                'owner': OwnerSerializer(owner).data
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        {
            'message': 'Failed to create owner.',
            'errors': serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )

# ============================================================
# FETCH ALL OWNERS
# GET /api/owners/
# ============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_owners(request):

    owners = Owner.objects.all().order_by('-created_at')

    serializer = OwnerSerializer(
        owners,
        many=True
    )

    return Response(
        {
            'count': owners.count(),
            'owners': serializer.data
        },
        status=status.HTTP_200_OK
    )


# ============================================================
# FETCH OWNER DETAILS
# GET /api/owners/<id>/
# ============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_owner_details(request, pk):

    try:
        owner = Owner.objects.get(pk=pk)

    except Owner.DoesNotExist:
        return Response(
            {
                'message': 'Owner not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = OwnerSerializer(owner)

    return Response(
        {
            'owner': serializer.data
        },
        status=status.HTTP_200_OK
    )


# ============================================================
# UPDATE OWNER
# PUT /api/owners/<id>/update/
# PATCH /api/owners/<id>/update/
# ============================================================

@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_owner(request, pk):

    try:
        owner = Owner.objects.get(pk=pk)

    except Owner.DoesNotExist:
        return Response(
            {
                'message': 'Owner not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    # PATCH allows partial updates.
    # PUT requires the complete object.
    partial = request.method == 'PATCH'

    serializer = OwnerSerializer(
        owner,
        data=request.data,
        partial=partial
    )

    if serializer.is_valid():

        owner = serializer.save()

        return Response(
            {
                'message': 'Owner updated successfully.',
                'owner': OwnerSerializer(owner).data
            },
            status=status.HTTP_200_OK
        )

    return Response(
        {
            'message': 'Failed to update owner.',
            'errors': serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


# ============================================================
# DELETE OWNER
# DELETE /api/owners/<id>/delete/
# ============================================================

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_owner(request, pk):

    try:
        owner = Owner.objects.get(pk=pk)

    except Owner.DoesNotExist:
        return Response(
            {
                'message': 'Owner not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    owner.delete()

    return Response(
        {
            'message': 'Owner deleted successfully.'
        },
        status=status.HTTP_200_OK
    )


#####################################
# Buildings
#####################################
# ============================================================
# CREATE BUILDING
# POST /api/buildings/create/
# ============================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_building(request):

    serializer = BuildingSerializer(
        data=request.data
    )

    if serializer.is_valid():
        building = serializer.save()

        return Response(
            {
                'message': 'Building created successfully.',
                'building': BuildingSerializer(building).data
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        {
            'message': 'Failed to create building.',
            'errors': serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


# ============================================================
# FETCH ALL BUILDING
# GET /api/buildings/
# ============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_buildings(request):

    buildings = (
        Building.objects
        .select_related('owner')
        .all()
        .order_by('-created_at')
    )

    serializer = BuildingSerializer(
        buildings,
        many=True
    )

    return Response(
        {
            'count': buildings.count(),
            'buildings': serializer.data
        },
        status=status.HTTP_200_OK
    )


# ============================================================
# FETCH BUILDING DETAILS
# GET /api/buildings/<id>/
# ============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_building_details(request, pk):

    try:
        building = (
            Building.objects
            .select_related('owner')
            .get(pk=pk)
        )

    except Building.DoesNotExist:
        return Response(
            {
                'message': 'Building not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = BuildingSerializer(building)

    return Response(
        {
            'building': serializer.data
        },
        status=status.HTTP_200_OK
    )


# ============================================================
# UPDATE Building
# PUT /api/buildings/<id>/update/
# PATCH /api/buildings/<id>/update/
# ============================================================

@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_building(request, pk):

    try:
        building = Building.objects.get(pk=pk)

    except Building.DoesNotExist:
        return Response(
            {
                'message': 'Building not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    partial = request.method == 'PATCH'

    serializer = BuildingSerializer(
        building,
        data=request.data,
        partial=partial
    )

    if serializer.is_valid():

        building = serializer.save()

        return Response(
            {
                'message': 'Building updated successfully.',
                'building': BuildingSerializer(building).data
            },
            status=status.HTTP_200_OK
        )

    return Response(
        {
            'message': 'Failed to update building.',
            'errors': serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


# ============================================================
# DELETE BUILDING
# DELETE /api//buildings/<id>/delete/
# ============================================================

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_building(request, pk):

    try:
        building = Building.objects.get(pk=pk)

    except Building.DoesNotExist:
        return Response(
            {
                'message': 'Building not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    building.delete()

    return Response(
        {
            'message': 'Building deleted successfully.'
        },
        status=status.HTTP_200_OK
    )



# ============================================================
# RENT — LIST
# GET /api/rents/
# ============================================================
# @api_view(["GET"])
# @permission_classes([IsAuthenticated])
# def get_all_rents(request):
#     rents = (
#         Rent.objects
#         .select_related("rental_name", "unit_name")
#         .all()
#         .order_by("-start_date")
#     )

#     serializer = RentSerializer(rents, many=True)

#     return Response(
#         {
#             "count": rents.count(),
#             "rents": serializer.data,
#         },
#         status=status.HTTP_200_OK,
#     )



# Fast Get rent Logic

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_all_rents(request):
    # ✅ Single query path: select_related chains + annotate count
    rents_qs = (
        Rent.objects
        .select_related(
            "rental_name",              # FK → Rental (tenant)
            "unit_name",                # FK → Unit
            "unit_name__category",      # FK → Building/Category
            "unit_name__category__owner",  # FK → Owner (used by get_unit_owner)
        )
        .annotate(
            monthly_payments_count_annot=Count("monthly_payments", distinct=True)
        )
        .order_by("-start_date", "-id")   # DB sort — frontend no longer needs to sort
    )

    # ✅ Count + rows in ONE evaluated query
    rents_list = list(rents_qs)          # evaluate once
    count = len(rents_list)              # count from Python — no 2nd DB hit

    serializer = RentSerializer(rents_list, many=True)
    return Response(
        {"count": count, "rents": serializer.data},
        status=status.HTTP_200_OK,
    )


# ============================================================
# RENT — CREATE
# POST /api/rents/create/
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_rent(request):
    serializer = RentSerializer(data=request.data)

    if serializer.is_valid():
        rent = serializer.save()

        rent = (
            Rent.objects
            .select_related("rental_name", "unit_name")
            .get(pk=rent.pk)
        )

        return Response(
            {
                "message": "Rent created successfully.",
                "rent": RentSerializer(rent).data,
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {
            "message": "Failed to create rent.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


# ============================================================
# RENT — DETAILS
# GET /api/rents/<id>/
# ============================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_rent_details(request, pk):
    try:
        rent = (
            Rent.objects
            .select_related("rental_name", "unit_name")
            .get(pk=pk)
        )
    except Rent.DoesNotExist:
        return Response(
            {"message": "Rent not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response(
        {"rent": RentSerializer(rent).data},
        status=status.HTTP_200_OK,
    )


# ============================================================
# RENT — UPDATE
# PUT    /api/rents/<id>/update/
# PATCH  /api/rents/<id>/update/
# ============================================================
@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def update_rent(request, pk):
    try:
        rent = Rent.objects.get(pk=pk)
    except Rent.DoesNotExist:
        return Response(
            {"message": "Rent not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    partial = request.method == "PATCH"
    serializer = RentSerializer(rent, data=request.data, partial=partial)

    if serializer.is_valid():
        rent = serializer.save()

        rent = (
            Rent.objects
            .select_related("rental_name", "unit_name")
            .get(pk=rent.pk)
        )

        return Response(
            {
                "message": "Rent updated successfully.",
                "rent": RentSerializer(rent).data,
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            "message": "Failed to update rent.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


# ============================================================
# RENT — DELETE
# DELETE /api/rents/<id>/delete/
# ============================================================
@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_rent(request, pk):
    try:
        rent = Rent.objects.get(pk=pk)
    except Rent.DoesNotExist:
        return Response(
            {"message": "Rent not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    rent.delete()

    return Response(
        {"message": "Rent deleted successfully."},
        status=status.HTTP_200_OK,
    )

#  Example request body
# json
# {
#   "rental_name": 1,
#   "unit_name": 1,
#   "start_date": "2026-01-01",
#   "end_date": "2026-12-31",
#   "installment_no": 12,
#   "installment_amount": "120000.00"
# }


# ============================================================
# MONTHLY PAYMENT — LIST + CREATE
# GET  /api/monthly-payments/
# POST /api/monthly-payments/create/
# GET  /api/monthly-payments/?rent=<id>   (optional filter)
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_all_monthly_payments(request):
    queryset = (
        MonthlyPayment.objects
        .select_related(
            "rent",
            "rent__rental_name",
            "rent__unit_name",
        )
        .all()
        .order_by("-created_at") # ✅ Changed from "-month" because text sorting fails
    )

    # Optional filter by rent id
    rent_id = request.query_params.get("rent")
    if rent_id:
        queryset = queryset.filter(rent_id=rent_id)

    serializer = MonthlyPaymentSerializer(queryset, many=True)

    return Response(
        {
            "count": queryset.count(),
            "monthly_payments": serializer.data,
        },
        status=status.HTTP_200_OK,
    )
    

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_monthly_payment(request):
    serializer = MonthlyPaymentSerializer(data=request.data)

    if serializer.is_valid():
        payment = serializer.save()

        payment = (
            MonthlyPayment.objects
            .select_related(
                "rent",
                "rent__rental_name",
                "rent__unit_name",
            )
            .get(pk=payment.pk)
        )

        return Response(
            {
                "message": "Monthly payment created successfully.",
                "monthly_payment": MonthlyPaymentSerializer(payment).data,
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {
            "message": "Failed to create monthly payment.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


# ============================================================
# MONTHLY PAYMENT — DETAILS / UPDATE / DELETE
# GET    /api/monthly-payments/<id>/
# PUT    /api/monthly-payments/<id>/update/
# PATCH  /api/monthly-payments/<id>/update/
# DELETE /api/monthly-payments/<id>/delete/
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_monthly_payment_details(request, pk):
    try:
        payment = (
            MonthlyPayment.objects
            .select_related(
                "rent",
                "rent__rental_name",
                "rent__unit_name",
            )
            .get(pk=pk)
        )
    except MonthlyPayment.DoesNotExist:
        return Response(
            {"message": "Monthly payment not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response(
        {"monthly_payment": MonthlyPaymentSerializer(payment).data},
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def update_monthly_payment(request, pk):
    try:
        payment = MonthlyPayment.objects.get(pk=pk)
    except MonthlyPayment.DoesNotExist:
        return Response(
            {"message": "Monthly payment not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    partial = request.method == "PATCH"
    serializer = MonthlyPaymentSerializer(
        payment,
        data=request.data,
        partial=partial,
    )

    if serializer.is_valid():
        payment = serializer.save()

        payment = (
            MonthlyPayment.objects
            .select_related(
                "rent",
                "rent__rental_name",
                "rent__unit_name",
            )
            .get(pk=payment.pk)
        )

        return Response(
            {
                "message": "Monthly payment updated successfully.",
                "monthly_payment": MonthlyPaymentSerializer(payment).data,
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            "message": "Failed to update monthly payment.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_monthly_payment(request, pk):
    try:
        payment = MonthlyPayment.objects.get(pk=pk)
    except MonthlyPayment.DoesNotExist:
        return Response(
            {"message": "Monthly payment not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    payment.delete()

    return Response(
        {"message": "Monthly payment deleted successfully."},
        status=status.HTTP_200_OK,
    )

    

# ===================================
# Twilio Whatsup Messages WITH message_body
# ===================================



class SendWhatsAppView(APIView):
    #DEFAULT_MESSAGE = "🏢 Broker City Properties. Your integrated digital real estate platform" # <-- set your fixed text here
    DEFAULT_MESSAGE = "🏙️ *بروكر سيتي العقارية*\nمنصتك العقارية الرقمية المتكاملة"
#     message = client.messages.create(
#     body=message_body,
#     media_url=["https://yourdomain.com/static/logo.png"],  # must be a public URL
#     from_=settings.TWILIO_PHONE_NUMBER,
#     to=f"whatsapp:{to_number}"
# )
    
    def post(self, request):
        serializer = SendWhatsAppSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        to_number = serializer.validated_data['to_number']
        message_body = self.DEFAULT_MESSAGE

        msg_record = WhatsAppMessage.objects.create(
            to_number=to_number,
            message_body=message_body,
            status='pending'
        )

        try:
            client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
            message = client.messages.create(
                body=message_body,
                from_=settings.TWILIO_PHONE_NUMBER,
                to=f"whatsapp:{to_number}"
            )
            msg_record.status = 'sent'
            msg_record.twilio_sid = message.sid
            msg_record.save()

            return Response(WhatsAppMessageSerializer(msg_record).data, status=status.HTTP_201_CREATED)

        except TwilioRestException as e:
            msg_record.status = 'failed'
            msg_record.error_message = str(e)
            msg_record.save()

            return Response(
                {"error": str(e), "record": WhatsAppMessageSerializer(msg_record).data},
                status=status.HTTP_400_BAD_REQUEST
            )


class WhatsAppMessageListView(generics.ListAPIView):
    """View history of sent messages."""
    queryset = WhatsAppMessage.objects.all().order_by('-created_at')
    serializer_class = WhatsAppMessageSerializer


class WhatsAppWebhookView(APIView):
    """Handles incoming WhatsApp messages from Twilio (replies from users)."""
    def post(self, request):
        incoming_msg = request.data.get('Body', '')
        from_number = request.data.get('From', '')

        print(f"Received from {from_number}: {incoming_msg}")

        return Response(status=status.HTTP_200_OK)

#============================================
#  Unit Views
#============================================
# ============================================================
# CREATE UNIT
# POST /api/units/create/
# ============================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def create_unit(request):

    serializer = UnitSerializer(
        data=request.data
    )

    if serializer.is_valid():

        unit = serializer.save()

        # Re-fetch with related objects
        unit = (
            Unit.objects
            .select_related(
                'category',
                'category__owner',
            )
            .get(pk=unit.pk)
        )

        return Response(
            {
                'message': 'Unit created successfully.',
                'unit': UnitSerializer(unit).data
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        {
            'message': 'Failed to create unit.',
            'errors': serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )
# ============================================================
# FETCH ALL UNITS
# GET /api/units/
# ============================================================

# ============================================================
# FETCH ALL UNITS
# GET /api/units/
# ============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_units(request):

    units = (
        Unit.objects
        .select_related(
            'category',
            'category__owner',
        )
        .all()
        .order_by('-created_at')
    )

    serializer = UnitSerializer(units, many=True)

    return Response(
        {
            'count': units.count(),
            'units': serializer.data
        },
        status=status.HTTP_200_OK
    )


# ============================================================
# FETCH UNIT DETAILS
# GET /api/units/<id>/
# ============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_unit_details(request, pk):

    try:

        unit = (
            Unit.objects
            .select_related(
                'category',
                'category__owner',
            )
            .get(pk=pk)
        )

    except Unit.DoesNotExist:

        return Response(
            {
                'message': 'Unit not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = UnitSerializer(unit)

    return Response(
        {
            'unit': serializer.data
        },
        status=status.HTTP_200_OK
    )

# ============================================================
# UPDATE UNIT
# PUT /api/units/<id>/update/
# PATCH /api/units/<id>/update/
# ============================================================

@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def update_unit(request, pk):

    try:
        unit = Unit.objects.get(pk=pk)

    except Unit.DoesNotExist:

        return Response(
            {
                'message': 'Unit not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    partial = request.method == 'PATCH'

    serializer = UnitSerializer(
        unit,
        data=request.data,
        # depend on Serializer
        partial=partial
    )

    if serializer.is_valid():

        unit = serializer.save()

        # Re-fetch with related objects
        unit = (
            Unit.objects
            .select_related(
                'category',
                'category__owner',
            )
            .get(pk=unit.pk)
        )

        return Response(
            {
                'message': 'Unit updated successfully.',
                'unit': UnitSerializer(unit).data
            },
            status=status.HTTP_200_OK
        )

    return Response(
        {
            'message': 'Failed to update unit.',
            'errors': serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )

# ============================================================
# DELETE UNIT
# DELETE /api/units/<id>/delete/
# ============================================================

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_unit(request, pk):

    try:

        unit = Unit.objects.get(pk=pk)

    except Unit.DoesNotExist:

        return Response(
            {
                'message': 'Unit not found.'
            },
            status=status.HTTP_404_NOT_FOUND
        )

    unit.delete()

    return Response(
        {
            'message': 'Unit deleted successfully.'
        },
        status=status.HTTP_200_OK
    )


###################################
# Rental 
###################################
# ============================================================
# Pagination
# ============================================================
class RentalPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 500


# ============================================================
# Base queryset  —  THE FIX LIVES HERE
# ============================================================
def _base_queryset(request):
    """
    Returns rentals the current user is allowed to see.

    IMPORTANT: rentals with `owner IS NULL` MUST be included,
    otherwise the user can never open/update them.
    """
    qs = Rental.objects.select_related("owner")

    # ══════════════════════════════════════════════════════════
    # TENANT ISOLATION — OPTIONAL
    # ──────────────────────────────────────────────────────────
    # If your project IS multi-tenant and Owner has `company`,
    # keep the block below. It includes owner-less rentals so
    # they can be edited and assigned.
    #
    # If you're NOT multi-tenant, DELETE this whole block.
    # ══════════════════════════════════════════════════════════
    user = request.user
    if hasattr(user, "company_id") and user.company_id:
        qs = qs.filter(
            Q(owner__company_id=user.company_id)   # their company's owners
            | Q(owner__isnull=True)                # ← include unassigned!
        )

    return qs


# ============================================================
# LIST  —  returns ALL rentals (including owner-less)
# GET /api/rentals/
# ============================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_all_rentals(request):
    qs = _base_queryset(request).order_by("-id")

    # Optional search
    search = request.query_params.get("search", "").strip()
    if search:
        qs = qs.filter(
            Q(name__icontains=search)
            | Q(phone_1__icontains=search)
            | Q(phone_2__icontains=search)
            | Q(email__icontains=search)
            | Q(id_number__icontains=search)
            | Q(nationality__icontains=search)
        )

    # Optional filter: ?has_owner=true / false / omit for both
    has_owner = request.query_params.get("has_owner")
    if has_owner == "true":
        qs = qs.filter(owner__isnull=False)
    elif has_owner == "false":
        qs = qs.filter(owner__isnull=True)

    paginator = RentalPagination()
    page = paginator.paginate_queryset(qs, request)
    if page is None:
        page = qs[: paginator.page_size]

    serializer = RentalListSerializer(page, many=True)

    logger.info("get_all_rentals: user=%s count=%s", request.user, len(serializer.data))

    return Response(
        {
            "count": paginator.page.paginator.count,
            "page": paginator.page.number,
            "page_size": paginator.get_page_size(request),
            "total_pages": paginator.page.paginator.num_pages,
            "next": paginator.get_next_link(),
            "previous": paginator.get_previous_link(),
            "rentals": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# CREATE
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_rental(request):
    serializer = RentalSerializer(data=request.data, context={"request": request})
    if not serializer.is_valid():
        logger.warning("create_rental validation failed: %s", serializer.errors)
        return Response(
            {"message": "Failed to create rental.", "errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )
    rental = serializer.save()
    return Response(
        {
            "message": "Rental created successfully.",
            "rental": RentalSerializer(rental, context={"request": request}).data,
        },
        status=status.HTTP_201_CREATED,
    )


# ============================================================
# DETAIL
# ============================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_rental_details(request, pk):
    rental = get_object_or_404(_base_queryset(request), pk=pk)
    return Response(
        {"rental": RentalSerializer(rental, context={"request": request}).data},
        status=status.HTTP_200_OK,
    )


# ============================================================
# UPDATE  —  THIS is how the user will assign an owner
# ============================================================
@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def update_rental(request, pk):
    rental = get_object_or_404(_base_queryset(request), pk=pk)

    serializer = RentalSerializer(
        rental,
        data=request.data,
        partial=(request.method == "PATCH"),
        context={"request": request},
    )
    if not serializer.is_valid():
        logger.warning("update_rental validation failed (id=%s): %s", pk, serializer.errors)
        return Response(
            {"message": "Failed to update rental.", "errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )
    rental = serializer.save()
    return Response(
        {
            "message": "Rental updated successfully.",
            "rental": RentalSerializer(rental, context={"request": request}).data,
        },
        status=status.HTTP_200_OK,
    )


# ============================================================
# DELETE
# ============================================================
@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_rental(request, pk):
    rental = get_object_or_404(_base_queryset(request), pk=pk)
    rental.delete()
    return Response(
        {"message": "Rental deleted successfully."},
        status=status.HTTP_200_OK,
    )

# Properties Management Dashboard Stats

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def properties_dashboard_stats(request):
    owner_id = request.query_params.get("owner_id")

    owners = Owner.objects.all()
    units = Unit.objects.all()
    rentals = Rental.objects.all()
    rents = Rent.objects.all()

    if owner_id:
        units = units.filter(category__owner_id=owner_id)

        # Rental and Rent filtering will depend
        # on your actual model relationships.

    return Response({
        "owners_count": owners.count() if not owner_id else owners.filter(id=owner_id).count(),
        "units_count": units.count(),
        "rentals_count": rentals.count(),
        "rents_count": rents.count(),
    })



# import logging

# from django.contrib.auth import get_user_model
# from rest_framework.decorators import api_view, permission_classes
# from rest_framework.permissions import IsAuthenticated
# from rest_framework.response import Response
# from rest_framework import status

# from .models import Owner, Unit, Rental, Rent   # adjust module path

# logger = logging.getLogger(__name__)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def owner_dashboard_stats(request):
    """
    Owner-scoped dashboard stats for the logged-in user.

    Match rule:
        Owner.name == request.user.username

    Paths used:
        Unit          → category__owner        → Owner
        Rental        → owner                  → Owner
        Rent          → rental_name__owner     → Owner   ← direct path
    """
    username = getattr(request.user, "username", None)

    owner = None
    if username:
        owner = Owner.objects.filter(name=username).first()

    if owner is None:
        return Response(
            {
                "owners_count": 0,
                "units_count": 0,
                "rentals_count": 0,
                "rents_count": 0,
                "is_owner": False,
            },
            status=status.HTTP_200_OK,
        )

    owners_qs  = Owner.objects.filter(id=owner.id)
    units_qs   = Unit.objects.filter(category__owner=owner)
    rentals_qs = Rental.objects.filter(owner=owner)
    rents_qs   = Rent.objects.filter(rental_name__owner=owner)   # ← Path A

    return Response(
        {
            "owners_count":  owners_qs.count(),
            "units_count":   units_qs.count(),
            "rentals_count": rentals_qs.count(),
            "rents_count":   rents_qs.count(),
            "is_owner": True,
        },
        status=status.HTTP_200_OK,
    )

    

# ==========================================
# Maintenance
# ==========================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def maintenance_list(request):
    queryset = Maintenance.objects.all().order_by('-date')

    search = request.query_params.get('search')
    if search:
        queryset = queryset.filter(
            Q(location__icontains=search) | Q(notes__icontains=search)
        )

    serializer = MaintenanceSerializer(queryset, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


# ==========================================
# CREATE VIEW
# ==========================================
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def maintenance_create(request):
    serializer = MaintenanceSerializer(data=request.data)
    
    if serializer.is_valid():
        serializer.save()
        return Response(
            {
                "message": "Maintenance record created successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )
        
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# DELETE VIEW
# ==========================================
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def maintenance_delete(request, pk):
    try:
        obj = Maintenance.objects.get(pk=pk)
    except Maintenance.DoesNotExist:
        return Response({"error": "Maintenance record not found."}, status=status.HTTP_404_NOT_FOUND)

    obj.delete()
    return Response({"message": "Maintenance record deleted successfully."}, status=status.HTTP_200_OK)



############################WEBSITE###########################
##############################################################
class SliderListCreateView(generics.ListCreateAPIView):
    queryset = Slider.objects.all().order_by('-id')
    serializer_class = SliderSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]


class SliderDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Slider.objects.all()
    serializer_class = SliderSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]


#=============================================================
# Developer
#=============================================================
# ---------- LIST + CREATE ----------
class DeveloperListCreateView(generics.ListCreateAPIView):
    queryset = Developer.objects.all().order_by('-id')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return DeveloperSerializer
        return DeveloperSerializer


# ---------- RETRIEVE + UPDATE + DELETE ----------
class DeveloperDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Developer.objects.all()

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return DeveloperDetailSerializer
        return DeveloperSerializer



# =============================================================
# NEW: Send Bulk Email
# =============================================================

# class SendBulkEmailView(APIView):
#     """
#     POST /api/developers/send-email/

#     Body:
#     {
#         "subject": "...",
#         "message": "...",
#         "recipient_ids": [1, 2, 3]
#     }

#     The backend:
#     1. Validates the payload.
#     2. Loads the selected Developer records.
#     3. Filters out records without a valid email.
#     4. Sends one email per recipient (BCC/CC optional).
#     5. Returns a per-recipient status report.
#     """
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         serializer = SendEmailSerializer(data=request.data)

#         if not serializer.is_valid():
#             return Response(
#                 serializer.errors,
#                 status=status.HTTP_400_BAD_REQUEST,
#             )

#         data = serializer.validated_data
#         subject = data['subject']
#         message = data['message']
#         recipient_ids = data['recipient_ids']

#         # Load only the developers that were selected AND have an email
#         developers = (
#             Developer.objects
#             .filter(id__in=recipient_ids)
#             .exclude(email__isnull=True)
#             .exclude(email__exact='')
#         )

#         if not developers.exists():
#             return Response(
#                 {'detail': 'لا يوجد أي مطور محدد لديه بريد إلكتروني صالح'},
#                 status=status.HTTP_400_BAD_REQUEST,
#             )

#         from_email = settings.DEFAULT_FROM_EMAIL

#         sent = []
#         failed = []

#         # Use a single connection for all sends — much faster than
#         # opening a new SMTP connection per message.
#         connection = get_connection(fail_silently=False)

#         try:
#             connection.open()

#             for dev in developers:
#                 try:
#                     send_mail(
#                         subject=subject,
#                         message=message,
#                         from_email=from_email,
#                         recipient_list=[dev.email],
#                         fail_silently=False,
#                         connection=connection,
#                     )
#                     sent.append({
#                         'id': dev.id,
#                         'name': dev.name or '',
#                         'email': dev.email,
#                     })
#                 except Exception as e:
#                     failed.append({
#                         'id': dev.id,
#                         'name': dev.name or '',
#                         'email': dev.email,
#                         'error': str(e),
#                     })
#         finally:
#             try:
#                 connection.close()
#             except Exception:
#                 pass

#         response_payload = {
#             'status': 'success' if sent else 'error',
#             'sent_count': len(sent),
#             'failed_count': len(failed),
#             'sent': sent,
#             'failed': failed,
#         }

#         # If nothing sent → 500, if partial → 200 with errors listed
#         http_status = (
#             status.HTTP_200_OK
#             if sent
#             else status.HTTP_500_INTERNAL_SERVER_ERROR
#         )

#         return Response(response_payload, status=http_status)


class SendBulkEmailView(APIView):
    """
    POST /api/developers/send-email/

    Body:
    {
        "subject": "...",
        "message": "...",
        "recipient_ids": [1, 2, 3]
    }

    Uses Anymail (Mailgun) — no persistent SMTP connection needed.
    Each send_mail() call makes one HTTPS request to the Mailgun API.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SendEmailSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = serializer.validated_data
        subject = data['subject']
        message = data['message']
        recipient_ids = data['recipient_ids']

        # Load only the developers that were selected AND have an email
        developers = (
            Developer.objects
            .filter(id__in=recipient_ids)
            .exclude(email__isnull=True)
            .exclude(email__exact='')
        )

        if not developers.exists():
            return Response(
                {'detail': 'لا يوجد أي مطور محدد لديه بريد إلكتروني صالح'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from_email = settings.DEFAULT_FROM_EMAIL

        logger.info(
            f"Bulk email start | from={from_email} | "
            f"subject={subject!r} | recipients={developers.count()}"
        )

        sent = []
        failed = []

        for dev in developers:
            try:
                # ✅ Simple send_mail — Anymail handles the transport
                send_mail(
                    subject=subject,
                    message=message,
                    from_email=from_email,
                    recipient_list=[dev.email],
                    fail_silently=False,
                    # ⚠️ DO NOT pass connection=... with Anymail
                )
                sent.append({
                    'id': dev.id,
                    'name': dev.name or '',
                    'email': dev.email,
                })
                logger.info(f"✅ Sent to {dev.email}")

            except Exception as e:
                logger.error(
                    f"❌ Failed to send to {dev.email}: {e}",
                    exc_info=True,
                )
                failed.append({
                    'id': dev.id,
                    'name': dev.name or '',
                    'email': dev.email,
                    'error': str(e),
                })

        response_payload = {
            'status': 'success' if sent else 'error',
            'sent_count': len(sent),
            'failed_count': len(failed),
            'sent': sent,
            'failed': failed,
        }

        http_status = (
            status.HTTP_200_OK
            if sent
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )

        return Response(response_payload, status=http_status)

# =============================================================
# OPTIONAL: Test endpoint (keep your existing one)
# =============================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def test_email_view(request):
    try:
        send_mail(
            subject="Test from Broker's City",
            message=(
                "Broker City Properties welcomes you. "
                "If you received this in your inbox (not spam), "
                "everything is working!"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=["mohammad-alahmad@brokerscity.ae"],
            fail_silently=False,
        )
        return Response({"status": "success", "message": "Email sent!"})
    except Exception as e:
        return Response(
            {"status": "error", "message": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

        

#==========Offersale

# =========================================================
# LIST  +  CREATE
# =========================================================

# =========================================================
# OFFERSALE — LIST + CREATE
# =========================================================
class OffersaleListCreateView(APIView):
    """
    GET  /api/offersales/   → list all offers (slim)
    POST /api/offersales/   → create offer (nested installments + fees)
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        queryset = (
            Offersale.objects
            .prefetch_related("installments", "fees")
            .all()
            .order_by("-id")
        )
        serializer = OffersaleListSerializer(
            queryset, many=True, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        write = OffersaleWriteSerializer(
            data=request.data, context={"request": request}
        )
        write.is_valid(raise_exception=True)
        offer = write.save()

        # Return the full detail payload on create
        detail = OffersaleDetailSerializer(
            offer, context={"request": request}
        )
        return Response(detail.data, status=status.HTTP_201_CREATED)


# =========================================================
# OFFERSALE — DETAIL (retrieve)
# =========================================================
class OffersaleDetailView(APIView):
    """
    GET /api/offersales/<pk>/   → retrieve one offer (full)
    """
    def get(self, request, pk):
        try:
            obj = (
                Offersale.objects
                .prefetch_related("installments", "fees")
                .get(pk=pk)
            )
        except Offersale.DoesNotExist:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )

        serializer = OffersaleDetailSerializer(
            obj, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)


# =========================================================
# OFFERSALE — UPDATE + DELETE
# =========================================================
class OffersaleUpdateDeleteView(APIView):
    """
    PUT    /api/offersales/<pk>/   → full update
    PATCH  /api/offersales/<pk>/   → partial update
    DELETE /api/offersales/<pk>/   → delete (cascades to children)
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        try:
            return (
                Offersale.objects
                .prefetch_related("installments", "fees")
                .get(pk=pk)
            )
        except Offersale.DoesNotExist:
            return None

    def put(self, request, pk):
        obj = self.get_object(pk)
        if not obj:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        write = OffersaleWriteSerializer(
            obj, data=request.data, context={"request": request}
        )
        write.is_valid(raise_exception=True)
        offer = write.save()
        detail = OffersaleDetailSerializer(
            offer, context={"request": request}
        )
        return Response(detail.data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        if not obj:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        write = OffersaleWriteSerializer(
            obj, data=request.data, partial=True,
            context={"request": request},
        )
        write.is_valid(raise_exception=True)
        offer = write.save()
        detail = OffersaleDetailSerializer(
            offer, context={"request": request}
        )
        return Response(detail.data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        obj = self.get_object(pk)
        if not obj:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        obj.delete()  # cascades to OfferInstallment + OfferFee
        return Response(status=status.HTTP_204_NO_CONTENT)


######################################
# Payment Plan
######################################

# =========================================================
# PAYMENT PLAN — LIST + CREATE
# =========================================================
class PaymentPlanListCreateView(APIView):
    """
    GET  /api/payment-plans/   → list all payment plans
    POST /api/payment-plans/   → create a new payment plan
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        queryset = (
            PaymentPlan.objects
            .select_related("offer")
            .prefetch_related("offer__installments")
            .all()
            .order_by("-id")
        )
        serializer = PaymentPlanSerializer(
            queryset, many=True, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = PaymentPlanSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# =========================================================
# PAYMENT PLAN — DETAIL (retrieve)
# =========================================================
class PaymentPlanDetailView(APIView):
    """
    GET /api/payment-plans/<pk>/   → retrieve one payment plan
    """
    def get(self, request, pk):
        try:
            obj = (
                PaymentPlan.objects
                .select_related("offer")
                .prefetch_related("offer__installments")
                .get(pk=pk)
            )
        except PaymentPlan.DoesNotExist:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = PaymentPlanSerializer(
            obj, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)


# =========================================================
# PAYMENT PLAN — UPDATE + DELETE
# =========================================================
class PaymentPlanUpdateDeleteView(APIView):
    """
    PUT    /api/payment-plans/<pk>/   → full update
    PATCH  /api/payment-plans/<pk>/   → partial update
    DELETE /api/payment-plans/<pk>/   → delete
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        try:
            return PaymentPlan.objects.select_related("offer").get(pk=pk)
        except PaymentPlan.DoesNotExist:
            return None

    def put(self, request, pk):
        obj = self.get_object(pk)
        if not obj:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = PaymentPlanSerializer(
            obj, data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        obj = self.get_object(pk)
        if not obj:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = PaymentPlanSerializer(
            obj, data=request.data, partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        obj = self.get_object(pk)
        if not obj:
            return Response(
                {"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND
            )
        obj.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

################################
# Monitoring
################################
# =========================================================
# PROPERTIES — LIST + CREATE
# GET  /api/properties/
# POST /api/properties/create/
# =========================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def properties_list_view(request):
    """
    List all properties.
    """
    qs = Property.objects.all().order_by("-id")
    serializer = PropertySerializer(qs, many=True)
    return Response(
        {
            "count": qs.count(),
            "properties": serializer.data,
        },
        status=drf_status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def property_create_view(request):
    """
    Create a new property.
    """
    serializer = PropertySerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {"message": "فشل الإضافة.", "errors": serializer.errors},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    property_obj = serializer.save()

    return Response(
        {
            "message": "تم إضافة العقار بنجاح.",
            "property": PropertySerializer(property_obj).data,
        },
        status=drf_status.HTTP_201_CREATED,
    )

# ========================================================
class PropertyColdCallsListCreateView(APIView):
    """
    GET: List all cold calls
    POST: Create a new cold call record
    """
    # ✅ Requires the user to be logged in (Remove this line if you want it public)
    permission_classes = [IsAuthenticated] 

    def get(self, request):
        # Fetch all records ordered by newest first
        queryset = PropertyColdCalls.objects.all().order_by('-created_at')

        # Optional: Filter by agent if provided in URL (e.g., ?agent=Ahmed)
        agent_name = request.query_params.get('agent')
        if agent_name:
            queryset = queryset.filter(agent__icontains=agent_name)

        # Pagination (10 records per page)
        paginator = PageNumberPagination()
        paginator.page_size = 10
        paginated_queryset = paginator.paginate_queryset(queryset, request)
        
        serializer = PropertyColdCallsSerializer(paginated_queryset, many=True)
        
        # Return paginated response
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        # Pass the incoming data to the serializer
        serializer = PropertyColdCallsSerializer(data=request.data)
        
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Cold call record created successfully!", "data": serializer.data},
                status=status.HTTP_201_CREATED
            )
        
        # Return validation errors (e.g., if coldcalls is negative)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)





class PropertyColdCallDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        """
        Delete a specific PropertyColdCall record by ID.
        """
        try:
            # Find the record by Primary Key (pk)
            record = PropertyColdCalls.objects.get(pk=pk)
            
            # Optional: Check if the user has permission to delete this record
            # For example, only the agent who created it or an admin can delete it
            user_profile = getattr(request.user, 'profile', None)
            user_role = getattr(user_profile, 'role', 'user') if user_profile else 'user'
            
            # if user_role not in ['admin', 'manager'] and record.agent != user_profile:
            #     return Response(
            #         {"error": "You do not have permission to delete this record."}, 
            #         status=status.HTTP_403_FORBIDDEN
            #     )

            # Delete the record
            record.delete()
            
            return Response(
                {"message": "Record deleted successfully."}, 
                status=status.HTTP_204_NO_CONTENT
            )

        except PropertyColdCalls.DoesNotExist:
            return Response(
                {"error": "Record not found."}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {"error": f"Failed to delete record: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

# If you prefer function-based views, you can use this instead:)            
# @api_view(['DELETE'])
# @permission_classes([IsAuthenticated])
# def delete_cold_call(request, pk):
#     try:
#         record = PropertyColdCalls.objects.get(pk=pk)
#         record.delete()
#         return Response({"message": "Deleted successfully"}, status=status.HTTP_204_NO_CONTENT)
#     except PropertyColdCalls.DoesNotExist:
#         return Response({"error": "Record not found"}, status=status.HTTP_404_NOT_FOUND)
        
# ========================================================
# Property Wanted Locations and Area
# ========================================================
# class PropertyWantedAreaListCreateView(APIView):
#     """
#     GET: List all wanted areas
#     POST: Create a new wanted area record
#     """
#     # ✅ Requires the user to be logged in
#     permission_classes = [IsAuthenticated] 

#     def get(self, request):
#         # Fetch all records ordered by newest first
#         queryset = PropertyWantedArea.objects.all().order_by('-created_at')

#         # Optional: Filter by location if provided in URL (e.g., ?location=Marina)
#         location = request.query_params.get('location')
#         if location:
#             queryset = queryset.filter(location__icontains=location)

#         # Pagination (10 records per page)
#         paginator = PageNumberPagination()
#         paginator.page_size = 10
#         paginated_queryset = paginator.paginate_queryset(queryset, request)
        
#         serializer = PropertyWantedAreaSerializer(paginated_queryset, many=True)
        
#         # Return paginated response
#         return paginator.get_paginated_response(serializer.data)

#     def post(self, request):
#         serializer = PropertyWantedAreaSerializer(data=request.data)
        
#         if serializer.is_valid():
#             serializer.save()
#             return Response(
#                 {"message": "Wanted area record created successfully!", "data": serializer.data},
#                 status=status.HTTP_201_CREATED
#             )
        
#         # Return validation errors (e.g., if both sale and rent are false)
#         return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class PropertyWantedAreaListCreateView(APIView):
    """
    GET: List all wanted areas
    POST: Create a new wanted area record
    """
    permission_classes = [IsAuthenticated] 

    def get(self, request):
        # Fetch all records ordered by newest first
        queryset = PropertyWantedArea.objects.all().order_by('-created_at')

        # Optional: Filter by location if provided in URL
        location = request.query_params.get('location')
        if location:
            queryset = queryset.filter(location__icontains=location)

        # ✅ REMOVED: Pagination logic. 
        # We now pass the full queryset directly to the serializer.
        serializer = PropertyWantedAreaSerializer(queryset, many=True)
        
        # Return the standard list (Array) directly
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = PropertyWantedAreaSerializer(data=request.data)
        
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Wanted area record created successfully!", "data": serializer.data},
                status=status.HTTP_201_CREATED
            )
        
        # Return validation errors (e.g., if both sale and rent are false)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        

class PropertyWantedAreaDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        # Find the record by ID, or return 404 if it doesn't exist
        wanted_area = get_object_or_404(PropertyWantedArea, pk=pk)
        
        # Delete the record
        wanted_area.delete()
        
        return Response(
            {"message": "تم حذف المنطقة المطلوبة بنجاح"}, 
            status=status.HTTP_204_NO_CONTENT
        )


# PROPERTY — DELETE
# DELETE /api/properties/<id>/delete/
# =========================================================
@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def property_delete_view(request, pk):
    """
    Delete a property by ID.
    """
    try:
        property_obj = Property.objects.get(pk=pk)
    except Property.DoesNotExist:
        return Response(
            {"message": "العقار غير موجود."},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    property_obj.delete()

    return Response(
        {"message": "تم حذف العقار بنجاح."},
        status=drf_status.HTTP_200_OK,
    )

# ---------- Pagination ----------
# ============================================================
#  MONITOR — Pagination, Filters, CRUD endpoints
# ============================================================
class MonitorPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 200


# ---------- Helpers ----------
def _parse_date(value, field_name):
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        raise ValueError(f"Invalid {field_name} format. Use YYYY-MM-DD.")


def _clean_payload(data):
    """
    Convert empty strings to None for all fields, and drop keys whose
    value is None for optional fields (so the serializer uses its default).
    Keeps the request tolerant of partial payloads from the frontend.
    """
    if not isinstance(data, dict):
        return data

    cleaned = {}
    for k, v in data.items():
        if isinstance(v, str) and v.strip() == "":
            cleaned[k] = None
        else:
            cleaned[k] = v
    return cleaned


def _apply_monitor_filters(queryset, request):
    search = request.query_params.get('search')
    if search:
        q = Q(agent__icontains=search) | Q(draws_cause__icontains=search) | Q(estimate__icontains=search)  
        if search.isdigit():
            num = int(search)
            q |= (
                Q(lead_no=num)
                | Q(lead_reassigned_no=num)
                | Q(agent_lead_no=num)
                | Q(viewing_lead_no=num)    # ✅ Added
                | Q(success_lead_no=num)    # ✅ Added
                | Q(draws_no=num)
            )
        queryset = queryset.filter(q)

    day = request.query_params.get('day') or request.query_params.get('date')
    if day:
        queryset = queryset.filter(date=_parse_date(day, "day"))

    month = request.query_params.get('month')
    if month:
        queryset = queryset.filter(month__iexact=month)

    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    if from_date and to_date:
        start = _parse_date(from_date, "from_date")
        end = _parse_date(to_date, "to_date")
        if start > end:
            raise ValueError("from_date cannot be after to_date.")
        queryset = queryset.filter(date__range=(start, end))
    elif from_date:
        queryset = queryset.filter(
            date__gte=_parse_date(from_date, "from_date")
        )
    elif to_date:
        queryset = queryset.filter(
            date__lte=_parse_date(to_date, "to_date")
        )

    return queryset

# -------- CREATE ----------
@api_view(['POST'])
def monitor_create(request):
    # Normalize empty strings to None first
    payload = _clean_payload(request.data)

    serializer = MonitorCreateSerializer(data=payload)
    if serializer.is_valid():
        serializer.save()
        return Response(
            {
                "message": "Monitor created successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

    # Print the exact errors to your server console for debugging
    print("Monitor create validation errors:", serializer.errors)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# ---------- DELETE ----------
@api_view(['DELETE'])
def monitor_delete(request, pk):
    try:
        obj = Monitor.objects.get(pk=pk)
    except Monitor.DoesNotExist:
        return Response(
            {"error": "Monitor not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    obj.delete()
    return Response(
        {"message": "Monitor deleted successfully."},
        status=status.HTTP_200_OK,
    )


# ---------- LIST ----------
@api_view(['GET'])
def monitor_list(request):
    queryset = Monitor.objects.all().order_by('-created_at')
    try:
        queryset = _apply_monitor_filters(queryset, request)
    except ValueError as e:
        return Response(
            {"error": str(e)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    paginator = MonitorPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = MonitorSerializer(page, many=True)
    return paginator.get_paginated_response(serializer.data)


# ---------- DETAIL ----------
@api_view(['GET'])
def monitor_detail(request, pk):
    try:
        obj = Monitor.objects.get(pk=pk)
    except Monitor.DoesNotExist:
        return Response(
            {"error": "Monitor not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    serializer = MonitorSerializer(obj)
    return Response(serializer.data, status=status.HTTP_200_OK)


#####################################
# Visits Monitoring

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def visit_list(request):
    visits = Visit.objects.all()
    serializer = VisitSerializer(visits, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def visit_create(request):
    serializer = VisitSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# @api_view(["PUT", "PATCH"])
# @permission_classes([IsAuthenticated])
# def visit_update(request, pk):
#     try:
#         visit = Visit.objects.get(pk=pk)
#     except Visit.DoesNotExist:
#         return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

#     serializer = VisitSerializer(
#         visit,
#         data=request.data,
#         partial=(request.method == "PATCH"),
#     )
#     if serializer.is_valid():
#         serializer.save()
#         return Response(serializer.data, status=status.HTTP_200_OK)
#     return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def visit_update_view(request, pk):
    try:
        visit = Visit.objects.get(pk=pk)
    except Visit.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

    serializer = VisitSerializer(
        visit,
        data=request.data,
        partial=(request.method == "PATCH"),
    )
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def visit_delete(request, pk):
    try:
        visit = Visit.objects.get(pk=pk)
    except Visit.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

    visit.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)



######################################
# CRM LISTING
######################################
# ==========================================

# Listing Area 


# HELPER FUNCTIONS
# ==========================================
def _clean_payload(data):
    """Normalize empty strings to None to prevent unique constraint collisions."""
    cleaned = data.copy()
    for key, value in cleaned.items():
        if value == "":
            cleaned[key] = None
    return cleaned

def _apply_owner_filters(queryset, request):
    """Apply search filtering."""
    search = request.query_params.get('search')
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search) | 
            Q(company__icontains=search) | 
            Q(phone__icontains=search) |
            Q(email__icontains=search)
        )
    return queryset

# ==========================================
# LIST VIEW
# ==========================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def landlord_list(request):
    # ✅ Annotate the queryset to count units efficiently in one DB query
    queryset = CrmOwner.objects.annotate(unit_count=Count('listings')).order_by('-created_at')
    
    # Role-based filtering
    user_profile = getattr(request.user, 'profile', None)
    user_role = getattr(user_profile, 'role', 'user') if user_profile else 'user'
    user_role = str(user_role).lower()

    if user_role not in ['admin', 'manager']:
        # Regular users only see what they created
        queryset = queryset.filter(created_by=user_profile)
        
    # Apply search filters
    queryset = _apply_owner_filters(queryset, request)
    
    serializer = CrmOwnerSerializer(queryset, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


# ==========================================
# DETAIL VIEW
# ==========================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def landlord_detail(request, pk):
    try:
        # ✅ Annotate for the detail view so 'units_count' is accurate
        obj = CrmOwner.objects.annotate(unit_count=Count('listings')).get(pk=pk)
    except CrmOwner.DoesNotExist:
        return Response(
            {"error": "Owner not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
        
    serializer = CrmOwnerSerializer(obj, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


# ==========================================
# CREATE VIEW
# ==========================================
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def landlord_create(request):
    payload = _clean_payload(request.data)
    
    serializer = CrmOwnerSerializer(data=payload, context={'request': request})
    if serializer.is_valid():
        # ✅ Auto-assign created_by
        profile = getattr(request.user, 'profile', None)
        serializer.save(created_by=profile)
        
        return Response(
            {
                "message": "Owner created successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

    print("Owner create validation errors:", serializer.errors)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# UPDATE VIEW
# ==========================================
@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def landlord_update(request, pk):
    try:
        obj = CrmOwner.objects.get(pk=pk)
    except CrmOwner.DoesNotExist:
        return Response(
            {"error": "Owner not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    # Normalize empty strings to None
    payload = _clean_payload(request.data)
    partial = request.method == 'PATCH'
    
    serializer = CrmOwnerSerializer(obj, data=payload, partial=partial, context={'request': request})
    if serializer.is_valid():
        # ✅ Auto-assign updated_by
        profile = getattr(request.user, 'profile', None)
        serializer.save(updated_by=profile)
        
        return Response(
            {
                "message": "Owner updated successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    print("Owner update validation errors:", serializer.errors)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# DELETE VIEW
# ==========================================
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def landlord_delete(request, pk):
    try:
        obj = CrmOwner.objects.get(pk=pk)
    except CrmOwner.DoesNotExist:
        return Response(
            {"error": "Owner not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    obj.delete()
    return Response(
        {"message": "Owner deleted successfully."},
        status=status.HTTP_200_OK,
    )


# ==========================================
# Archive Owner Views
# ==========================================

# Reusing or creating a filter helper for search

# Reusing or creating a filter helper for search
# from django.db.models.functions import Cast
# from django.db.models import CharField




def _apply_archive_owner_filters(queryset, request):
    search = request.query_params.get('search')
    area = request.query_params.get('area')
    community = request.query_params.get('community')
    sub_community = request.query_params.get('sub_community')
    responsibility_id = request.query_params.get('responsibility')
    last_comm_date = request.query_params.get('last_communication_date')
    start_date = request.query_params.get('start_date')

    # 1. General Text Search
    if search:
        queryset = queryset.annotate(
            date_str=Cast('last_communication_date', output_field=CharField())
        ).filter(
            Q(name__icontains=search) | 
            Q(company__icontains=search) | 
            Q(phone__icontains=search) |
            Q(unit_no__icontains=search) |
            Q(refrence_no__icontains=search) |
            Q(area__icontains=search) |
            Q(community__icontains=search) |
            Q(sub_community__icontains=search) |
            Q(date_str__icontains=search)
        )
    
    # 2. Specific Area Filters
    if area:
        queryset = queryset.filter(area__icontains=area)
    if community:
        queryset = queryset.filter(community__icontains=community)
    if sub_community:
        queryset = queryset.filter(sub_community__icontains=sub_community)

    # 3. Responsibility Filter
    if responsibility_id:
        if responsibility_id == 'unassigned':
            # ✅ Handle the "Unassigned" case
            queryset = queryset.filter(responsibility__isnull=True)
        else:
            try:
                queryset = queryset.filter(responsibility_id=int(responsibility_id))
            except ValueError:
                pass 
    
    # 4. Exact Date Filter
    if last_comm_date:
        queryset = queryset.filter(last_communication_date=last_comm_date)
        
    # 5. Date Range Filter
    if start_date:
        queryset = queryset.filter(last_communication_date__gte=start_date)
    
    # 6. Property Category & Offer Filters
    prop_cat = request.query_params.get('property_category')
    if prop_cat:
        queryset = queryset.filter(property_category__icontains=prop_cat)
        
    prop_offer = request.query_params.get('property_offer')
    if prop_offer:
        queryset = queryset.filter(property_offer__icontains=prop_offer)

    return queryset



class ArchiveOwnerPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 500


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def archive_owner_list(request):
    queryset = ArchiveOwner.objects.select_related('responsibility__user').order_by('-created_at')

    user_profile = getattr(request.user, 'profile', None)
    user_role = str(getattr(user_profile, 'role', 'user') if user_profile else 'user').lower()
    if user_role not in ['admin', 'manager']:
        queryset = queryset.filter(responsibility=user_profile)

    queryset = _apply_archive_owner_filters(queryset, request)

    paginator = ArchiveOwnerPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = ArchiveOwnerSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


BATCH_SIZE = 500
MAX_ERRORS_RETURNED = 100

PLACEHOLDER_NAMES = {"0", "-", "n/a", "na", "none", "null"}

def _clean(value):
    """NaN / empty -> None, everything else -> stripped string."""
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    return text or None

def _to_date(value):
    """Return a date or None."""
    value = _clean(value)
    if value is None:
        return None
    parsed = pd.to_datetime(value, errors="coerce")
    return None if pd.isna(parsed) else parsed.date()

def _to_decimal(value):
    """Convert to decimal or None."""
    value = _clean(value)
    if value is None:
        return None
    try:
        clean_value = str(value).replace(",", "").replace("AED", "").strip()
        return float(clean_value)
    except ValueError:
        return None

def _to_truncated_string(value, max_length=500):
    """✅ FIX: Safely truncate strings, handling None values."""
    val = _clean(value)
    if val is None:
        return None
    return val[:max_length]

def _validation_message(exc):
    """First human-readable message of a DRF ValidationError."""
    detail = exc.detail
    first = next(iter(detail.values()), "Invalid data") if isinstance(detail, dict) else detail
    if isinstance(first, (list, tuple)):
        first = first[0] if first else "Invalid data"
    return str(first)

def _db_message(exc):
    """Readable, short version of a database exception."""
    lines = [line.strip() for line in str(exc).splitlines() if line.strip()]
    return " ".join(lines[:2])[:300] or exc.__class__.__name__








# Helper
def _group_by_name_or_phone(objects):
    """
    Return indexes ordered so that rows sharing the same phone OR the same name
    sit next to each other. Chained matches are grouped together
    (A-B share phone, B-C share name => A, B, C together).
    Groups keep first-appearance order; rows inside a group keep file order.
    """
    n = len(objects)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[max(ra, rb)] = min(ra, rb)  # keep the earliest row as root

    first_seen = {}
    for i, obj in enumerate(objects):
        keys = []
        if obj.phone:
            keys.append(("phone", obj.phone))
        if obj.name:
            keys.append(("name", obj.name.strip().lower()))
        for key in keys:
            if key in first_seen:
                union(i, first_seen[key])
            else:
                first_seen[key] = i

    groups = {}
    for i in range(n):
        groups.setdefault(find(i), []).append(i)

    return [idxs for _, idxs in sorted(groups.items())]


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def archive_owner_bulk_create(request):
    # 1. Validate file
    file_obj = request.FILES.get("file")
    if not file_obj:
        return Response(
            {"error": "No file uploaded. Please upload an Excel or CSV file."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        # 2. Read file dynamically
        filename = file_obj.name.lower()
        if filename.endswith(".csv"):
            # For CSV, find the header row first
            raw_df = pd.read_csv(file_obj, dtype=str, header=None)
        elif filename.endswith((".xls", ".xlsx")):
            raw_df = pd.read_excel(file_obj, dtype=str, header=None)
        else:
            return Response(
                {"error": "Unsupported file format. Please upload .xlsx, .xls, or .csv"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ✅ DYNAMIC HEADER DETECTION
        # Scan the first 20 rows to find the row that actually contains "phone" or "name"
        header_row_index = 0
        for i in range(min(20, len(raw_df))):
            row_values = [str(val).strip().lower() for val in raw_df.iloc[i].values if pd.notna(val)]
            if "phone" in row_values or "name" in row_values:
                header_row_index = i
                break

        # Re-read the file using the detected header row
        if filename.endswith(".csv"):
            file_obj.seek(0)
            df = pd.read_csv(file_obj, dtype=str, header=header_row_index)
        else:
            file_obj.seek(0)
            df = pd.read_excel(file_obj, dtype=str, header=header_row_index)

        # Clean headers (lowercase, replace spaces with underscores)
        df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
        records = df.to_dict("records")

        user_profile = getattr(request.user, "profile", None)
        rules = ArchiveOwnerSerializer()

        # ✅ FETCH EXISTING UNIQUE VALUES FROM DATABASE
        existing_unit_nos = set(
            ArchiveOwner.objects.exclude(unit_no__isnull=True).values_list('unit_no', flat=True)
        )
        existing_ref_nos = set(
            ArchiveOwner.objects.exclude(refrence_no__isnull=True).values_list('refrence_no', flat=True)
        )
        
        seen_unit_nos = set()
        seen_ref_nos = set()

        success_count = 0
        error_count = 0
        skipped_count = 0
        errors = []

        # 3. Validate + build model objects in memory
        objects, row_numbers, row_labels = [], [], []
        
        for index, row in enumerate(records):
            # Calculate the actual Excel row number for error reporting
            row_num = index + header_row_index + 2

            name = _clean(row.get("name"))
            if name and name.lower() in PLACEHOLDER_NAMES:
                name = None
            company = _clean(row.get("company"))

            phone = _clean(row.get("phone"))
            if phone:
                phone = phone.replace(" ", "").split("/")[0]

            if not phone and not name and not company:
                skipped_count += 1
                continue

            owner_type_raw = _clean(row.get("owner_type"))
            owner_type = "company" if owner_type_raw and "comp" in owner_type_raw.lower() else "individual"
            label = name or company or phone

            # ✅ HANDLE DUPLICATES GRACEFULLY (Skip instead of error)
            unit_no = _clean(row.get("unit_no"))
            refrence_no = _clean(row.get("refrence_no"))

            # Check Unit No
            if unit_no:
                if unit_no in existing_unit_nos or unit_no in seen_unit_nos:
                    skipped_count += 1
                    errors.append({"row": row_num, "owner": label, "error": f"Skipped: Unit Number '{unit_no}' already exists."})
                    continue 
                seen_unit_nos.add(unit_no)

            # Check Reference No
            if refrence_no:
                if refrence_no in existing_ref_nos or refrence_no in seen_ref_nos:
                    skipped_count += 1
                    errors.append({"row": row_num, "owner": label, "error": f"Skipped: Reference Number '{refrence_no}' already exists."})
                    continue 
                seen_ref_nos.add(refrence_no)

            # Validate using the Serializer rules
            try:
                rules.validate({"owner_type": owner_type, "company": company, "phone": phone})
            except serializers.ValidationError as exc:
                error_count += 1
                errors.append({"row": row_num, "owner": label, "error": _validation_message(exc)})
                continue

            # ✅ Build model object safely
            objects.append(
                ArchiveOwner(
                    owner_type=owner_type,
                    name=name,
                    company=company,
                    phone=phone,
                    
                    property_category=_clean(row.get("property_category")),
                    property_offer=_clean(row.get("property_offer")),
                    sale_price=_to_decimal(row.get("sale_price")),
                    rent_price=_to_decimal(row.get("rent_price")),
                    
                    unit_no=unit_no,
                    refrence_no=refrence_no,
                    
                    area=_clean(row.get("area")),
                    community=_clean(row.get("community")),
                    sub_community=_clean(row.get("sub_community")),
                    
                    # Location fields
                    municipality=_clean(row.get("municipality")),
                    municipality_no=_clean(row.get("municipality_no")),
                    zone=_clean(row.get("zone")),
                    plot_no=_clean(row.get("plot_no")),
                    land_no=_clean(row.get("land_no")),
                    road_name=_clean(row.get("road_name")),
                    plot_address=_clean(row.get("plot_address")),
                    
                    description=_clean(row.get("description")),
                    property_location=_to_truncated_string(row.get("property_location"), max_length=500),
                    remarks=_clean(row.get("remarks")),
                    last_communication_date=_to_date(row.get("last_communication_date")),

                    created_by=user_profile,
                    updated_by=user_profile.id,
                )
            )
            row_numbers.append(row_num)
            row_labels.append(label)

        
        # 3-3b. Arrange rows with common/mutual name or phone under each other
        ordered_groups = _group_by_name_or_phone(objects)
        order = [i for grp in ordered_groups for i in grp]

        related_groups = []
        for grp in ordered_groups:
            if len(grp) > 1:
                related_groups.append([
                    {
                        "row": row_numbers[i],
                        "name": objects[i].name,
                        "company": objects[i].company,
                        "phone": objects[i].phone,
                    }
                    for i in grp
                ])

        objects = [objects[i] for i in order]
        row_numbers = [row_numbers[i] for i in order]
        row_labels = [row_labels[i] for i in order]
        ##################################

        # 4. Insert in batches
        for start in range(0, len(objects), BATCH_SIZE):
            chunk = objects[start:start + BATCH_SIZE]
            chunk_rows = row_numbers[start:start + BATCH_SIZE]
            chunk_labels = row_labels[start:start + BATCH_SIZE]
            try:
                with transaction.atomic():
                    ArchiveOwner.objects.bulk_create(chunk, batch_size=BATCH_SIZE)
                success_count += len(chunk)
            except Exception as batch_exc:
                logger.warning(
                    "Bulk insert of rows %s-%s failed (%s: %s) - retrying row by row",
                    chunk_rows[0], chunk_rows[-1], batch_exc.__class__.__name__, _db_message(batch_exc),
                )
                same_error_in_a_row = 0
                last_key = None
                last_message = None
                for obj, row_num, label in zip(chunk, chunk_rows, chunk_labels):
                    if same_error_in_a_row >= 25:
                        error_count += 1
                        errors.append({"row": row_num, "owner": label, "error": last_message})
                        continue
                    try:
                        with transaction.atomic():
                            obj.save()
                        success_count += 1
                        same_error_in_a_row = 0
                        last_key = None
                    except Exception as e:
                        message = _db_message(e)
                        key = message.split(" DETAIL")[0]
                        same_error_in_a_row = same_error_in_a_row + 1 if key == last_key else 1
                        last_key, last_message = key, message
                        error_count += 1
                        errors.append({"row": row_num, "owner": label, "error": message})

        # 5. Summary
        errors.sort(key=lambda item: item["row"])
        error_summary = [
            {"error": message, "count": count}
            for message, count in Counter(item["error"] for item in errors).most_common(5)
        ]
        
        message = (
            f"Import completed. Imported: {success_count}, Failed: {error_count}, "
            f"Skipped (empty/duplicate): {skipped_count}"
        )

        return Response(
            {
                "message": message,
                "total_rows": len(records),
                "success_count": success_count,
                "error_count": error_count,
                "skipped_count": skipped_count,
                "error_summary": error_summary,
                "errors": errors[:MAX_ERRORS_RETURNED],
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        logger.exception("Failed to process file")
        return Response(
            {"error": f"Failed to process file: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # "errors": errors[:MAX_ERRORS_RETURNED],
    # "related_groups": related_groups[:100],   # NEW
        

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def archive_owner_bulk_delete(request):
    # 1. Check User Role
    user_profile = getattr(request.user, 'profile', None)
    user_role = getattr(user_profile, 'role', 'user') if user_profile else 'user'
    user_role = str(user_role).lower()

    # 2. Get the IDs from the request payload
    ids_to_delete = request.data.get('ids', [])

    if not ids_to_delete:
        return Response(
            {"error": "No record IDs provided for deletion."}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # 3. Filter ONLY the selected IDs
        queryset = ArchiveOwner.objects.filter(id__in=ids_to_delete)

        # 4. Optional: If you want non-admins to only delete their own records
        if user_role not in ['admin', 'manager']:
            queryset = queryset.filter(responsibility=user_profile)

        # 5. Count how many records will be deleted
        count = queryset.count()

        if count == 0:
            return Response(
                {"message": "No matching records found to delete."}, 
                status=status.HTTP_404_NOT_FOUND
            )

        # 6. Perform the delete
        queryset.delete()

        return Response(
            {
                "message": f"Successfully deleted {count} archived owners.",
                "deleted_count": count
            }, 
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {"error": f"Failed to delete records: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

        
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def archive_owner_bulk_assign(request):
    # ... same as before ...
    user_profile = getattr(request.user, 'profile', None)
    if not user_profile:
        return Response({"error": "User profile not found."}, status=status.HTTP_403_FORBIDDEN)

    ids_to_update = request.data.get('ids', [])
    responsibility_id = request.data.get('responsibility_id')

    if not ids_to_update or not isinstance(ids_to_update, list):
        return Response({"error": "Please provide a list of 'ids' to update."}, status=status.HTTP_400_BAD_REQUEST)

    if not responsibility_id:
        return Response({"error": "Please provide a 'responsibility_id'."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        target_profile = Profile.objects.get(id=responsibility_id)
    except Profile.DoesNotExist:
        return Response({"error": "The selected Profile (responsibility) does not exist."}, status=status.HTTP_404_NOT_FOUND)

    try:
        queryset = ArchiveOwner.objects.filter(id__in=ids_to_update)
        count = queryset.count()
        
        if count == 0:
            return Response({"error": "No matching records found to update."}, status=status.HTTP_404_NOT_FOUND)

        queryset.update(responsibility=target_profile, updated_by=user_profile.id)
        return Response({"message": f"Successfully reassigned {count} records.", "updated_count": count}, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({"error": f"Failed to update records: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

#================================
# Archive Properties views 
#================================
# =========================================================
# SEARCH / FILTER HELPER
# =========================================================
def _apply_archive_property_filters(queryset, request):
    search = request.query_params.get('search')
    municipality = request.query_params.get('municipality')
    zone = request.query_params.get('zone')
    sector = request.query_params.get('sector')
    responsibility_id = request.query_params.get('responsibility')
    
    # 1. General Text Search
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search) | 
            Q(phone__icontains=search) |
            Q(property_type__icontains=search) |
            Q(property_category__icontains=search) |
            Q(property_offer__icontains=search) |
            Q(municipality__icontains=search) |
            Q(zone__icontains=search) |
            Q(sector__icontains=search) |
            Q(road_name__icontains=search) |
            Q(land_no__icontains=search) |
            Q(plot_no__icontains=search) |
            Q(plot_address__icontains=search)
        )
    
    # 2. Location Filters
    if municipality:
        queryset = queryset.filter(municipality__icontains=municipality)
    if zone:
        queryset = queryset.filter(zone__icontains=zone)
    if sector:
        queryset = queryset.filter(sector__icontains=sector)

    # 3. Responsibility Filter
    if responsibility_id:
        if responsibility_id == 'unassigned':
            queryset = queryset.filter(responsibility__isnull=True)
        else:
            try:
                queryset = queryset.filter(responsibility_id=int(responsibility_id))
            except ValueError:
                pass 
    
    # 4. Property Category & Offer Filters
    prop_cat = request.query_params.get('property_category')
    if prop_cat:
        queryset = queryset.filter(property_category__icontains=prop_cat)
        
    prop_offer = request.query_params.get('property_offer')
    if prop_offer:
        queryset = queryset.filter(property_offer__icontains=prop_offer)

    return queryset


# =========================================================
# LIST VIEW
# =========================================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def archive_property_list(request):
    # 1. Start with all objects
    queryset = ArchiveProperty.objects.select_related('responsibility__user').all().order_by('-created_at')
    
    # 2. Check User Role
    user_profile = getattr(request.user, 'profile', None)
    user_role = getattr(user_profile, 'role', 'user') if user_profile else 'user'
    user_role = str(user_role).lower()

    # 3. Apply Role-based filtering
    if user_role not in ['admin', 'manager']:
        queryset = queryset.filter(responsibility=user_profile)
        
    # 4. Apply search filters
    queryset = _apply_archive_property_filters(queryset, request)
    
    # 5. Return response
    serializer = ArchivePropertySerializer(queryset, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


# =========================================================
# BULK INSERT | PANDAS | DELETE | UPDATE
# =========================================================
BATCH_SIZE = 500
MAX_ERRORS_RETURNED = 100

def _clean(value):
    """NaN / empty -> None, everything else -> stripped string."""
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    return text or None

def _to_decimal(value):
    """Convert to decimal or None."""
    value = _clean(value)
    if value is None:
        return None
    try:
        clean_value = str(value).replace(",", "").replace("AED", "").strip()
        return float(clean_value)
    except ValueError:
        return None

def _to_truncated_string(value, max_length=500):
    """Safely truncate strings, handling None values."""
    val = _clean(value)
    if val is None:
        return None
    return val[:max_length]

def _validation_message(exc):
    """First human-readable message of a DRF ValidationError."""
    detail = exc.detail
    first = next(iter(detail.values()), "Invalid data") if isinstance(detail, dict) else detail
    if isinstance(first, (list, tuple)):
        first = first[0] if first else "Invalid data"
    return str(first)

def _db_message(exc):
    """Readable, short version of a database exception."""
    lines = [line.strip() for line in str(exc).splitlines() if line.strip()]
    return " ".join(lines[:2])[:300] or exc.__class__.__name__


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def archive_property_bulk_create(request):
    # 1. Validate file
    file_obj = request.FILES.get("file")
    if not file_obj:
        return Response(
            {"error": "No file uploaded. Please upload an Excel or CSV file."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        # 2. Read file. dtype=str keeps phone numbers as text
        filename = file_obj.name.lower()
        if filename.endswith(".csv"):
            df = pd.read_csv(file_obj, dtype=str)
        elif filename.endswith((".xls", ".xlsx")):
            df = pd.read_excel(file_obj, dtype=str)
        else:
            return Response(
                {"error": "Unsupported file format. Please upload .xlsx, .xls, or .csv"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
        records = df.to_dict("records")

        user_profile = getattr(request.user, "profile", None)
        rules = ArchivePropertySerializer()

        success_count = 0
        error_count = 0
        skipped_count = 0
        errors = []

        # 3. Validate + build model objects in memory
        objects, row_numbers, row_labels = [], [], []
        for index, row in enumerate(records):
            row_num = index + 2

            name = _clean(row.get("name"))
            phone = _clean(row.get("phone"))
            if phone:
                phone = phone.replace(" ", "").split("/")[0]

            # Skip completely empty rows
            if not phone and not name:
                skipped_count += 1
                continue

            label = name or phone or "Unknown"

            # Validate using the Serializer rules
            try:
                rules.validate({
                    "property_offer": _clean(row.get("property_offer")),
                    "sale_price": _to_decimal(row.get("sale_price")),
                    "rent_price": _to_decimal(row.get("rent_price")),
                })
            except serializers.ValidationError as exc:
                error_count += 1
                errors.append({"row": row_num, "owner": label, "error": _validation_message(exc)})
                continue

            # ✅ Build model object safely
            objects.append(
                ArchiveProperty(
                    name=name,
                    phone=phone,
                    property_type=_clean(row.get("property_type")),
                    property_category=_clean(row.get("property_category")),
                    property_offer=_clean(row.get("property_offer")),
                    plot_size=_to_decimal(row.get("plot_size")),
                    sale_price=_to_decimal(row.get("sale_price")),
                    rent_price=_to_decimal(row.get("rent_price")),
                    
                    municipality=_clean(row.get("municipality")),
                    zone=_clean(row.get("zone")),
                    sector=_clean(row.get("sector")),
                    road_name=_clean(row.get("road_name")),
                    land_no=_clean(row.get("land_no")),
                    plot_no=_clean(row.get("plot_no")),
                    plot_address=_clean(row.get("plot_address")),
                    
                    description=_clean(row.get("description")),
                    remarks=_clean(row.get("remarks")),
                    
                    created_by=user_profile,
                    updated_by=user_profile.id,
                )
            )
            row_numbers.append(row_num)
            row_labels.append(label)

        # 4. Insert in batches
        for start in range(0, len(objects), BATCH_SIZE):
            chunk = objects[start:start + BATCH_SIZE]
            chunk_rows = row_numbers[start:start + BATCH_SIZE]
            chunk_labels = row_labels[start:start + BATCH_SIZE]
            try:
                with transaction.atomic():
                    ArchiveProperty.objects.bulk_create(chunk, batch_size=BATCH_SIZE)
                success_count += len(chunk)
            except Exception as batch_exc:
                logger.warning(
                    "Bulk insert of rows %s-%s failed (%s: %s) - retrying row by row",
                    chunk_rows[0], chunk_rows[-1], batch_exc.__class__.__name__, _db_message(batch_exc),
                )
                same_error_in_a_row = 0
                last_key = None
                last_message = None
                for obj, row_num, label in zip(chunk, chunk_rows, chunk_labels):
                    if same_error_in_a_row >= 25:
                        error_count += 1
                        errors.append({"row": row_num, "owner": label, "error": last_message})
                        continue
                    try:
                        with transaction.atomic():
                            obj.save()
                        success_count += 1
                        same_error_in_a_row = 0
                        last_key = None
                    except Exception as e:
                        message = _db_message(e)
                        key = message.split(" DETAIL")[0]
                        same_error_in_a_row = same_error_in_a_row + 1 if key == last_key else 1
                        last_key, last_message = key, message
                        error_count += 1
                        errors.append({"row": row_num, "owner": label, "error": message})

        # 5. Summary
        errors.sort(key=lambda item: item["row"])
        error_summary = [
            {"error": message, "count": count}
            for message, count in Counter(item["error"] for item in errors).most_common(5)
        ]
        
        message = (
            f"Import completed. Imported: {success_count}, Failed: {error_count}, "
            f"Skipped (empty): {skipped_count}"
        )

        return Response(
            {
                "message": message,
                "total_rows": len(records),
                "success_count": success_count,
                "error_count": error_count,
                "skipped_count": skipped_count,
                "error_summary": error_summary,
                "errors": errors[:MAX_ERRORS_RETURNED],
            },
            status=status.HTTP_200_OK,
        )

    except Exception as e:
        logger.exception("Failed to process file")
        return Response(
            {"error": f"Failed to process file: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# =========================================================
# BULK DELETE
# =========================================================
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def archive_property_bulk_delete(request):
    # 1. Check User Role
    user_profile = getattr(request.user, 'profile', None)
    user_role = getattr(user_profile, 'role', 'user') if user_profile else 'user'
    user_role = str(user_role).lower()

    # 2. Get the IDs from the request payload
    ids_to_delete = request.data.get('ids', [])

    if not ids_to_delete:
        return Response(
            {"error": "No record IDs provided for deletion."}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # 3. Filter ONLY the selected IDs
        queryset = ArchiveProperty.objects.filter(id__in=ids_to_delete)

        # 4. Optional: If you want non-admins to only delete their own records
        if user_role not in ['admin', 'manager']:
            queryset = queryset.filter(responsibility=user_profile)

        # 5. Count how many records will be deleted
        count = queryset.count()

        if count == 0:
            return Response(
                {"message": "No matching records found to delete."}, 
                status=status.HTTP_404_NOT_FOUND
            )

        # 6. Perform the delete
        queryset.delete()

        return Response(
            {
                "message": f"Successfully deleted {count} archived properties.",
                "deleted_count": count
            }, 
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {"error": f"Failed to delete records: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# =========================================================
# BULK ASSIGN RESPONSIBILITY
# =========================================================
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def archive_property_bulk_assign(request):
    # 1. Get User Profile (Used for 'updated_by' tracking)
    user_profile = getattr(request.user, 'profile', None)
    if not user_profile:
        return Response(
            {"error": "User profile not found."}, 
            status=status.HTTP_403_FORBIDDEN
        )

    # 2. Validate incoming data
    ids_to_update = request.data.get('ids', [])
    responsibility_id = request.data.get('responsibility_id')

    if not ids_to_update or not isinstance(ids_to_update, list):
        return Response(
            {"error": "Please provide a list of 'ids' to update."}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    if not responsibility_id:
        return Response(
            {"error": "Please provide a 'responsibility_id'."}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    # 3. Validate that the target Profile exists
    try:
        target_profile = Profile.objects.get(id=responsibility_id)
    except Profile.DoesNotExist:
        return Response(
            {"error": "The selected Profile (responsibility) does not exist."}, 
            status=status.HTTP_404_NOT_FOUND
        )

    try:
        # 4. Filter the queryset
        queryset = ArchiveProperty.objects.filter(id__in=ids_to_update)
        
        # Count how many are actually being updated
        count = queryset.count()
        
        if count == 0:
            return Response(
                {"error": "No matching records found to update."}, 
                status=status.HTTP_404_NOT_FOUND
            )

        # 5. Perform the update on all selected rows
        queryset.update(
            responsibility=target_profile,
            updated_by=user_profile.id
        )

        return Response(
            {
                "message": f"Successfully reassigned {count} properties.",
                "updated_count": count
            }, 
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {"error": f"Failed to update records: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )






# Permit Number
FILE_PARSERS = (MultiPartParser, FormParser, JSONParser)  # needed for title_deed upload

# ==========================================
# HELPERS
# ==========================================
def _get_profile_and_role(request):
    profile = getattr(request.user, 'profile', None)
    role = str(getattr(profile, 'role', 'user')).lower() if profile else 'user'
    return profile, role


def _permit_queryset(request):
    """Admin / manager see everything. Everyone else sees only what they created."""
    profile, role = _get_profile_and_role(request)
    qs = PermitNo.objects.select_related(
        'managed_by', 'managed_by__user', 'created_by', 'created_by__user'
    ).order_by('-created_at')
    if role not in ['admin', 'manager']:
        qs = qs.filter(created_by=profile)
    return qs


def _clean_permit_payload(data):
    """Multipart forms send "" for empty fields -> convert to None.
    Keeps real uploaded files untouched and drops an empty title_deed."""
    cleaned = {}
    for key in data.keys():
        value = data.get(key)
        if key == 'title_deed':
            if hasattr(value, 'read'):      # a real uploaded file
                cleaned[key] = value
            continue                        # "", "null" etc. -> ignore, keep the stored file
        if isinstance(value, str):
            value = value.strip()
            if value == '' or value.lower() == 'null':
                value = None
        cleaned[key] = value
    return cleaned


def _apply_permit_filters(queryset, request):
    params = request.query_params

    search = (params.get('search') or '').strip()
    if search:
        queryset = queryset.filter(
            Q(permit_no__icontains=search)
            | Q(refrence_no__icontains=search)
            | Q(title__icontains=search)
            | Q(permit_status__icontains=search)
            | Q(property_offer__icontains=search)  # ✅ ADDED: search by offer
        )

    managed_by = params.get('managed_by')
    if managed_by:
        queryset = queryset.filter(managed_by_id=managed_by)

    permit_status = params.get('permit_status')
    if permit_status:
        queryset = queryset.filter(permit_status=permit_status)
        
    # ✅ ADDED: Filter by property offer
    property_offer = params.get('property_offer')
    if property_offer:
        queryset = queryset.filter(property_offer=property_offer)

    # ✅ ADDED: Filter by min and max price
    min_price = params.get('min_price')
    if min_price:
        queryset = queryset.filter(price__gte=min_price)

    max_price = params.get('max_price')
    if max_price:
        queryset = queryset.filter(price__lte=max_price)



    return queryset


# ==========================================
# LIST VIEW
# ==========================================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def permit_list(request):
    queryset = _apply_permit_filters(_permit_queryset(request), request)
    serializer = PermitNoSerializer(queryset, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)


# ==========================================
# CREATE VIEW
# ==========================================
@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes(FILE_PARSERS)
def permit_create(request):
    payload = _clean_permit_payload(request.data)

    serializer = PermitNoSerializer(data=payload, context={'request': request})
    if serializer.is_valid():
        # ✅ Auto-assign created_by
        profile = getattr(request.user, 'profile', None)
        serializer.save(created_by=profile)

        return Response(
            {
                "message": "Permit record created successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

    print("Permit create validation errors:", serializer.errors)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# UPDATE VIEW
# ==========================================
@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
@parser_classes(FILE_PARSERS)
def permit_update(request, pk):
    try:
        obj = _permit_queryset(request).get(pk=pk)
    except PermitNo.DoesNotExist:
        return Response({"error": "Permit record not found."}, status=status.HTTP_404_NOT_FOUND)

    payload = _clean_permit_payload(request.data)
    partial = request.method == 'PATCH'

    serializer = PermitNoSerializer(obj, data=payload, partial=partial, context={'request': request})
    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "message": "Permit record updated successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    print("Permit update validation errors:", serializer.errors)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# DELETE VIEW
# ==========================================
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def permit_delete(request, pk):
    try:
        obj = _permit_queryset(request).get(pk=pk)
    except PermitNo.DoesNotExist:
        return Response({"error": "Permit record not found."}, status=status.HTTP_404_NOT_FOUND)

    obj.delete()  # the model's delete() also removes the file from storage
    return Response({"message": "Permit record deleted successfully."}, status=status.HTTP_200_OK)




#=====Areas and Locations
# views.py

# ==========================================
# ADZONE
# ==========================================
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def adzone_list_create(request):
    if request.method == 'GET':
        qs = AdZone.objects.filter(is_active=True)
        search = request.query_params.get('search')
        if search:
            qs = qs.filter(name__icontains=search)
        serializer = AdZoneSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    # POST
    serializer = AdZoneSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "AdZone created successfully.", "data": serializer.data},
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def adzone_detail(request, pk):
    try:
        obj = AdZone.objects.get(pk=pk)
    except AdZone.DoesNotExist:
        return Response({"error": "AdZone not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(AdZoneSerializer(obj, context={'request': request}).data)

    if request.method in ('PUT', 'PATCH'):
        partial = request.method == 'PATCH'
        serializer = AdZoneSerializer(
            obj, data=request.data, partial=partial, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "AdZone updated successfully.", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # DELETE
    obj.delete()
    return Response({"message": "AdZone deleted successfully."}, status=status.HTTP_200_OK)


# ==========================================
# AREA  (filter by ?ad_zone=<id>)
# ==========================================
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def area_list_create(request):
    if request.method == 'GET':
        qs = Area.objects.filter(is_active=True).select_related('ad_zone')
        ad_zone = request.query_params.get('ad_zone')
        if ad_zone:
            qs = qs.filter(ad_zone_id=ad_zone)
        search = request.query_params.get('search')
        if search:
            qs = qs.filter(name__icontains=search)
        serializer = AreaSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    serializer = AreaSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "Area created successfully.", "data": serializer.data},
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def area_detail(request, pk):
    try:
        obj = Area.objects.select_related('ad_zone').get(pk=pk)
    except Area.DoesNotExist:
        return Response({"error": "Area not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(AreaSerializer(obj, context={'request': request}).data)

    if request.method in ('PUT', 'PATCH'):
        partial = request.method == 'PATCH'
        serializer = AreaSerializer(
            obj, data=request.data, partial=partial, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Area updated successfully.", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    obj.delete()
    return Response({"message": "Area deleted successfully."}, status=status.HTTP_200_OK)


# ==========================================
# ZONE  (filter by ?area=<id>)
# ==========================================
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def zone_list_create(request):
    if request.method == 'GET':
        qs = Zone.objects.filter(is_active=True).select_related('area')
        area = request.query_params.get('area')
        if area:
            qs = qs.filter(area_id=area)
        search = request.query_params.get('search')
        if search:
            qs = qs.filter(name__icontains=search)
        serializer = ZoneSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    serializer = ZoneSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "Zone created successfully.", "data": serializer.data},
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def zone_detail(request, pk):
    try:
        obj = Zone.objects.select_related('area').get(pk=pk)
    except Zone.DoesNotExist:
        return Response({"error": "Zone not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(ZoneSerializer(obj, context={'request': request}).data)

    if request.method in ('PUT', 'PATCH'):
        partial = request.method == 'PATCH'
        serializer = ZoneSerializer(
            obj, data=request.data, partial=partial, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Zone updated successfully.", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    obj.delete()
    return Response({"message": "Zone deleted successfully."}, status=status.HTTP_200_OK)


# ==========================================
# SECTOR  (filter by ?zone=<id>)
# ==========================================
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def sector_list_create(request):
    if request.method == 'GET':
        qs = Sector.objects.filter(is_active=True).select_related('zone')
        zone = request.query_params.get('zone')
        if zone:
            qs = qs.filter(zone_id=zone)
        serializer = SectorSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    serializer = SectorSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "Sector created successfully.", "data": serializer.data},
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def sector_detail(request, pk):
    try:
        obj = Sector.objects.select_related('zone').get(pk=pk)
    except Sector.DoesNotExist:
        return Response({"error": "Sector not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(SectorSerializer(obj, context={'request': request}).data)

    if request.method in ('PUT', 'PATCH'):
        partial = request.method == 'PATCH'
        serializer = SectorSerializer(
            obj, data=request.data, partial=partial, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Sector updated successfully.", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    obj.delete()
    return Response({"message": "Sector deleted successfully."}, status=status.HTTP_200_OK)


# ==========================================
# OWNERSHIP
# ==========================================
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def ownership_list_create(request):
    if request.method == 'GET':
        qs = Ownership.objects.filter(is_active=True)
        search = request.query_params.get('search')
        if search:
            qs = qs.filter(name__icontains=search)
        serializer = OwnershipSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    serializer = OwnershipSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "Ownership created successfully.", "data": serializer.data},
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def ownership_detail(request, pk):
    try:
        obj = Ownership.objects.get(pk=pk)
    except Ownership.DoesNotExist:
        return Response({"error": "Ownership not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(OwnershipSerializer(obj, context={'request': request}).data)

    if request.method in ('PUT', 'PATCH'):
        partial = request.method == 'PATCH'
        serializer = OwnershipSerializer(
            obj, data=request.data, partial=partial, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Ownership updated successfully.", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    obj.delete()
    return Response({"message": "Ownership deleted successfully."}, status=status.HTTP_200_OK)




# Crm Agent Listing 
##################

logger = logging.getLogger(__name__)


def _parse_date(value):
    """Parse 'YYYY-MM-DD' -> date, or return None on empty/invalid."""
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def agent_listings_zone_summary(request):
    """
    Dashboard preview: total sales_no & rent_no per zone,
    optionally filtered by a date range.

    Query params:
      • date_from=YYYY-MM-DD  → include listings with date_from >= this
      • date_to=YYYY-MM-DD    → include listings with date_to   <= this
      • zone=Marina           → optional exact zone filter

    Response shape:
      {
        "overall": {"sales_total": N, "rent_total": N, "listings": N},
        "zones": [
          {"zone": "Marina Square", "sales_total": 12, "rent_total": 5, "listings": 4},
          ...
        ],
        "filters": {"date_from": "...", "date_to": "...", "zone": "..."}
      }
    """

    date_from = _parse_date(request.query_params.get("date_from"))
    date_to   = _parse_date(request.query_params.get("date_to"))
    zone      = (request.query_params.get("zone") or "").strip()

    qs = CrmAgentListing.objects.all()

    # ---- Date range filter ----
    # Include a listing if its start date is >= date_from
    if date_from:
        qs = qs.filter(date_from__gte=date_from)
    # Include a listing if its end date is <= date_to
    if date_to:
        qs = qs.filter(date_to__lte=date_to)

    # ---- Optional zone filter ----
    if zone:
        qs = qs.filter(zone__iexact=zone)

    # ---- Per-zone aggregation ----
    # Coalesce handles rows where sales_no / rent_no are NULL
    zones_qs = (
        qs.values("zone")
        .annotate(
            sales_total=Coalesce(Sum("sales_no"), 0),
            rent_total=Coalesce(Sum("rent_no"), 0),
            listings=Count("id"),
        )
        .order_by("-sales_total", "-rent_total")
    )

    zones_list = [
        {
            "zone": row["zone"] or "(No Zone)",
            "sales_total": row["sales_total"] or 0,
            "rent_total": row["rent_total"] or 0,
            "listings": row["listings"],
        }
        for row in zones_qs
    ]

    # ---- Overall totals ----
    overall = qs.aggregate(
        sales_total=Coalesce(Sum("sales_no"), 0),
        rent_total=Coalesce(Sum("rent_no"), 0),
        listings=Count("id"),
    )

    return Response(
        {
            "overall": {
                "sales_total": overall["sales_total"] or 0,
                "rent_total": overall["rent_total"] or 0,
                "listings": overall["listings"] or 0,
            },
            "zones": zones_list,
            "filters": {
                "date_from": date_from.isoformat() if date_from else None,
                "date_to": date_to.isoformat() if date_to else None,
                "zone": zone or None,
            },
        },
        status=status.HTTP_200_OK,
    )

# ============================================================
# Pagination
# ============================================================
class AgentListingPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 500


# ============================================================
# Base queryset — shared by all views
# ============================================================
def _agent_listing_qs():
    return CrmAgentListing.objects.select_related(
        "created_by__user",
        "listing_source__user",
    )


# ============================================================
# LIST
# GET /api/agent-listings/
# ============================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_all_agent_listings(request):
    qs = _agent_listing_qs().order_by("-created_at")

    # Optional search (?search=...) across key text fields
    search = request.query_params.get("search", "").strip()
    if search:
        qs = qs.filter(
            Q(title__icontains=search)
            | Q(zone__icontains=search)
            | Q(owner_phone__icontains=search)
            | Q(location_text__icontains=search)
        )

    # Optional filter by offer (?property_offer=sale|rent|rent_and_sale)
    offer = request.query_params.get("property_offer", "").strip()
    if offer:
        qs = qs.filter(property_offer=offer)

    paginator = AgentListingPagination()
    page = paginator.paginate_queryset(qs, request)

    serializer = CrmAgentListingSerializer(page, many=True)
    return Response(
        {
            "count": paginator.page.paginator.count,
            "page": paginator.page.number,
            "page_size": paginator.get_page_size(request),
            "total_pages": paginator.page.paginator.num_pages,
            "next": paginator.get_next_link(),
            "previous": paginator.get_previous_link(),
            "listings": serializer.data,
        },
        status=status.HTTP_200_OK,
    )



# ============================================================
# CREATE
# POST /api/agent-listings/create/
# ============================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_agent_listing(request):
    profile = getattr(request.user, "profile", None)
    if not profile:
        return Response(
            {"message": "Your account is not linked to a Profile. Contact admin."},
            status=status.HTTP_403_FORBIDDEN,
        )

    # Normalize to a plain dict so the serializer's to_internal_value
    # can mutate it freely (QueryDict is immutable).
    data = request.data.dict() if hasattr(request.data, "dict") else dict(request.data)

    # Auto-fill created_by from the logged-in user's Profile
    # (Frontend can still send `user.id` for listing_source — the serializer
    #  translates it to the correct Profile.id via to_internal_value.)
    if not data.get("created_by"):
        data["created_by"] = profile.id

    serializer = CrmAgentListingSerializer(
        data=data,
        context={"request": request},
    )

    if not serializer.is_valid():
        logger.warning(
            "create_agent_listing validation failed: %s", serializer.errors
        )
        return Response(
            {"message": "Failed to create listing.", "errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    listing = serializer.save()

    return Response(
        {
            "message": "Listing created successfully.",
            "listing": CrmAgentListingSerializer(
                listing, context={"request": request}
            ).data,
        },
        status=status.HTTP_201_CREATED,
    )


# ============================================================
# UPDATE
# PUT / PATCH /api/agent-listings/<pk>/update/
# ============================================================
@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def update_agent_listing(request, pk):
    listing = get_object_or_404(_agent_listing_qs(), pk=pk)

    # Same normalization — to_internal_value can mutate freely
    data = request.data.dict() if hasattr(request.data, "dict") else dict(request.data)

    partial = request.method == "PATCH"

    serializer = CrmAgentListingSerializer(
        listing,
        data=data,
        partial=partial,
        context={"request": request},
    )

    if not serializer.is_valid():
        logger.warning(
            "update_agent_listing validation failed (id=%s): %s",
            pk,
            serializer.errors,
        )
        return Response(
            {"message": "Failed to update listing.", "errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    listing = serializer.save()

    return Response(
        {
            "message": "Listing updated successfully.",
            "listing": CrmAgentListingSerializer(
                listing, context={"request": request}
            ).data,
        },
        status=status.HTTP_200_OK,
    )

    
# ============================================================
# DELETE
# DELETE /api/agent-listings/<pk>/delete/
# ============================================================
@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_agent_listing(request, pk):
    listing = get_object_or_404(_agent_listing_qs(), pk=pk)
    listing.delete()
    return Response(
        {"message": "Listing deleted successfully."},
        status=status.HTTP_200_OK,
    )



# =========================================================
# View — list / create / detail / update
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def view_list(request):
    """
    GET /api/listingview/

    Optional query params:
      ?search=...   — free-text on name (icontains)
    """
    queryset = View.objects.all().order_by("name")

    search = (request.query_params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(name__icontains=search)

    serializer = ViewSerializer(queryset, many=True)
    return Response(
        {
            "count": queryset.count(),
            "results": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def view_create(request):
    """
    POST /api/listingview/create/

    Body: { "name": "Sea View" }
    """
    serializer = ViewSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    view_obj = serializer.save()

    return Response(
        {
            "message": "View created successfully.",
            "data": ViewSerializer(view_obj).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def view_detail(request, pk):
    """
    GET /api/listingview/<pk>/
    """
    try:
        obj = View.objects.get(pk=pk)
    except View.DoesNotExist:
        return Response(
            {"error": "View not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response(ViewSerializer(obj).data, status=status.HTTP_200_OK)


@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def view_update(request, pk):
    """
    PUT / PATCH /api/listingview/<pk>/update/

    Both PUT and PATCH behave as partial updates (only fields sent are changed).
    """
    try:
        obj = View.objects.get(pk=pk)
    except View.DoesNotExist:
        return Response(
            {"error": "View not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    partial = True  # PUT & PATCH both partial — safest for a simple lookup model

    serializer = ViewSerializer(obj, data=request.data, partial=partial)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    obj = serializer.save()

    return Response(
        {
            "message": "View updated successfully.",
            "data": ViewSerializer(obj).data,
        },
        status=status.HTTP_200_OK,
    )


# =========================================================
# ListingSource — list / create / detail / update
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def listing_source_list(request):
    """
    GET /api/listingsources/

    Optional query params:
      ?search=...    — free-text on name or phone (icontains)
    """
    queryset = ListingSource.objects.all().order_by("name")

    search = (request.query_params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search) | Q(phone__icontains=search)
        )

    serializer = ListingSourceSerializer(queryset, many=True)
    return Response(
        {
            "count": queryset.count(),
            "results": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def listing_source_create(request):
    """
    POST /api/listingsources/create/

    Body: { "name": "Property Finder", "phone": "+971 4 000 0000" }
    """
    serializer = ListingSourceSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    source = serializer.save()

    return Response(
        {
            "message": "Listing source created successfully.",
            "data": ListingSourceSerializer(source).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def listing_source_detail(request, pk):
    """
    GET /api/listingsources/<pk>/
    """
    try:
        obj = ListingSource.objects.get(pk=pk)
    except ListingSource.DoesNotExist:
        return Response(
            {"error": "Listing source not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response(ListingSourceSerializer(obj).data, status=status.HTTP_200_OK)


@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def listing_source_update(request, pk):
    """
    PUT / PATCH /api/listingsources/<pk>/update/

    Both PUT and PATCH behave as partial updates.
    """
    try:
        obj = ListingSource.objects.get(pk=pk)
    except ListingSource.DoesNotExist:
        return Response(
            {"error": "Listing source not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    partial = True

    serializer = ListingSourceSerializer(obj, data=request.data, partial=partial)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    obj = serializer.save()

    return Response(
        {
            "message": "Listing source updated successfully.",
            "data": ListingSourceSerializer(obj).data,
        },
        status=status.HTTP_200_OK,
    )


#########################################
# Crm Listing
#########################################
# ==========================================
# CREATE and UPDATE
# ==========================================


#########################################
# Crm Listing — Shared field groups
#########################################

def _to_bool(value):
    """Normalize multipart/form boolean-ish values to real bools."""
    if isinstance(value, bool):
        return value
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return bool(value)
    s = str(value).strip().lower()
    if s in ("true", "1", "on", "yes"):
        return True
    if s in ("false", "0", "off", "no", ""):
        return False
    return value  # let DRF raise a proper validation error


# Boolean fields (unchanged — no new booleans were added)
_BOOL_FIELDS = [
    "need_followup", "confirmed", "hot_deal", "marketing", "empty", "occupied",
    "property_finder", "property_finder_request",
    "central_ac", "reception_waiting_room", "maids_room", "laundry_room",
    "study_room", "driver_room", "balcony_or_terrace", "childrens_play_area",
    "barbeque_area", "storage_areas", "cafeteria_or_canteen", "private_garden",
    "view_of_water", "view_of_landmark", "private_gym", "shared_gym", "jacuzzi",
    "built_in_wardrobes", "built_in_kitchen_appliances", "walk_in_closet",
    "security", "lobby_in_building", "cleaning_services", "private_pool",
    "shared_pool", "atm_facility", "pets_allowed", "covered_parking",
]

# ✅ FK fields — ownership → unit_type
_FK_FIELDS = {
    "listing_owner", "listing_source",
    "ad_zone", "area", "zone", "sector", "unit_type", "view",
    "created_by", "updated_by",
}

# ✅ Numeric / date fields — sale_price* → selling_price*
_NUMERIC_OR_DATE_FIELDS = {
    "issue_expiry", "owner_followup_date", "evacuation_date",
    "original_price", "selling_price", "selling_price_sqft", "service_charge",
    "rent_price", "rent_price_yearly",
    "bedrooms", "bathrooms", "parking",
}

# ✅ Nullable text fields — added new model text fields
_NULLABLE_TEXT_FIELDS = {
    "project_name", "project_stage", "developer_name", "handover", "payment_plan",
    "unit_no", "permit_no", "reference_no",
    "municipality", "municipality_no",
    "road_name", "land_no", "plot_no", "plot_address",
    "location_text", "location_url",
    "title_description", "notes",
    "permit_type", "permit_status",
    "property_type", "property_project",
    "payment_method", "rent_type", "furnished",
    "age", "unit_type_status", "tenure", "Total_area", "title",
}

# File fields to delete on replacement
_FILE_FIELDS = ("title_deed", "cover_image", "video_1", "video_2")

# ✅ Relations to prefetch in list / detail views
_RELATED_FIELDS = (
    "created_by", "updated_by", "listing_owner", "listing_source",
    "ad_zone", "area", "zone", "sector", "unit_type", "view",
)


#########################################
# Crm Listing — Create / Update
#########################################

def _clean_payload(data):
    """
    Normalize empty strings to None for typed/nullable fields so DRF's
    validators don't choke on "" for DateField / DateTimeField /
    DecimalField / IntegerField / FK fields.
    """
    cleaned = data.copy()
    for key, value in cleaned.items():
        if value == "" and (
            key in _NUMERIC_OR_DATE_FIELDS
            or key in _FK_FIELDS
            or key in _NULLABLE_TEXT_FIELDS
        ):
            cleaned[key] = None
    return cleaned


def _normalize_payload(data, *, is_create=False):
    """
    - Drop read-only / computed fields sent by the client.
    - Collapse `status` → `property_status`.
    - Coerce multipart booleans.
    - Auto-set `property_finder=True` when `permit_type == ADREC`
      (on create only, unless client explicitly sends property_finder).
    """
    payload = _clean_payload(data)

    payload.pop("gallery_images", None)
    payload.pop("followup_remaining_days", None)

    if "status" in payload:
        status_val = payload.pop("status")
        if not payload.get("property_status"):
            payload["property_status"] = status_val

    for field in _BOOL_FIELDS:
        if field in payload:
            payload[field] = _to_bool(payload[field])

    if "permit_type" in payload:
        permit_type = str(payload.get("permit_type") or "").strip().upper()
        if permit_type == "ADREC" and "property_finder" not in payload:
            if is_create:
                payload["property_finder"] = True

    return payload


def _reload_with_relations(listing):
    """Reload with FK relations pre-loaded for a non-N+1 serialized response."""
    return (
        CrmListing.objects
        .select_related(*_RELATED_FIELDS)
        .prefetch_related("gallery_images")
        .get(pk=listing.pk)
    )


def _validate_gallery_count(images, limit=20):
    if len(images) > limit:
        return Response(
            {"gallery_images": f"Maximum {limit} images per request."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return None


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def listing_create(request):
    profile = getattr(request.user, "profile", None)
    data = _normalize_payload(request.data, is_create=True)

    if not data.get("property_status"):
        data["property_status"] = "draft"

    if data.get("reference_no") is None:
        data.pop("reference_no", None)

    serializer = CrmListingSerializer(data=data, context={"request": request})
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    listing = serializer.save(created_by=profile, updated_by=profile)

    images = request.FILES.getlist("gallery_images")
    err = _validate_gallery_count(images)
    if err:
        return err
    for image in images:
        ListingImage.objects.create(listing=listing, image=image)

    listing = _reload_with_relations(listing)

    return Response(
        {
            "message": "Listing created successfully.",
            "data": CrmListingSerializer(listing, context={"request": request}).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def listing_update(request, pk):
    try:
        listing = CrmListing.objects.get(pk=pk)
    except CrmListing.DoesNotExist:
        return Response(
            {"error": "Listing not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    partial = True
    payload = _normalize_payload(request.data, is_create=False)

    if "reference_no" in payload and payload["reference_no"] is None:
        payload.pop("reference_no")

    serializer = CrmListingSerializer(
        listing,
        data=payload,
        partial=partial,
        context={"request": request},
    )
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    old_files_to_delete = []
    for field in _FILE_FIELDS:
        if request.FILES.get(field):
            old_file = getattr(listing, field, None)
            if old_file:
                old_files_to_delete.append(old_file)

    profile = getattr(request.user, "profile", None)
    listing = serializer.save(updated_by=profile)

    for old_file in old_files_to_delete:
        try:
            old_file.delete(save=False)
        except Exception:
            pass

    images = request.FILES.getlist("gallery_images")
    err = _validate_gallery_count(images)
    if err:
        return err
    for image in images:
        ListingImage.objects.create(listing=listing, image=image)

    listing = _reload_with_relations(listing)

    return Response(
        {
            "message": "Listing updated successfully.",
            "data": CrmListingSerializer(listing, context={"request": request}).data,
        },
        status=status.HTTP_200_OK,
    )


#########################################
# Crm Listing — Fetch / Search / Filter
#########################################

def _get_user_profile(request):
    return getattr(request.user, "profile", None)


def _get_user_role(profile):
    role = getattr(profile, "role", "user") if profile else "user"
    return str(role).lower()


_ALL_BOOL_FIELDS = list(_BOOL_FIELDS)


def _to_bool_param(value):
    if value is None:
        return None
    return str(value).strip().lower() in ("true", "1", "on", "yes")


def _apply_search(queryset, search):
    """
    Free-text search across EVERY meaningful field of CrmListing:
      - Text fields (title, reference_no, unit_no, permit_no, description, ...)
      - New text fields: age, unit_type_status, tenure, payment_plan, Total_area
      - Choice display labels (status / offer / category)
      - FK names (ad_zone, area, zone, sector, unit_type, view,
                  listing_owner, listing_source, created_by, updated_by)
      - Numeric fields (bedrooms, bathrooms, parking) via exact match
    """
    if not search:
        return queryset

    q = Q()

    # Plain text fields
    text_fields = [
        "title", "reference_no", "unit_no", "permit_no", "permit_type",
        "permit_status", "property_type", "property_project",
        "project_name", "project_stage", "developer_name",
        "handover", "payment_plan",
        "age", "unit_type_status", "tenure", "Total_area",
        "payment_method", "rent_type", "furnished",
        "municipality", "municipality_no",
        "road_name", "land_no", "plot_no", "plot_address",
        "location_text", "location_url",
        "title_description", "description", "notes",
    ]
    for f in text_fields:
        q |= Q(**{f"{f}__icontains": search})

    # Choice labels
    status_matches = [
        val for val, label in CrmListing.STATUS_CHOICES
        if search.lower() in val.lower() or search.lower() in label.lower()
    ]
    if status_matches:
        q |= Q(property_status__in=status_matches)

    offer_matches = [
        val for val, label in CrmListing.OFFER
        if search.lower() in val.lower() or search.lower() in label.lower()
    ]
    if offer_matches:
        q |= Q(property_offer__in=offer_matches)

    category_matches = [
        val for val, label in CrmListing.CATEGORY
        if search.lower() in val.lower() or search.lower() in label.lower()
    ]
    if category_matches:
        q |= Q(property_category__in=category_matches)

    # FK name lookups
    q |= Q(ad_zone__name__icontains=search)
    q |= Q(area__name__icontains=search)
    q |= Q(zone__name__icontains=search)
    q |= Q(sector__name__icontains=search)
    q |= Q(unit_type__name__icontains=search)        # ✅ renamed from ownership
    q |= Q(view__name__icontains=search)

    q |= Q(listing_owner__name__icontains=search)
    q |= Q(listing_source__name__icontains=search)
    q |= Q(created_by__name__icontains=search)
    q |= Q(updated_by__name__icontains=search)

    # Numeric
    if search.isdigit():
        n = int(search)
        q |= Q(bedrooms=n)
        q |= Q(bathrooms=n)
        q |= Q(parking=n)

    return queryset.filter(q)


def _apply_direct_field_filters(queryset, request):
    """
    Per-field query-param filters — updated for the new/renamed model fields.

    Supported query params (all optional, combinable):
      Text (icontains):   title, reference_no, unit_no, permit_no,
                          permit_type, permit_status, property_type,
                          property_project, project_name, project_stage,
                          developer_name, handover, payment_plan,
                          age, unit_type_status, tenure, Total_area,
                          payment_method, rent_type, furnished,
                          municipality, municipality_no,
                          road_name, land_no, plot_no, plot_address,
                          location_text, description, notes
      Choice (iexact):    property_status, property_offer, property_category
      Integer (exact):    bedrooms, bathrooms, parking
      FK id (exact):      view, ad_zone, area, zone, sector, unit_type,
                          listing_owner, listing_source, created_by, updated_by
      Price ranges:       min_price / max_price (matches selling_price OR rent_price)
                          min_selling_price / max_selling_price
                          min_selling_price_sqft / max_selling_price_sqft
                          min_original_price / max_original_price
                          min_rent_price / max_rent_price
                          min_rent_price_yearly / max_rent_price_yearly
                          min_service_charge / max_service_charge
      Booleans:           any boolean field via ?field=true|false
      Presence:           has_cover_image, has_title_deed, has_gallery
      Date range:         date_from, date_to (created_at)
      Amenities (AND):    amenity=central_ac,maids_room,private_pool
    """
    p = request.query_params

    # --- text ---
    text_icontains = [
        "title", "reference_no", "unit_no", "permit_no",
        "permit_type", "permit_status", "property_type",
        "property_project", "project_name", "project_stage",
        "developer_name", "handover", "payment_plan",
        "age", "unit_type_status", "tenure", "Total_area",
        "payment_method", "rent_type",
        "furnished", "municipality", "municipality_no",
        "road_name", "land_no", "plot_no", "plot_address",
        "location_text", "description", "notes",
    ]
    for f in text_icontains:
        v = p.get(f)
        if v and v.strip():
            queryset = queryset.filter(**{f"{f}__icontains": v.strip()})

    # --- choice (exact, case-insensitive) ---
    for f in ("property_status", "property_offer", "property_category"):
        v = p.get(f)
        if v and v.strip():
            queryset = queryset.filter(**{f"{f}__iexact": v.strip()})

    # --- integer exact ---
    for f in ("bedrooms", "bathrooms", "parking"):
        v = p.get(f)
        if v is not None and str(v).strip().isdigit():
            queryset = queryset.filter(**{f: int(v)})

    # --- FK id exact ---
    for f in (
        "view", "ad_zone", "area", "zone", "sector", "unit_type",
        "listing_owner", "listing_source", "created_by", "updated_by",
    ):
        v = p.get(f)
        if v is not None and str(v).strip().isdigit():
            queryset = queryset.filter(**{f"{f}_id": int(v)})

    # --- price range helpers ---
    def _dec(v):
        if v is None:
            return None
        try:
            return Decimal(str(v).strip())
        except (InvalidOperation, ValueError):
            return None

    # Generic min_price / max_price → matches selling_price OR rent_price
    min_price = _dec(p.get("min_price"))
    max_price = _dec(p.get("max_price"))
    if min_price is not None:
        queryset = queryset.filter(
            Q(selling_price__gte=min_price) | Q(rent_price__gte=min_price)
        )
    if max_price is not None:
        queryset = queryset.filter(
            Q(selling_price__lte=max_price) | Q(rent_price__lte=max_price)
        )

    # Per-field ranges — ✅ updated to new field names
    price_fields = (
        "selling_price",           # ✅ was sale_price
        "selling_price_sqft",      # ✅ was sale_price_sqft
        "original_price",          # ✅ NEW
        "rent_price",
        "rent_price_yearly",
        "service_charge",
    )
    for field in price_fields:
        lo = _dec(p.get(f"min_{field}"))
        hi = _dec(p.get(f"max_{field}"))
        if lo is not None:
            queryset = queryset.filter(**{f"{field}__gte": lo})
        if hi is not None:
            queryset = queryset.filter(**{f"{field}__lte": hi})

    # --- booleans ---
    for f in _ALL_BOOL_FIELDS:
        v = p.get(f)
        if v is not None and str(v).strip().lower() in ("true", "false", "1", "0"):
            queryset = queryset.filter(**{f: _to_bool_param(v)})

    # --- presence of files ---
    v = p.get("has_cover_image")
    if v is not None:
        if _to_bool_param(v):
            queryset = queryset.exclude(Q(cover_image__isnull=True) | Q(cover_image=""))
        else:
            queryset = queryset.filter(Q(cover_image__isnull=True) | Q(cover_image=""))

    v = p.get("has_title_deed")
    if v is not None:
        if _to_bool_param(v):
            queryset = queryset.exclude(Q(title_deed__isnull=True) | Q(title_deed=""))
        else:
            queryset = queryset.filter(Q(title_deed__isnull=True) | Q(title_deed=""))

    v = p.get("has_gallery")
    if v is not None:
        if _to_bool_param(v):
            queryset = queryset.filter(gallery_images__isnull=False).distinct()
        else:
            queryset = queryset.filter(gallery_images__isnull=True)

    # --- date range ---
    date_from = p.get("date_from")
    date_to = p.get("date_to")
    if date_from:
        queryset = queryset.filter(created_at__date__gte=date_from)
    if date_to:
        queryset = queryset.filter(created_at__date__lte=date_to)

    # --- amenities AND-joined ---
    amenity = p.get("amenity")
    if amenity:
        names = [a.strip() for a in amenity.split(",") if a.strip()]
        for n in names:
            if n in _ALL_BOOL_FIELDS:
                queryset = queryset.filter(**{n: True})

    return queryset


def _apply_filter_bar(queryset, request):
    """
    Supported `?filter=` values:
        Status:    draft | live | sold | rented | under_mou | under_reservation
        Offer:     sale | rent | rent_and_sale
        Category:  residential | commercial | residential_and_commercial
                   | agricultural | industrial | investment
        Booleans:  hot_deal | marketing | confirmed | property_finder
                   | property_finder_request
        Follow-up: followup_due | followup_overdue | followup_this_week
                   | followup_upcoming
        Tenure:    freehold | leasehold
        Unit type: offplan | ready | resale | resale_offplan  (matches unit_type_status)
    """
    filter_type = request.query_params.get("filter")
    today = timezone.localdate()

    # ----- status -----
    if filter_type == "draft":
        queryset = queryset.filter(
            Q(property_status="draft") | Q(property_status__isnull=True)
        )
    elif filter_type == "live":
        queryset = queryset.filter(property_status__iexact="live")
    elif filter_type == "sold":
        queryset = queryset.filter(property_status__iexact="sold")
    elif filter_type == "rented":
        queryset = queryset.filter(property_status__iexact="rented")
    elif filter_type == "under_mou":
        queryset = queryset.filter(property_status__iexact="under_mou")
    elif filter_type == "under_reservation":
        queryset = queryset.filter(property_status__iexact="under_reservation")

    # ----- offer -----
    elif filter_type == "sale":
        queryset = queryset.filter(property_offer__iexact="sale")
    elif filter_type == "rent":
        queryset = queryset.filter(property_offer__iexact="rent")
    elif filter_type == "rent_and_sale":
        queryset = queryset.filter(property_offer__iexact="rent_and_sale")

    # ----- category (✅ includes new residential_and_commercial) -----
    elif filter_type == "residential":
        queryset = queryset.filter(property_category__iexact="residential")
    elif filter_type == "commercial":
        queryset = queryset.filter(property_category__iexact="commercial")
    elif filter_type == "residential_and_commercial":
        queryset = queryset.filter(property_category__iexact="residential_and_commercial")
    elif filter_type == "agricultural":
        queryset = queryset.filter(property_category__iexact="agricultural")
    elif filter_type == "industrial":
        queryset = queryset.filter(property_category__iexact="industrial")
    elif filter_type == "investment":
        queryset = queryset.filter(property_category__iexact="investment")

    # ----- boolean shortcuts -----
    elif filter_type == "hot_deal":
        queryset = queryset.filter(hot_deal=True)
    elif filter_type == "marketing":
        queryset = queryset.filter(marketing=True)
    elif filter_type == "confirmed":
        queryset = queryset.filter(confirmed=True)
    elif filter_type == "property_finder":
        queryset = queryset.filter(property_finder=True)
    elif filter_type == "property_finder_request":
        queryset = queryset.filter(property_finder_request=True)

    # ----- follow-up -----
    elif filter_type == "followup_due":
        queryset = queryset.filter(
            need_followup=True, owner_followup_date__date=today,
        )
    elif filter_type == "followup_overdue":
        queryset = queryset.filter(
            need_followup=True, owner_followup_date__date__lt=today,
        )
    elif filter_type == "followup_this_week":
        week_ahead = today + timedelta(days=7)
        queryset = queryset.filter(
            need_followup=True,
            owner_followup_date__date__range=(today, week_ahead),
        )
    elif filter_type == "followup_upcoming":
        queryset = queryset.filter(
            need_followup=True, owner_followup_date__date__gt=today,
        )

    # ----- ✅ NEW: tenure shortcuts -----
    elif filter_type == "freehold":
        queryset = queryset.filter(tenure__iexact="freehold")
    elif filter_type == "leasehold":
        queryset = queryset.filter(tenure__iexact="leasehold")

    # ----- ✅ NEW: unit_type_status shortcuts -----
    elif filter_type == "offplan":
        queryset = queryset.filter(unit_type_status__iexact="offplan")
    elif filter_type == "primary":
        queryset = queryset.filter(unit_type_status__iexact="primary")
    elif filter_type == "primary_secondary":
        queryset = queryset.filter(
            Q(unit_type_status__iexact="primary secondary")
            | Q(unit_type_status__iexact="primary_secondary")
        )
    elif filter_type == "ready":
        queryset = queryset.filter(unit_type_status__iexact="ready")
    elif filter_type == "resale":
        queryset = queryset.filter(unit_type_status__iexact="resale")
    elif filter_type == "resale_offplan":
        queryset = queryset.filter(
            Q(unit_type_status__iexact="resale_offplan")
            | Q(unit_type_status__iexact="resale offplan")
        )

    # direct boolean toggle
    need_followup_param = request.query_params.get("need_followup")
    if need_followup_param in ("true", "false"):
        queryset = queryset.filter(need_followup=(need_followup_param == "true"))

    # apply free-text search + direct field filters
    queryset = _apply_search(queryset, (request.query_params.get("search") or "").strip())
    queryset = _apply_direct_field_filters(queryset, request)

    return queryset


_RELATED = _RELATED_FIELDS


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_all_listing(request):
    queryset = (
        CrmListing.objects
        .select_related(*_RELATED)
        .prefetch_related("gallery_images")
        .order_by("-created_at")
    )
    queryset = _apply_filter_bar(queryset, request)
    serializer = CrmListingSerializer(queryset, many=True, context={"request": request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_my_listing(request):
    user_profile = _get_user_profile(request)
    if not user_profile:
        return Response([], status=status.HTTP_200_OK)

    queryset = (
        CrmListing.objects
        .filter(created_by=user_profile)
        .select_related(*_RELATED)
        .prefetch_related("gallery_images")
        .order_by("-created_at")
    )
    queryset = _apply_filter_bar(queryset, request)
    serializer = CrmListingSerializer(queryset, many=True, context={"request": request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def listing_detail(request, pk):
    try:
        obj = (
            CrmListing.objects
            .select_related(*_RELATED)
            .prefetch_related("gallery_images")
            .get(pk=pk)
        )
    except CrmListing.DoesNotExist:
        return Response(
            {"error": "Listing not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    serializer = CrmListingSerializer(obj, context={"request": request})
    return Response(serializer.data, status=status.HTTP_200_OK)


#########################################
# Crm Listing — Delete
#########################################

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def listing_delete(request, pk):
    try:
        obj = (
            CrmListing.objects
            .select_related("listing_owner")
            .prefetch_related("gallery_images")
            .get(pk=pk)
        )
    except CrmListing.DoesNotExist:
        return Response(
            {"error": "Listing not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if obj.title_deed:  obj.title_deed.delete(save=False)
    if obj.cover_image: obj.cover_image.delete(save=False)
    if obj.video_1:     obj.video_1.delete(save=False)
    if obj.video_2:     obj.video_2.delete(save=False)

    for img in obj.gallery_images.all():
        if img.image:
            img.image.delete(save=False)

    obj.delete()

    return Response(
        {"message": "Listing deleted successfully."},
        status=status.HTTP_200_OK,
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def listing_image_delete(request, pk):
    try:
        image = ListingImage.objects.select_related("listing").get(pk=pk)
    except ListingImage.DoesNotExist:
        return Response(
            {"error": "Image not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if image.image:
        image.image.delete(save=False)

    image.delete()

    return Response(
        {"message": "Image deleted successfully."},
        status=status.HTTP_200_OK,
    )

    
# Listing Dashboard
# ---------------------------------------------------------------------------
# Shared count builder
# ---------------------------------------------------------------------------


def _build_listing_counts(queryset):
    """
    Return a dict of counts grouped by the dashboard categories.

    Each key maps to a `CrmListing` filter:
      - status           -> property_status
      - offer            -> property_offer
      - category         -> property_category
      - draft bucket     -> explicit 'draft' OR property_status IS NULL

    Runs in ONE aggregate query (no per-key DB round trips).
    """
    agg = queryset.aggregate(
        # Status buckets
        draft=Count(
            "id",
            filter=Q(property_status="draft") | Q(property_status__isnull=True),
        ),
        live=Count("id", filter=Q(property_status="live")),

        # Offer buckets
        sale=Count("id", filter=Q(property_offer="sale")),
        rent=Count("id", filter=Q(property_offer="rent")),
        rent_and_sale=Count("id", filter=Q(property_offer="rent_and_sale")),

        # Category buckets
        residential=Count("id", filter=Q(property_category="residential")),
        commercial=Count("id", filter=Q(property_category="commercial")),
        agricultural=Count("id", filter=Q(property_category="agricultural")),
        industrial=Count("id", filter=Q(property_category="industrial")),
        investment=Count("id", filter=Q(property_category="investment")),

        # Grand total (handy for card headers)
        total=Count("id"),
    )

    # Shape the response so the frontend can iterate instead of
    # hard-coding keys. Order matches the frontend filter bar.
    return {
        "total": agg["total"],

        "status": {
            "draft": agg["draft"],
            "live": agg["live"],
        },

        "offer": {
            "sale": agg["sale"],
            "rent": agg["rent"],
            "rent_and_sale": agg["rent_and_sale"],
        },

        "category": {
            "residential": agg["residential"],
            "commercial": agg["commercial"],
            "agricultural": agg["agricultural"],
            "industrial": agg["industrial"],
            "investment": agg["investment"],
        },
    }


def _get_user_profile(request):
    return getattr(request.user, "profile", None)


# ---------------------------------------------------------------------------
# Dashboard — my listings
# ---------------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_my_listing(request):
    """
    Dashboard counts for listings created by the logged-in user.

    Equivalent to:
        CrmListing.objects.filter(created_by=request.user.profile)

    - Returns zero counts if the user has no profile.
    - Same filter-bar query params as `get_my_listing`
      (e.g. `?filter=draft` narrows the whole dashboard to drafts).
    """
    user_profile = _get_user_profile(request)

    if not user_profile:
        # Zero-shape response so the frontend can render without
        # special-casing "no profile".
        return Response(
            {
                "total": 0,
                "status": {"draft": 0, "live": 0},
                "offer":  {"sale": 0, "rent": 0, "rent_and_sale": 0},
                "category": {
                    "residential": 0, "commercial": 0,
                    "agricultural": 0, "industrial": 0, "investment": 0,
                },
            },
            status=status.HTTP_200_OK,
        )

    queryset = CrmListing.objects.filter(created_by=user_profile)

    # Reuse the same filter bar so dashboard cards stay consistent
    # with the list view when a filter is active.
    queryset = _apply_filter_bar(queryset, request)

    return Response(
        _build_listing_counts(queryset),
        status=status.HTTP_200_OK,
    )


# ---------------------------------------------------------------------------
# Dashboard — all listings
# ---------------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_all_listing(request):
    """
    Dashboard counts across ALL listings.

    Same shape and rules as `dashboard_my_listing`, but no
    `created_by` filter — every authenticated user can see the
    global counts (matches `get_all_listing`).
    """
    queryset = CrmListing.objects.all()

    # Same filter-bar query params as `get_all_listing`
    queryset = _apply_filter_bar(queryset, request)

    return Response(
        _build_listing_counts(queryset),
        status=status.HTTP_200_OK,
    )


#===================
# Listing Request
#===================
# =========================================================
# LIST ALL
# =========================================================
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def listing_request_list(request):
    """
    GET /api/listingrequests/

    Optional query params (all combinable):
      ?search=...             — free-text across Reference, Title, Type,
                                Bedrooms, Size_sqft, Handover, Property_status
      ?Property_status=...    — exact (case-insensitive)
      ?Type=...               — exact (case-insensitive)
      ?min_price=..., ?max_price=...
      ?date_from=YYYY-MM-DD, ?date_to=YYYY-MM-DD  (created_at)
    """
    queryset = ListingRequest.objects.all().order_by("-created_at")
    p = request.query_params

    # ---- free-text search ----
    search = (p.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(Reference__icontains=search)
            | Q(Title__icontains=search)
            | Q(Type__icontains=search)
            | Q(Bedrooms__icontains=search)
            | Q(Size_sqft__icontains=search)
            | Q(Handover__icontains=search)
            | Q(Property_status__icontains=search)
        )

    # ---- direct filters ----
    if p.get("Property_status"):
        queryset = queryset.filter(Property_status__iexact=p["Property_status"].strip())
    if p.get("Type"):
        queryset = queryset.filter(Type__iexact=p["Type"].strip())

    # ---- price range ----
    try:
        if p.get("min_price"):
            queryset = queryset.filter(Price__gte=p["min_price"])
        if p.get("max_price"):
            queryset = queryset.filter(Price__lte=p["max_price"])
    except (ValueError, TypeError):
        pass

    # ---- date range ----
    if p.get("date_from"):
        queryset = queryset.filter(created_at__date__gte=p["date_from"])
    if p.get("date_to"):
        queryset = queryset.filter(created_at__date__lte=p["date_to"])

    serializer = ListingRequestSerializer(queryset, many=True)
    return Response(
        {
            "count": queryset.count(),
            "results": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


# =========================================================
# BULK CREATE
# =========================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def listing_request_bulk_create(request):
    """
    POST /api/listingrequests/bulk-create/

    Body: JSON array of ListingRequest objects
      [
        { "Reference": "BC-S-V-01", "Title": "...", "Price": 1500000 },
        { "Reference": "BC-S-V-02", "Title": "...", "Price": 1900000 }
      ]

    Rules:
      - Maximum 5,000 rows per request (configurable).
      - If ANY row fails validation, NOTHING is inserted (atomic).
      - Response includes per-row errors keyed by index for debugging.
    """
    MAX_BULK = 5000

    data = request.data

    # ✅ Must be a list
    if not isinstance(data, list):
        return Response(
            {"error": "Expected a JSON array of ListingRequest objects."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ✅ Empty list — nothing to do
    if len(data) == 0:
        return Response(
            {"error": "Request body is empty."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ✅ Size cap
    if len(data) > MAX_BULK:
        return Response(
            {"error": f"Too many rows: {len(data)}. Max is {MAX_BULK}."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ✅ Validate the whole list at once
    serializer = ListingRequestBulkItemSerializer(data=data, many=True)
    if not serializer.is_valid():
        # DRF returns errors keyed by index
        return Response(
            {
                "error": "Validation failed.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ✅ Atomic bulk insert
    try:
        with transaction.atomic():
            instances = serializer.save()

        return Response(
            {
                "message": f"Created {len(instances)} listing request(s).",
                "count": len(instances),
                "ids": [obj.pk for obj in instances],
            },
            status=status.HTTP_201_CREATED,
        )
    except Exception as exc:
        return Response(
            {"error": f"Failed to create records: {exc}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


# =========================================================
# BULK DELETE
# =========================================================
@api_view(["POST", "DELETE"])
@permission_classes([IsAuthenticated])
def listing_request_bulk_delete(request):
    """
    POST /api/listingrequests/bulk-delete/
      Body: { "ids": [1, 2, 3, 4] }

    DELETE /api/listingrequests/bulk-delete/
      Body: { "ids": [1, 2, 3, 4] }   (same payload)

    Rules:
      - Max 5,000 IDs per request.
      - Returns per-ID status so the frontend knows what was deleted vs
        missing.
      - All deletes run inside a single transaction.
    """
    MAX_BULK = 5000

    payload = request.data if isinstance(request.data, dict) else {}
    ids = payload.get("ids")

    if ids is None:
        return Response(
            {"error": "Missing 'ids' in body."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not isinstance(ids, list):
        return Response(
            {"error": "'ids' must be an array of integers."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(ids) == 0:
        return Response(
            {"error": "'ids' is empty — nothing to delete."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(ids) > MAX_BULK:
        return Response(
            {"error": f"Too many IDs: {len(ids)}. Max is {MAX_BULK}."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ✅ Coerce to int + drop duplicates
    try:
        cleaned_ids = list({int(i) for i in ids})
    except (ValueError, TypeError):
        return Response(
            {"error": "'ids' must contain only integers."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # ✅ Find which exist
    existing_qs = ListingRequest.objects.filter(pk__in=cleaned_ids)
    existing_ids = list(existing_qs.values_list("pk", flat=True))
    missing_ids = [i for i in cleaned_ids if i not in set(existing_ids)]

    deleted_count = 0
    try:
        with transaction.atomic():
            deleted_count, _ = existing_qs.delete()

        return Response(
            {
                "message": f"Deleted {deleted_count} listing request(s).",
                "deleted_count": deleted_count,
                "deleted_ids": existing_ids,
                "missing_ids": missing_ids,
            },
            status=status.HTTP_200_OK,
        )
    except Exception as exc:
        return Response(
            {"error": f"Failed to delete records: {exc}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
#####################
# Interviews
#####################

# ---------------------------------------------------------------------------
# LIST
# ---------------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def interviews_list(request):
    """
    List all interviews.

    Query params (optional):
        ?filter=followup_due|followup_overdue|excluded|active
        ?search=<candidate or contact text>
    """
    queryset = Interviews.objects.all()

    filter_type = request.query_params.get("filter")
    if filter_type == "followup_due":
        queryset = queryset.filter(
            followup=True,
            followup_date=timezone.localdate(),
        )
    elif filter_type == "followup_overdue":
        queryset = queryset.filter(
            followup=True,
            followup_date__lt=timezone.localdate(),
        )
    elif filter_type == "excluded":
        queryset = queryset.filter(exclude=True)
    elif filter_type == "active":
        queryset = queryset.filter(exclude=False)

    search = request.query_params.get("search")
    if search:
        queryset = queryset.filter(
            Q(candidate__icontains=search)
            | Q(candidate_contact__icontains=search)
        )

    serializer = InterviewsSerializer(queryset, many=True, context={"request": request})
    return Response(serializer.data, status=status.HTTP_200_OK)


# ---------------------------------------------------------------------------
# CREATE
# ---------------------------------------------------------------------------

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def interviews_create(request):
    """
    Create a new interview.

    Accepts JSON or multipart/form-data.
    """
    serializer = InterviewsSerializer(data=request.data, context={"request": request})
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    interview = serializer.save()
    return Response(
        {
            "message": "Interview created successfully.",
            "data": InterviewsSerializer(interview, context={"request": request}).data,
        },
        status=status.HTTP_201_CREATED,
    )


# ---------------------------------------------------------------------------
# UPDATE
# ---------------------------------------------------------------------------

@api_view(["PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def interviews_update(request, pk):
    """
    Update an interview (PUT = full, PATCH = partial).
    """
    try:
        interview = Interviews.objects.get(pk=pk)
    except Interviews.DoesNotExist:
        return Response({"error": "Interview not found."}, status=status.HTTP_404_NOT_FOUND)

    partial = request.method == "PATCH"
    serializer = InterviewsSerializer(
        interview,
        data=request.data,
        partial=partial,
        context={"request": request},
    )
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    interview = serializer.save()
    return Response(
        {
            "message": "Interview updated successfully.",
            "data": InterviewsSerializer(interview, context={"request": request}).data,
        },
        status=status.HTTP_200_OK,
    )


# ---------------------------------------------------------------------------
# DELETE
# ---------------------------------------------------------------------------

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def interviews_delete(request, pk):
    """
    Delete an interview by ID.
    """
    try:
        interview = Interviews.objects.get(pk=pk)
    except Interviews.DoesNotExist:
        return Response({"error": "Interview not found."}, status=status.HTTP_404_NOT_FOUND)

    interview.delete()
    return Response(
        {"message": "Interview deleted successfully."},
        status=status.HTTP_200_OK,
    )
