# crm/models.py
import os
import uuid
from django.db import models

from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator
from rest_framework.pagination import PageNumberPagination
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from decimal import Decimal
from django.db.models import Q
from django.utils.translation import gettext_lazy as _
#from django.db.models import Count


# GinIndex
# from django.contrib.postgres.indexes import GinIndex




from django.utils import timezone
from datetime import date

from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator



# Authentication
# class Profile(models.Model):
#     USER = 'user'
#     VENDOR = 'vendor'
#     PROSPECT = 'prospect'  # Add PROSPECT if you need it

#     ROLE_CHOICES = [
#         (USER, 'User'),
#         (VENDOR, 'Vendor'),
#         (PROSPECT, 'Prospect'),  # Add this if needed
#     ]

#     user = models.OneToOneField(User, on_delete=models.CASCADE)
#     image = models.ImageField(upload_to='profiles/', null=True, blank=True)
#     role = models.CharField(
#         max_length=10,
#         choices=ROLE_CHOICES,
#         default=USER  # Or PROSPECT if that's your default
#     )

#     def __str__(self):
#         return self.user.username



class Permission(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="custom_permission",)

    # ---------- Work & Monitoring ----------
    ListWorkLog = models.BooleanField(default=False, help_text="Allow listing work logs",)
    monitoring = models.BooleanField(default=False, help_text="Allow listing monitoring logs",)
    add_monitor = models.BooleanField(default=False, help_text="Allow add monitoring",)

    # ---------- Business modules ----------
    property_management = models.BooleanField(default=False, help_text="Allow manage rent",)
    financials = models.BooleanField(default=False, help_text="Allow manage financials",)

    # ✅ MOVED from Profile → Permission
    can_view_users = models.BooleanField(default=False, help_text="Whether هل يمكن this user can view the full user list.",)
    can_manage_users = models.BooleanField(default=False, help_text="Whether هل يمكن لهذا this user can edit other users' profiles/roles.",)
    can_manage_permissions = models.BooleanField(default=False, help_text="Whether this user can change permissions.",)

    # Ad Lead
    ads = models.BooleanField(default=False, help_text="Whether this user can manage ads.")
    leads = models.BooleanField(default=False, help_text="Whether this user can manage leads pages.",)
    
    # ✅ CRM LEAD
    view_all_lead = models.BooleanField(default=False, help_text="Whether this user can see all leads.",)
    view_my_lead = models.BooleanField(default=False, help_text="Whether this user see his leads")
    
    create_new_lead = models.BooleanField(default=False, help_text="Whether this user can create a new lead")
    update_lead = models.BooleanField(default=False, help_text="Whether this user can edit all lead information")
    
    update_lead_stage = models.BooleanField(default=False, help_text="Whether this user can edit lead stages")
    update_lead_responsible = models.BooleanField(default=False, help_text="Whether this user can edit lead responsible")
    delete_lead = models.BooleanField(default=False, help_text="Whether this user can delete lead")
   
   
    # CRM Locations
    view_all_AdZone = models.BooleanField(default=False, help_text="Whether this user can see all ad-zone.",)
    view_all_area = models.BooleanField(default=False, help_text="Whether this user see all area")
    view_all_zone = models.BooleanField(default=False, help_text="Whether this user see all zone")
    view_all_sector = models.BooleanField(default=False, help_text="Whether this user see all sector")
    view_all_ownership = models.BooleanField(default=False, help_text="Whether this user see all ownership")

    delete_listing = models.BooleanField(default=False, help_text="Whether this user can delete listing")
    confirm_listing = models.BooleanField(default=False, help_text="Whether this user can confirm listing")


    # CRM LISTING
    view_all_listing = models.BooleanField(default=False, help_text="Whether this user can see all lesting.",)
    view_my_listing = models.BooleanField(default=False, help_text="Whether this user see his listing")
    create_new_listing = models.BooleanField(default=False, help_text="Whether this user can create a new listing")
    update_listing = models.BooleanField(default=False, help_text="Whether this user can edit all listing")
    delete_listing = models.BooleanField(default=False, help_text="Whether this user can delete listing")
    confirm_listing = models.BooleanField(default=False, help_text="Whether this user can confirm listing")
   
    dashboard_all_listing = models.BooleanField(default=False, help_text="Whether this user can see dashboard all listing")
    dashboard_my_listing = models.BooleanField(default=False, help_text="Whether this user can see dashboard my listing")
    
    view_all_listing_owners = models.BooleanField(default=False, help_text="Whether this user can see all listing owners.",)
    view_my_listing_owners = models.BooleanField(default=False, help_text="Whether this user can see his listing owners.",)
    create_new_listing_owners = models.BooleanField(default=False, help_text="Whether this user can create a new listing owners")
    update_listing_owners = models.BooleanField(default=False, help_text="Whether this user can edit all lead listing owners")
    delete_listing_owners = models.BooleanField(default=False, help_text="Whether this user can delete all lead listing owners")
    
    ############## Listing Agent Summary
    view_all_agent_listing = models.BooleanField(default=False, help_text="Whether this user can see agent listing .",)
    view_all_agent_listing_summary = models.BooleanField(default=False, help_text="Whether this user can see agent listing summary.",)
    create_new_listing_agent = models.BooleanField(default=False, help_text="Whether this user can create a new listig agent")
    update_listing_agent = models.BooleanField(default=False, help_text="Whether this user can edit all lead listing agent")
    delete_listing_agent = models.BooleanField(default=False, help_text="Whether this user can delete all lead listing agent")
      
    
    # Archive Owners
    view_all_archive_owners = models.BooleanField(default=False, help_text="Whether this user can see all archive owner.",)
    view_my_archive_owners = models.BooleanField(default=False, help_text="Whether this user see his responsibility archive owner")
    create_bulk_archive_owners = models.BooleanField(default=False, help_text="Whether this user can create bulk archive owner")
    update_bulk_responsibility_archive_owners = models.BooleanField(default=False, help_text="Whether this user can edit bulk responsibility archive owner")
    delete_bulk_archive_owners = models.BooleanField(default=False, help_text="Whether this user can delete bulk archive owner")
    
    # Archive Properties
    view_all_archive_properties = models.BooleanField(default=False, help_text="Whether this user can see all archive properties.",)
    view_my_archive_properties = models.BooleanField(default=False, help_text="Whether this user see his responsibility archive properties")
    create_bulk_archive_properties = models.BooleanField(default=False, help_text="Whether this user can create bulk archive properties")
    update_bulk_responsibility_archive_properties = models.BooleanField(default=False, help_text="Whether this user can edit bulk responsibility")
    delete_bulk_archive_properties = models.BooleanField(default=False, help_text="Whether this user can delete bulk archive properties")
    
    # Permit Numbers
    view_all_permit_numbers = models.BooleanField(default=False, help_text="Whether this user can see all permit numbers.",)
    create_new_permit_number = models.BooleanField(default=False, help_text="Whether this user can create a new permit number")
    update_permit_number = models.BooleanField(default=False, help_text="Whether this user can edit permit number")
    delete_permit_number = models.BooleanField(default=False, help_text="Whether this user can delete permit number")
    
    # Interviews
    view_all_interviews = models.BooleanField(default=False, help_text="Whether this user can see all interviews.",)
    create_new_interview = models.BooleanField(default=False, help_text="Whether this user can create a new interview")
    update_interview = models.BooleanField(default=False, help_text="Whether this user can edit an interview")
    delete_interview = models.BooleanField(default=False, help_text="Whether this user can delete interview")


    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Permission"
        verbose_name_plural = "Permissions"

    def __str__(self):
        enabled = [
            f.name
            for f in self._meta.fields
            if isinstance(f, models.BooleanField) and getattr(self, f.name)
        ]
        return f"Permission #{self.pk} — {', '.join(enabled) or 'none'}"




class Profile(models.Model):
    # ---------- Role ----------
    USER = 'user'
    LISTING = 'listing'
    AGENT = 'agent'
    MANAGER = 'manager'

    ROLE_CHOICES = [
        ('test_account_sales', 'Test Account Sales'),
        ('test_account_leasing', 'Test Account Leasing'),
        ('test_account_listing', 'Test Account Listing'),
        ('user', 'User'),
        ('listing', 'Listing'),
        ('listing_agent', 'Listing Agent'),
        ('sales_agent', 'Sales Agent'),
        ('leasing_agent', 'Leasing Agent'),
        ('sales_leasing_agent', 'Sales Leasing Agent'),
        ('super_agent', 'Super Agent'),
        ('manager', 'Manager'),
        ('admin', 'Admin'),
        ('owner', 'Owner'),
    ]

    # ---------- Activity Status ----------
    # ✅ Removed LOGGED_IN and LOGGED_OUT. 
    # Users are either ONLINE when logged in, PAUSE on break, or OFFLINE when out.
    ONLINE = 'online'
    PAUSE = 'pause'
    OFFLINE = 'offline'

    STATUS_CHOICES = [
        (ONLINE, 'Online'),
        (PAUSE, 'Pause'),
        (OFFLINE, 'Offline'),
    ]

    # ---------- Fields ----------
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    image = models.ImageField(upload_to='profiles/', null=True, blank=True)
    role = models.CharField(max_length=50, choices=ROLE_CHOICES, default=USER)

    status = models.CharField(
        max_length=15, choices=STATUS_CHOICES, default=OFFLINE,
    )

    # Timestamps
    last_login_at = models.DateTimeField(null=True, blank=True)
    last_logout_at = models.DateTimeField(null=True, blank=True)
    last_seen_at = models.DateTimeField(null=True, blank=True)
    last_pause_at = models.DateTimeField(null=True, blank=True)

    # Session tracking
    current_session_key = models.CharField(
        max_length=40, null=True, blank=True,
    )

    # ---------- Aggregated durations (in seconds) ----------
    total_online_seconds = models.BigIntegerField(default=0)
    total_pause_seconds = models.BigIntegerField(default=0)
    total_offline_seconds = models.BigIntegerField(default=0)
    # total_logged_out_seconds = models.BigIntegerField(default=0) # Optional: keep if you still track it, otherwise remove.

    class Meta:
        verbose_name = "Profile"
        verbose_name_plural = "Profiles"
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["role"]),
        ]

    def __str__(self):
        return f"{self.user.username} ({self.get_status_display()})"

    # ---------- Duration helpers ----------
    @property
    def total_online_days(self):
        return round(self.total_online_seconds / 86400, 2)

    @property
    def total_pause_days(self):
        return round(self.total_pause_seconds / 86400, 2)

    @property
    def total_offline_days(self):
        return round(self.total_offline_seconds / 86400, 2)

    # ---------- Status helpers ----------
    def mark_online(self, session_key=None):
        """ 
        ✅ Used when user logs in OR resumes from pause.
        Directly sets status to ONLINE.
        """
        self.status = self.ONLINE
        # If this is a fresh login (no last_login_at yet for this session)
        if session_key:
            self.last_login_at = timezone.now()
            self.current_session_key = session_key
            
        self.last_seen_at = timezone.now()
        
        # Build update fields dynamically
        update_fields = ["status", "last_seen_at"]
        if session_key:
            update_fields.extend(["last_login_at", "current_session_key"])
            
        self.save(update_fields=update_fields)

    def mark_pause(self):
        """ Used when user goes on a break. """
        self.status = self.PAUSE
        self.last_pause_at = timezone.now()
        self.save(update_fields=["status", "last_pause_at"])

    def mark_offline(self):
        """ 
        ✅ Used when user logs out OR disconnects.
        Directly sets status to OFFLINE.
        """
        self.status = self.OFFLINE
        self.last_logout_at = timezone.now()
        self.current_session_key = None
        self.save(update_fields=[
            "status", "last_logout_at", "current_session_key",
        ])


##############################################################
# DailyWorkLog
##############################################################

class DailyWorkLog(models.Model):
    """
    One record per user per day. Tracks that day's work session.
    """
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="daily_work_logs"
    )
    date = models.DateField()                     # the day this log belongs to

    # Times (local time)
    clock_in = models.DateTimeField(null=True, blank=True)
    clock_out = models.DateTimeField(null=True, blank=True)

    # Durations in seconds
    break_seconds = models.BigIntegerField(default=0)
    total_work_seconds = models.BigIntegerField(default=0)

    # Reason / metadata
    REASON_AUTO = "auto"
    REASON_MANUAL = "manual"
    REASON_CHOICES = [
        (REASON_AUTO, "Auto checked out"),
        (REASON_MANUAL, "Manual"),
    ]
    reason_for_change = models.CharField(
        max_length=20, choices=REASON_CHOICES, default=REASON_AUTO
    )

    class Meta:
        unique_together = ("user", "date")
        ordering = ["-date"]
        indexes = [
            models.Index(fields=["user", "date"]),
            models.Index(fields=["date"]),
        ]

    def __str__(self):
        return f"{self.user.username} — {self.date}"

    # ---------- Duration helpers ----------
    @property
    def total_work_hours(self):
        """ Returns the total work time formatted as Hours and Minutes (e.g., '8h 30m') """
        h = self.total_work_seconds // 3600
        m = (self.total_work_seconds % 3600) // 60
        return f"{h}h {m}m"

    @property
    def break_hours(self):
        """ Returns the total break time formatted as Hours and Minutes """
        h = self.break_seconds // 3600
        m = (self.break_seconds % 3600) // 60
        return f"{h}h {m}m"


