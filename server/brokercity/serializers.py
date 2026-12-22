from rest_framework import serializers
from decimal import Decimal, InvalidOperation

from django.contrib.auth.models import User
from django.contrib.auth import get_user_model
User = get_user_model()

from rest_framework.pagination import PageNumberPagination
from django.contrib.auth import authenticate
from django.db import transaction
from .models import (
    # Accounts
    Profile, Account, AccountCategory,
    # Finance
    Bank, CashBox, Transaction,
    # People
    Customer, Owner, Developer,
    # Property
    Building, Unit, Rental, Rent, MonthlyPayment, Maintenance, 
    # Misc
    WhatsAppMessage, Slider, 
    # Sale Offers
    Offersale, OfferInstallment, OfferFee, PaymentPlan,
    # Monitoring
    Monitor, Visit, Property, WorkLogComment, DailyWorkLog, Permission, PropertyColdCalls,
    PropertyWantedArea, AdLead, LandingPageConfig, Interviews,

    # CRM | # Assuming you have Comment and Activity models
    Lead, Comment, Activity, CrmOwner, CrmListing, ListingImage,
    ArchiveOwner, PermitNo, ArchiveProperty, AdZone, Area, Zone, Sector, Ownership, Property,
    AdZone, Area, Zone, Sector, Ownership, CrmAgentListing, View, ListingRequest, ListingSource
)




#################################################
# Start Authentication + Permission 
#################################################

class PermissionSerializer(serializers.ModelSerializer):
    """Full serializer — used for create, update, and list."""

    # Read-only user info for display
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    user_full_name = serializers.SerializerMethodField()
    user_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = Permission
        fields = [
            "id",
            "user",              # writable: user id
            "user_id",           # read-only
            "username",          # read-only
            "user_full_name",    # read-only
            "user_email",        # read-only
            "ListWorkLog",
            "monitoring",
            "property_management",
            "financials",
            "add_monitor",
            "can_view_users",
            "can_manage_users",
            "can_manage_permissions",
            
            # Ad
            "ads",
            "leads",

            # CRM Lead
            "view_all_lead",
            "view_my_lead",
            "create_new_lead",
            "update_lead",
            "update_lead_stage",
            "update_lead_responsible",
            "delete_lead",

            # Locations
            "view_all_AdZone",
            "view_all_area",
            "view_all_zone",
            "view_all_sector",
            "view_all_ownership",
            
            # CRM Listing
            "view_all_listing",
            "view_my_listing",
            "create_new_listing",
            "update_listing",
            "delete_listing",
            "confirm_listing",
            "dashboard_all_listing",
            "dashboard_my_listing",

            
            # Listing Summary
            "view_all_agent_listing",
            "view_all_agent_listing_summary",
            "create_new_listing_agent",
            "update_listing_agent",
            "delete_listing_agent",
            

            
            "view_all_listing_owners",
            "view_my_listing_owners",
            "create_new_listing_owners",
            "update_listing_owners",
            "delete_listing_owners",
            
            

            "view_all_archive_owners",
            "view_my_archive_owners",
            
            "create_bulk_archive_owners",
            "update_bulk_responsibility_archive_owners",
            "delete_bulk_archive_owners",

            "view_all_archive_properties",
            "view_my_archive_properties",
            "create_bulk_archive_properties",
            "update_bulk_responsibility_archive_properties",
            "delete_bulk_archive_properties",

            # Permit number
            "view_all_permit_numbers",
            "create_new_permit_number",
            "update_permit_number",
            "delete_permit_number",

            # Interviews
            "view_all_interviews",
            "create_new_interview",
            "update_interview",
            "delete_interview",


            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_user_full_name(self, obj):
        if not obj.user:
            return None
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full or obj.user.username

    def validate_user(self, value):
        """
        Prevent duplicate permission rows for the same user.
        """
        if self.instance is None:  # create
            if Permission.objects.filter(user=value).exists():
                raise serializers.ValidationError(
                    "هذا المستخدم لديه صلاحيات بالفعل."
                )
        return value

# This serializer is only to manage user data.
# class UserListSerializer(serializers.ModelSerializer):
#     """
#     Lightweight user serializer for list views.
#     Includes status + role + key profile info.

#     NOTE: Permission flags (can_view_users / can_manage_users /
#     can_manage_permissions) are intentionally NOT included here.
#     They live in the Permission model and are exposed via the
#     dedicated endpoint GET /api/permissions/me/ — the frontend
#     reads them from PermissionsContext.
#     """
#     image = serializers.ImageField(source="profile.image", read_only=True)
#     role = serializers.CharField(source="profile.role", read_only=True)
#     role_display = serializers.CharField(
#         source="profile.get_role_display", read_only=True
#     )

#     # Activity
#     status = serializers.CharField(source="profile.status", read_only=True)
#     status_display = serializers.CharField(
#         source="profile.get_status_display", read_only=True
#     )

#     # Timestamps
#     last_login_at = serializers.DateTimeField(
#         source="profile.last_login_at", read_only=True
#     )
#     last_logout_at = serializers.DateTimeField(
#         source="profile.last_logout_at", read_only=True
#     )
#     last_seen_at = serializers.DateTimeField(
#         source="profile.last_seen_at", read_only=True
#     )

#     # Durations
#     total_online_days = serializers.FloatField(
#         source="profile.total_online_days", read_only=True
#     )
#     total_pause_days = serializers.FloatField(
#         source="profile.total_pause_days", read_only=True
#     )
#     total_offline_days = serializers.FloatField(
#         source="profile.total_offline_days", read_only=True
#     )
#     total_logged_out_days = serializers.FloatField(
#         source="profile.total_logged_out_days", read_only=True
#     )

#     class Meta:
#         model = User
#         fields = [
#             "id",
#             "username",
#             "email",
#             "is_active",           # Django's is_active
#             "date_joined",
#             "last_login",          # Django's built-in field
#             "image",
#             "role",
#             "role_display",
#             # activity
#             "status",
#             "status_display",
#             # timestamps from profile
#             "last_login_at",
#             "last_logout_at",
#             "last_seen_at",
#             # durations
#             "total_online_days",
#             "total_pause_days",
#             "total_offline_days",
#             "total_logged_out_days",
#         ]
#=========================================
# Users Serializers
#========================================
# This serializer is only used to return user data.
class UserListSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(source="profile.image", read_only=True)
    
    # ✅ ADDED: Extract the Profile ID for the ForeignKey
    profile_id = serializers.IntegerField(source="profile.id", read_only=True)
    
    role = serializers.CharField(source="profile.role", read_only=True)
    role_display = serializers.CharField(
        source="profile.get_role_display", read_only=True
    )

    status = serializers.CharField(source="profile.status", read_only=True)
    status_display = serializers.CharField(
        source="profile.get_status_display", read_only=True
    )

    last_login_at = serializers.DateTimeField(
        source="profile.last_login_at", read_only=True
    )
    last_logout_at = serializers.DateTimeField(
        source="profile.last_logout_at", read_only=True
    )
    last_seen_at = serializers.DateTimeField(
        source="profile.last_seen_at", read_only=True
    )

    total_online_days = serializers.FloatField(
        source="profile.total_online_days", read_only=True
    )
    total_pause_days = serializers.FloatField(
        source="profile.total_pause_days", read_only=True
    )
    total_offline_days = serializers.FloatField(
        source="profile.total_offline_days", read_only=True
    )
    total_logged_out_days = serializers.FloatField(
        source="profile.total_logged_out_days", read_only=True
    )

    class Meta:
        model = User
        fields = [
            "id",
            "profile_id",      # ✅ ADDED HERE
            "username",
            "email",
            "is_active",
            "date_joined",
            "last_login",
            "image",
            "role",
            "role_display",
            "status",
            "status_display",
            "last_login_at",
            "last_logout_at",
            "last_seen_at",
            "total_online_days",
            "total_pause_days",
            "total_offline_days",
            "total_logged_out_days",
        ]

        

class UserSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(source="profile.image", read_only=True)
    role = serializers.CharField(source="profile.role", read_only=True)

    # Activity status (read-only)
    status = serializers.CharField(source="profile.status", read_only=True)
    status_display = serializers.CharField(
        source="profile.get_status_display", read_only=True
    )

    # Timestamps
    last_login_at = serializers.DateTimeField(
        source="profile.last_login_at", read_only=True
    )
    last_logout_at = serializers.DateTimeField(
        source="profile.last_logout_at", read_only=True
    )
    last_seen_at = serializers.DateTimeField(
        source="profile.last_seen_at", read_only=True
    )
    last_pause_at = serializers.DateTimeField(
        source="profile.last_pause_at", read_only=True
    )

    # Duration (in days, rounded) — convenient for frontend
    total_online_days = serializers.FloatField(
        source="profile.total_online_days", read_only=True
    )
    total_pause_days = serializers.FloatField(
        source="profile.total_pause_days", read_only=True
    )
    total_offline_days = serializers.FloatField(
        source="profile.total_offline_days", read_only=True
    )
    
    # ✅ REMOVED: total_logged_out_days (since logged_out is gone)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "image",
            "role",
            # activity
            "status",
            "status_display",
            # timestamps
            "last_login_at",
            "last_logout_at",
            "last_seen_at",
            "last_pause_at",
            # durations (days)
            "total_online_days",
            "total_pause_days",
            "total_offline_days",
            # ✅ REMOVED: total_logged_out_days
        ]
#============================================
# Register/ Signup 
#===========================================

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=5)
    password2 = serializers.CharField(write_only=True)

    image = serializers.ImageField(write_only=True, required=False)

    role = serializers.ChoiceField(
        choices=Profile.ROLE_CHOICES,
        default=Profile.USER,
    )

    email = serializers.EmailField(required=True)

    # 🔑 THE FIX — override username to remove Django's default validator
    username = serializers.CharField(
        max_length=150,
        validators=[],   # removes UnicodeUsernameValidator
    )

    class Meta:
        model = User
        fields = ["username", "email", "password", "password2", "image", "role"]

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("هذا البريد الإلكتروني مستخدم بالفعل.")
        return value.lower()

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("اسم المستخدم مستخدم بالفعل.")
        return value

    def validate(self, data):
        if data["password"] != data["password2"]:
            raise serializers.ValidationError("كلمتا المرور غير متطابقتين.")
        return data

    def create(self, validated_data):
        validated_data.pop("password2")
        image = validated_data.pop("image", None)
        user_role = validated_data.pop("role", Profile.USER)

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )

        Profile.objects.create(
            user=user,
            image=image,
            role=user_role,
        )

        return user

#========================================
# Update 
#========================================
# =======================================
# MANAGER UPDATE — Manager can change role + permissions
# =======================================




class ManagerUserUpdateSerializer(serializers.ModelSerializer):
    """
    Used by managers to update OTHER users.
    Only allows updating:
      - role (in Profile)
      - is_active (Django's User.is_active)
    """

    role = serializers.ChoiceField(
        choices=Profile.ROLE_CHOICES,
        required=False,
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "is_active",
            "role",
        ]
        read_only_fields = ["id", "username", "email"]

    def validate_role(self, value):
        if value not in [c[0] for c in Profile.ROLE_CHOICES]:
            raise serializers.ValidationError("دور غير صالح.")
        return value

    def update(self, instance, validated_data):
        # Extract role (Profile field)
        role = validated_data.pop("role", None)

        # Update User fields (is_active, etc.)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update Profile — only `role`
        if role is not None:
            profile, _ = Profile.objects.get_or_create(user=instance)
            profile.role = role
            profile.save()

        return instance
# =========================================================
# USER SELF UPDATE — user edits own profile
# =========================================================