class WorkLogComment(models.Model):
    """
    Comments attached to a daily work log.
    """
    log = models.ForeignKey(
        DailyWorkLog, on_delete=models.CASCADE, related_name="comments"
    )
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.author.username}: {self.text[:40]}"


#####Py Helper (Utility) Function#############
def get_or_create_today_log(user):
    today = timezone.localdate()
    now = timezone.now()
    
    # 1. Get or create the log for today
    log, created = DailyWorkLog.objects.get_or_create(
        user=user, 
        date=today, 
        defaults={"clock_in": now}
    )
    
    # 2. If they are logging back in on the same day (already created)
    if not created:
        # ✅ Clear the clock_out so they show as actively working again
        if log.clock_out is not None:
            log.clock_out = None
        
        # If for some reason clock_in was never set, set it now
        if log.clock_in is None:
            log.clock_in = now
            
        log.reason_for_change = DailyWorkLog.REASON_AUTO
        log.save(update_fields=["clock_out", "clock_in", "reason_for_change"])

    return log


###############################################################
# Ad lead | end-to-end solution. 
###############################################################
# ✅ 1. Model to store the page design (Image, Title, Address)
class LandingPageConfig(models.Model):
    title = models.CharField(max_length=200, default="ALAIN العين")
    # hero_image_url = models.URLField(max_length=500, help_text="URL to the main background image")
    # ✅ CHANGED: Use ImageField instead of URLField
    hero_image = models.ImageField(upload_to='landing_pages/', blank=True, null=True)
    address = models.CharField(max_length=255, blank=True, null=True)
    description = models.TextField(blank=True, null=True, default="Learn more by providing your info below.")
    show_budget_field = models.BooleanField(default=True)
    show_bedrooms_field = models.BooleanField(default=True)
    
    def __str__(self):
        return self.title

# ✅ 2. Your existing AdLead Model
class AdLead(models.Model):
    
     # ✅ ADD THESE FIELDS
    STATUS_CHOICES = [
        ('new', 'New'),
        ('contacted', 'Contacted'),
        ('qualified', 'Qualified'),
        ('closed', 'Closed'),
    ]
    
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(blank=True, null=True)
    phone_number = models.CharField(max_length=20)
    
    estimated_budget = models.CharField(max_length=100, blank=True, null=True)
    bedrooms_interested = models.CharField(max_length=50, blank=True, null=True)
    purchase_timeframe = models.CharField(max_length=100, blank=True, null=True)
    contact_preference = models.CharField(max_length=100, blank=True, null=True)
    
    campaign_name = models.CharField(max_length=100, default="Four Seasons Saadiyat")
    source = models.CharField(max_length=50, default="Facebook Ads")
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    last_contacted = models.DateTimeField(blank=True, null=True)

    fb_lead_id = models.CharField(max_length=100, unique=True, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.phone_number}"
###############################################################
# Bank Model
###############################################################



###############################################################
# CRM / SOURCE
###############################################################
class Source(models.Model):
    name = models.CharField(max_length=100, unique=True, help_text="name of the source")
    description = models.CharField(max_length=255, blank=True, help_text="description of the source")

    def __str__(self):
        return self.name

############################################################
# CRM / LEAD
############################################################

class Lead(models.Model):
    
    # 1. Foreign key to Profile (Responsible Person)
    stage = models.CharField(
        max_length=50,
        default='fresh_lead',
        db_index=True, # Good for filtering in the Kanban board
        help_text="Current stage of the lead"
    )
    # source = models.ForeignKey('Source', on_delete=models.SET_NULL, null=True, blank=True, related_name='source_leads')  # unchanged, stays empty for now
    source = models.CharField(max_length=200, blank=True, null=True, help_text="leads_source")
    source_name = models.CharField(max_length=200, blank=True, null=True, help_text="Temporary: source as text")  # ✅ NEW
    responsible = models.ForeignKey('Profile', on_delete=models.SET_NULL, null=True, blank=True, related_name='responsible_leads', help_text="The person responsible for this lead")
    observe = models.ForeignKey('Profile', on_delete=models.SET_NULL, null=True, blank=True, related_name='observe_leads', help_text="The person observe for this lead")
    
    # 2. LEAD DETAILS (Now with unique constraints)
    name = models.CharField(max_length=200, unique=True, blank = True, null = True, help_text="Name / الاسم")
    
    phone = models.CharField(max_length=200, unique=True, blank=True, null=True, help_text="Phone / هاتف")
    phone1 = models.CharField(max_length=200, unique=True, blank=True, null=True, help_text="Phone 1 / هاتف")
    phone2 = models.CharField(max_length=200, unique=True, blank=True, null=True, help_text="Phone 2 / هاتف")
    
    whatsapp_tracking_link = models.CharField(max_length=200, blank=True, null=True, help_text="What's up traking link")
    email = models.CharField(max_length=200, unique=True, blank=True, null=True, help_text="E-mail / بريد إلكتروني")
    
    last_communication_date = models.DateField(blank=True, null=True, help_text="Last Communication Date")
    nationality = models.CharField(max_length=200, blank=True, null=True, help_text="Nationality / الجنسية")
    language = models.CharField(max_length=200, blank=True, null=True, help_text="Language / اللغة")
    lead_type = models.CharField(max_length=200, blank=True, null=True, help_text="Service / طبيعة الخدمة")
    
    # 3. SELECTIONS FIELDS / Service Type and Other Details
    type = models.CharField(max_length=200, blank=True, null=True, help_text="Type / طبيعة الخدمة / سكني - تجاري")
    service_type = models.CharField(max_length=200, blank=True, null=True, help_text="Service / طبيعة الخدمة / Leasing, sales")
    off_plan_or_resale = models.CharField(max_length=200, blank=True, null=True, help_text="Service / طبيعة الخدمة / resale, resell off plan")
    
    # 4. SELECTIONS FIELDS / Property fields
    property_type = models.CharField(max_length=200, blank=True, null=True, help_text="Property Type / نوع العقار / apartment, vila , farm")
    furnishing_type = models.CharField(max_length=200, blank=True, null=True, help_text="Furnished, Unfurnished")
    
    no_of_bedrooms = models.CharField(max_length=200, blank=True, null=True, help_text="No of Bedrooms / كم عدد الغرف")
    no_of_bathrooms = models.CharField(max_length=200, blank=True, null=True, help_text="No of Bathrooms / عدد الحمامات")
    amenities = models.CharField(max_length=200, blank=True, null=True, help_text="Amenities / المرافق")
    
    # 5. Comments and Locations
    location = models.CharField(max_length=200, blank=True, null=True, help_text="Location / الموقع")    
    comment = models.CharField(max_length=200, blank=True, null=True, help_text="Comment / تعليق")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    reassigned_at = models.DateTimeField(auto_now_add=True)

    #You should select Option 1 (Provide a one-off default now).

    # Here is exactly what you should do:
    # Type 1 and press Enter.
    # Django will then ask you: Please enter the default value as valid Python.
    # Type timezone.now() and press Enter.

    class Meta:
        verbose_name = "Lead"
        verbose_name_plural = "Leads"
        ordering = ['-created_at']

    def __str__(self):
        return self.name

    # Optional: A helper method to easily display the source description in your templates/admin
    @property
    def source_description(self):
        if self.source:
            return self.source.description
        return "No description available"



class Comment(models.Model):
    # ONLY Foreign Key to Lead
    lead = models.ForeignKey(
        'Lead', 
        on_delete=models.CASCADE, 
        related_name='comments', 
        help_text="The lead this comment belongs to"
    )
    
    # Comment Data
    text = models.TextField(help_text="The comment content")
    is_pinned = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Comment on {self.lead.name}"




class Activity(models.Model):
    # 1. Foreign Keys
    lead = models.ForeignKey(
        'Lead', 
        on_delete=models.CASCADE, 
        related_name='activities', 
        help_text="The lead this activity belongs to"
    )
    
    # 2. Activity Details
    title = models.CharField(
        max_length=200, 
        help_text="Type of activity (e.g., Contact customer, Meeting)"
    )
    description = models.TextField(
        blank=True, 
        null=True, 
        help_text="Things to do / Details"
    )
    
    # 3. Time & Deadlines
    deadline = models.DateTimeField(
        help_text="The date and time the activity is due"
    )
    
    # 4. Status
    is_completed = models.BooleanField(
        default=False, 
        help_text="Check if the activity is completed"
    )
    
    # 5. System Fields
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Activity"
        verbose_name_plural = "Activities"
        ordering = ['deadline'] # Orders by the nearest deadline

    def __str__(self):
        return f"{self.title} for {self.lead.name}"

 
#######################################################
#=====================================
# CRM LISTING

#######################################################
# Converted the OwnerType(models.TextChoices) enum into a plain list of tuples (INDIVIDUAL /

class CrmOwner(models.Model):

    # ✅ OWNER_TYPE choices (list-of-tuples style)
    OWNER_TYPE = [
        ('individual', 'Individual'),
        ('company', 'Company'),
    ]

    # --- Type / Identity ---
    owner_type = models.CharField(
        _("owner type"),
        max_length=20,
        choices=OWNER_TYPE,
        default='individual',
        db_index=True,
    )
    name = models.CharField(
        _("owner name"),
        max_length=200,
        unique=True,
        null=True,
        blank=True,
        help_text=_("Owner full name or company name"),
    )
    company = models.CharField(_("company"), max_length=200, blank=True, null=True)
    nationality = models.CharField(_("nationality"), max_length=200, blank=True, null=True)
    birth_date = models.DateField(_("birth date"), null=True, blank=True)

    # --- Contact ---
    phone = models.CharField(_("phone"), max_length=32, unique=True, help_text=_("Primary phone / هاتف"),)
    phone1 = models.CharField(_("phone 1"), max_length=32, unique=True, null=True, blank=True, help_text=_("Phone 1 / هاتف"),)
    phone2 = models.CharField(_("phone 2"), max_length=32, unique=True, null=True, blank=True, help_text=_("Phone 2 / هاتف"),)
    email = models.EmailField(_("email"), max_length=254, unique=True, null=True, blank=True, help_text=_("E-mail / بريد إلكتروني"),)

    # --- Address ---
    country = models.CharField(_("country"), max_length=200, blank=True, null=True)
    address = models.CharField(_("address"), max_length=255, blank=True, null=True)

    # --- No of Units regarding to CrmListing model
    last_followup_date = models.DateField(null=True,  blank=True, help_text="Date of last communication with the owner")

    # --- Audit ---
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    created_by = models.ForeignKey('Profile',on_delete=models.SET_NULL, null=True, blank=True, related_name='created_by', help_text="The person who enter the owner",)
    updated_by = models.ForeignKey('Profile',on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_by', help_text="The person who update the owner",)
    
    class Meta:
        verbose_name = _("CRM owner")
        verbose_name_plural = _("CRM owners")
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=["owner_type"]),
            models.Index(fields=["name"]),
            models.Index(fields=["country"]),
        ]
        constraints = [
            models.CheckConstraint(
                # check=~models.Q(phone1=""),
                condition=~models.Q(phone1=""),
                name="crmowner_phone1_not_blank",
            ),
            models.CheckConstraint(
                # check=~models.Q(phone2=""),
                condition=~models.Q(phone2=""),
                name="crmowner_phone2_not_blank",
            ),
            models.CheckConstraint(
                # check=~models.Q(email=""),
                condition=~models.Q(email=""),
                name="crmowner_email_not_blank",
            ),
        ]

    def __str__(self):
        return self.name or self.phone or f"CrmOwner#{self.pk}"



class OwnersActivity(models.Model):
    owner = models.ForeignKey(
        "CrmOwner", on_delete=models.CASCADE,
        related_name="activities",
        help_text="The owner this reminder belongs to",
    )
    title = models.CharField(
        max_length=200,
        help_text="Reminder subject (e.g., 'Call owner re: price')",
    )
    description = models.TextField(
        blank=True, null=True,
        help_text="What to do / notes",
    )
    deadline = models.DateTimeField(
        help_text="When to remind me to contact the owner",
    )
    is_completed = models.BooleanField(
        default=False,
        help_text="Check when the reminder has been handled",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Owner reminder"
        verbose_name_plural = "Owner reminders"
        ordering = ["deadline"]
        indexes = [
            models.Index(fields=["owner", "deadline"]),
            models.Index(fields=["is_completed", "deadline"]),  # for "my open reminders"
        ]

    def __str__(self):
        return f"{self.title} for {self.owner}"



class ArchiveOwner(models.Model):
    # ✅ OWNER_TYPE choices (list-of-tuples style)
    OWNER_TYPE = [
        ('individual', 'Individual'),
        ('company', 'Company'),
    ]

    # --- Type / Identity ---
    owner_type = models.CharField(_("owner type"),max_length=20, choices=OWNER_TYPE, default='individual', db_index=True,)
    name = models.CharField(_("owner name"), max_length=200, null=True, blank=True, help_text=_("Owner full name or company name"),)
    company = models.CharField(_("company"), max_length=200, blank=True, null=True)
    # --- Contact ---
    phone = models.CharField(_("phone"), max_length=32, null=True, blank=True,help_text=_("Primary phone / هاتف"),)
    # --- Property Information ---
    property_category = models.CharField(null=True, blank=True, max_length=250, help_text="Property Category Commercial/Residential")
    property_offer = models.CharField(null=True, blank=True, max_length=250, help_text="Offer of property Sale/Rent")
    sale_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True)
    rent_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True)
    # ✅ KEPT UNIQUE on Unit and Reference
    unit_no = models.CharField(unique=True, null=True, blank=True, max_length=250, help_text="Unit number or identifier")
    refrence_no = models.CharField(unique=True, null=True, blank=True, max_length=250, help_text="Refrence number")
    
    municipality = models.CharField(_("municipality"), max_length=255, blank=True, null=True) 
    municipality_no = models.CharField(_("municipality"), max_length=255, blank=True, null=True) 
    zone = models.CharField(_("municipality"), max_length=255, blank=True, null=True)
    plot_no = models.CharField(_("municipality"), max_length=255, blank=True, null=True)
    land_no = models.CharField(_("municipality"), max_length=255, blank=True, null=True)
    road_name = models.CharField(_("municipality"), max_length=255, blank=True, null=True)
    plot_address = models.CharField(_("municipality"), max_length=255, blank=True, null=True)
    
    area = models.CharField(_("area"), max_length=255, blank=True, null=True)
    community = models.CharField(_("community"), max_length=255, blank=True, null=True)
    sub_community = models.CharField(_("sub community"), max_length=255, blank=True, null=True)
    property_location = models.URLField(null=True, blank=True, max_length=1000, help_text="Link to property location (e.g., Google Maps URL)")
   
    description = models.TextField(blank=True, null=True, help_text="Things to do / Description")
    remarks = models.CharField(null=True, blank=True, max_length=250, help_text="Remarks")
    
    last_communication_date = models.DateField(null=True,  blank=True, help_text="Date of last communication with the owner")

    # --- Assigned ---
    listing_source = models.CharField(_("listing source"), max_length=255, blank=True, null=True)
    updated_by = models.CharField(_("Updated by"), max_length=255, blank=True, null=True)
    responsibility = models.ForeignKey('Profile', on_delete=models.SET_NULL, null=True, blank=True, related_name='responsible_archive_owners', help_text="The person who responsible the owner",)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    
    
    created_by = models.ForeignKey(
        'Profile', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='created_archive_owners', 
        help_text="The person who entered the owner",
    )
    
    class Meta:
        verbose_name = _("Archive Owner")
        verbose_name_plural = _("Archive Owners")
        ordering = ("-created_at",)
        
        indexes = [
            models.Index(fields=["owner_type"]),
            models.Index(fields=["name"]),
            # ⚠️ Removed 'country' index because the field doesn't exist in your model
        ]

    # class Meta:
    #     indexes = [
    #         models.Index(fields=['-created_at'], name='ao_created_idx'),
    #         models.Index(fields=['last_communication_date'], name='ao_lastcomm_idx'),

    #         GinIndex(name='ao_name_trgm', fields=['name'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_company_trgm', fields=['company'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_phone_trgm', fields=['phone'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_unit_trgm', fields=['unit_no'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_ref_trgm', fields=['refrence_no'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_area_trgm', fields=['area'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_comm_trgm', fields=['community'], opclasses=['gin_trgm_ops']),
    #         GinIndex(name='ao_subcomm_trgm', fields=['sub_community'], opclasses=['gin_trgm_ops']),
    #     ]
        
        # ⚠️ Commented out because phone1, phone2, and email are not defined in your model.
        # Uncomment them ONLY after you add those fields back.
        #
        # constraints = [
        #     models.CheckConstraint(
        #         check=~models.Q(phone1=""),
        #         name="archive_owner_phone1_not_blank",
        #     ),
        #     models.CheckConstraint(
        #         check=~models.Q(phone2=""),
        #         name="archive_owner_phone2_not_blank",
        #     ),
        #     models.CheckConstraint(
        #         check=~models.Q(email=""),
        #         name="archive_owner_email_not_blank",
        #     ),
        # ]

    def __str__(self):
        return self.name or self.phone or f"ArchiveOwner#{self.pk}"


    # ad_zone = models.CharField(_("ad_zone"), max_length=255, blank=True, null=True,help_text="Island, External, Internal")
    # area = models.CharField(_("area"), max_length=255, blank=True, null=True,help_text="Alreem island")
    # zone = models.CharField(_("zone"), max_length=255, blank=True, null=True,help_text="Marina square / community")
    # sector = models.CharField(_("sector"), max_length=255, blank=True, null=True, help_text="Sub zone/Ocean square/ subcommunity")
    
    # ownership = models.CharField(_("ownership"), max_length=255, blank=True, null=True,help_text="Freehold, Offplan, Private")
    # project_name = models.CharField(max_length=250, blank=True, null=True, help_text="Project name in offplan")

    # # --- Property Details ------
    # road_name = models.CharField(_("road name"), max_length=255, blank=True, null=True)
    # land_no = models.CharField(_("road name"), max_length=255, blank=True, null=True)
    # plot_no = models.CharField(_("plot number"), max_length=255, blank=True, null=True)
    # plot_address = models.CharField(_("plot number"), max_length=255, blank=True, null=True)



class ArchiveProperty(models.Model):
    # --- Owner Information ---
    phone = models.CharField(
        _("phone"), 
        max_length=32, 
        null=True, 
        blank=True,
        help_text=_("Primary phone / هاتف"),
    )
    name = models.CharField(
        _("owner name"), 
        max_length=200, 
        null=True, 
        blank=True, 
        help_text=_("Owner full name or company name"),
    )
    
    # --- Property Information ---
    property_type = models.CharField(
        null=True, blank=True, max_length=250, 
        help_text="Type of property"
    )
    property_category = models.CharField(
        null=True, blank=True, max_length=250, 
        help_text="Property Category"
    )
    property_offer = models.CharField(
        null=True, blank=True, max_length=250, 
        help_text="Offer of property sale OR rent"
    )
    
    plot_size = models.DecimalField(
        max_digits=10, decimal_places=2, blank=True, null=True, 
        help_text="Size of listing"
    )
    sale_price = models.DecimalField(
        max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,
        help_text="Sale price"
    )
    rent_price = models.DecimalField(
        max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,
        help_text="Rent price"
    )
    
    # --- Location Details ---
    municipality = models.CharField(
        _("municipality"), max_length=255, blank=True, null=True
    )
    # البلديه
    zone = models.CharField(
        _("zone"), max_length=255, blank=True, null=True
    )
    # المنطقه
    sector = models.CharField(
        _("sector"), max_length=255, blank=True, null=True
    )
    # الحوض
    road_name = models.CharField(
        _("road name"), max_length=255, blank=True, null=True
    )
    land_no = models.CharField(
        _("land number"), max_length=255, blank=True, null=True
    )
    # رقم الارض
    
    plot_no = models.CharField(
        _("plot number"), max_length=255, blank=True, null=True
    )
    # رقم القطعه
   
    plot_address = models.CharField(
        _("plot address"), max_length=255, blank=True, null=True
    )
    # عنوان القسيمه

    # --- Description & Notes ---
    description = models.TextField(
        blank=True, null=True, help_text="Things to do / Description"
    )
    remarks = models.CharField(
        null=True, blank=True, max_length=250, help_text="Remarks"
    )

    # --- Assignment / Audit ---
    responsibility = models.ForeignKey(
        'Profile', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='responsible_archive_properties', 
        help_text="The person who is responsible for the property",
    )
    
    listing_source = models.CharField(
        _("listing source"), max_length=255, blank=True, null=True
    )
    updated_by = models.CharField(
        _("Updated by"), max_length=255, blank=True, null=True
    )
    
    created_by = models.ForeignKey(
        'Profile', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='created_archive_properties', 
        help_text="The person who entered the property",
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _("Archive Property")
        verbose_name_plural = _("Archive Properties")
        ordering = ("-created_at",)
        
        indexes = [
            models.Index(fields=["phone"]),
            models.Index(fields=["name"]),
            models.Index(fields=["property_type"]),
            models.Index(fields=["property_category"]),
            models.Index(fields=["property_offer"]),
        ]

    def __str__(self):
        return self.name or self.phone or self.plot_no or f"ArchiveProperty#{self.pk}"




# Permit Number

MAX_DEED_SIZE_MB = 10


def title_deed_upload_path(instance, filename):
    """Store as permit_title_deeds/YYYY/MM/<uuid>.<ext>.
    A random name avoids collisions and problems with Arabic or special characters."""
    ext = os.path.splitext(filename)[1].lower()
    return f"permit_title_deeds/%Y/%m/{uuid.uuid4().hex}{ext}"


def validate_title_deed_size(f):
    if f.size > MAX_DEED_SIZE_MB * 1024 * 1024:
        raise ValidationError(_("File too large. Maximum size is %(mb)s MB."), params={"mb": MAX_DEED_SIZE_MB})


OFFER = [
        ('sale', 'Sale'),
        ('rent', 'Rent'),
    ]

class PermitNo(models.Model):
    managed_by = models.ForeignKey(
        'Profile',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='managed_permit_numbers',
        help_text="The person responsible for this permit",
    )
    title = models.CharField(
        null=True, blank=True, max_length=250,
        help_text="Tile and description",
    )
    refrence_no = models.CharField(
        unique=True, null=True, blank=True, max_length=250,
        help_text="Reference number",
    )
    permit_no = models.CharField(
        unique=True, null=True, blank=True, max_length=250,
        help_text="Permit number",
    )
    permit_status = models.CharField(null=True, blank=True, max_length=250, help_text="Permit status, Owner's approval/paid",)
    
    property_offer = models.CharField(choices=OFFER, null=True, blank=True, max_length=250, help_text="Offer of property sale OR rent")
    price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True)
    bedrooms = models.PositiveIntegerField(blank=True, null=True)

    title_deed = models.FileField(
        upload_to=title_deed_upload_path,
        null=True,
        blank=True,
        validators=[
            FileExtensionValidator(allowed_extensions=["pdf", "jpg", "jpeg", "png", "webp"]),
            validate_title_deed_size,
        ],
        help_text="Title deed document (PDF or image, max 10 MB)",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    created_by = models.ForeignKey(
        'Profile',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_permit_numbers',
        help_text="The person who entered the record",
    )

    class Meta:
        verbose_name = _("Permit number")
        verbose_name_plural = _("Permit numbers")
        ordering = ("-created_at",)
        constraints = [
            models.CheckConstraint(
                condition=~models.Q(refrence_no=""),
                name="permitno_refrence_no_not_blank",
            ),
            models.CheckConstraint(
                condition=~models.Q(permit_no=""),
                name="permitno_permit_no_not_blank",
            ),
        ]

    def __str__(self):
        return self.permit_no or self.refrence_no or f"PermitNo#{self.pk}"

    def save(self, *args, **kwargs):
        # unique + nullable: store "" as NULL so two blanks don't collide
        self.refrence_no = (self.refrence_no or "").strip() or None
        self.permit_no = (self.permit_no or "").strip() or None

        # When the file is replaced, delete the old one from storage
        if self.pk:
            old = PermitNo.objects.filter(pk=self.pk).only("title_deed").first()
            if old and old.title_deed and old.title_deed != self.title_deed:
                old.title_deed.delete(save=False)
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        deed = self.title_deed
        super().delete(*args, **kwargs)
        if deed:
            deed.delete(save=False)  # remove the file after the row is gone


# Listing 
# 1. lOCATION 
# Location Hierarchy Models
class AdZone(models.Model):
    """Renamed from 'Area' column — top-level geographic zone"""
    name = models.CharField(max_length=255, unique=True)
    code = models.CharField(max_length=20, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name = "Ad Zone"
        verbose_name_plural = "Ad Zones"

    def __str__(self):
        return self.name


class Area(models.Model):
    """Renamed from 'Community' column — belongs to an AdZone"""
    ad_zone = models.ForeignKey(
        AdZone,
        on_delete=models.PROTECT,
        related_name='areas'
    )
    name = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        unique_together = [('ad_zone', 'name')]
        verbose_name = "Area"
        verbose_name_plural = "Areas"

    def __str__(self):
        return f"{self.name} ({self.ad_zone.name})"


class Zone(models.Model):
    """Renamed from 'Subcommunity' column — belongs to an Area"""
    area = models.ForeignKey(
        Area,
        on_delete=models.PROTECT,
        related_name='zones'
    )
    name = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        unique_together = [('area', 'name')]
        verbose_name = "Zone"
        verbose_name_plural = "Zones"

    def __str__(self):
        return f"{self.name} ({self.area.name})"


class Sector(models.Model):
    """New field — optional sub-division of a Zone"""
    zone = models.ForeignKey(
        Zone,
        on_delete=models.PROTECT,
        related_name='sectors',
        null=True,
        blank=True
    )
    name = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name = "Sector"
        verbose_name_plural = "Sectors"

    def __str__(self):
        return self.name


#Ownership' was already registered. Reloading models is not advised as it can lead to inconsistencies,
class Ownership(models.Model):
    """New lookup table — replaces free-text ownership references"""
    name = models.CharField(max_length=255, unique=True)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = "Ownerships"

    def __str__(self):
        return self.name




class View(models.Model):
    name = models.CharField(max_length=255, unique=True)

    class Meta:
        verbose_name = "View"
        verbose_name_plural = "Views"
        ordering = ["name"]

    def __str__(self):
        return self.name

#######Crm Listing

MAX_DEED_SIZE_MB = 10





 
class ListingSource(models.Model):
    name = models.CharField(
        max_length=255,
        unique=True,
        help_text="Source name (e.g. Property Finder, Bayut, Agent, Referral)",
    )
    phone = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Contact phone for the source",
    )

    # ✅ Recommended: audit timestamp (matches other models in the app)
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when the source was created",
    )

    class Meta:
        verbose_name = _("Listing Source")
        verbose_name_plural = _("Listing Sources")
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        return self.name or f"Source #{self.pk}"