class SelfUserUpdateSerializer(serializers.ModelSerializer):
    """
    User edits their OWN profile.
    Username, email, image, password.
    """

    image = serializers.ImageField(required=False, allow_null=True)
    current_password = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )
    new_password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, min_length=5
    )
    confirm_new_password = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "image",
            "current_password",
            "new_password",
            "confirm_new_password",
        ]
        read_only_fields = ["id"]

    # 🔥🔥🔥 THE REAL FIX — replace the field AFTER DRF builds it
    def get_fields(self):
        fields = super().get_fields()

        # Throw away DRF's auto-built username field entirely
        # and put a fresh plain CharField with NO validators in its place
        fields["username"] = serializers.CharField(
            required=False,
            allow_blank=False,
            max_length=150,
            validators=[],          # absolutely empty
        )

        return fields

    def validate_username(self, value):
        user = self.instance
        if (
            User.objects.filter(username__iexact=value)
            .exclude(pk=user.pk)
            .exists()
        ):
            raise serializers.ValidationError("اسم المستخدم مستخدم بالفعل.")
        return value

    def validate_email(self, value):
        user = self.instance
        if (
            User.objects.filter(email__iexact=value)
            .exclude(pk=user.pk)
            .exists()
        ):
            raise serializers.ValidationError(
                "هذا البريد الإلكتروني مستخدم بالفعل."
            )
        return value.lower()

    def validate(self, attrs):
        new_password = attrs.get("new_password")
        current_password = attrs.get("current_password")
        confirm_new_password = attrs.get("confirm_new_password")

        if new_password:
            if not current_password:
                raise serializers.ValidationError({
                    "current_password": "يجب إدخال كلمة المرور الحالية."
                })
            if not self.instance.check_password(current_password):
                raise serializers.ValidationError({
                    "current_password": "كلمة المرور الحالية غير صحيحة."
                })
            if new_password != confirm_new_password:
                raise serializers.ValidationError({
                    "confirm_new_password": "كلمتا المرور الجديدتان غير متطابقتين."
                })
        return attrs

    def update(self, instance, validated_data):
        new_password = validated_data.pop("new_password", None)
        validated_data.pop("current_password", None)
        validated_data.pop("confirm_new_password", None)
        image = validated_data.pop("image", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if new_password:
            instance.set_password(new_password)

        instance.save()

        if image is not None:
            profile, _ = Profile.objects.get_or_create(user=instance)
            profile.image = image
            profile.save(update_fields=["image"])

        return instance


# Add new one 
class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(
            request=self.context.get("request"),
            email=data["email"],
            password=data["password"],
        )
        if not user:
            raise serializers.ValidationError("البريد الإلكتروني أو كلمة المرور غير صحيحة.")
        if not user.is_active:
            raise serializers.ValidationError("هذا الحساب معطّل.")
        data["user"] = user
        return data




###################################
# End Authentication
###################################

###################################
# Start Work log
###################################
class WorkLogCommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(
        source="author.username", read_only=True
    )
    author_image = serializers.ImageField(
        source="author.profile.image", read_only=True
    )

    class Meta:
        model = WorkLogComment
        fields = ["id", "text", "created_at", "author_username", "author_image"]
        read_only_fields = ["id", "created_at", "author_username", "author_image"]


class DailyWorkLogSerializer(serializers.ModelSerializer):
    """
    Full day details — used when a cell is clicked.
    """
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    role_display = serializers.CharField(
        source="user.profile.get_role_display", read_only=True
    )
    user_image = serializers.ImageField(
        source="user.profile.image", read_only=True
    )

    # ✅ Standardized formatting for frontend table (HH:MM)
    total_work_hours = serializers.SerializerMethodField()
    break_hours = serializers.SerializerMethodField()
    
    reason_display = serializers.CharField(
        source="get_reason_for_change_display", read_only=True
    )
    comments = WorkLogCommentSerializer(many=True, read_only=True)

    class Meta:
        model = DailyWorkLog
        fields = [
            "id",
            "user_id",
            "username",
            "user_image",
            "role_display",
            "date",
            "clock_in",
            "clock_out",
            "break_seconds",
            "break_hours",
            "total_work_seconds",
            "total_work_hours",
            "reason_for_change",
            "reason_display",
            "comments",
        ]

    def get_break_hours(self, obj):
        h = obj.break_seconds // 3600
        m = (obj.break_seconds % 3600) // 60
        return f"{h:02d}:{m:02d}"

    def get_total_work_hours(self, obj):
        h = obj.total_work_seconds // 3600
        m = (obj.total_work_seconds % 3600) // 60
        return f"{h:02d}:{m:02d}"

class AttendanceGridRowSerializer(serializers.Serializer):
    """
    One row in the grid — used for the whole month.
    Uses Serializer (not ModelSerializer) since it's assembled manually.
    """
    user_id = serializers.IntegerField()
    username = serializers.CharField()
    role_display = serializers.CharField()
    user_image = serializers.ImageField(allow_null=True)
    days = serializers.DictField()   # {"2026-10-01": {...}, ...} 
###################################
# End Worklog
###################################


##################################
# Ad Lead
###################################
# class AdLeadSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = AdLead
#         fields = '__all__'

#     def validate_phone_number(self, value):
#         # You can add UAE phone validation here
#         if len(value) < 9:
#             raise serializers.ValidationError("Invalid phone number.")
#         return value


class AdLeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdLead
        fields = '__all__'

class LandingPageConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = LandingPageConfig
        fields = '__all__'


####################### START CRM ###########################
class LeadSerializer(serializers.ModelSerializer):
    # Optional: If you want to show the source description in the API response
    source_description = serializers.ReadOnlyField()
    
    # Optional: If you want to show the responsible person's name instead of just the ID
    # responsible_name = serializers.CharField(source='responsible.name', read_only=True)

    class Meta:
        model = Lead
        fields = '__all__'
        # If you want to explicitly list fields (recommended for security):
        # fields = ['id', 'name', 'phone', 'stage', 'source', 'responsible', 'source_description', ...]

    def validate_phone(self, value):
        # You can add custom validation here if needed
        if value and not value.startswith('+'):
            raise serializers.ValidationError("Phone number must start with a country code (e.g., +971).")
        return value

    def update(self, instance, validated_data):
        # Check if the 'responsible' field is being changed
        new_responsible = validated_data.get('responsible', instance.responsible)
        
        if new_responsible != instance.responsible:
            # Automatically update reassigned_at when the responsible user changes
            from django.utils import timezone
            instance.reassigned_at = timezone.now()
            
        return super().update(instance, validated_data)

#######################  End CRM   ##########################


#######################################################
# Start Crm Listing
#######################################################
class CrmOwnerSerializer(serializers.ModelSerializer):
    # ✅ Dynamically fetch the count of listings owned by this owner
    units_count = serializers.SerializerMethodField()
    
    class Meta:
        model = CrmOwner
        fields = '__all__'
        
        # created_by and updated_by are handled by the backend views
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'units_count']

    def get_units_count(self, obj):
        """
        If the view annotated 'unit_count', use that (fastest DB query).
        Otherwise, fallback to counting the related listings.
        """
        if hasattr(obj, 'unit_count'):
            return obj.unit_count
        return obj.listings.count()

    def validate(self, attrs):
        """
        Custom validation to provide clean error messages to the frontend.
        """
        owner_type = attrs.get('owner_type', getattr(self.instance, 'owner_type', 'individual'))
        company = attrs.get('company', getattr(self.instance, 'company', None))
        phone = attrs.get('phone', getattr(self.instance, 'phone', None))

        if owner_type == 'company' and not company:
            raise serializers.ValidationError({"company": "Company name is required for company owners."})
        
        if owner_type == 'individual' and not phone:
            raise serializers.ValidationError({"phone": "Phone is required for individual owners."})

        return attrs




# Archive Owner
class ArchiveOwnerSerializer(serializers.ModelSerializer):
    # ✅ Custom fields
    responsibility_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ArchiveOwner
        fields = [
            'id',
            'owner_type',
            'name',
            'company',
            'phone',
            
            # Property Information
            'property_category',
            'property_offer',
            'sale_price',
            'rent_price',
            'unit_no',
            'refrence_no',
            
            # Location Details
            'municipality',
            'municipality_no',
            'zone',
            'plot_no',
            'land_no',
            'road_name',
            'plot_address',
            'area',
            'community',
            'sub_community',
           
            # Description & Notes
            'description',
            'property_location',
            'remarks',
            'last_communication_date',
            
            # Assigned
            'listing_source',
            'updated_by',
            'responsibility',
            'responsibility_name',  # ✅ UNCOMMENTED
            
            # Audit Fields
            'created_by',
            'created_by_name',      # ✅ UNCOMMENTED
            'created_at',
            'updated_at',
        ]
        
        read_only_fields = [
            'id', 
            'created_at', 
            'updated_at', 
            'created_by', 
            'updated_by',
        ]

    def get_responsibility_name(self, obj):
        try:
            profile = obj.responsibility
            if not profile:
                return "Unassigned"
            
            user = getattr(profile, 'user', None)
            if not user:
                return "Unassigned"

            first_name = getattr(user, 'first_name', '') or ''
            last_name = getattr(user, 'last_name', '') or ''
            username = getattr(user, 'username', '') or ''
            
            full_name = f"{first_name} {last_name}".strip()
            return full_name if full_name else username

        except Exception as e:
            print(f"Error fetching responsibility_name: {e}")
            return "Unassigned"

    def get_created_by_name(self, obj):
        try:
            profile = obj.created_by
            if not profile:
                return "Unknown"
            
            user = getattr(profile, 'user', None)
            if not user:
                return "Unknown"

            first_name = getattr(user, 'first_name', '') or ''
            last_name = getattr(user, 'last_name', '') or ''
            username = getattr(user, 'username', '') or ''
            
            full_name = f"{first_name} {last_name}".strip()
            return full_name if full_name else username

        except Exception as e:
            print(f"Error fetching created_by_name: {e}")
            return "Unknown"

    def validate(self, attrs):
        """
        Custom validation to provide clean error messages to the frontend.
        """
        owner_type = attrs.get('owner_type', getattr(self.instance, 'owner_type', 'individual'))
        company = attrs.get('company', getattr(self.instance, 'company', None))
        phone = attrs.get('phone', getattr(self.instance, 'phone', None))
        name = attrs.get('name', getattr(self.instance, 'name', None))

        if owner_type == 'company' and not company:
            raise serializers.ValidationError(
                {"company": "Company name is required for company owners."}
            )
        
        # ✅ RELAXED VALIDATION: If they have a name or company, we allow it 
        # even if phone is missing (since bulk Excel imports often lack perfect phones)
        if owner_type == 'individual' and not phone and not name:
            raise serializers.ValidationError(
                {"phone": "Phone (or name) is required for individual owners."}
            )

        return attrs

        
# Listing Areas and Locations
# ---------------------------------------------------------------------------
# Location hierarchy (nested read-only views for GET responses)
# ---------------------------------------------------------------------------


class AdZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdZone
        fields = ['id', 'name', 'code', 'is_active']


class AreaSerializer(serializers.ModelSerializer):
    ad_zone_name = serializers.CharField(source='ad_zone.name', read_only=True)

    class Meta:
        model = Area
        fields = ['id', 'ad_zone', 'ad_zone_name', 'name', 'is_active']


class ZoneSerializer(serializers.ModelSerializer):
    area_name = serializers.CharField(source='area.name', read_only=True)

    class Meta:
        model = Zone
        fields = ['id', 'area', 'area_name', 'name', 'is_active']


class SectorSerializer(serializers.ModelSerializer):
    zone_name = serializers.CharField(source='zone.name', read_only=True)

    class Meta:
        model = Sector
        fields = ['id', 'zone', 'zone_name', 'name', 'is_active']


class OwnershipSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ownership
        fields = ['id', 'name', 'description', 'is_active']



# Views and ListingSource
# ===========================================================================
# View
# ===========================================================================

class ViewSerializer(serializers.ModelSerializer):
    """
    Serializer for the View lookup model.
    - `name` is unique — DRF automatically enforces it via UniqueValidator.
    - `created_at` is read-only (auto-created on insert).
    """

    created_at = serializers.DateTimeField(
        format="%Y-%m-%d %H:%M",
        read_only=True,
    )

    class Meta:
        model = View
        fields = "__all__"
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value):
        if value is None or str(value).strip() == "":
            raise serializers.ValidationError("Name cannot be blank.")
        return value.strip()


# ===========================================================================
# ListingSource
# ===========================================================================