#######Crm Listing

MAX_DEED_SIZE_MB = 10



# ---------------------------------------------------------------------------
# Upload paths
#
# IMPORTANT: Every function used as `upload_to=` MUST be defined at module
# level. Django serializes `upload_to` by its dotted path (e.g.
# "brokercity.models.listing_title_deed_upload_path") into the migration file.
#
# A closure (a function returned by another function) has a dotted path like
# "brokercity.models._uuid_upload_path.<locals>._path", which cannot be
# re-imported, and `makemigrations` fails with:
#     ValueError: Could not find function _path in brokercity.models.
#
# So each upload folder gets its own module-level callable below.
# ---------------------------------------------------------------------------

def listing_title_deed_upload_path(instance, filename):
    """
    Store title deeds as:  permit_title_deeds/YYYY/MM/<uuid>.<ext>

    - `%Y` / `%m` MUST be formatted with `strftime` (or f-string :%Y:%m),
      otherwise they become literal folder names.
    - The random uuid avoids collisions and problems with Arabic or
      special characters in the original filename.
    - This name is referenced by historical migrations. Do NOT rename.
    """
    ext = os.path.splitext(filename)[1].lower()
    now = timezone.now()
    return f"permit_title_deeds/{now:%Y}/{now:%m}/{uuid.uuid4().hex}{ext}"


def listing_cover_image_upload_path(instance, filename):
    """Store cover images as:  listings/covers/YYYY/MM/<uuid>.<ext>"""
    ext = os.path.splitext(filename)[1].lower()
    now = timezone.now()
    return f"listings/covers/{now:%Y}/{now:%m}/{uuid.uuid4().hex}{ext}"


def listing_video_upload_path(instance, filename):
    """Store videos as:  listings/videos/YYYY/MM/<uuid>.<ext>"""
    ext = os.path.splitext(filename)[1].lower()
    now = timezone.now()
    return f"listings/videos/{now:%Y}/{now:%m}/{uuid.uuid4().hex}{ext}"


def listing_gallery_image_upload_path(instance, filename):
    """Store gallery images as:  listings/gallery/YYYY/MM/<uuid>.<ext>"""
    ext = os.path.splitext(filename)[1].lower()
    now = timezone.now()
    return f"listings/gallery/{now:%Y}/{now:%m}/{uuid.uuid4().hex}{ext}"


# ---------------------------------------------------------------------------
# Validators
# ---------------------------------------------------------------------------

def listing_validate_title_deed_size(f):
    """Reject title deed files larger than MAX_DEED_SIZE_MB."""
    if f.size > MAX_DEED_SIZE_MB * 1024 * 1024:
        raise ValidationError(
            _("File too large. Maximum size is %(mb)s MB."),
            params={"mb": MAX_DEED_SIZE_MB},
        )



##########################
class ListingRequest(models.Model):
    # ------------------------------------------------------------------
    # Core fields (as provided)
    # ------------------------------------------------------------------
    Reference = models.CharField(max_length=250, blank=True, null=True, help_text="Reference", )
    Title = models.CharField(max_length=250, blank=True, null=True, help_text="Title", )
    Type = models.CharField(max_length=250, blank=True, null=True, help_text="Property Type",)     # corrected help_text — was "Reference")
    Bedrooms = models.CharField(max_length=250,blank=True,null=True,help_text="Bedrooms",)
    Size_sqft = models.CharField(max_length=250, blank=True, null=True, help_text="Size (sqft)",)
    Price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), blank=True, null=True,)
    Handover = models.CharField(max_length=250, blank=True, null=True, help_text="Handover",)
    Property_status = models.CharField(max_length=250, blank=True, null=True, help_text="Status of property",)

    # ------------------------------------------------------------------
    # Standard audit fields (recommended)
    # ------------------------------------------------------------------
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when the request was created",
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when the request was last updated",
    )

    class Meta:
        verbose_name = _("Listing Request")
        verbose_name_plural = _("Listing Requests")
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=["Reference"]),
            models.Index(fields=["Property_status"]),
            models.Index(fields=["Type"]),
        ]

    def __str__(self):
        return self.Reference or self.Title or f"Request {self.pk}"






class CrmListing(models.Model):
    
    # ------------------------------------------------------------------
    # Choices
    # -----Exclusive-------------------------------------------------------------

    STATUS_CHOICES = [
        ('draft', 'Draft'),
        # ('pending_approval', 'Pending Approval'),
        ('live', 'Live'),
        ('sold', 'Sold'),
        ('rented', 'Rented'),
        ('under_mou', 'Under MOU'),
        ('under_reservation', 'Under Reservation'),
    ]
    CATEGORY = [
        ('residential', 'Residential'),
        ('commercial', 'Commercial'),
        ('residential_and_commercial', 'Residential And Commercial'),
        # تصريح تجاري + سكني
        ('agricultural', 'Agricultural'),
        ('industrial', 'Industrial'),
        ('investment', 'Investment'),
    ]
    OFFER = [
        ('sale', 'Sale'),
        ('rent', 'Rent'),
        ('rent_and_sale', 'Rent and Sale'),
    ]

    # ------------------------------------------------------------------
    # Reference — auto-generated if empty, but user can override
    # ------------------------------------------------------------------
    # Mapping tables for building the reference. Keeping them as class
    # attributes makes them easy to extend without touching save().
    #
    # The generated format is:
    #     BC-{OFFER}-{TYPE}-{NUMBER}
    #   e.g.  BC-S-AP-01   (Sale · Apartment · #01)
    #         BC-R-V-03    (Rent · Villa · #03)
    #         BC-SR-TH-07  (Sale & Rent · Townhouse · #07)
    #
    # If the user supplies a custom reference_no in the payload, it is
    # preserved as-is and never overwritten by save().
    # ------------------------------------------------------------------

    REFERENCE_OFFER_MAP = {
        'sale':          'S',
        'rent':          'R',
        'rent_and_sale': 'SR',
    } 

    REFERENCE_TYPE_MAP = {
        'apartment':            'AP',
        'villa':                'V',
        'twin villa':           'TV',
        "Duplex Villa" :        'DV',
        "Commerial Villa" :     'CV',
        'building':             'B',
        'land':                 'L',
        'Commerial land':       'CL',
        'office':               'O',
        'commercial building':  'CB',
        'studio':               'ST',
        'shop':                 'SH',
        'townhouse':            'TH',
        'compound':             'C',
        'farm':                 'F',
        'traditional house':    'TR',
        'penthouse':            'PT',
        "Retail Shop":          'RS',
        "Mausion":              'M',
    }

    # ------------------------------------------------------------------
    # People & Relationships
    # ------------------------------------------------------------------

    created_by = models.ForeignKey(
        'Profile',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='created_listings',
        help_text="The person who created the listing",
    )
    listing_source = models.ForeignKey(
        'Profile',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='sourced_listings',
        help_text="The listing source",
    )
    
    # Listing Owner
    listing_owner = models.ForeignKey(
        'CrmOwner',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='listings',
        help_text="The Owner of listing",
    )
    
    need_followup = models.BooleanField(default=True, help_text="Check the Owner followup date",)
    owner_followup_date = models.DateTimeField(blank=True, null=True)
    #followup_remaining_days # ✅ Keep only the @property (already present)
    confirmed = models.BooleanField(default=False, help_text="Check if the Listing is confirmed",)

    # ------------------------------------------------------------------
    # Reference — NOT unique on the DB level (empty strings allowed),
    # but generated values are practically unique via the increment logic.
    # ------------------------------------------------------------------

    reference_no = models.CharField(max_length=50, blank=True, db_index=True,
        help_text="Auto-generated reference (or user-supplied). "
                  "Format: BC-{OFFER}-{TYPE}-{NUMBER}",
    )

    # ------------------------------------------------------------------
    # Property Overview
    # ------------------------------------------------------------------

    title = models.CharField(max_length=250, default="", help_text="Property view",)
    age = models.CharField(max_length=250, default="", help_text="Property age",)
    view = models.ForeignKey('View', on_delete=models.SET_NULL, null=True, blank=True, related_name='listings', help_text="The unit view",)
    hot_deal = models.BooleanField(default=False, help_text="The Listing is hot deal or not",)
    marketing = models.BooleanField(default=False, help_text="The Listing is need marketing or not",)

    property_offer = models.CharField(choices=OFFER, null=True, blank=True, max_length=250, help_text="Offer of property sale OR rent",)
    property_category = models.CharField(choices=CATEGORY, null=True, blank=True, max_length=250, help_text="Property Category / residential, commercial",)
    property_type = models.CharField(null=True, blank=True, max_length=250, help_text="Type of property / Villa-Land-Apartment",)
    # ------------------------------------------------------------------
    # Spaces
    # ------------------------------------------------------------------
    plot_size = models.CharField(max_length=250, blank=True, null=True, help_text="Plot size of listing (square feet / meters)",)
    built_up_area = models.CharField(max_length=250, blank=True, null=True, help_text="Built-up area of listing (square feet / meters)",)
    Total_area = models.CharField(max_length=250, blank=True, null=True, help_text="Built-up area of listing (square feet / meters)",)
    # ------------------------------------------------------------------
    # Pricing — Sale
    # ------------------------------------------------------------------
    original_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True, help_text="In case offplan")
    selling_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,)
    selling_price_sqft = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,)
    payment_method = models.CharField(max_length=250, blank=True, null=True, help_text="Payment method of listing",)
    
    # ------------------------------------------------------------------
    # Pricing — Rent
    # ------------------------------------------------------------------

    rent_price = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,)
    rent_price_yearly = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,)
    rent_type = models.CharField(max_length=250, blank=True, null=True, help_text="Type of rent (e.g., Monthly, Yearly)",)
    
    # ownership = models.ForeignKey(Ownership, on_delete=models.PROTECT, related_name='properties', null=True, blank=True, help_text="Private, Offplan means (primary), Resale means (secondry)-Resale_offplan means (secondry), New Launch",)
    unit_type = models.CharField(max_length=250, null=True, blank=True, help_text="Private, Offplan means (primary), Resale means (secondry)-Resale_offplan means (secondry), New Launch",)
    unit_type_status = models.CharField(max_length=250, null=True, blank=True, help_text="offplan(primary,primarysecondry) | resale(ready, resale_offplan)",)
    tenure = models.CharField(max_length=250, null=True, blank=True, help_text="freehold, leasehold",)

    project_name = models.CharField(max_length=250, blank=True, null=True, help_text="Project name in off-plan",)
    project_stage = models.CharField(max_length=250, blank=True, null=True, help_text="Stage on project",)
    developer_name = models.CharField(max_length=250, blank=True, null=True, help_text="Developer name",)     
    handover = models.CharField(null=True, blank=True, max_length=250, help_text="Q4 2026, Q4 2028, Q4 2027",)
    payment_plan = models.CharField(null=True, blank=True, max_length=250, help_text="30-70% paid 30%",)
    service_charge = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'), blank=True, null=True,)

    # ------------------------------------------------------------------
    # Category / Offer / Status
    # ------------------------------------------------------------------

    property_status = models.CharField(choices=STATUS_CHOICES, null=True, blank=True, max_length=250,
        help_text="Status of property / draft live sold rented under mou under reservation",
    )

    empty = models.BooleanField(default=False, help_text="The Listing is need marketing or not",)
    occupied = models.BooleanField(default=False, help_text="The Listing is need marketing or not",)
    evacuation_date = models.DateField(null=True, blank=True, help_text="Date from")

 
    #property  (offplan primmary, secondery, Ready)
    # ------------------------------------------------------------------
    # Unit / Rooms
    # ------------------------------------------------------------------

    unit_no = models.CharField(unique=True, null=True, blank=True, max_length=250, help_text="Unit number or identifier",)
    floor = models.CharField(max_length=250, blank=True, null=True, help_text="Floor", )
    bedrooms = models.PositiveIntegerField(blank=True, null=True)
    bathrooms = models.PositiveIntegerField(blank=True, null=True)
    parking = models.PositiveIntegerField(blank=True, null=True)
    furnished = models.CharField(max_length=250, blank=True, null=True, help_text="Furniture status of listing", )

    # ------------------------------------------------------------------
    # Location (text)
    # ------------------------------------------------------------------

    municipality_no = models.CharField(_("municipality_no"), max_length=255, blank=True, null=True,)
    municipality = models.CharField(_("municipality"), max_length=255, blank=True, null=True, help_text="Abu Dhabi",)

    # ------------------------------------------------------------------
    # Location (FK hierarchy: AdZone -> Area -> Zone -> Sector)
    # ------------------------------------------------------------------

    ad_zone = models.ForeignKey(AdZone, on_delete=models.PROTECT, related_name='properties', null=True, blank=True, help_text="External, Internal, Island",)
    area = models.ForeignKey(Area, on_delete=models.PROTECT, related_name='properties', null=True, blank=True, help_text="Al Reem Island",)
    zone = models.ForeignKey(Zone, on_delete=models.PROTECT, related_name='properties', null=True, blank=True, help_text="Marina Square",)
    sector = models.ForeignKey(Sector, on_delete=models.PROTECT, related_name='properties', null=True, blank=True, help_text="Sub zone / Ocean Square / sub-community",)
    
    # ------------------------------------------------------------------
    # Property Details
    # ------------------------------------------------------------------

    road_name = models.CharField(_("road name"),max_length=255, blank=True, null=True, )
    land_no = models.CharField(_("land no"), max_length=255, blank=True, null=True,)
    plot_no = models.CharField(_("plot number"), max_length=255, blank=True, null=True,)
    plot_address = models.CharField(_("plot address"), max_length=255, blank=True, null=True,)

    location_text = models.CharField(max_length=255, blank=True, null=True, help_text="Human-readable location string",)
    location_url = models.URLField(null=True, blank=True, max_length=1000, help_text="Link to property location (e.g. Google Maps URL)",)

    # ------------------------------------------------------------------
    # Description
    # ------------------------------------------------------------------

    title_description = models.CharField(max_length=350, blank=True, null=True, help_text="Title of the description",)
    description = models.TextField(blank=True, null=True, help_text="Things to do / Details",)
    notes = models.CharField(max_length=350, blank=True, null=True, help_text="Notes of the description",)

    # ------------------------------------------------------------------
    # Legal / Permit
    # ------------------------------------------------------------------

    permit_type = models.CharField(max_length=200, blank=True, null=True, help_text="Permit type", )
    permit_no = models.CharField(unique=True, max_length=200, blank=True, null=True, help_text="Permit No.",)
    permit_status = models.CharField(max_length=200, blank=True, null=True, help_text="Permit Status / paid / approved / ...",)
    title_deed = models.FileField(
        upload_to=listing_title_deed_upload_path,
        null=True, blank=True,
        validators=[
            FileExtensionValidator(
                allowed_extensions=["pdf", "jpg", "jpeg", "png", "webp"]
            ),
            listing_validate_title_deed_size,
        ],
        help_text="Title deed document (PDF or image, max 10 MB)",
    )
    issue_expiry = models.DateField(null=True, blank=True)
    property_finder_request = models.BooleanField(default=False, help_text="The Listing is inserted in Property Finder",)

    property_finder = models.BooleanField(default=False, help_text="The Listing is inserted in Property Finder",)

    # ------------------------------------------------------------------
    # Amenities (Boolean flags)
    # ------------------------------------------------------------------

    central_ac = models.BooleanField(default=False)
    reception_waiting_room = models.BooleanField(default=False)
    maids_room = models.BooleanField(default=False)
    laundry_room = models.BooleanField(default=False)
    study_room = models.BooleanField(default=False)
    driver_room = models.BooleanField(default=False)
    balcony_or_terrace = models.BooleanField(default=False)
    childrens_play_area = models.BooleanField(default=False)
    barbeque_area = models.BooleanField(default=False)
    storage_areas = models.BooleanField(default=False)
    cafeteria_or_canteen = models.BooleanField(default=False)
    private_garden = models.BooleanField(default=False)

    view_of_water = models.BooleanField(default=False)
    view_of_landmark = models.BooleanField(default=False)
    
    private_gym = models.BooleanField(default=False)
    shared_gym = models.BooleanField(default=False)
    jacuzzi = models.BooleanField(default=False)

    built_in_wardrobes = models.BooleanField(default=False)
    built_in_kitchen_appliances = models.BooleanField(default=False)

    walk_in_closet = models.BooleanField(default=False)
    
    security = models.BooleanField(default=False)
    lobby_in_building = models.BooleanField(default=False)
    cleaning_services = models.BooleanField(default=False)
    private_pool = models.BooleanField(default=False)
    shared_pool = models.BooleanField(default=False)
    
    atm_facility = models.BooleanField(default=False)

    pets_allowed = models.BooleanField(default=False)
    covered_parking = models.BooleanField(default=False)
    
    # ------------------------------------------------------------------
    # Media
    # ------------------------------------------------------------------

    cover_image = models.ImageField(
        upload_to=listing_cover_image_upload_path,
        null=True, blank=True,
        help_text="Main cover image for the listing",
    )
    video_1 = models.FileField(
        upload_to=listing_video_upload_path,
        null=True, blank=True,
    )
    video_2 = models.FileField(
        upload_to=listing_video_upload_path,
        null=True, blank=True,
    )

    # ------------------------------------------------------------------
    # Audit
    # ------------------------------------------------------------------

    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when the listing was created",
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when the listing was last updated",
    )
    updated_by = models.ForeignKey(
        'Profile',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='updated_listings',
        help_text="The person who updated the listing",
    )

    # ------------------------------------------------------------------
    # Meta
    # ------------------------------------------------------------------
    class Meta:
        verbose_name = _("CRM Listing")
        verbose_name_plural = _("CRM Listings")
        ordering = ("-created_at",)

        indexes = [
            models.Index(fields=["property_status"]),
            models.Index(fields=["property_offer"]),
            models.Index(fields=["property_category"]),
            models.Index(fields=["reference_no"]),
            models.Index(fields=["ad_zone"]),
            models.Index(fields=["area"]),
            models.Index(fields=["zone"]),
            models.Index(fields=["sector"]),
        ]

    # ------------------------------------------------------------------
    # Properties
    # ------------------------------------------------------------------

    @property
    def followup_remaining_days(self):
        """
        Days between 'now' and owner_followup_date.
          None  -> no follow-up scheduled
          0     -> due today (or overdue, clamped)
          > 0   -> days remaining
        """
        if not self.owner_followup_date:
            return None
        delta = (self.owner_followup_date.date() - timezone.now().date()).days
        return max(delta, 0)

    # ------------------------------------------------------------------
    # Methods
    # ------------------------------------------------------------------

    def _build_reference_prefix(self):
        """
        Build the `BC-{OFFER}-{TYPE}` prefix from the current instance
        fields. Falls back to sensible defaults when a field is empty.

            property_offer  -> S | R | SR  (default: S)
            property_type   -> AP | V | B | L | O | CB | ST | SH | TV | TH
                             | C | F | TR | PT  (default: X)
        """
        offer_code = self.REFERENCE_OFFER_MAP.get(
            (self.property_offer or "").strip().lower(),
            "S",  # fallback
        )

        type_code = self.REFERENCE_TYPE_MAP.get(
            (self.property_type or "").strip().lower(),
            "X",  # fallback for unknown / empty type
        )

        return f"BC-{offer_code}-{type_code}"

    def _generate_reference_no(self):
        """
        Generate the next reference number using the pattern:
            BC-{OFFER}-{TYPE}-{NUMBER}

        The `{NUMBER}` segment is a global ascending counter starting at 01.
        It's derived from the maximum numeric suffix currently in the DB,
        so the sequence stays monotonic even if some rows are deleted
        (deletions do NOT create gaps-in-time but DO free the number;
        new inserts will not reuse deleted numbers because MAX() is used
        on the current DB content — see note below).

        NOTE: This is intentionally simple and safe for the current
        single-instance deployment. For very high concurrency (many
        simultaneous inserts) an atomic DB-side sequence would be more
        robust. For this CRM scale, MAX()+1 is sufficient.
        """
        prefix = self._build_reference_prefix()

        # Find the highest numeric suffix among existing rows with the
        # SAME prefix (BC-{offer}-{type}). This keeps per-(offer,type)
        # sequences independent, which matches the spec ("01, 02, 03…").
        existing = (
            CrmListing.objects
            .filter(reference_no__startswith=f"{prefix}-")
            .exclude(pk=self.pk)  # in case of update
            .values_list("reference_no", flat=True)
        )

        max_num = 0
        for ref in existing:
            # ref looks like "BC-S-AP-01" -> take last segment
            try:
                tail = ref.rsplit("-", 1)[-1]
                num = int(tail)
                if num > max_num:
                    max_num = num
            except (ValueError, IndexError):
                # Ignore malformed references (e.g. user-supplied ones)
                continue

        next_num = max_num + 1
        # Zero-pad to 2 digits; grows naturally to 3+ when exceeded.
        return f"{prefix}-{next_num:02d}"

    def save(self, *args, **kwargs):
        # ✅ Generate reference only if the user didn't supply one.
        # This preserves any manually-typed reference.
        if not self.reference_no or not str(self.reference_no).strip():
            self.reference_no = self._generate_reference_no()

        # Normalize "" -> None so that `unique=True` on nullable
        # fields (unit_no, permit_no) doesn't blow up on the SECOND
        # blank row. Empty strings are treated as real values by a
        # UNIQUE index; NULLs are not.
        if not self.unit_no:
            self.unit_no = None
        if not self.permit_no:
            self.permit_no = None

        super().save(*args, **kwargs)

    def clean(self):
        """Enforce the AdZone -> Area -> Zone -> Sector hierarchy."""
        super().clean()

        if self.area and self.ad_zone and self.area.ad_zone_id != self.ad_zone_id:
            raise ValidationError(
                {"area": _("Selected area does not belong to the selected Ad Zone.")}
            )
        if self.zone and self.area and self.zone.area_id != self.area_id:
            raise ValidationError(
                {"zone": _("Selected zone does not belong to the selected area.")}
            )
        if self.sector and self.zone and self.sector.sector_id != self.zone_id:
            raise ValidationError(
                {"sector": _("Selected sector does not belong to the selected zone.")}
            )

    def __str__(self):
        return self.reference_no or self.unit_no or f"Listing {self.pk}"




# ---------------------------------------------------------------------------
# Child model — gallery images
# ---------------------------------------------------------------------------

class ListingImage(models.Model):
    listing = models.ForeignKey(
        CrmListing,
        on_delete=models.CASCADE,
        related_name='gallery_images',
    )
    image = models.ImageField(upload_to=listing_gallery_image_upload_path)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        verbose_name = _("Listing Image")
        verbose_name_plural = _("Listing Images")

    def __str__(self):
        return f"Image for {self.listing.reference_no} - {self.id}"

        

# Solution	Free Tier / Quota	Credit Card Required?	Notes
# OpenStreetMap + Leaflet	Completely Free (Nominatim geocoding has no hard monthly quota, but requires compliance with fair use policies)	❌ Not Required	No API Key needed, directly call public services 
# Google Maps API	$200 monthly credit (approx. 10,000 free Autocomplete calls/month)	✅ Required (must bind card to enable billing)	Exceeding credit will incur charges 
# Mapbox	50,000 map loads + 100,000 geocoding requests/month


class CrmAgentListing(models.Model):
    OFFER = [
        ("sale", "Sale"),
        ("rent", "Rent"),
        ("rent_and_sale", "Rent and Sale"),
    ]

    # ------------------------------------------------------------------
    # People & Relationships
    # ------------------------------------------------------------------
    created_by = models.ForeignKey(
        "Profile",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="who_created",
        help_text="Person who created the listing",
    )
    listing_source = models.ForeignKey(
        "Profile",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="source_listings",
        help_text="Listing source (agent sourced the property)",
    )
    # ------------------------------------------------------------------
    # Property basics
    # ------------------------------------------------------------------
    title = models.CharField(max_length=250, default="", blank=True, help_text="Unit title")
    bedrooms = models.PositiveIntegerField(null=True, blank=True, help_text="Number of bedrooms",)
    bathrooms = models.PositiveIntegerField(null=True, blank=True, help_text="Number of bedrooms",)
    property_offer = models.CharField(choices=OFFER, null=True, blank=True, max_length=250, help_text="Offer of property: sale, rent, or both",)
    
    # ------------------------------------------------------------------
    # Location
    # ------------------------------------------------------------------
    zone  = models.CharField(max_length=250, default="", blank=True, help_text="Zone name (free text)")
    location_text = models.CharField(max_length=255,blank=True, null=True, help_text="Human-readable location string",)
    location_url = models.URLField(null=True, blank=True, max_length=1000, help_text="Link to property location (e.g. Google Maps URL)",)
    
    # ------------------------------------------------------------------
    # Owner — text or FK? See note below
    # ------------------------------------------------------------------
    owner_phone = models.CharField(max_length=255, blank=True, null=True, help_text="Owner phone (as entered on the listing)",)
    # ------------------------------------------------------------------
    # Other Details
    # ------------------------------------------------------------------
    sales_no = models.PositiveIntegerField(null=True, blank=True, help_text="Number of sales",)
    rent_no = models.PositiveIntegerField(null=True, blank=True, help_text="Number of rent",)
    date_from = models.DateField(null=True, blank=True, help_text="Date from")
    date_to   = models.DateField(null=True, blank=True, help_text="Date to")
    # ------------------------------------------------------------------
    # Audit
    # ------------------------------------------------------------------
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Agent Listing"
        verbose_name_plural = "Agent Listings"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["property_offer"]),
            models.Index(fields=["zone"]),
            models.Index(fields=["created_by"]),
        ]

    def __str__(self):
        return self.title or f"Listing #{self.pk}"
        