class ListingSourceSerializer(serializers.ModelSerializer):
    """
    Serializer for the ListingSource lookup model.
    - `name` is unique — DRF enforces via UniqueValidator.
    - `phone` is optional; "" → None.
    - `created_at` is read-only.
    """

    created_at = serializers.DateTimeField(
        format="%Y-%m-%d %H:%M",
        read_only=True,
    )

    class Meta:
        model = ListingSource
        fields = "__all__"
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value):
        if value is None or str(value).strip() == "":
            raise serializers.ValidationError("Name cannot be blank.")
        return value.strip()

    def validate_phone(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()
                    
#########################
# CRM Listing Parent and Image Child
#########################

# ---------------------------------------------------------------------------
# Listing image (gallery)
# ---------------------------------------------------------------------------
# ---------------------------------------------------------------------------
# Nested read-only serializers
# ---------------------------------------------------------------------------

class ListingImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ListingImage
        fields = ["id", "listing", "image", "created_at"]
        read_only_fields = ["id", "created_at"]


class ViewSerializer(serializers.ModelSerializer):
    class Meta:
        model = View
        fields = "__all__"


# ---------------------------------------------------------------------------
# CRM Listing serializer
# ---------------------------------------------------------------------------
class CrmListingSerializer(serializers.ModelSerializer):

    # --------------------------------------------------------------
    # Nested read-only objects
    # --------------------------------------------------------------
    gallery_images   = ListingImageSerializer(many=True, read_only=True)

    ad_zone_detail   = AdZoneSerializer(source="ad_zone",       read_only=True)
    area_detail      = AreaSerializer(source="area",            read_only=True)
    zone_detail      = ZoneSerializer(source="zone",            read_only=True)
    sector_detail    = SectorSerializer(source="sector",        read_only=True)
    unit_type_detail = OwnershipSerializer(source="unit_type",  read_only=True)  # ✅ renamed from ownership_detail
    view_detail      = ViewSerializer(source="view",            read_only=True)

    # --------------------------------------------------------------
    # Human-readable helpers
    # --------------------------------------------------------------
    created_by_name    = serializers.SerializerMethodField()
    listing_owner_name = serializers.SerializerMethodField()
    updated_by_name    = serializers.SerializerMethodField()

    # --------------------------------------------------------------
    # Choice labels
    # --------------------------------------------------------------
    property_status_display   = serializers.CharField(source="get_property_status_display",   read_only=True)
    property_offer_display    = serializers.CharField(source="get_property_offer_display",    read_only=True)
    property_category_display = serializers.CharField(source="get_property_category_display", read_only=True)

    # --------------------------------------------------------------
    # File URLs + computed field
    # --------------------------------------------------------------
    title_deed_url          = serializers.SerializerMethodField()
    cover_image_url         = serializers.SerializerMethodField()
    followup_remaining_days = serializers.SerializerMethodField()

    # --------------------------------------------------------------
    # Writable fields that need explicit null/blank handling
    # --------------------------------------------------------------
    unit_no = serializers.CharField(
        max_length=250, required=False, allow_null=True, allow_blank=True, default=None
    )
    permit_no = serializers.CharField(
        max_length=200, required=False, allow_null=True, allow_blank=True, default=None
    )

    # Nullable text fields — normalize "" → None
    project_name     = serializers.CharField(max_length=250, required=False, allow_null=True, allow_blank=True, default=None)
    project_stage    = serializers.CharField(max_length=250, required=False, allow_null=True, allow_blank=True, default=None)
    developer_name   = serializers.CharField(max_length=250, required=False, allow_null=True, allow_blank=True, default=None)
    handover         = serializers.CharField(max_length=250, required=False, allow_null=True, allow_blank=True, default=None)
    payment_plan     = serializers.CharField(max_length=250, required=False, allow_null=True, allow_blank=True, default=None)

    class Meta:
        model = CrmListing
        fields = "__all__"

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
            "gallery_images",
        ]

    # --------------------------------------------------------------
    # Method fields
    # --------------------------------------------------------------
    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        return getattr(obj.created_by, "full_name", None) or str(obj.created_by)

    def get_listing_owner_name(self, obj):
        if not obj.listing_owner:
            return None
        return getattr(obj.listing_owner, "name", None) or str(obj.listing_owner)

    def get_updated_by_name(self, obj):
        if not obj.updated_by:
            return None
        return getattr(obj.updated_by, "full_name", None) or str(obj.updated_by)

    def get_title_deed_url(self, obj):
        if not obj.title_deed:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.title_deed.url) if request else obj.title_deed.url

    def get_cover_image_url(self, obj):
        if not obj.cover_image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url

    def get_followup_remaining_days(self, obj):
        return obj.followup_remaining_days

    # --------------------------------------------------------------
    # Field-level validation
    # --------------------------------------------------------------
    def validate_unit_no(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_permit_no(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_project_name(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_project_stage(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_developer_name(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_handover(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_payment_plan(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_property_status(self, value):
        if value and value not in dict(CrmListing.STATUS_CHOICES):
            raise serializers.ValidationError(
                f"Invalid status. Allowed: {', '.join(dict(CrmListing.STATUS_CHOICES).keys())}"
            )
        return value

    def validate_property_offer(self, value):
        if value and value not in dict(CrmListing.OFFER):
            raise serializers.ValidationError(
                f"Invalid offer. Allowed: {', '.join(dict(CrmListing.OFFER).keys())}"
            )
        return value

    def validate_property_category(self, value):
        if value and value not in dict(CrmListing.CATEGORY):
            raise serializers.ValidationError(
                f"Invalid category. Allowed: {', '.join(dict(CrmListing.CATEGORY).keys())}"
            )
        return value

    # ✅ Renamed from validate_sale_price
    def validate_selling_price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Selling price cannot be negative.")
        return value

    # ✅ New field
    def validate_selling_price_sqft(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Selling price per sqft cannot be negative.")
        return value

    # ✅ New field
    def validate_original_price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Original price cannot be negative.")
        return value

    def validate_rent_price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Rent price cannot be negative.")
        return value

    def validate_rent_price_yearly(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Yearly rent price cannot be negative.")
        return value

    def validate_service_charge(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Service charge cannot be negative.")
        return value

    # --------------------------------------------------------------
    # Cross-field validation
    # --------------------------------------------------------------
    def validate(self, attrs):
        instance = self.instance

        def _get(field):
            return attrs.get(field, getattr(instance, field, None) if instance else None)

        offer            = _get("property_offer")
        selling_price    = _get("selling_price")     # ✅ renamed from sale_price
        original_price   = _get("original_price")
        rent_price       = _get("rent_price")

        # 1) Sale listings — must have a positive selling price
        if offer == "sale" and (selling_price is None or selling_price <= 0):
            raise serializers.ValidationError(
                {"selling_price": "Selling price must be greater than 0 for sale listings."}
            )

        # 1b) For rent_and_sale, selling_price should also be set if provided
        if offer == "rent_and_sale":
            if (selling_price is None or selling_price <= 0) and (rent_price is None or rent_price <= 0):
                raise serializers.ValidationError(
                    {"selling_price": "At least one of selling_price or rent_price must be set for rent_and_sale listings."}
                )

        # 2) Rent listings
        if offer == "rent" and (rent_price is None or rent_price <= 0):
            raise serializers.ValidationError(
                {"rent_price": "Rent price must be greater than 0 for rental listings."}
            )

        # 3) Location hierarchy
        ad_zone = _get("ad_zone")
        area    = _get("area")
        zone    = _get("zone")
        sector  = _get("sector")

        if area and ad_zone and area.ad_zone_id != ad_zone.id:
            raise serializers.ValidationError(
                {"area": "Selected area does not belong to the selected Ad Zone."}
            )
        if zone and area and zone.area_id != area.id:
            raise serializers.ValidationError(
                {"zone": "Selected zone does not belong to the selected area."}
            )
        if sector and zone and sector.zone_id != zone.id:
            raise serializers.ValidationError(
                {"sector": "Selected sector does not belong to the selected zone."}
            )

        # 4) Follow-up consistency
        need_followup       = _get("need_followup")
        owner_followup_date = _get("owner_followup_date")
        if need_followup and not owner_followup_date:
            raise serializers.ValidationError(
                {"owner_followup_date": "Follow-up date is required when need_followup is enabled."}
            )

        # 5) Occupied → evacuation_date
        occupied = _get("occupied")
        if not occupied:
            attrs["evacuation_date"] = None

        # 6) unit_type_status — validate against the allowed set if provided
        unit_type_status = _get("unit_type_status")
        if unit_type_status:
            allowed_statuses = {
                "primary", "primary secondary", "primary_secondary",
                "offplan", "ready", "resale", "resale_offplan",
                "resale offplan",
            }
            normalized = unit_type_status.strip().lower()
            if normalized not in allowed_statuses:
                raise serializers.ValidationError(
                    {
                        "unit_type_status": "Invalid value. Allowed: offplan (primary, primary secondary) | resale (ready, resale offplan)."
                    }
                )

        # 7) tenure — validate against freehold / leasehold if provided
        tenure = _get("tenure")
        if tenure:
            normalized = tenure.strip().lower()
            if normalized not in {"freehold", "leasehold"}:
                raise serializers.ValidationError(
                    {"tenure": "Invalid tenure. Allowed: freehold, leasehold."}
                )

        return attrs

# ---------------------------------------------------------------------------
# Listing Request 
# ---------------------------------------------------------------------------

class ListingRequestSerializer(serializers.ModelSerializer):

    # --------------------------------------------------------------
    # Human-readable helpers (read-only)
    # --------------------------------------------------------------
    # These are all auto-derived from the existing fields, so the
    # frontend gets nicely formatted values without extra work.

    price_display = serializers.SerializerMethodField()
    created_at_display = serializers.DateTimeField(
        source="created_at",
        format="%Y-%m-%d %H:%M",
        read_only=True,
    )

    class Meta:
        model = ListingRequest
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    # --------------------------------------------------------------
    # Method fields
    # --------------------------------------------------------------
    def get_price_display(self, obj):
        """Pretty-print Price as a numeric string (e.g. 1,500,000.00)."""
        if obj.Price is None:
            return None
        try:
            return f"{obj.Price:,.2f}"
        except (TypeError, ValueError):
            return str(obj.Price)

    # --------------------------------------------------------------
    # Field-level validation
    # --------------------------------------------------------------
    def validate_Price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    def validate_Reference(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Title(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Type(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Bedrooms(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Size_sqft(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Handover(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Property_status(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()


class ListingRequestBulkCreateSerializer(serializers.ListSerializer):
    """
    Bulk-create wrapper. Each item is validated individually so that
    per-row errors are returned to the caller. On valid input, uses
    `bulk_create` (single INSERT) for performance.
    """

    def create(self, validated_data):
        items = [ListingRequest(**attrs) for attrs in validated_data]
        return ListingRequest.objects.bulk_create(items, batch_size=500)


class ListingRequestBulkItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingRequest
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]
        list_serializer_class = ListingRequestBulkCreateSerializer

    # Same normalizers as the single-item serializer — kept here for bulk flow
    def validate_Price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    def validate_Reference(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Title(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Type(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Bedrooms(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Size_sqft(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Handover(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

    def validate_Property_status(self, value):
        if value is None or str(value).strip() == "":
            return None
        return value.strip()

# CrmAgentListing Serializer
class CrmAgentListingSerializer(serializers.ModelSerializer):
    # ✅ Display helpers
    created_by_name = serializers.SerializerMethodField()
    listing_source_name = serializers.SerializerMethodField()
    offer_display = serializers.SerializerMethodField()

    # ✅ Accept both Profile.id and User.id for these FKs.
    # The to_internal_value override below resolves User.id → Profile.id.
    created_by = serializers.PrimaryKeyRelatedField(
        queryset=Profile.objects.all(),
        required=False,
        allow_null=True,
    )
    listing_source = serializers.PrimaryKeyRelatedField(
        queryset=Profile.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = CrmAgentListing
        fields = [
            "id",

            # Property basics
            "title",
            "bedrooms",
            "bathrooms",
            "property_offer",
            "offer_display",

            # Location
            "zone",
            "location_text",
            "location_url",

            # Owner
            "owner_phone",

            # Other details
            "sales_no",
            "rent_no",
            "date_from",
            "date_to",

            # Assignment / Audit
            "created_by",
            "created_by_name",
            "listing_source",
            "listing_source_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by_name",
            "listing_source_name",
            "offer_display",
            "created_at",
            "updated_at",
        ]

    # ---------------------------------------------------------
    # ✅ THE FIX — resolve User.id → Profile.id before validation
    # ---------------------------------------------------------
    def to_internal_value(self, data):
        """
        The frontend sends `user.id` for `created_by` and `listing_source`,
        but the model expects `Profile.id`.

        Rule:
          1. If the ID already points to a Profile → keep it.
          2. If it points to a User → resolve to user.profile.id.
          3. If neither → leave as-is (DRF will report the error clearly).
        """
        # QueryDict from multipart won't copy as dict; normalize to mutable dict.
        if hasattr(data, "dict"):
            data = data.dict()
        else:
            data = dict(data)

        for field in ("created_by", "listing_source"):
            raw = data.get(field)

            if raw in (None, "", "null", "None"):
                data[field] = None
                continue

            try:
                raw_int = int(raw)
            except (TypeError, ValueError):
                # Not an int → let DRF report it
                continue

            # (1) Is it already a Profile id?
            if Profile.objects.filter(pk=raw_int).exists():
                continue  # leave as-is

            # (2) Is it a User id?
            user = User.objects.filter(pk=raw_int).select_related("profile").first()
            if user:
                profile = getattr(user, "profile", None)
                if profile:
                    data[field] = profile.id
                else:
                    data[field] = None  # User has no Profile → clear it

        return super().to_internal_value(data)

    # ---------------------------------------------------------
    # Display helpers (unchanged)
    # ---------------------------------------------------------
    def get_created_by_name(self, obj):
        try:
            profile = obj.created_by
            if not profile:
                return "Unknown"
            user = getattr(profile, "user", None)
            if not user:
                return "Unknown"
            first_name = getattr(user, "first_name", "") or ""
            last_name = getattr(user, "last_name", "") or ""
            username = getattr(user, "username", "") or ""
            full_name = f"{first_name} {last_name}".strip()
            return full_name if full_name else username
        except Exception as e:
            print(f"Error fetching created_by_name: {e}")
            return "Unknown"

    def get_listing_source_name(self, obj):
        try:
            profile = obj.listing_source
            if not profile:
                return "Unknown"
            user = getattr(profile, "user", None)
            if not user:
                return "Unknown"
            first_name = getattr(user, "first_name", "") or ""
            last_name = getattr(user, "last_name", "") or ""
            username = getattr(user, "username", "") or ""
            full_name = f"{first_name} {last_name}".strip()
            return full_name if full_name else username
        except Exception as e:
            print(f"Error fetching listing_source_name: {e}")
            return "Unknown"

    def get_offer_display(self, obj):
        try:
            return obj.get_property_offer_display() if obj.property_offer else None
        except Exception as e:
            print(f"Error fetching offer_display: {e}")
            return None

    # ---------------------------------------------------------
    # Validation (unchanged)
    # ---------------------------------------------------------
    def validate(self, attrs):
        title = attrs.get("title", getattr(self.instance, "title", "")) or ""
        bedrooms = attrs.get("bedrooms", getattr(self.instance, "bedrooms", None))
        property_offer = attrs.get(
            "property_offer", getattr(self.instance, "property_offer", None)
        )
        location_url = attrs.get(
            "location_url", getattr(self.instance, "location_url", None)
        )
        date_from = attrs.get("date_from", getattr(self.instance, "date_from", None))
        date_to = attrs.get("date_to", getattr(self.instance, "date_to", None))

        if len(title) > 250:
            raise serializers.ValidationError(
                {"title": "Title must be 250 characters or fewer."}
            )

        if bedrooms is not None and bedrooms < 0:
            raise serializers.ValidationError(
                {"bedrooms": "Bedrooms cannot be negative."}
            )

        if property_offer:
            allowed = {choice[0] for choice in CrmAgentListing.OFFER}
            if property_offer not in allowed:
                raise serializers.ValidationError(
                    {"property_offer": f"Offer must be one of: {', '.join(allowed)}."}
                )

        if location_url and not str(location_url).startswith(("http://", "https://")):
            raise serializers.ValidationError(
                {"location_url": "Location URL must start with http:// or https://."}
            )

        if date_from and date_to and date_to < date_from:
            raise serializers.ValidationError(
                {"date_to": "End date must be after start date."}
            )

        return attrs

    # ---------------------------------------------------------
    # Per-field validation (unchanged)
    # ---------------------------------------------------------
    def validate_title(self, value):
        return (value or "").strip()

    def validate_bedrooms(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Bedrooms cannot be negative.")
        return value

    def validate_property_offer(self, value):
        if value in (None, ""):
            return None
        allowed = {choice[0] for choice in CrmAgentListing.OFFER}
        if value not in allowed:
            raise serializers.ValidationError(
                f"Offer must be one of: {', '.join(allowed)}."
            )
        return value

    def validate_zone(self, value):
        return (value or "").strip()

    def validate_owner_phone(self, value):
        return " ".join((value or "").split()).strip()

        

#Based on the model you provided, your PermitNoSerializer is referencing fields that do not exist in the updated PermitNo model. Specifically, the model no longer has:
class PermitNoSerializer(serializers.ModelSerializer):
    # read-only helpers for the frontend
    managed_by_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    title_deed_url = serializers.SerializerMethodField()
    title_deed_name = serializers.SerializerMethodField()
    title_deed_is_pdf = serializers.SerializerMethodField()

    # send clear_title_deed=true (multipart or JSON) to remove the stored file
    clear_title_deed = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = PermitNo
        fields = [
            "id", "managed_by", "managed_by_name",
            "title", "refrence_no", "permit_no", "permit_status",
            "property_offer",  # ✅ ADDED
            "price",           # ✅ ADDED
            "bedrooms",           # ✅ ADDED
            "title_deed", "title_deed_url", "title_deed_name", "title_deed_is_pdf",
            "clear_title_deed",
            "created_by", "created_by_name", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    # ---------- read helpers ----------
    @staticmethod
    def _profile_name(profile):
        if not profile:
            return None
        user = getattr(profile, "user", None)
        if user:
            full = f"{user.first_name} {user.last_name}".strip()
            return full or user.get_username()
        return str(profile)

    def get_managed_by_name(self, obj):
        return self._profile_name(obj.managed_by)

    def get_created_by_name(self, obj):
        return self._profile_name(obj.created_by)

    def get_title_deed_url(self, obj):
        if not obj.title_deed:
            return None
        request = self.context.get("request")
        url = obj.title_deed.url
        return request.build_absolute_uri(url) if request else url

    def get_title_deed_name(self, obj):
        return obj.title_deed.name.rsplit("/", 1)[-1] if obj.title_deed else None

    def get_title_deed_is_pdf(self, obj):
        return bool(obj.title_deed) and obj.title_deed.name.lower().endswith(".pdf")

    # ---------- validation ----------
    # multipart forms send "" for empty fields; store NULL so unique fields don't collide
    def validate_refrence_no(self, value):
        return (value or "").strip() or None

    def validate_permit_no(self, value):
        return (value or "").strip() or None

    def validate_permit_status(self, value):
        return (value or "").strip() or None

    def validate_title(self, value):
        return (value or "").strip() or None

    def validate_property_offer(self, value): # ✅ ADDED
        return (value or "").strip() or None

    def validate_price(self, value): # ✅ ADDED
        if value is not None and value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    # ---------- write ----------
    def create(self, validated_data):
        validated_data.pop("clear_title_deed", None)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        clear = validated_data.pop("clear_title_deed", False)
        # clear only when no new file is being uploaded; the model's save() removes the old file
        if clear and "title_deed" not in validated_data:
            validated_data["title_deed"] = None
        return super().update(instance, validated_data)

        

class ArchivePropertySerializer(serializers.ModelSerializer):
    # ✅ Custom field to display the responsible person's name
    responsibility_name = serializers.SerializerMethodField()

    class Meta:
        model = ArchiveProperty
        # ✅ Explicitly listing all fields ensures they are included in GET/POST/PATCH
        fields = [
            'id',
            'phone',
            'name',
            
            # Property Information
            'property_type',
            'property_category',
            'property_offer',
            'plot_size',
            'sale_price',
            'rent_price',
            
            # Location Details
            'municipality',
            'zone',
            'sector',
            'road_name',
            'land_no',
            'plot_no',
            'plot_address',
            
            # Description & Notes
            'description',
            'remarks',
            
            # Assignment
            'responsibility',
            'responsibility_name', # Custom field
            'listing_source',
            'updated_by',
            
            # Audit Fields
            'created_by',
            'created_at',
            'updated_at',
        ]
        
        # ✅ Prevent the frontend from overriding auto-generated / audit fields
        read_only_fields = [
            'id', 
            'created_at', 
            'updated_at', 
            'created_by', 
            'updated_by',
        ]

    def get_responsibility_name(self, obj):
        """
        Safely fetches the full name of the assigned user by navigating 
        through the Profile -> User relationship.
        """
        try:
            profile = obj.responsibility
            if not profile:
                return "Unassigned"
            
            # Access the standard Django User model linked via OneToOneField
            user = getattr(profile, 'user', None)
            if not user:
                return "Unassigned"

            first_name = getattr(user, 'first_name', '') or ''
            last_name = getattr(user, 'last_name', '') or ''
            username = getattr(user, 'username', '') or ''
            
            full_name = f"{first_name} {last_name}".strip()
            return full_name if full_name else username

        except Exception as e:
            print(f"Error fetching responsibility_name: {e}")
            return "Unassigned"

    def validate(self, attrs):
        """
        Custom validation to provide clean error messages to the frontend.
        """
        # Example business rules (customize as needed for properties)
        # You can check if a property has a price if the offer is 'sale' or 'rent'
        
        property_offer = attrs.get('property_offer', getattr(self.instance, 'property_offer', None))
        sale_price = attrs.get('sale_price', getattr(self.instance, 'sale_price', None))
        rent_price = attrs.get('rent_price', getattr(self.instance, 'rent_price', None))

        if property_offer == 'sale' and not sale_price:
            raise serializers.ValidationError(
                {"sale_price": "Sale price is required when the offer is 'sale'."}
            )
        
        if property_offer == 'rent' and not rent_price:
            raise serializers.ValidationError(
                {"rent_price": "Rent price is required when the offer is 'rent'."}
            )

        return attrs


############################################################
# End Crm Listing
############################################################
# ===========================================================
# Bank List Serializer (Minimal for list view)
# =========================================================

# =========================================================
# Bank Serializer (Single class for all operations)
# =========================================================
class BankSerializer(serializers.ModelSerializer):
    """Bank serializer for all operations"""
    
    class Meta:
        model = Bank
        fields = [
            'id',
            'name',
            'balance_opening',
            'balance',
            'balance_opening',
            'account_number',
            'iban',
            'swift_code',
            'currency',
            'is_active',
            'notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate_name(self, value):
        """Validate bank name"""
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Bank name is required")
        if len(value) < 2:
            raise serializers.ValidationError("Bank name must be at least 2 characters")
        return value
    
    def validate_balance(self, value):
        """Validate balance"""
        if value < 0:
            raise serializers.ValidationError("Balance cannot be negative")
        return value
    
    def validate_balance_opening(self, value):
        """Validate opening balance"""
        if value < 0:
            raise serializers.ValidationError("Opening balance cannot be negative")
        return value


class BankListSerializer(serializers.ModelSerializer):
    """Minimal serializer for list views"""
    
    class Meta:
        model = Bank
        fields = ['id', 'name', 'balance', 'balance_opening', 'currency', 'is_active']


# =========================================================
# Bank Create/Update Serializer
# =========================================================
class BankCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for create and update operations"""
    
    class Meta:
        model = Bank
        fields = [
            'name',
            'balance_opening',
            'balance',
            'account_number',
            'iban',
            'swift_code',
            'currency',
            'is_active',
            'notes',
        ]
    
    def create(self, validated_data):
        """Create a new bank"""
        # If balance not provided, set it to opening balance
        if 'balance' not in validated_data:
            validated_data['balance'] = validated_data.get('balance_opening', 0)
        return Bank.objects.create(**validated_data)


# =========================================================
# Bank Pagination
# =========================================================
class BankPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100
    page_query_param = 'page'



# =========================================================
# CashBox Serializer (Full)
# =========================================================
class CashBoxSerializer(serializers.ModelSerializer):
    """Full CashBox serializer"""
    
    class Meta:
        model = CashBox
        fields = [
            'id',
            'name',
            'balance_opening',
            'balance',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate_name(self, value):
        """Validate cash box name"""
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Cash box name is required")
        if len(value) < 2:
            raise serializers.ValidationError("Cash box name must be at least 2 characters")
        return value
    
    def validate_balance(self, value):
        """Validate balance"""
        if value < 0:
            raise serializers.ValidationError("Balance cannot be negative")
        return value
    
    def validate_balance_opening(self, value):
        """Validate opening balance"""
        if value < 0:
            raise serializers.ValidationError("Opening balance cannot be negative")
        return value


# =========================================================
# CashBox List Serializer (Minimal)
# =========================================================
class CashBoxListSerializer(serializers.ModelSerializer):
    """Minimal serializer for list views"""
    
    class Meta:
        model = CashBox
        fields = ['id', 'name', 'balance', 'balance_opening']


# =========================================================
# CashBox Create/Update Serializer
# =========================================================
class CashBoxCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for create and update operations"""
    
    class Meta:
        model = CashBox
        fields = [
            'name',
            'balance_opening',
            'balance',
        ]
    
    def create(self, validated_data):
        """Create a new cash box"""
        # If balance not provided, set it to opening balance
        if 'balance' not in validated_data:
            validated_data['balance'] = validated_data.get('balance_opening', 0)
        return CashBox.objects.create(**validated_data)


#=============================================================
# Accounts and AccountCategories Serializer
#=============================================================

class AccountCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = AccountCategory
        fields = ['id', 'name', 'created_at', 'updated_at']

class AccountListSerializer(serializers.ModelSerializer):
    type_display = serializers.SerializerMethodField()
    category_name = serializers.CharField(source='category.name', read_only=True)
    
    class Meta:
        model = Account
        fields = ['id', 'name', 'type', 'type_display', 'category', 'category_name', 'created_at']
    
    def get_type_display(self, obj):
        return obj.get_type_display()


class AccountSerializer(serializers.ModelSerializer):
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=AccountCategory.objects.all(),
        source='category',  # This maps category_id to category field
        write_only=True
    )
    
    class Meta:
        model = Account
        fields = ['id', 'name', 'type', 'category', 'category_id', 'created_at', 'updated_at']
        read_only_fields = ['id', 'category', 'created_at', 'updated_at']
        



class TransactionCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for create and update operations."""

    type_display = serializers.CharField(
        source='get_transaction_type_display', read_only=True,
    )
    payment_method_display = serializers.CharField(
        source='get_payment_method_display', read_only=True,
    )
    confirmation_user_name = serializers.CharField(
        source='confirmation_user.username', read_only=True, default=None,
    )

    class Meta:
        model = Transaction
        fields = '__all__'
        read_only_fields = [
            'id', 'created_at', 'updated_at', 'transaction_user',
            'amount',
            'amount_to_arabic', 'amount_to_english',
            'confirmation_user',
            'transaction_month',          # ✅ NEW — derived from transaction_date
        ]

    # ------------------------------------------------------------------
    # VALIDATION
    # ------------------------------------------------------------------
    def validate(self, data):
        instance = getattr(self, 'instance', None)

        def _current(field, default=None):
            if field in data:
                return data.get(field)
            if instance is not None:
                return getattr(instance, field, default)
            return default

        transaction_type = _current('transaction_type')
        payment_method = _current('payment_method')

        if transaction_type == Transaction.DEPOSIT:
            if not _current('account_from'):
                raise serializers.ValidationError({
                    'account_from': 'Account is required for Deposit',
                })
            if payment_method == Transaction.CASH and not _current('cashbox'):
                raise serializers.ValidationError({
                    'cashbox': 'CashBox is required for Deposit via Cash',
                })
            if payment_method == Transaction.BANK_TRANSFER and not _current('bank'):
                raise serializers.ValidationError({
                    'bank': 'Bank is required for Deposit via Bank Transfer',
                })

        elif transaction_type == Transaction.WITHDRAW:
            if not _current('account_to'):
                raise serializers.ValidationError({
                    'account_to': 'Account is required for Withdraw',
                })
            if payment_method == Transaction.CASH and not _current('cashbox'):
                raise serializers.ValidationError({
                    'cashbox': 'CashBox is required for Withdraw via Cash',
                })
            if payment_method == Transaction.BANK_TRANSFER and not _current('bank'):
                raise serializers.ValidationError({
                    'bank': 'Bank is required for Withdraw via Bank Transfer',
                })

        if 'amount' in data:
            amount = data.get('amount') or 0
            if amount <= 0:
                raise serializers.ValidationError({
                    'amount': 'Amount must be greater than 0',
                })
        elif instance is None and 'subtotal' not in data and 'vat' not in data:
            raise serializers.ValidationError({
                'amount': 'Either amount or subtotal/vat must be provided',
            })

        if _current('has_check'):
            for field, label in [
                ('check_no',   'Check number'),
                ('check_bank', 'Check bank'),
                ('check_date', 'Check date'),
            ]:
                if not _current(field):
                    raise serializers.ValidationError({
                        field: f'{label} is required when has_check is True',
                    })

        if _current('has_document') and not _current('document_no'):
            raise serializers.ValidationError({
                'document_no': 'Document number is required when has_document is True',
            })

        return data

    # ------------------------------------------------------------------
    # AMOUNT HELPERS
    # ------------------------------------------------------------------
    def _convert_amount_to_words(self, amount):
        try:
            from num2words import num2words
            english_words = num2words(amount, lang='en')
            arabic_words = f"{amount:.2f} (بالعربية)"
            max_length = 255
            return {
                'arabic': arabic_words[:max_length],
                'english': english_words[:max_length],
            }
        except Exception:
            return {
                'arabic': f"{amount:.2f} (بالعربية)",
                'english': f"{amount:.2f} (in English)",
            }

    def _set_amount_fields(self, validated_data):
        instance = getattr(self, 'instance', None)

        def _effective(field, default=0):
            if field in validated_data:
                return validated_data[field]
            if instance is not None:
                return getattr(instance, field, default)
            return default

        subtotal = _effective('subtotal', 0) or 0
        vat = _effective('vat', 0) or 0

        computed_amount = subtotal + vat
        amount = validated_data.get('amount') or computed_amount
        if not amount:
            amount = _effective('amount', 0) or 0

        transaction_type = (
            validated_data.get('transaction_type')
            or (instance.transaction_type if instance else None)
        )

        if transaction_type == Transaction.DEPOSIT:
            validated_data['amount_deposit'] = amount
            validated_data['amount_withdraw'] = 0.00
        elif transaction_type == Transaction.WITHDRAW:
            validated_data['amount_withdraw'] = amount
            validated_data['amount_deposit'] = 0.00

        words = self._convert_amount_to_words(amount)
        validated_data['amount_to_arabic'] = words['arabic']
        validated_data['amount_to_english'] = words['english']

        validated_data['amount'] = amount
        validated_data['subtotal'] = subtotal
        validated_data['vat'] = vat
        return validated_data

    # ------------------------------------------------------------------
    # ✅ NEW — transaction_month derivation
    # ------------------------------------------------------------------
    def _set_transaction_month(self, validated_data):
        """
        Derive `transaction_month` (format: 'YYYY-MM') from transaction_date.
        Respects PATCH semantics: if transaction_date isn't being updated,
        keep the existing instance's month untouched.
        """
        instance = getattr(self, 'instance', None)

        # If caller is updating and did not touch transaction_date, leave it alone
        if instance is not None and 'transaction_date' not in validated_data:
            validated_data['transaction_month'] = instance.transaction_month
            return validated_data

        date = validated_data.get('transaction_date')
        validated_data['transaction_month'] = (
            date.strftime('%Y-%m') if date else None
        )
        return validated_data

    # ------------------------------------------------------------------
    # NAME RESOLVERS
    # ------------------------------------------------------------------
    def _get_object_name(self, obj):
        if obj is None:
            return None
        if isinstance(obj, str):
            return obj
        if hasattr(obj, 'name'):
            return obj.name
        if hasattr(obj, 'title'):
            return obj.title
        return str(obj)

    def _get_account_name(self, account_id):
        if not account_id:
            return None
        try:
            if isinstance(account_id, str) and not account_id.isdigit():
                return account_id
            account = Account.objects.get(id=int(account_id))
            return account.name
        except Account.DoesNotExist:
            return str(account_id)
        except (ValueError, TypeError):
            return str(account_id)
        except Exception as e:
            print(f"Error getting account name: {e}")
            return str(account_id)

    def _get_bank_name(self, bank_id):
        if not bank_id:
            return None
        try:
            if hasattr(bank_id, 'name'):
                return bank_id.name
            if isinstance(bank_id, str) and not bank_id.isdigit():
                return bank_id
            bank = Bank.objects.get(id=int(bank_id))
            return bank.name
        except Bank.DoesNotExist:
            return str(bank_id)
        except (ValueError, TypeError):
            return str(bank_id)
        except Exception as e:
            print(f"Error getting bank name: {e}")
            return str(bank_id)

    def _get_cashbox_name(self, cashbox_id):
        if not cashbox_id:
            return None
        try:
            if hasattr(cashbox_id, 'name'):
                return cashbox_id.name
            if isinstance(cashbox_id, str) and not cashbox_id.isdigit():
                return cashbox_id
            cashbox = CashBox.objects.get(id=int(cashbox_id))
            return cashbox.name
        except CashBox.DoesNotExist:
            return str(cashbox_id)
        except (ValueError, TypeError):
            return str(cashbox_id)
        except Exception as e:
            print(f"Error getting cashbox name: {e}")
            return str(cashbox_id)

    # ------------------------------------------------------------------
    # ACCOUNT MAPPING
    # ------------------------------------------------------------------
    def _set_account_fields(self, validated_data):
        transaction_type = validated_data.get('transaction_type') or (
            self.instance.transaction_type if self.instance else None
        )
        payment_method = validated_data.get('payment_method') or (
            self.instance.payment_method if self.instance else None
        )

        def _pick_foreign(foreign_field):
            if foreign_field in validated_data:
                return validated_data.get(foreign_field)
            if self.instance is not None:
                return getattr(self.instance, foreign_field, None)
            return None

        if transaction_type == Transaction.DEPOSIT:
            account_from_value = validated_data.get(
                'account_from',
                self.instance.account_from if self.instance else None,
            )
            if account_from_value:
                validated_data['account_from'] = self._get_account_name(account_from_value)

            if payment_method in (
                Transaction.BANK_TRANSFER,
                Transaction.CARD,
                Transaction.WALLET,
                Transaction.CHEQUE,
            ):
                bank_value = _pick_foreign('bank')
                validated_data['account_to'] = (
                    self._get_bank_name(bank_value) if bank_value else None
                )
            elif payment_method == Transaction.CASH:
                cashbox_value = _pick_foreign('cashbox')
                validated_data['account_to'] = (
                    self._get_cashbox_name(cashbox_value) if cashbox_value else None
                )

        elif transaction_type == Transaction.WITHDRAW:
            if payment_method in (
                Transaction.BANK_TRANSFER,
                Transaction.CARD,
                Transaction.WALLET,
                Transaction.CHEQUE,
            ):
                bank_value = _pick_foreign('bank')
                validated_data['account_from'] = (
                    self._get_bank_name(bank_value) if bank_value else None
                )
            elif payment_method == Transaction.CASH:
                cashbox_value = _pick_foreign('cashbox')
                validated_data['account_from'] = (
                    self._get_cashbox_name(cashbox_value) if cashbox_value else None
                )

            account_to_value = validated_data.get(
                'account_to',
                self.instance.account_to if self.instance else None,
            )
            if account_to_value:
                validated_data['account_to'] = self._get_account_name(account_to_value)

        return validated_data

    # ------------------------------------------------------------------
    # CONFIRMATION HELPERS
    # ------------------------------------------------------------------
    def _apply_confirmation_fields(self, validated_data, instance=None):
        if 'confirmation' not in validated_data:
            return validated_data

        if validated_data['confirmation']:
            request = self.context.get('request')
            user = getattr(request, 'user', None) if request else None
            if user and user.is_authenticated:
                validated_data['confirmation_user'] = user
            else:
                validated_data.setdefault(
                    'confirmation_user',
                    instance.confirmation_user if instance else None,
                )
        else:
            validated_data['confirmation_user'] = None

        return validated_data

    # ------------------------------------------------------------------
    # CREATE / UPDATE
    # ------------------------------------------------------------------
    def create(self, validated_data):
        validated_data = self._set_amount_fields(validated_data)
        validated_data = self._set_transaction_month(validated_data)   # ✅ NEW

        request = self.context.get('request')
        creating_user = getattr(request, 'user', None) if request else None
        validated_data['confirmation'] = True
        validated_data['confirmation_user'] = creating_user

        validated_data = self._set_account_fields(validated_data)

        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data = self._set_amount_fields(validated_data)
        validated_data = self._set_transaction_month(validated_data)   # ✅ NEW
        validated_data = self._set_account_fields(validated_data)
        validated_data = self._apply_confirmation_fields(
            validated_data, instance=instance,
        )
        return super().update(instance, validated_data)


class TransactionListSerializer(serializers.ModelSerializer):
    """Serializer for listing transactions with all fields."""

    type_display = serializers.CharField(
        source='get_transaction_type_display', read_only=True,
    )
    payment_method_display = serializers.CharField(
        source='get_payment_method_display', read_only=True,
    )

    bank_name = serializers.CharField(
        source='bank.name', read_only=True, default=None,
    )
    cashbox_name = serializers.CharField(
        source='cashbox.name', read_only=True, default=None,
    )

    transaction_user_name = serializers.CharField(
        source='transaction_user.username', read_only=True, default=None,
    )
    confirmation_user_name = serializers.CharField(
        source='confirmation_user.username', read_only=True, default=None,
    )

    class Meta:
        model = Transaction
        fields = [
            'id',
            'transaction_no',
            'transaction_date',
            'transaction_month',          # ✅ NEW
            'transaction_type',
            'type_display',

            'subtotal', 'vat', 'amount',
            'amount_deposit', 'amount_withdraw', 'currency',

            'payment_method', 'payment_method_display',

            'account_from', 'account_to',
            'bank', 'bank_name', 'cashbox', 'cashbox_name',

            'statement',
            'has_check', 'check_no', 'check_bank', 'check_date',
            'person_deliver', 'person_receipt', 'notes',

            'has_document', 'document', 'document_no',

            'transaction_user', 'transaction_user_name',
            'confirmation', 'confirmation_user', 'confirmation_user_name',

            'created_at', 'updated_at',

            'amount_to_arabic', 'amount_to_english',

            'user_signature', 'manager_signature', 'second_person_signature',
        ]
        read_only_fields = fields





class TransactionDetailSerializer(serializers.ModelSerializer):
    """Serializer for transaction detail view."""

    type_display = serializers.CharField(
        source='get_transaction_type_display', read_only=True,
    )
    payment_method_display = serializers.CharField(
        source='get_payment_method_display', read_only=True,
    )

    bank_detail = serializers.SerializerMethodField()
    cashbox_detail = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = '__all__'   # `transaction_month` included automatically
        read_only_fields = [
            'id',
            'transaction_no',
            'created_at',
            'updated_at',
            'transaction_user',
            'confirmation_user',
            'type_display',
            'payment_method_display',
            'bank_detail',
            'cashbox_detail',
            'transaction_month',          # ✅ optional but explicit
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['transaction_user_name'] = (
            instance.transaction_user.username
            if instance.transaction_user else None
        )
        data['confirmation_user_name'] = (
            instance.confirmation_user.username
            if instance.confirmation_user else None
        )
        return data

    def get_bank_detail(self, obj):
        if obj.bank:
            return {'id': obj.bank.id, 'name': obj.bank.name}
        return None

    def get_cashbox_detail(self, obj):
        if obj.cashbox:
            return {'id': obj.cashbox.id, 'name': obj.cashbox.name}
        return None
        
                
# class TransactionListSerializer(serializers.ModelSerializer):
#     """Serializer for listing transactions with all fields"""
#     type_display = serializers.CharField(source='get_type_display', read_only=True)
#     payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

#     # Add these fields to display related object names
#     bank_name = serializers.CharField(source='bank.name', read_only=True, default=None)
#     cashbox_name = serializers.CharField(source='cashbox.name', read_only=True, default=None)

#     # ✅ Display the transaction user's username instead of the raw user ID
#     transaction_user_name = serializers.CharField(
#         source='transaction_user.username',
#         read_only=True,
#         default=None
#     )

#     # ✅ NEW
#     confirmation_user_name = serializers.CharField(
#         source='confirmation_user.username',
#         read_only=True,
#         default=None,
#     )

#     class Meta:
#         model = Transaction
#         fields = [
#             'id', 'transaction_no', 'transaction_date', 'type', 'type_display',

#             # ✅ NEW: subtotal and vat added right before amount
#             'subtotal', 'vat', 'amount',

#             'amount_deposit', 'amount_withdraw', 'currency',
#             'payment_method', 'payment_method_display',
#             'account_from', 'account_to',
#             'bank', 'bank_name', 'cashbox', 'cashbox_name',
#             'statement', 'has_check', 'check_no', 'check_bank', 'check_date',
#             'person_deliver', 'person_receipt', 'notes',
#             'has_document', 'document', 'document_no',
#             'transaction_user',
#             'transaction_user_name',
#             # ✅ NEW
#             'confirmation', 'confirmation_user', 'confirmation_user_name',
#             'created_at', 'updated_at',
#             'amount_to_arabic', 'amount_to_english',
#             'user_signature',
#             'manager_signature',
#             'second_person_signature'
#         ]
#         read_only_fields = fields  # All fields are read-only for list view


# class TransactionDetailSerializer(serializers.ModelSerializer):
#     """Serializer for transaction detail view"""
#     type_display = serializers.CharField(source='get_type_display', read_only=True)
#     payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

#     # Nested serializers for related objects
#     bank_detail = serializers.SerializerMethodField()
#     cashbox_detail = serializers.SerializerMethodField()

#     class Meta:
#         model = Transaction
#         fields = '__all__'   # ✅ subtotal + vat automatically included
#         read_only_fields = [
#             'id',
#             'transaction_no',
#             'created_at',
#             'updated_at',
#             'transaction_user',
#             'confirmation_user',   # ✅ NEW
#             'type_display',
#             'payment_method_display',
#             'bank_detail',
#             'cashbox_detail',
#         ]

#     # ✅ Inject username into the output without declaring a serializer field,
#     # so `fields = '__all__'` keeps working unchanged.
#     def to_representation(self, instance):
#         data = super().to_representation(instance)
#         data['transaction_user_name'] = (
#             instance.transaction_user.username if instance.transaction_user else None
#         )
#         # ✅ NEW
#         data['confirmation_user_name'] = (
#             instance.confirmation_user.username if instance.confirmation_user else None
#         )
#         return data

#     def get_bank_detail(self, obj):
#         if obj.bank:
#             return {
#                 'id': obj.bank.id,
#                 'name': obj.bank.name,
#             }
#         return None

#     def get_cashbox_detail(self, obj):
#         if obj.cashbox:
#             return {
#                 'id': obj.cashbox.id,
#                 'name': obj.cashbox.name,
#             }
#         return None
        

#===========================================
# Dashbord
#=========================================
class DashboardSummarySerializer(serializers.Serializer):
    """Serializer for dashboard summary data"""
    total_deposits = serializers.DecimalField(max_digits=15, decimal_places=2, default=0)
    total_withdraws = serializers.DecimalField(max_digits=15, decimal_places=2, default=0)
    total_balance = serializers.DecimalField(max_digits=15, decimal_places=2, default=0)
    total_transactions = serializers.IntegerField(default=0)
    deposit_count = serializers.IntegerField(default=0)
    withdraw_count = serializers.IntegerField(default=0)

class DashboardChartSerializer(serializers.Serializer):
    """Serializer for chart data"""
    labels = serializers.ListField(child=serializers.CharField())
    deposits = serializers.ListField(child=serializers.FloatField(default=0))
    withdraws = serializers.ListField(child=serializers.FloatField(default=0))
    balance = serializers.ListField(child=serializers.FloatField(default=0))

    
class DashboardTransactionSerializer(serializers.ModelSerializer):
    """Serializer for recent transactions"""
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    
    class Meta:
        model = Transaction
        fields = [
            'id', 'transaction_no', 'transaction_date', 'type', 'type_display',
            'amount', 'payment_method', 'payment_method_display',
            'account_from', 'account_to', 'person_receipt', 'statement'
        ]

#-------------------------------------
#Customer Serializer
#-------------------------------------
class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ['id', 'name', 'phone_number', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_phone_number(self, value):
        """Validate phone number format"""
        # Basic validation - you can add more sophisticated checks
        if not value.startswith('+'):
            raise serializers.ValidationError(
                "Phone number must include country code, e.g., +1234567890"
            )
        if len(value) < 10:
            raise serializers.ValidationError(
                "Phone number is too short"
            )
        return value


#=======================================
# What's Up message serilizer
#=======================================
class WhatsAppMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = WhatsAppMessage
        fields = ['id', 'to_number', 'message_body', 'status', 'twilio_sid', 'error_message', 'created_at']
        read_only_fields = ['status', 'twilio_sid', 'error_message', 'created_at']

class SendWhatsAppSerializer(serializers.Serializer):
    """Used only for validating incoming send requests."""
    to_number = serializers.CharField(max_length=20)

    def validate_to_number(self, value):
        if not value.startswith('+'):
            raise serializers.ValidationError("Number must be in E.164 format, e.g. +9715XXXXXXXX")
        return value



##########################################
# Properties Management
#########################################

#==========================================
# One Serializer
#==========================================
class OwnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Owner
        fields = [
            'id',
            'name',
            'phone',
            'id_number',
            'email',
            'address',
            'balance',
            'balance_opening',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'balance',
            'created_at',
            'updated_at',
        ]

    def validate_name(self, value):
        if value:
            value = value.strip()

        return value or None

    def validate_phone(self, value):
        if value:
            value = value.strip()

        return value or None

    def validate_address(self, value):
        if value:
            value = value.strip()

        return value or None

    def create(self, validated_data):
        # When creating a new owner:
        # balance = balance_opening
        balance_opening = validated_data.get('balance_opening', 0)

        validated_data['balance'] = balance_opening

        return Owner.objects.create(**validated_data)

#==========================================
# Category Serializer
#==========================================
class BuildingSerializer(serializers.ModelSerializer):
    owner_details = serializers.SerializerMethodField()

    class Meta:
        model = Building
        fields = [
            'id',
            'owner',
            'owner_details',
            'name',
            'type',
            'status',
            'area',
            'location',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'owner_details',
            'created_at',
            'updated_at',
        ]

    def get_owner_details(self, obj):
        if not obj.owner:
            return None

        return {
            'id': obj.owner.id,
            'name': obj.owner.name,
            'phone': obj.owner.phone,
            'address': obj.owner.address,
        }

    def validate_name(self, value):
        if value:
            value = value.strip()

        return value or None

    def validate_area(self, value):
        if value:
            value = value.strip()

        return value or None

    def validate_location(self, value):
        if value:
            value = value.strip()

        return value or None

#======================================
# Unit Serilizer
#======================================

# class UnitSerializer(serializers.ModelSerializer):
#     category_details = serializers.SerializerMethodField()
#     owner_details = serializers.SerializerMethodField()
#     floor_display = serializers.SerializerMethodField()

#     # ✅ Expose the derived property as a read-only boolean
#     has_parking = serializers.SerializerMethodField()

#     class Meta:
#         model = Unit
#         fields = [
#             'id',
#             'category',
#             'category_details',
#             'owner_details',

#             'name',
#             'type',
#             'status',
#             'floor',
#             'floor_display',
#             'price',
#             'security_deposit',      # ✅ NEW

#             'area',
#             'bedrooms',
#             'bathrooms',

#             'has_parking',           # ✅ read-only (SerializerMethodField)
#             'parking',

#             'furnished',             # ✅ string field ("furnished" / "unfurnished")
#             # 'unfurnished',         # ❌ REMOVED — no longer a model field
#             'kind',
#             'image_1',
#             'image_2',
#             'image_3',
#             'image_4',

#             'created_at',
#             'updated_at',
#         ]

#         read_only_fields = [
#             'id',
#             'category_details',
#             'owner_details',
#             'floor_display',
#             'has_parking',           # ✅ now read-only
#             'created_at',
#             'updated_at',
#         ]

#     # ---------- existing methods (unchanged) ----------

#     def get_floor_display(self, obj):
#         if not obj.floor:
#             return None
#         return obj.get_floor_display()

#     def get_category_details(self, obj):
#         if not obj.category:
#             return None

#         category = obj.category

#         owner_details = None

#         if category.owner:
#             owner_details = {
#                 'id': category.owner.id,
#                 'name': category.owner.name,
#                 'phone': category.owner.phone,
#                 'address': category.owner.address,
#             }

#         return {
#             'id': category.id,
#             'name': category.name,
#             'type': category.type,
#             'status': category.status,
#             'area': category.area,
#             'location': category.location,
#             'owner': owner_details,
#             'kind' : kind_of_unit,
#         }

#     def get_owner_details(self, obj):
#         if not obj.category or not obj.category.owner:
#             return None

#         owner = obj.category.owner

#         return {
#             'id': owner.id,
#             'name': owner.name,
#             'phone': owner.phone,
        
#             'address': owner.address,
#             'balance_opening': owner.balance_opening,
#             'balance': owner.balance,
#         }

#     # ---------- 👇 new property field ----------

#     def get_has_parking(self, obj):
#         return bool(obj.parking and obj.parking > 0)

#     # ---------- validation ----------

#     def validate_name(self, value):
#         if value:
#             value = value.strip()
#         return value or None

#     def validate_area(self, value):
#         if value:
#             value = value.strip()
#         return value or None

#     def validate_price(self, value):
#         if value is not None and value < 0:
#             raise serializers.ValidationError(
#                 "Price cannot be negative."
#             )
#         return value

#     def validate_bedrooms(self, value):
#         if value is not None and value < 0:
#             raise serializers.ValidationError(
#                 "Bedrooms cannot be negative."
#             )
#         return value

#     def validate_bathrooms(self, value):
#         if value is not None and value < 0:
#             raise serializers.ValidationError(
#                 "Bathrooms cannot be negative."
#             )
#         return value

#     def validate_parking(self, value):
#         if value is not None and value < 0:
#             raise serializers.ValidationError(
#                 "Parking spaces cannot be negative."
#             )
#         return value

#     def validate_security_deposit(self, value):
#         if value is not None and value < 0:
#             raise serializers.ValidationError(
#                 "Security deposit cannot be negative."
#             )
#         return value


class UnitSerializer(serializers.ModelSerializer):
    category_details = serializers.SerializerMethodField()
    owner_details = serializers.SerializerMethodField()
    floor_display = serializers.SerializerMethodField()

    # ✅ Expose the derived property as a read-only boolean
    has_parking = serializers.SerializerMethodField()

    class Meta:
        model = Unit
        fields = [
            'id',
            'category',
            'category_details',
            'owner_details',

            'name',
            'type',
            'status',
            'floor',
            'floor_display',
            'price',
            'security_deposit',

            'area',
            'bedrooms',
            'bathrooms',

            'has_parking',
            'parking',

            'furnished',
            'kind',
            'image_1',
            'image_2',
            'image_3',
            'image_4',

            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'category_details',
            'owner_details',
            'floor_display',
            'has_parking',
            'created_at',
            'updated_at',
        ]

    def get_floor_display(self, obj):
        if not obj.floor:
            return None
        return obj.get_floor_display()

    def get_category_details(self, obj):
        if not obj.category:
            return None

        category = obj.category

        owner_details = None

        if category.owner:
            owner_details = {
                'id': category.owner.id,
                'name': category.owner.name,
                'phone': category.owner.phone,
                'id_number': category.owner.id_number, # ✅ Added ID Number
                'address': category.owner.address,
            }

        return {
            'id': category.id,
            'name': category.name,
            'type': category.type,
            'status': category.status,
            'area': category.area,
            'location': category.location,
            'owner': owner_details,
            # ✅ FIXED: Replaced the invalid 'kind_of_unit' variable with 'obj.kind'.
            # The 'kind' field belongs to the Unit model, so we reference the current Unit object (obj).
            'kind': obj.kind,
        }

    def get_owner_details(self, obj):
        if not obj.category or not obj.category.owner:
            return None

        owner = obj.category.owner

        return {
            'id': owner.id,
            'name': owner.name,
            'phone': owner.phone,
            'id_number': owner.id_number, # ✅ Added ID Number
            'address': owner.address,
            'balance_opening': owner.balance_opening,
            'balance': owner.balance,
        }

    # ---------- 👇 new property field ----------

    def get_has_parking(self, obj):
        return bool(obj.parking and obj.parking > 0)

    # ---------- validation ----------

    def validate_name(self, value):
        if value:
            value = value.strip()
        return value or None

    def validate_area(self, value):
        if value:
            value = value.strip()
        return value or None

    def validate_price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Price cannot be negative."
            )
        return value

    def validate_bedrooms(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Bedrooms cannot be negative."
            )
        return value

    def validate_bathrooms(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Bathrooms cannot be negative."
            )
        return value

    def validate_parking(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Parking spaces cannot be negative."
            )
        return value

    def validate_security_deposit(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Security deposit cannot be negative."
            )
        return value


# Rental 
from rest_framework import serializers
from .models import Rental


class RentalListSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = Rental
        fields = [
            "id",
            "owner",
            "owner_name",
            "name",
            "nationality",
            "phone_1",
            "phone_2",
            "id_number",
            "email",
            "insurance_balance",
            "balance",
        ]
        read_only_fields = ["id"]

    def get_owner_name(self, obj):
        return obj.owner.name if obj.owner else None


class RentalSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = Rental
        fields = "__all__"
        read_only_fields = ["id"]

    def get_owner_name(self, obj):
        return obj.owner.name if obj.owner else None
        
                
        
# ============================================================
# RENT SERIALIZER
# ============================================================

# class RentSerializer(serializers.ModelSerializer):
#     # Read-only convenience fields
#     tenant_name = serializers.SerializerMethodField()
#     unit_display = serializers.SerializerMethodField()
#     unit_price = serializers.SerializerMethodField()
#     unit_security_deposit = serializers.SerializerMethodField()
#     monthly_payments_count = serializers.SerializerMethodField()

#     class Meta:
#         model = Rent
#         fields = [
#             "id",
#             "rental_name",
#             "unit_name",
#             "start_date",
#             "end_date",
#             "total_months",
#             "installment_no",
#             "installment_amount",
#             "tenant_name",
#             "unit_display",
#             "unit_price",
#             "unit_security_deposit",
#             "monthly_payments_count",
#             "created_at",
#             "updated_at",
#         ]
#         read_only_fields = [
#             "id",
#             "total_months",
#             "tenant_name",
#             "unit_display",
#             "unit_price",
#             "unit_security_deposit",
#             "monthly_payments_count",
#             "created_at",
#             "updated_at",
#         ]

#     # ---------- helpers ----------

#     def get_tenant_name(self, obj):
#         if not obj.rental_name:
#             return None
#         rental = obj.rental_name
#         return (
#             getattr(rental, "name", None)
#             or getattr(rental, "tenant_name", None)
#             or getattr(rental, "full_name", None)
#             or str(rental)
#         )

#     def get_unit_display(self, obj):
#         if not obj.unit_name:
#             return None
#         return getattr(obj.unit_name, "name", None) or f"Unit #{obj.unit_name.pk}"

#     def get_unit_price(self, obj):
#         if not obj.unit_name:
#             return None
#         return getattr(obj.unit_name, "price", None)

#     def get_unit_security_deposit(self, obj):
#         if not obj.unit_name:
#             return None
#         return getattr(obj.unit_name, "security_deposit", None)

#     def get_monthly_payments_count(self, obj):
#         return obj.monthly_payments.count()

#     # ---------- validation & calculations ----------

#     def validate(self, attrs):
#         start_date = attrs.get("start_date") or getattr(self.instance, "start_date", None)
#         end_date = attrs.get("end_date") or getattr(self.instance, "end_date", None)
#         installment_no = attrs.get("installment_no") or getattr(self.instance, "installment_no", None)

#         # 1) Date sanity check
#         if start_date and end_date and end_date < start_date:
#             raise serializers.ValidationError(
#                 {"end_date": "End date must be after start date."}
#             )

#         # 2) Installment count must be > 0
#         if installment_no is not None and installment_no <= 0:
#             raise serializers.ValidationError(
#                 {"installment_no": "Number of installments must be greater than 0."}
#             )

#         # 3) Calculate total_months
#         if start_date and end_date:
#             months = (end_date.year - start_date.year) * 12 + (end_date.month - start_date.month)
#             attrs["total_months"] = max(months, 0)

#         # 4) Calculate installment_amount = total contract value / installment_no
#         #    The client sends the TOTAL value in `installment_amount`.
#         #    On PATCH without new value, we recompute from the stored total.
#         raw_total = attrs.get("installment_amount")
#         if raw_total is None and self.instance is not None:
#             # Recover the original total from stored values
#             raw_total = self.instance.installment_amount * self.instance.installment_no

#         if raw_total is not None and installment_no:
#             try:
#                 attrs["installment_amount"] = (
#                     Decimal(str(raw_total)) / Decimal(installment_no)
#                 ).quantize(Decimal("0.01"))
#             except (InvalidOperation, ZeroDivisionError, TypeError):
#                 raise serializers.ValidationError(
#                     {"installment_amount": "Invalid amount or installment number."}
#                 )

#         return attrs

#     def validate_installment_no(self, value):
#         if value is not None and value < 0:
#             raise serializers.ValidationError("Installment number cannot be negative.")
#         return value


class RentSerializer(serializers.ModelSerializer):
    # Read-only convenience fields
    tenant_name = serializers.SerializerMethodField()
    unit_display = serializers.SerializerMethodField()
    unit_price = serializers.SerializerMethodField()
    unit_security_deposit = serializers.SerializerMethodField()
    monthly_payments_count = serializers.SerializerMethodField()

    # ✅ ADDED: Unit Category and Owner fields
    unit_category = serializers.SerializerMethodField()
    unit_owner = serializers.SerializerMethodField()
    # Added new
    unit_type = serializers.SerializerMethodField()
    unit_kind = serializers.SerializerMethodField()

    class Meta:
        model = Rent
        fields = [
            "id",
            "rental_name",
            "unit_name",
            "start_date",
            "end_date",
            "total_months",
            "installment_no",
            "installment_amount",
            "tenant_name",
            "unit_display",
            "unit_price",
            "unit_security_deposit",
            "monthly_payments_count",
            "unit_category",  # ✅ Added
            "unit_owner",     # ✅ Added
            "unit_type",      # ✅ Added
            "unit_kind",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "total_months",
            "tenant_name",
            "unit_display",
            "unit_price",
            "unit_security_deposit",
            "monthly_payments_count",
            "unit_category",   # ✅ Added
            "unit_owner",      # ✅ Added
            "unit_type",       # ✅ Added
            "unit_kind",       # ✅ comma added (was missing)
            "created_at",
            "updated_at",
        ]

    # ---------- helpers ----------

    def get_tenant_name(self, obj):
        if not obj.rental_name:
            return None
        rental = obj.rental_name
        return (
            getattr(rental, "name", None)
            or getattr(rental, "tenant_name", None)
            or getattr(rental, "full_name", None)
            or str(rental)
        )

    def get_unit_display(self, obj):
        if not obj.unit_name:
            return None
        return getattr(obj.unit_name, "name", None) or f"Unit #{obj.unit_name.pk}"

    def get_unit_price(self, obj):
        if not obj.unit_name:
            return None
        return getattr(obj.unit_name, "price", None)

    def get_unit_type(self, obj):
        # ✅ This fetches the 'type' from the related Unit model
        if obj.unit_name and obj.unit_name.type:
            return obj.unit_name.type
        return "—"

    def get_unit_kind(self, obj):
        # ✅ This fetches the 'kind' from the related Unit model
        if obj.unit_name and obj.unit_name.kind:
            return obj.unit_name.kind
        return "—"

    def get_unit_security_deposit(self, obj):
        if not obj.unit_name:
            return None
        return getattr(obj.unit_name, "security_deposit", None)

    # ✅ Use the annotation if present to avoid N+1; fallback otherwise
    def get_monthly_payments_count(self, obj):
        annotated = getattr(obj, "monthly_payments_count_annot", None)
        if annotated is not None:
            return annotated
        # Fallback (e.g. detail endpoint where annotation isn't applied)
        return obj.monthly_payments.count()

    # ✅ Get Category Name
    def get_unit_category(self, obj):
        if not obj.unit_name:
            return None
        category = getattr(obj.unit_name, "category", None)
        if not category:
            return None
        return getattr(category, "name", str(category))

    # ✅ Get Owner Name via Category (Building)
    def get_unit_owner(self, obj):
        if not obj.unit_name:
            return None
        category = getattr(obj.unit_name, "category", None)
        if not category:
            return None

        owner = getattr(category, "owner", None)
        if not owner:
            return None

        return (
            getattr(owner, "name", None)
            or getattr(owner, "full_name", None)
            or getattr(owner, "owner_name", None)
            or str(owner)
        )

    # ---------- validation & calculations ----------

    def validate(self, attrs):
        start_date = attrs.get("start_date") or getattr(self.instance, "start_date", None)
        end_date = attrs.get("end_date") or getattr(self.instance, "end_date", None)
        installment_no = attrs.get("installment_no") or getattr(self.instance, "installment_no", None)

        if start_date and end_date and end_date < start_date:
            raise serializers.ValidationError(
                {"end_date": "End date must be after start date."}
            )

        if installment_no is not None and installment_no <= 0:
            raise serializers.ValidationError(
                {"installment_no": "Number of installments must be greater than 0."}
            )

        if start_date and end_date:
            months = (end_date.year - start_date.year) * 12 + (end_date.month - start_date.month)
            attrs["total_months"] = max(months, 0)

        raw_total = attrs.get("installment_amount")
        if raw_total is None and self.instance is not None:
            raw_total = self.instance.installment_amount * self.instance.installment_no

        if raw_total is not None and installment_no:
            try:
                attrs["installment_amount"] = (
                    Decimal(str(raw_total)) / Decimal(installment_no)
                ).quantize(Decimal("0.01"))
            except (InvalidOperation, ZeroDivisionError, TypeError):
                raise serializers.ValidationError(
                    {"installment_amount": "Invalid amount or installment number."}
                )

        return attrs

    def validate_installment_no(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Installment number cannot be negative.")
        return value

        

class MonthlyPaymentSerializer(serializers.ModelSerializer):
    # Read-only convenience fields pulled from the related Unit via Rent
    unit_id = serializers.SerializerMethodField()
    unit_display = serializers.SerializerMethodField()
    unit_price = serializers.SerializerMethodField()
    unit_security_deposit = serializers.SerializerMethodField()

    # Computed property exposed on the API
    amount_remaining = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )

    tenant_name = serializers.SerializerMethodField()

    class Meta:
        model = MonthlyPayment
        fields = [
            "id",
            "rent",
            "month",
            "amount_due",
            "amount_paid",
            "amount_remaining",
            "security_deposit",
            "due_date",
            "paid_date",
            "status",
            "notes",
            # convenience / read-only
            "tenant_name",
            "unit_id",
            "unit_display",
            "unit_price",
            "unit_security_deposit",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "amount_remaining",
            "tenant_name",
            "unit_id",
            "unit_display",
            "unit_price",
            "unit_security_deposit",
            "created_at",
            "updated_at",
        ]

    # ---------- helpers ----------

    def _get_unit(self, obj):
        if not obj.rent or not obj.rent.unit_name:
            return None
        return obj.rent.unit_name

    def get_unit_id(self, obj):
        unit = self._get_unit(obj)
        return unit.pk if unit else None

    def get_unit_display(self, obj):
        unit = self._get_unit(obj)
        if not unit:
            return None
        return getattr(unit, "name", None) or f"Unit #{unit.pk}"

    def get_unit_price(self, obj):
        unit = self._get_unit(obj)
        return getattr(unit, "price", None) if unit else None

    def get_unit_security_deposit(self, obj):
        unit = self._get_unit(obj)
        return getattr(unit, "security_deposit", None) if unit else None

    def get_tenant_name(self, obj):
        if not obj.rent or not obj.rent.rental_name:
            return None
        rental = obj.rent.rental_name
        return (
            getattr(rental, "name", None)
            or getattr(rental, "tenant_name", None)
            or str(rental)
        )

    # ---------- validation ----------

    # ✅ Added month validation to handle the new text field safely
    def validate_month(self, value):
        if not value:
            return None
        return str(value).strip()

    # ✅ Fixed Decimals: Converts empty strings ("") to 0.00 so Django doesn't crash
    def validate_amount_due(self, value):
        if value == "" or value is None:
            return Decimal("0.00")
        if value < 0:
            raise serializers.ValidationError("Amount due cannot be negative.")
        return value

    def validate_amount_paid(self, value):
        if value == "" or value is None:
            return Decimal("0.00")
        if value < 0:
            raise serializers.ValidationError("Amount paid cannot be negative.")
        return value

    def validate_security_deposit(self, value):
        if value == "" or value is None:
            return Decimal("0.00")
        if value < 0:
            raise serializers.ValidationError(
                "Security deposit cannot be negative."
            )
        return value

    # ---------- auto-fill from Unit ----------

    def create(self, validated_data):
        rent = validated_data.get("rent")
        unit = rent.unit_name if rent else None

        # If client didn't send a security_deposit, auto-fill from Unit
        if not validated_data.get("security_deposit") and unit:
            validated_data["security_deposit"] = (
                getattr(unit, "security_deposit", None) or Decimal("0.00")
            )

        # If client didn't send amount_due, auto-fill from Unit price
        if not validated_data.get("amount_due") and unit:
            validated_data["amount_due"] = (
                getattr(unit, "price", None) or Decimal("0.00")
            )

        return super().create(validated_data)


###############################################################
###############################################################
# Website 
###############################################################
class SliderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Slider
        fields = [
            'id',
            'name',
            'location',

            'image',
            'image_1',
            'image_2',
            'image_3',
            'image_4',

            'starting_price',
            'payment_plan',
            'booking_fee',
            'handover',

            'developer',
            'area_from',
            'studios',
            'apartments',
            'townhouses',
            'duplexes',
            'penthouses',

            'license_number',
            'project_number',

            'description',
        ]
        extra_kwargs = {
            field: {'required': False, 'allow_null': True}
            for field in fields if field != 'id'
        }





class MaintenanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Maintenance
        fields = [
            "id",
            "date",
            "location",
            "notes",
            "start_time",
            "late",
        ]
        read_only_fields = ["id"]   # only id is read-only; late IS writable

    def validate_location(self, value):
        return (value or "").strip() or None

    def validate_notes(self, value):
        return (value or "").strip() or None

#================================================
# Developer
#================================================

class DeveloperSerializer(serializers.ModelSerializer):
    """Used for list / create / update / delete."""

    class Meta:
        model = Developer
        fields = ['id', 'name', 'phone', 'type', 'email']

    def validate_name(self, value):
        if value is not None and len(value.strip()) == 0:
            raise serializers.ValidationError("Name cannot be blank.")
        return value


class DeveloperDetailSerializer(serializers.ModelSerializer):
    """Used for retrieve (detail) — can add extra/computed fields later."""

    class Meta:
        model = Developer
        fields = ['id', 'name', 'phone', 'type', 'email']
        read_only_fields = ['id']

# Send Email Developers/serializers.py
class SendEmailSerializer(serializers.Serializer):
    """
    Serializer for validating the bulk-email send request
    coming from the user interface.
    """
    subject = serializers.CharField(
        max_length=255,
        allow_blank=False,
        error_messages={
            'blank': 'الموضوع مطلوب',
            'required': 'الموضوع مطلوب',
        },
    )

    message = serializers.CharField(
        allow_blank=False,
        error_messages={
            'blank': 'نص الرسالة مطلوب',
            'required': 'نص الرسالة مطلوب',
        },
    )

    recipient_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        allow_empty=False,
        error_messages={
            'empty': 'يجب اختيار مستلم واحد على الأقل',
            'required': 'قائمة المستلمين مطلوبة',
        },
    )

    def validate_recipient_ids(self, value):
        """
        Ensure all IDs exist and have a valid email address.
        """
        developers = Developer.objects.filter(id__in=value)

        if developers.count() != len(value):
            raise serializers.ValidationError(
                'بعض المطورين المحددين غير موجودين'
            )

        # Filter to only those with a non-empty email
        developers_with_email = developers.exclude(
            email__isnull=True
        ).exclude(email__exact='')

        if developers_with_email.count() == 0:
            raise serializers.ValidationError(
                'لا يوجد أي مطور محدد لديه بريد إلكتروني صالح'
            )

        return value




#===============================
# Offersale
#===============================



# ===========================================================================
# CHILD SERIALIZERS
# ===========================================================================
class OfferInstallmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfferInstallment
        fields = [
            "id", "order", "inst_no", "milestone",
            "percentage", "date", "amount", "notes",
        ]
        read_only_fields = ["id"]


class OfferFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfferFee
        fields = [
            "id", "order", "name", "fee_type",
            "percentage", "amount", "is_vat",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        fee_type = attrs.get("fee_type", "percentage")
        if fee_type == "percentage" and attrs.get("percentage") is None:
            raise serializers.ValidationError(
                {"percentage": "percentage is required when fee_type='percentage'."}
            )
        if fee_type == "fixed" and not attrs.get("amount"):
            raise serializers.ValidationError(
                {"amount": "amount is required when fee_type='fixed'."}
            )
        return attrs


# ===========================================================================
# OFFERSALE — LIST (slim)
# ===========================================================================
class OffersaleListSerializer(serializers.ModelSerializer):
    image_display = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Offersale
        fields = [
            "id",
            "reference_no",
            "date",
            "recipient_name",
            "offer_type",
            "project",
            "unit_no",
            "listing_title",
            "bedrooms",
            "base_price",
            "selling_price",
            "grand_total",
            "currency",
            "image_display",
            "created_at",
        ]
        read_only_fields = fields

    def get_image_display(self, obj):
        request = self.context.get("request")
        if obj.image:
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return obj.image_url or None


# ===========================================================================
# OFFERSALE — DETAIL (full, nested read)
# ===========================================================================
class OffersaleDetailSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(required=False, allow_null=True)
    image_display = serializers.SerializerMethodField(read_only=True)
    installments = OfferInstallmentSerializer(many=True, read_only=True)
    fees = OfferFeeSerializer(many=True, read_only=True)
    effective_grand_total = serializers.ReadOnlyField()
    has_unit_no = serializers.ReadOnlyField()

    class Meta:
        model = Offersale
        fields = [
            "id",
            # Header
            "reference_no", "date", "recipient_name",
            "offer_type", "developer", "sales_agent",
            # Project & Unit
            "project", "unit_no", "estimated_completion_date",
            # Listing headline
            "listing_title",
            # Unit details
            "unit_type", "unit_model", "bedrooms",
            "unit_position", "unit_grade", "unit_note",
            # Area
            "plot_area", "gross_saleable_area", "total_area",
            "internal_area", "terrace_area",
            # Image
            "image", "image_url", "image_display",
            # Currency
            "currency",
            # Financial
            "base_price", "selling_price", "premium_amount",
            "noc_fee", "transfer_fee", "agency_fee",
            "owner_paid_total", "buyer_total", "grand_total",
            "effective_grand_total",
            # Promo & waivers
            "promotion", "waiver", "waiver_second",
            # Children (read-only here)
            "installments", "fees",
            # Meta
            "has_unit_no", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "created_at", "updated_at",
            "image_display", "effective_grand_total", "has_unit_no",
            "installments", "fees",
        ]

    def get_image_display(self, obj):
        request = self.context.get("request")
        if obj.image:
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return obj.image_url or None


# ===========================================================================
# OFFERSALE — CREATE / UPDATE (writes nested children in one request)
# ===========================================================================
class OffersaleWriteSerializer(serializers.ModelSerializer):
    """
    Handles create & update in one serializer.

    - On create: accepts nested `installments` and `fees` and creates them.
    - On update: if `installments` / `fees` are provided, the existing
      children are **replaced** (simple, predictable). Omit them to leave
      existing children untouched.
    """
    image = serializers.ImageField(required=False, allow_null=True)
    installments = OfferInstallmentSerializer(many=True, required=False)
    fees = OfferFeeSerializer(many=True, required=False)

    class Meta:
        model = Offersale
        fields = [
            "id",
            # Header
            "reference_no", "date", "recipient_name",
            "offer_type", "developer", "sales_agent",
            # Project & Unit
            "project", "unit_no", "estimated_completion_date",
            # Listing headline
            "listing_title",
            # Unit details
            "unit_type", "unit_model", "bedrooms",
            "unit_position", "unit_grade", "unit_note",
            # Area
            "plot_area", "gross_saleable_area", "total_area",
            "internal_area", "terrace_area",
            # Image
            "image", "image_url",
            # Currency
            "currency",
            # Financial
            "base_price", "selling_price", "premium_amount",
            "noc_fee", "transfer_fee", "agency_fee",
            "owner_paid_total", "buyer_total", "grand_total",
            # Promo & waivers
            "promotion", "waiver", "waiver_second",
            # Children (write)
            "installments", "fees",
        ]
        read_only_fields = ["id"]

    # ---------- validation ----------
    def validate_unit_no(self, value):
        if value in (None, ""):
            return value
        qs = Offersale.objects.filter(unit_no=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("An offer with this unit_no already exists.")
        return value

    def validate(self, attrs):
        # Optional sanity check: if grand_total omitted, derive it
        if not attrs.get("grand_total") and self.instance is None:
            fees = attrs.get("fees", []) or []
            fees_total = sum((f.get("amount") or 0) for f in fees)
            base = attrs.get("base_price") or 0
            if base or fees_total:
                attrs["grand_total"] = base + fees_total
        return attrs

    # ---------- nested helpers ----------
    @staticmethod
    def _replace_children(instance, installments_data, fees_data, replace_flags):
        replace_inst, replace_fees = replace_flags
        if replace_inst and installments_data is not None:
            instance.installments.all().delete()
            OfferInstallment.objects.bulk_create([
                OfferInstallment(offer=instance, **item) for item in installments_data
            ])
        if replace_fees and fees_data is not None:
            instance.fees.all().delete()
            OfferFee.objects.bulk_create([
                OfferFee(offer=instance, **item) for item in fees_data
            ])

    # ---------- create ----------
    @transaction.atomic
    def create(self, validated_data):
        installments_data = validated_data.pop("installments", [])
        fees_data = validated_data.pop("fees", [])

        offer = Offersale.objects.create(**validated_data)

        if installments_data:
            OfferInstallment.objects.bulk_create([
                OfferInstallment(offer=offer, **item) for item in installments_data
            ])
        if fees_data:
            OfferFee.objects.bulk_create([
                OfferFee(offer=offer, **item) for item in fees_data
            ])
        return offer

    # ---------- update ----------
    @transaction.atomic
    def update(self, instance, validated_data):
        installments_data = validated_data.pop("installments", None)
        fees_data = validated_data.pop("fees", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self._replace_children(
            instance,
            installments_data,
            fees_data,
            replace_flags=(installments_data is not None, fees_data is not None),
        )
        return instance


class PaymentPlanSerializer(serializers.ModelSerializer):
    offer_reference = serializers.CharField(
        source="offer.reference_no", read_only=True
    )
    offer_installments = OfferInstallmentSerializer(
        source="offer.installments", many=True, read_only=True
    )

    class Meta:
        model = PaymentPlan
        fields = [
            "id",
            "offer",
            "offer_reference",
            "raw_installments",
            "base_price",
            "final_price",
            "adm_fee",
            "adm_admin_fee",
            "offer_installments",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id", "created_at", "updated_at",
            "offer_reference", "offer_installments",
        ]

    def validate_raw_installments(self, value):
        if value in (None, []):
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError("raw_installments must be a list.")
        seen = set()
        for item in value:
            if not isinstance(item, dict):
                raise serializers.ValidationError("Each installment must be an object.")
            inst_no = item.get("inst_no")
            if inst_no in seen:
                raise serializers.ValidationError(
                    f"Duplicate installment number: {inst_no}"
                )
            seen.add(inst_no)
        return value

        
#==========================
# Monitoring
#==========================
# serializers.py
class PropertySerializer(serializers.ModelSerializer):
    class Meta:
        model = Property
        fields = [
            "id",
            "month",
            "property_no",
            "live_no",
            "draft_no",
            "sale_no",
            "rent_no",
        ]
        read_only_fields = ["id"]

        

class MonitorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Monitor
        fields = '__all__'
        read_only_fields = ('id', 'created_at', 'updated_at')


class MonitorCreateSerializer(serializers.ModelSerializer):
    # Make every optional field explicitly not-required so the
    # frontend can POST partial payloads without triggering 400s.
    date = serializers.DateField(required=False, allow_null=True)
    month = serializers.CharField(required=False, allow_null=True, allow_blank=True)

    lead_no = serializers.IntegerField(required=False, allow_null=True)
    lead_reassigned_no = serializers.IntegerField(required=False, allow_null=True)

    agent = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    agent_lead_no = serializers.IntegerField(required=False, allow_null=True)

    # ✅ NEW: added viewing_lead_no / success_lead_no for consistency
    viewing_lead_no = serializers.IntegerField(required=False, allow_null=True)
    success_lead_no = serializers.IntegerField(required=False, allow_null=True)

    # ✅ CharField (allows values like "45 min" / "1h 20m" / free text)
    agent_contact_duration = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )
    agent_contact_comment = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )

    # ✅ NEW fields — also CharField now
    agent_assigned_duration = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )
    agent_reassigned_comment = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )

    draws = serializers.FloatField(required=False, allow_null=True)
    draws_no = serializers.IntegerField(required=False, allow_null=True)
    draws_cause = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )

    # ✅ NEW: estimate field (CharField, optional)
    estimate = serializers.CharField(
        required=False, allow_null=True, allow_blank=True
    )

    class Meta:
        model = Monitor
        fields = '__all__'
        read_only_fields = ('id', 'created_at', 'updated_at')

    def validate(self, attrs):
        # Non-negative checks — only for the fields that are STILL integers
        non_negative_fields = [
            'lead_no',
            'lead_reassigned_no',
            'agent_lead_no',
            'viewing_lead_no',   # ✅ added
            'success_lead_no',   # ✅ added
            'draws_no',
            # ❌ Removed: agent_contact_duration, agent_assigned_duration
            #    (they are CharField now — no numeric check possible)
        ]
        for field in non_negative_fields:
            val = attrs.get(field)
            if val is not None and val < 0:
                raise serializers.ValidationError(
                    {field: f"{field} cannot be negative."}
                )

        return attrs
        

class PropertyColdCallsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyColdCalls
        fields = [
            'id', 
            'agent', 
            'coldcalls', 
            'project', 
            'created_at'
        ]
        # created_at is auto-generated, so we make it read-only
        read_only_fields = ['id', 'created_at']

    def validate_coldcalls(self, value):
        # Optional: Add custom validation (e.g., no negative numbers)
        if value < 0:
            raise serializers.ValidationError("Number of cold calls cannot be negative.")
        return value



class PropertyWantedAreaSerializer(serializers.ModelSerializer):
    class Meta:
        model = PropertyWantedArea
        fields = [
            'id', 
            'location', 
            'sale', 
            'rent', 
            'created_at'
        ]
        # created_at is auto-generated, so we make it read-only
        read_only_fields = ['id', 'created_at']

    def validate(self, data):
        # ✅ Optional Custom Validation: 
        # Ensure the client is either looking to Buy OR Rent (not both empty)
        if not data.get('sale') and not data.get('rent'):
            raise serializers.ValidationError(
                "You must select at least one option: 'sale' or 'rent'."
            )
        return data



class VisitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Visit
        fields = "__all__"


from rest_framework import serializers
from .models import Interviews


class InterviewsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interviews
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]

# def validate(self, attrs):
#     # Optional: require at least one image
#     images = ['image_1', 'image_2', 'image_3', 'image_4']
#     if not any(attrs.get(img) for img in images):
#         raise serializers.ValidationError(
#             "At least one image is required."
#         )
#     return attrs


        
# class SendWhatsAppSerializer(serializers.Serializer):
#     """Used only for validating incoming send requests."""
#     to_number = serializers.CharField(max_length=20)
#     message_body = serializers.CharField()

#     def validate_to_number(self, value):
#         if not value.startswith('+'):
#             raise serializers.ValidationError("Number must be in E.164 format, e.g. +9715XXXXXXXX")
#         return value




        
    
# Type	 Payment Method	    Account From	               Account To
# Deposit	    Banks       Account(models.Model)-Forien   "banks" CHARFIELD just text    
# Deposit	    Cash        Account(models.Model)-Forien    CashBox(models.Model)-Forien   

# Withdraw	Banks	       "banks" CHARField just text      Account(models.Model)
# Withdraw	Cash	        CashBox(models.Model)-Forien    Account(models.Model)



        