#######################################################
#######################################################
#######################################################

class Bank(models.Model):
    name = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        help_text="Name of the bank"
    )
    
    balance = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Current balance of the bank"
    )
    
    balance_opening = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Opening balance of the bank"
    )
    
    currency = models.CharField(
        max_length=3,
        default='SAR',
        choices=[
            ('AED', 'UAE Dirham'),
            ('USD', 'US Dollar'),
            ('EUR', 'Euro'),
            ('SAR', 'Saudi Riyal'),
        ],
        help_text="Currency of the account"
    )
    
    account_number = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        help_text="Bank account number"
    )
    
    iban = models.CharField(
        max_length=34,
        blank=True,
        null=True,
        help_text="International Bank Account Number"
    )
    
    swift_code = models.CharField(
        max_length=11,
        blank=True,
        null=True,
        help_text="SWIFT/BIC code"
    )
    
    is_active = models.BooleanField(
        default=True,
        help_text="Whether the bank account is active"
    )
    
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when the bank was created"
    )
    
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when the bank was last updated"
    )
    
    notes = models.TextField(
        blank=True,
        null=True,
        help_text="Additional notes about the bank"
    )


###############################################################
# Cash Box Model
###############################################################
class CashBox(models.Model):
    name = models.CharField(
        max_length=100,
        unique=True,
        help_text="Name of the cash box"
    )
    
    balance_opening = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Opening balance of the cash box"
    )
    
    balance = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Current balance of the cash box"
    )
    
    currency = models.CharField(
        max_length=3,
        default='SAR',
        choices=[
            ('AED', 'UAE Dirham'),
            ('USD', 'US Dollar'),
            ('EUR', 'Euro'),
            ('SAR', 'Saudi Riyal'),
        ],
        help_text="Currency of the cash box"
    )
    
    is_active = models.BooleanField(
        default=True,
        help_text="Whether the cash box is active"
    )
    
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when created"
    )
    
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when last updated"
    )
    
    notes = models.TextField(
        blank=True,
        null=True,
        help_text="Additional notes about the cash box"
    )



###############################################################
# Accounts and Categories Model
###############################################################
class AccountCategory(models.Model):
    name = models.CharField(
        max_length=100,
        help_text="Name of the payment method"
    )
    
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when created"
    )
    
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when last updated"
    )
    
    def __str__(self):
        return self.name
    
    


class Account(models.Model):
    EXPENSES = "expenses"
    REVENUES = "revenues"
    
    TYPE_CHOICES = [
        (EXPENSES, "Expenses"),  # Better display names
        (REVENUES, "Revenues"),
    ]
    
    name = models.CharField(
        max_length=100,
        help_text="Name of the payment method"
    )
    
    type = models.CharField(
        max_length=10,
        choices=TYPE_CHOICES,
    )
    
    category = models.ForeignKey(
    AccountCategory,
    on_delete=models.PROTECT,  # Prevents deletion if accounts exist
    related_name="accounts",
    help_text="Categories of account"
)
# No null=True, no blank=True - field is required OR use CASCADE
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when created"
    )
    
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when last updated"
    )
    
    def __str__(self):
        return f"{self.name} ({self.get_type_display()})"
    

###############################################################
# Transaction Model
###############################################################


def generate_default_transaction_no():
    """Generate a shorter transaction number (max 20 chars)"""
    # Format: TRX-YYMMDD-XXXX (14 characters)
    timestamp = timezone.now().strftime('%y%m%d')
    random_num = uuid.uuid4().hex[:4].upper()
    return f"TRX-{timestamp}-{random_num}"  # e.g., TRX-240831-A1B2 (14 chars)



class Transaction(models.Model):
    # ---------- Type constants -------------------
    WITHDRAW = "withdraw"
    DEPOSIT = "deposit"

    TYPE_CHOICES = [
        (DEPOSIT, "Deposit / Income"),
        (WITHDRAW, "Withdraw / Expense"),
    ]

    # ---------- Payment method constants ----------
    BANK_TRANSFER = "bank_transfer"
    CASH = "cash"
    CARD = "card"
    WALLET = "wallet"
    CHEQUE = "cheque"

    PAYMENT_METHOD_CHOICES = [
        (BANK_TRANSFER, "Bank Transfer"),
        (CASH, "Cash"),
        (CARD, "Card"),
        (WALLET, "Wallet"),
        (CHEQUE, "Cheque"),
    ]

    # ---------- Core identifiers ----------
    transaction_no = models.CharField(
        max_length=20,
        unique=True,
        editable=True,
        help_text="Manual transaction number",
    )
    transaction_date = models.DateField(help_text="Date of the transaction")
    transaction_month = models.CharField(max_length=10, null=True, blank=True,)
    transaction_type = models.CharField(max_length=10, choices=TYPE_CHOICES, help_text="Type of transaction (deposit or withdraw)",)

    # ---------- Amounts ----------
    subtotal = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Subtotal before VAT",
    )
    vat = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)],
        help_text="VAT amount",
    )
    amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Total amount (subtotal + vat), computed in save()",
    )
    amount_deposit = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Deposit amount (0 if this is a withdraw)",
    )
    amount_withdraw = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)],
        help_text="Withdraw amount (0 if this is a deposit)",
    )

    amount_to_arabic = models.CharField(
        max_length=255, blank=True, default="",
        help_text="Amount number in Arabic words (computed in save())",
    )
    amount_to_english = models.CharField(
        max_length=255, blank=True, default="",
        help_text="Amount number in English words (computed in save())",
    )

    currency = models.CharField(
        max_length=10, default="AED",
        choices=[
            ("AED", "UAE Dirham"),
            ("USD", "US Dollar"),
            ("EUR", "Euro"),
            ("SAR", "Saudi Riyal"),
        ],
        help_text="Currency of the transaction",
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHOD_CHOICES,
        null=True,
        blank=True,
    )

    # ---------- Accounts ----------
    account_from = models.CharField(
        max_length=255, blank=True, default="", verbose_name="From Account",
    )
    account_to = models.CharField(
        max_length=255, blank=True, default="", verbose_name="To Account",
    )

    cashbox = models.ForeignKey(
        "CashBox", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="transactions",
        help_text="CashBox used for Cash transactions",
    )
    bank = models.ForeignKey(
        "Bank", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="transactions_bank",
        help_text="Bank used on this transaction (required if payment_method is bank_transfer)",
    )

    # ---------- Check ----------
    has_check = models.BooleanField(default=False)
    check_no = models.CharField(max_length=50, blank=True, default="")
    check_bank = models.CharField(max_length=100, blank=True, default="")
    check_date = models.DateField(
        null=True, blank=True,             # ✅ no forced default
        help_text="Date on the check (only if has_check=True)",
    )

    # ---------- Description ----------
    statement = models.CharField(
        max_length=500, help_text="Transaction description or statement",
    )

    # ---------- Persons ----------
    person_receipt = models.CharField(
        max_length=100, null=True, blank=True,
        help_text="Person who received the amount",
    )
    person_deliver = models.CharField(
        max_length=100, blank=True, default="",
        help_text="Person who delivered the amount",
    )

    # ---------- Signatures ----------
    user_signature = models.TextField(
        null=True, blank=True,
        help_text="Signature of the transaction user (base64 encoded)",
    )
    manager_signature = models.TextField(
        null=True, blank=True,
        help_text="Signature of the transaction manager (base64 encoded)",
    )
    second_person_signature = models.TextField(
        null=True, blank=True,
        help_text="Signature of the person who received the amount (base64 encoded)",
    )

    # ---------- Document ----------
    has_document = models.BooleanField(default=False)
    document = models.ImageField(
        upload_to="transactions/documents/", null=True, blank=True,
        help_text="Upload scanned document or receipt",
    )
    document_no = models.CharField(
        max_length=50, blank=True, default="", null=True,
        help_text="Document or reference number",
    )

    # ---------- Ownership ----------
    transaction_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="transactions_created",
        help_text="User who created this transaction",
    )
    confirmation = models.BooleanField(
        default=False, help_text="Confirmation status",
    ) 
    confirmation_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="transactions_confirmed",
        help_text="User who confirmed this transaction",
    )

    # ---------- Timestamps ----------
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    notes = models.TextField(
        blank=True, null=True,
        help_text="Additional notes about the transaction",
    )

    def __str__(self):
        return f"{self.transaction_no} - {(self.statement or '')[:50]}"

    def save(self, *args, **kwargs):
        # ---- Compute total ----
        self.amount = (self.subtotal or 0) + (self.vat or 0)

        # ---- Split into deposit / withdraw ----
        if self.transaction_type == self.DEPOSIT:
            self.amount_deposit = self.amount
            self.amount_withdraw = 0
        elif self.transaction_type == self.WITHDRAW:
            self.amount_withdraw = self.amount
            self.amount_deposit = 0

        # ---- Compute number-to-words (if you have a helper) ----
        # from .utils import number_to_arabic_words, number_to_english_words
        # self.amount_to_arabic = number_to_arabic_words(self.amount, self.currency)
        # self.amount_to_english = number_to_english_words(self.amount, self.currency)

        # ---- Normalize check fields ----
        if not self.has_check:
            self.check_no = ""
            self.check_bank = ""
            self.check_date = None

        super().save(*args, **kwargs)


# Customers 
# pip install twilio python-dotenv
class Customer(models.Model):
    name = models.CharField(max_length=100)
    phone_number = models.CharField(max_length=15, unique=True)  # e.g., +1234567890
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.phone_number}"


# What's messaages
class WhatsAppMessage(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
    ]

    to_number = models.CharField(max_length=20)  # e.g. +9715XXXXXXXX
    message_body = models.TextField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    twilio_sid = models.CharField(max_length=50, blank=True, null=True)
    error_message = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"WhatsApp to {self.to_number} - {self.status}"


################################################
# Properties Management
################################################

class Owner(models.Model):
    name = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        blank=True,
        null=True,
        help_text="Name of the owner"
    )

    phone = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        blank=True,
        null=True,
        help_text="Phone number of the owner"
    )

    # New field
    id_number = models.CharField(max_length=100, help_text="Ownwe id number", null=True,)
    email = models.CharField(max_length=100, help_text="Owner email", null=True,)

    address = models.CharField(
        max_length=255,
        db_index=True,
        blank=True,
        null=True,
        help_text="Address of the owner"
    )

    balance = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        blank=True,
        null=True,
        help_text="Current balance of the owner"
    )

    balance_opening = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        blank=True,
        null=True,
        help_text="Opening balance of the owner"
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when the owner was created"
    )

    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when the owner was last updated"
    )

    def __str__(self):
        return self.name or f"Owner #{self.pk}"


class Building(models.Model):

    TYPE_CHOICES = [
        ('building', 'Building'),
        ('vila', 'Vila'),
    ]

    STATUS_CHOICES = [
        ('residential', 'Residential'),
        ('commercial', 'Commercial'),
    ]

    owner = models.ForeignKey(
        Owner,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="building_owner",
        help_text="Owner who owns this building"
    )

    name = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        blank=True,
        null=True,
        help_text="Name of the category"
    )

    type = models.CharField(
        max_length=100,
        choices=TYPE_CHOICES,
        default='building',
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=100,
        choices=STATUS_CHOICES,
        default='residential',
        blank=True,
        null=True
    )

    area = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    location = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Date and time when the category was created"
    )

    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Date and time when the category was last updated"
    )

    def __str__(self):
        return self.name or f"Category #{self.pk}"



class Unit(models.Model):

    TYPE_CHOICES = [
        ("apartment", "Apartment"),
        ("vila", "Vila"),
        ("room", "Room"),
        ("studio", "Studio"),
    ]

    STATUS_CHOICES = [
        ("occupied", "Occupied"),
        ("available", "Available"),
    ]

    FLOOR_CHOICES = [
        ("first", "First"),
        ("second", "Second"),
        ("third", "Third"),
        ("forth", "Forth"),
        ("fifth", "Fifth"),
        ("sixth", "Sixth"),
        ("seventh", "Seventh"),
        ("eighth", "Eighth"),
        ("ninth", "Ninth"),
        ("tenth", "Tenth"),
    ]

    FURNISHED_CHOICES = [
        ("furnished", "Furnished"),
        ("unfurnished", "Unfurnished"),
    ]

    category = models.ForeignKey(
        "Building",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="units",
        help_text="Category of unit",
    )

    name = models.CharField(
        max_length=100,
        # unique=True,
        blank=True,
        null=True,     # allow multiple unnamed units
        help_text="Name of unit",
    )

    floor = models.CharField(
        max_length=100,
        choices=FLOOR_CHOICES,
        default="first",
        blank=True,
        null=True,
    )

    type = models.CharField(
        max_length=100,
        choices=TYPE_CHOICES,
        default="apartment",
        blank=True,
        null=True,
    )

    status = models.CharField(
        max_length=100,
        choices=STATUS_CHOICES,
        default="occupied",   # ✅ fixed default
        blank=True,
        null=True,
    )

    price = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0"))],
        blank=True, 
        null=True,
        help_text="Current price of the unit",
    )

    security_deposit = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0"))],
        blank=True,
        null=True,
        help_text="Security deposit of the unit",
    )

    area = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Area of unit",
    )

    
    bedrooms = models.PositiveIntegerField(blank=True, null=True)
    bathrooms = models.PositiveIntegerField(blank=True, null=True)

    parking = models.PositiveIntegerField(
        blank=True,
        null=True,
        help_text="Number of parking spaces",
    )

    # New field
    kind = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Kind of unit",
    )

    # has_parking can be derived:
    @property
    def has_parking(self):
        return bool(self.parking and self.parking > 0)

    furnished = models.CharField(
        max_length=20,
        choices=FURNISHED_CHOICES,
        default="unfurnished",
    )

    image_1 = models.ImageField(upload_to="units/", blank=True, null=True)
    image_2 = models.ImageField(upload_to="units/", blank=True, null=True)
    image_3 = models.ImageField(upload_to="units/", blank=True, null=True)
    image_4 = models.ImageField(upload_to="units/", blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Unit"
        verbose_name_plural = "Units"
        indexes = [
            models.Index(fields=["status", "type"]),
        ]

    def __str__(self):
        return self.name or f"Unit #{self.pk}"




class Rental(models.Model):
    owner = models.ForeignKey(
        Owner,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rental_owner",
        help_text="Owner who owns this building"
    )
    name = models.CharField(max_length=100, help_text="Rental name", null=True,)
    nationality = models.CharField(max_length=100, help_text="Rental location", null=True,)
    phone_1 = models.CharField(max_length=100, help_text="Rental phone number", null=True,)
    phone_2 = models.CharField(max_length=100, help_text="Rental second phone number", null=True,)
    id_number = models.CharField(max_length=100, help_text="Rental phone number", null=True,)
    email = models.CharField(max_length=100, help_text="Rental email address", null=True,)
    insurance_balance = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        blank=True,
        null=True,
        help_text="Current balance of the owner"
    )
    balance = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        blank=True,
        null=True,
        help_text="Current balance of the owner"
    )

    
    def __str__(self):
        return self.name




class Rent(models.Model):
    rental_name = models.ForeignKey(
        Rental,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rents",
        help_text="The Tenant / Rental contract",
    )
    unit_name = models.ForeignKey(
        Unit,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rents",
        help_text="The unit that will be rented",
    )

    start_date = models.DateField(help_text="Rent start date")
    end_date = models.DateField(help_text="Rent end date")

    # Auto-calculated in serializer: months between start_date and end_date
    total_months = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text="Total number of months in the contract",
    )

    # Number of installments (e.g., 12 monthly, 4 quarterly)
    installment_no = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text="Number of installments",
    )

    # Auto-calculated in serializer: total_value / installment_no
    installment_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
        help_text="Installment amount",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-start_date"]
        verbose_name = "Rent"
        verbose_name_plural = "Rents"

    def __str__(self):
        tenant = self.rental_name or "—"
        unit = self.unit_name or "—"
        return f"{tenant} — {unit} ({self.start_date} → {self.end_date})"

        

class MonthlyPayment(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("partial", "Partial"),
        ("late", "Late"),
        ("cancelled", "Cancelled"),
    ]

    rent = models.ForeignKey(
        Rent,
        on_delete=models.CASCADE,
        related_name="monthly_payments",
    )

     # ✅ UPDATED: Max length increased for text ("October")
    month = models.CharField(
        max_length=20, 
        help_text="Month name (e.g., October)", 
        blank=True, 
        null=True
    )

    amount_due = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )

    amount_paid = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )

    # 👇 new — auto-fill from Unit, can be overridden
    security_deposit = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
        help_text="Security deposit for this payment (auto-filled from Unit, can be overridden)",
    )

    due_date = models.DateField(null=True, blank=True)
    paid_date = models.DateField(null=True, blank=True)

    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="pending"
    )

    notes = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["rent", "month"],
                name="unique_rent_month_payment",
            ),
        ]

    # def __str__(self):
    #     return f"{self.rent} — {self.month:%Y-%m} — {self.status}"
    def __str__(self):
        # ✅ FIXED: Removed the Date formatting (%Y-%m) to prevent a crash
        return f"{self.rent} — {self.month or 'No Month'} — {self.status}"

    # 👇 computed, always correct
    @property
    def amount_remaining(self):
        return (self.amount_due or Decimal("0.00")) - (
            self.amount_paid or Decimal("0.00")
        )





class Maintenance(models.Model):
    date = models.DateField(null=True, blank=True)
    location = models.CharField(max_length=500, help_text="Maintenance location", null=True, blank=True)
    notes = models.CharField(max_length=500, help_text="Maintenance notes", null=True, blank=True)

    start_time = models.TimeField(
        null=True,
        blank=True,
    )
    late = models.BooleanField(
        default=False,
        help_text="late time",
    )

    class Meta:
        verbose_name = _("Maintenance")
        verbose_name_plural = _("Maintenances")
        ordering = ("-date",)

    def __str__(self):
        return f"Maintenance on {self.date} at {self.location or 'Unknown'}"

#######################################################
#######################################################
# WEBSITE 

class Slider(models.Model):
    name = models.CharField(max_length=200, help_text="Slider name", null=True,)
    location = models.CharField(max_length=100, help_text="Slider location", null=True,)

    image = models.ImageField(
        upload_to='slider/', blank=True, null=True, help_text="Main slider image"
    )
    image_1 = models.ImageField(
        upload_to='slider/', blank=True, null=True, help_text="First slider image"
    )
    image_2 = models.ImageField(
        upload_to='slider/', blank=True, null=True, help_text="Second slider image"
    )
    image_3 = models.ImageField(
        upload_to='slider/', blank=True, null=True, help_text="Third slider image"
    )
    image_4 = models.ImageField(
        upload_to='slider/', blank=True, null=True, help_text="Fourth slider image"
    )

    starting_price = models.CharField(max_length=100, help_text="Starting price", null=True,)
    payment_plan = models.CharField(max_length=100, help_text="Payment plan", null=True,)
    booking_fee = models.CharField(max_length=100, help_text="Booking fee", null=True,)
    handover = models.CharField(max_length=100, help_text="Handover", null=True,)

    developer = models.CharField(max_length=100, help_text="Developer", null=True,)
    area_from = models.CharField(max_length=100, help_text="Area from", null=True,)
    studios = models.CharField(max_length=100, help_text="Studios", null=True,)
    apartments = models.CharField(max_length=100, help_text="Apartments", null=True,)
    townhouses = models.CharField(max_length=100, help_text="Townhouses", null=True,)
    duplexes = models.CharField(max_length=100, help_text="Duplexes", null=True,)
    penthouses = models.CharField(max_length=100, help_text="Penthouses", null=True,)

    license_number = models.CharField(max_length=100, help_text="License number", null=True,)
    project_number = models.CharField(max_length=100, help_text="Project number", null=True,)

    description = models.TextField(help_text="Slider description", null=True,)

    def __str__(self):
        return self.name
        




#######################################################
#######################################################
# Devolpers

class Developer(models.Model):
    name = models.CharField(max_length=100, help_text="Developer name", null=True, blank=True)
    phone = models.CharField(max_length=100, help_text="Developer phone", null=True, blank=True)
    email = models.CharField(max_length=100, help_text="Rental email address", null=True, blank=True)
    type = models.CharField(max_length=100, help_text="Developer type", null=True, blank=True)
    Registered = models.BooleanField(
        blank=True,
        null=True,
        help_text="Whether the unit has parking"
    )

    def __str__(self):
        return self.name or f"Developer #{self.pk}"


# ===========================================================================
# MAIN OFFER SALE
# ===========================================================================
class Offersale(models.Model):
    OFFER_TYPE_CHOICES = [
        ("primary", "Primary / Developer"),
        ("resale", "Resale"),
    ]

    # ---------- Header ------------------
    reference_no = models.CharField(max_length=100, null=True, blank=True, help_text="Reference No")
    date = models.DateField(null=True, blank=True, help_text="Offer date")
    recipient_name = models.CharField(
        max_length=200, null=True, blank=True,
        help_text="Recipient / customer name (Dear X)",
    )
    offer_type = models.CharField(
        max_length=20, choices=OFFER_TYPE_CHOICES, default="primary",
        help_text="Primary/developer offer or resale offer",
    )
    developer = models.CharField(max_length=150, null=True, blank=True, help_text="Developer name")
    sales_agent = models.CharField(max_length=150, null=True, blank=True, help_text="Broker / sales agent")

    # ---------- Project & Unit ----------
    project = models.CharField(max_length=100, null=True, blank=True, help_text="Project name")
    unit_no = models.CharField(max_length=100, null=True, blank=True, help_text="Unit Number")
    estimated_completion_date = models.CharField(
        max_length=100, null=True, blank=True,
        help_text="Estimated completion / handover (free text e.g. '1/1/2027' or 'Q4 2027')",
    )

    # ---------- Listing headline ----------
    listing_title = models.CharField(
        max_length=200, null=True, blank=True,
        help_text="e.g. 6BR Villa for Sale in Saadiyat Lagoons",
    )

    # ---------- Unit details ----------
    unit_type = models.CharField(max_length=100, null=True, blank=True, help_text="Unit type")
    unit_model = models.CharField(max_length=100, null=True, blank=True, help_text="Unit model")
    bedrooms = models.CharField(max_length=50, null=True, blank=True, help_text="e.g. 3 Bedrooms / 6BR Villa")
    unit_position = models.CharField(max_length=100, null=True, blank=True, help_text="e.g. Single row-Corner")
    unit_grade = models.CharField(max_length=50, null=True, blank=True, help_text="e.g. Premium")
    unit_note = models.CharField(max_length=100, null=True, blank=True, help_text="Extra note e.g. Cool")

    # ---------- Area ----------
    plot_area = models.CharField(max_length=100, null=True, blank=True, help_text="Plot area")
    gross_saleable_area = models.CharField(max_length=100, null=True, blank=True, help_text="Gross saleable area")
    total_area = models.CharField(max_length=100, null=True, blank=True, help_text="Total area")
    internal_area = models.CharField(max_length=100, null=True, blank=True, help_text="Internal area")
    terrace_area = models.CharField(max_length=100, null=True, blank=True, help_text="Terrace area")

    # ---------- Property image ----------
    image = models.ImageField(upload_to="offersale/images/", null=True, blank=True, help_text="Property image")
    image_url = models.URLField(null=True, blank=True, help_text="Optional external image URL")

    # ---------- Currency ----------
    currency = models.CharField(max_length=10, default="AED", help_text="Currency code")

    # ---------- Financial details ----------
    base_price = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Original / Base Price",
    )
    selling_price = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Selling price",
    )
    premium_amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Premium amount (resale)",
    )
    noc_fee = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="NOC fee paid by buyer",
    )
    transfer_fee = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Transfer fee (usually 2%)",
    )
    agency_fee = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Agency fee (2% + VAT)",
    )
    owner_paid_total = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Total paid by owner to developer",
    )
    buyer_total = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Total fees and payments to be paid by buyer",
    )
    grand_total = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], blank=True, null=True,
        help_text="Grand total (base/selling + fees). If 0, computed from fees.",
    )

    # ---------- Promotion & Waivers ----------
    promotion = models.CharField(max_length=200, null=True, blank=True, help_text="Promotion title")
    waiver = models.CharField(max_length=100, null=True, blank=True, help_text="Waiver (AMC)")
    waiver_second = models.CharField(max_length=100, null=True, blank=True, help_text="Waiver (DLP)")

    # ---------- Timestamps ----------
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            # unit_no uniqueness only when actually filled (Postgres / SQLite 3.9+)
            models.UniqueConstraint(
                fields=["unit_no"],
                condition=Q(unit_no__isnull=False) & ~Q(unit_no=""),
                name="unique_unit_no_when_set",
            ),
        ]

    def __str__(self):
        return self.reference_no or f"Offersale #{self.pk}"

    # ---------- Convenience ----------
    @property
    def has_unit_no(self):
        return bool(self.unit_no and self.unit_no.strip())

    @property
    def computed_fees_total(self):
        # adjust if you keep OfferFee below; otherwise base your logic on fields
        return sum((f.amount or 0) for f in self.fees.all())

    @property
    def effective_grand_total(self):
        if self.grand_total:
            return self.grand_total
        return (self.base_price or 0) + self.computed_fees_total


# ===========================================================================
# CHILD: structured installments (replaces JSON-only approach)
# ===========================================================================
class OfferInstallment(models.Model):
    offer = models.ForeignKey(
        Offersale, related_name="installments", on_delete=models.CASCADE
    )
    order = models.PositiveIntegerField(default=0, help_text="Display order")
    inst_no = models.PositiveIntegerField(default=1, help_text="Installment number shown on PDF")
    milestone = models.CharField(max_length=150, help_text="e.g. Down Payment, Handover")
    percentage = models.DecimalField(
        max_digits=6, decimal_places=2, default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        help_text="Percentage of base price (0-100)",
    )
    date = models.DateField(null=True, blank=True, help_text="Due date, if any")
    amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=0,
        validators=[MinValueValidator(0)],
        help_text="Amount in offer currency",
    )
    notes = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        ordering = ["order", "inst_no", "id"]

    def __str__(self):
        return f"#{self.inst_no} {self.milestone} ({self.percentage}%)"


# ===========================================================================
# CHILD: additional fees (percentage OR fixed)
# ===========================================================================
class OfferFee(models.Model):
    FEE_TYPE_CHOICES = [("percentage", "Percentage"), ("fixed", "Fixed")]

    offer = models.ForeignKey(Offersale, related_name="fees", on_delete=models.CASCADE)
    order = models.PositiveIntegerField(default=0)
    name = models.CharField(max_length=150, help_text="e.g. Municipality Fee, VAT, NOC")
    fee_type = models.CharField(max_length=20, choices=FEE_TYPE_CHOICES, default="percentage")
    percentage = models.DecimalField(
        max_digits=6, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        help_text="Only when fee_type = percentage",
    )
    amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=0,
        validators=[MinValueValidator(0)],
        help_text="Computed or fixed amount",
    )
    is_vat = models.BooleanField(default=False, help_text="Flag if this line is VAT")

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.name} ({self.amount})"


# ===========================================================================
# PAYMENT PLAN — now links by PK, with optional JSON mirror + structured installments
# ===========================================================================
class PaymentPlan(models.Model):
    """
    Payment plan for an Offersale.

    - Uses a normal FK to Offersale (by PK) — safe even when unit_no is missing.
    - `raw_installments` stores the exact source JSON (audit trail), optional.
    - Structured installments live in OfferInstallment (linked to Offersale),
      so both this plan and the offer share the same rows.

    If you prefer installments ONLY on the plan (not the offer), see the
    commented variant at the bottom.
    """
    offer = models.ForeignKey(
        Offersale,
        on_delete=models.CASCADE,
        related_name="payment_plans",
        null=True, blank=True,
    )

    # Optional: keep the raw JSON from the source PDF for traceability
    raw_installments = models.JSONField(
        default=list, blank=True,
        help_text="Raw source JSON: [{inst_no, milestone, percentage, date, amount}, ...]",
    )

    # ---------- Summary block ----------
    base_price = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], null=True, blank=True,
        help_text="Base Price",
    )
    final_price = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], null=True, blank=True,
        help_text="Final Price",
    )
    adm_fee = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], null=True, blank=True,
        help_text="ADM Fee",
    )
    adm_admin_fee = models.DecimalField(
        max_digits=15, decimal_places=2, default=0.00,
        validators=[MinValueValidator(0)], null=True, blank=True,
        help_text="ADM Admin Fee",
    )

    # ---------- Meta ----------
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        verbose_name = "Payment Plan"
        verbose_name_plural = "Payment Plans"
        ordering = ["-id"]

    def __str__(self):
        ref = self.offer.reference_no if self.offer_id else "N/A"
        return f"Plan for {ref}"

    # ---------- Helper ----------
    @property
    def installments_total(self):
        """Sum of amounts from the linked offer's structured installments."""
        if not self.offer_id:
            return 0
        return sum((i.amount or 0) for i in self.offer.installments.all())




#================================
# Monitoring
#================================
class Property(models.Model):
    month = models.CharField(max_length=20, null=True, blank=True)
    property_no = models.IntegerField(help_text="Property No", null=True, blank=True)
    live_no = models.IntegerField(help_text="Live No", null=True, blank=True)
    draft_no = models.IntegerField(help_text="Draft No", null=True, blank=True)
    sale_no = models.IntegerField(help_text="Sale No", null=True, blank=True)
    rent_no = models.IntegerField(help_text="Rent No", null=True, blank=True)
    

    def __str__(self):
        return f"Property #{self.property_no or self.pk} - {self.month or ''}"




class PropertyColdCalls(models.Model):
    agent = models.CharField(
        max_length=100, 
        help_text="Agent name", 
        null=True, 
        blank=True
    )

    # ✅ FIXED: Added () to instantiate the field. Added default=0.
    coldcalls = models.IntegerField(default=0, help_text="Number of cold calls")
    project = models.CharField(
        max_length=100, 
        help_text="Project name", # ✅ FIXED: Changed from "Agent name"
        null=True, 
        blank=True
    )
    
    # Optional: Add created_at so you know when the call was logged
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)

    def __str__(self):
        # ✅ FIXED: Removed non-existent fields (property_no, month)
        # Now shows the Agent and the Project
        return f"{self.agent or 'Unknown Agent'} - {self.project or 'No Project'} ({self.coldcalls} calls)"




class PropertyWantedArea(models.Model):
    location = models.CharField(
        max_length=100, 
        help_text="Desired location", # ✅ FIXED: Changed from "Agent name"
        null=True, 
        blank=True
    )
    # ✅ FIXED: Added () and default=False
    sale = models.BooleanField(
        default=False, 
        help_text="Is the client looking to buy (Sale)?"
    )
    # ✅ FIXED: Added () and default=False
    rent = models.BooleanField(
        default=False, 
        help_text="Is the client looking to rent?"
    )
    
    # Optional: Add created_at
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)

    def __str__(self):
        # ✅ FIXED: Removed non-existent fields (property_no, month)
        # Now shows the Location and what the client wants
        wants = []
        if self.sale: wants.append("Sale")
        if self.rent: wants.append("Rent")
        action = " & ".join(wants) if wants else "Unknown"
        
        return f"{self.location or 'Unknown Location'} - ({action})"


class Monitor(models.Model):
    """
    Monitoring Model
    """
    date = models.DateField(null=True, blank=True)
    month = models.CharField(max_length=20, null=True, blank=True)

    lead_no = models.IntegerField(help_text="Lead No", null=True, blank=True)
    
    agent = models.CharField(max_length=100, help_text="Agent name", null=True, blank=True)

    agent_contact_duration = models.CharField(help_text="Agent contact duration", null=True, blank=True)
    agent_assigned_duration = models.CharField(help_text="Agent contact duration", null=True, blank=True)
    
    agent_lead_no = models.IntegerField(help_text="Agent Lead No", null=True, blank=True)
    lead_reassigned_no = models.IntegerField(help_text="Lead No", null=True, blank=True)
    viewing_lead_no = models.IntegerField(help_text="Agent Viewing Lead No", null=True, blank=True)
    success_lead_no = models.IntegerField(help_text="Agent Success Lead No", null=True, blank=True)

    agent_contact_comment = models.CharField(max_length=255, help_text="Agent Contact Comment", null=True, blank=True)
    agent_reassigned_comment = models.CharField(max_length=255, help_text="Agent Contact Comment", null=True, blank=True)

    draws = models.FloatField(null=True, blank=True)
    draws_no = models.IntegerField(help_text="Draws No", null=True, blank=True)
    draws_cause = models.CharField(max_length=255, help_text="Draws cause", null=True, blank=True)

    estimate = models.CharField(max_length=255, help_text="Draws cause", null=True, blank=True)

    # ---------- Meta ----------
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Monitoring for Lead {self.lead_no}"




class Visit(models.Model):
    visit_date = models.DateField(
        null=True,
        blank=True,
    )
    employee = models.CharField(
        max_length=100,
        help_text="Employee Definition",
        null=True,
        blank=True,
    )
    place = models.CharField(
        max_length=100,
        help_text="Place Definition",
        null=True,
        blank=True,
    )
    start_time = models.TimeField(
        null=True,
        blank=True,
    )
    end_time = models.TimeField(
        null=True,
        blank=True,
    )
    late = models.BooleanField(
        null=True,
        blank=True,
        default=False,
        help_text="late time",
    )
    result = models.BooleanField(
        null=True,
        blank=True,
        default=False,
        help_text="Visit has result or not?",
    )
    followup = models.BooleanField(
        null=True,
        blank=True,
        default=False,
        help_text="Visit need followup or not?",
    )
    notes = models.CharField(
        max_length=100,
        help_text="Notes and comments",
        null=True,
        blank=True,
    )

    class Meta:
        verbose_name = "Visit"
        verbose_name_plural = "Visits"
        ordering = ("-visit_date",)

    def __str__(self):
        return f"Visit #{self.pk} — {self.employee or 'N/A'} @ {self.place or 'N/A'}"





class Interviews(models.Model):
    """
    Scheduled interviews with candidates.

    NOTE on naming: Django convention prefers singular model names
    (`Interview`). Kept as `Interviews` here to avoid a rename migration.
    """

    # ------------------------------------------------------------------
    # Scheduling
    # ------------------------------------------------------------------

    # FIX: was nullable — an interview with no date is unqueryable.
    # If you have existing NULL rows, backfill them BEFORE deploying
    # this change, or keep null=True until cleanup is done.
    interview_date = models.DateField(
        help_text=_("Date of the interview"),
    )

    # ------------------------------------------------------------------
    # Candidate
    # ------------------------------------------------------------------

    # NOTE: `candidate` and `candidate_contact` are free-text.
    # If a `Candidate` model exists (or is planned), replace with a FK:
    #     candidate = models.ForeignKey("Candidate", on_delete=models.CASCADE, related_name="interviews")
    # Keep free-text only if interviews can involve candidates outside
    # the CRM.
    candidate = models.CharField(
        max_length=100,
        help_text=_("Candidate name"),
        null=True,
        blank=True,
    )
    candidate_contact = models.CharField(
        max_length=100,
        help_text=_("Candidate contact (phone or email)"),
        null=True,
        blank=True,
    )

    # ------------------------------------------------------------------
    # Flags
    # ------------------------------------------------------------------

    # FIX: `exclude` shadows Django's QuerySet.exclude() in readers'
    # minds. Rename to `is_excluded` if no external code depends on
    # the old name. Indexed because it will be filtered often.
    exclude = models.BooleanField(
        null=True,
        blank=True,
        default=False,
        db_index=True,
        help_text=_("Excluded from active interview lists استبعاد"),
    )

    # ------------------------------------------------------------------
    # Follow-up
    # ------------------------------------------------------------------

    followup = models.BooleanField(
        null=True,
        blank=True,
        default=False,
        db_index=True,
        help_text=_("Candidate needs a follow-up"),
    )
    followup_date = models.DateField(
        null=True,
        blank=True,
        help_text=_("Date the follow-up is scheduled for"),
    )

    # ------------------------------------------------------------------
    # Audit
    # ------------------------------------------------------------------

    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text=_("Date and time when the interview was created"),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text=_("Date and time when the interview was last updated"),
    )

    # ------------------------------------------------------------------
    # Computed
    # ------------------------------------------------------------------

    @property
    def followup_remaining_days(self):
        """
        Days between today and followup_date.

            None -> no follow-up date set
            < 0  -> overdue (only if you keep negative values)
            0    -> due today
            > 0  -> days remaining

        Clamped to >= 0 to match CrmListing's property behavior.
        """
        if not self.followup_date:
            return None
        from django.utils import timezone
        delta = (self.followup_date - timezone.localdate()).days
        return max(delta, 0)

    # ------------------------------------------------------------------
    # Meta
    # ------------------------------------------------------------------

    class Meta:
        verbose_name = _("Interview")
        verbose_name_plural = _("Interviews")
        ordering = ("-interview_date", "-created_at")

        indexes = [
            models.Index(fields=["interview_date"]),
            # Composite index for "follow-ups due today / this week"
            # dashboard queries.
            models.Index(fields=["followup", "followup_date"]),
            models.Index(fields=["exclude"]),
        ]

    # ------------------------------------------------------------------
    # Methods
    # ------------------------------------------------------------------

    def clean(self):
        """Cross-field validation for followup state."""
        super().clean()

        # Followup enabled -> date required.
        if self.followup and not self.followup_date:
            raise ValidationError(
                {
                    "followup_date": _(
                        "Follow-up date is required when followup is enabled."
                    )
                }
            )

        # Date set but flag off -> likely a mistake.
        if not self.followup and self.followup_date:
            raise ValidationError(
                {
                    "followup": _(
                        "Set followup=True if you provide a followup date."
                    )
                }
            )

    def save(self, *args, **kwargs):
        """Normalize empty strings on nullable FK-ish fields."""
        # Consistency with CrmListing: treat "" as NULL so queries
        # like `candidate__isnull=True` work as expected.
        if not self.candidate:
            self.candidate = None
        if not self.candidate_contact:
            self.candidate_contact = None

        super().save(*args, **kwargs)

    def __str__(self):
        return (
            f"{self.candidate or 'Interview'} on "
            f"{self.interview_date or 'TBD'}"
        )


# created_at field WHEN migrations: 
# It is impossible to add the field 'created_at' with 'auto_now_add=True' to paymentmethod without providing a default.
# Please select a fix:
#  1) Provide a one-off default now which will be set on all existing rows
#  2) Quit and manually define a default value in models.py.
# Select an option: 
# Enter 1 and then use this default value:

# text
# timezone.now

