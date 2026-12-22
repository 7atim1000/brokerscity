import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
    FaSave, FaTimes, FaHome, FaImage, FaMapMarkerAlt, FaMoneyBillWave,
    FaListUl, FaBuilding, FaTag, FaExchangeAlt, FaCheckCircle, FaArrowRight,
    FaArrowLeft, FaFileSignature, FaUserTie, FaCheck, FaFire, FaVideo,
    FaIndustry, FaTractor, FaChartLine, FaPlus, FaFilePdf, FaUpload,
} from "react-icons/fa";
import { FiChevronDown, FiUploadCloud } from "react-icons/fi";
import AddEditLandLord from './AddEditLandLoard';
import AddView from "./AddView";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const FIELD_BASE = "w-full px-4 py-3 text-base sm:text-sm bg-white rounded-sm shadow-sm focus:outline-none transition-all duration-300 text-left";
const FIELD_WRAPPER = "relative rounded-sm transition-shadow focus-within:ring-2 focus-within:ring-[#1e3a8a]/30";

/* ============================================================
   PROPERTY TYPES — matches REFERENCE_TYPE_MAP in the model
============================================================ */
const PROPERTY_TYPES = {
    residential: [
        "Apartment",
        "Studio",
        "Villa",
        "Twin villa",
        "Duplex Villa",
        "Townhouse",
        "Penthouse",
        "Traditional House",
        "Compound",
        "Land",
        "Building",
    ],
    commercial: [
        "Commercial Building",
        "Commercial Villa",
        "Office",
        "Shop",
        "Retail Shop",
        "Apartment",
        "Building",
        "Land",
        "Commercial Land",
    ],
    residential_and_commercial: [
        "Apartment",
        "Villa",
        "Building",
        "Commercial Building",
        "Shop",
        "Office",
        "Townhouse",
        "Twin villa",
    ],
    agricultural: ["Farm", "Land"],
    industrial: ["Land"],
    investment: [
        "Apartment",
        "Villa",
        "Office",
        "Shop",
        "Building",
        "Penthouse",
        "Townhouse",
    ],
};

/* ============================================================
   ✅ TYPE-AWARE SIZE FIELDS
   Determines which of { plot_size, built_up_area, Total_area }
   should be visible for the current property_type.
============================================================ */
const LAND_TYPES = new Set([
    "land",
    "commercial land",
    "residential plot",
    "plot",
]);

const BUILDING_TYPES = new Set([
    "building",
    "commercial building",
    "compound",
]);

// Types that have BOTH plot_size and built_up_area (plus Total_area)
const MIXED_TYPES = new Set([
    "villa",
    "twin villa",
    "duplex villa",
    "commercial villa",
    "townhouse",
    "penthouse",
    "traditional house",
    "mansion",
    "farm",
]);

/**
 * Returns which size fields to show for a given property_type:
 *   { showPlot: bool, showBuiltUp: bool, showTotal: bool }
 */
const getSizeFieldVisibility = (propertyType) => {
    const t = String(propertyType || "").trim().toLowerCase();

    // Land / Commercial Land — only plot_size
    if (LAND_TYPES.has(t)) {
        return { showPlot: true, showBuiltUp: false, showTotal: false };
    }

    // Building / Compound / Commercial Building — built_up + Total (no plot)
    if (BUILDING_TYPES.has(t)) {
        return { showPlot: false, showBuiltUp: true, showTotal: true };
    }

    // Villas / Townhouses / Mansion / Farm — all three
    if (MIXED_TYPES.has(t)) {
        return { showPlot: true, showBuiltUp: true, showTotal: true };
    }

    // Apartment / Studio / Office / Shop / Retail Shop / unknown — no plot_size
    return { showPlot: false, showBuiltUp: true, showTotal: true };
};

/* ============================================================
   STATUS / OFFER / UNIT_TYPE_STATUS OPTIONS
============================================================ */
const PROPERTY_STATUS = [
    { value: 'draft', label: 'Draft' },
    { value: 'live', label: 'Live' },
    { value: 'under_mou', label: 'Under MOU' },
    { value: 'under_reservation', label: 'Under Reservation' },
    { value: 'sold', label: 'Sold' },
    { value: 'rented', label: 'Rented' },
];

const UNIT_TYPE_STATUS_OPTIONS = [
    { value: "offplan",            label: "Offplan" },
    { value: "primary",            label: "Primary" },
    { value: "primary secondary",  label: "Primary Secondary" },
    { value: "ready",              label: "Ready" },
    { value: "resale",             label: "Resale" },
    { value: "resale_offplan",     label: "Resale Offplan" },
];

const TENURE_OPTIONS = [
    { value: "freehold",  label: "Freehold" },
    { value: "leasehold", label: "Leasehold" },
];

const MAX_DEED_MB = 10;
const DEED_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

const AddEditListing = ({ listing, onClose, onSuccess }) => {
    const isEditMode = !!listing;

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [activeTab, setActiveTab] = useState(1);

    const [owners, setOwners] = useState([]);
    const [users, setUsers] = useState([]);

    const [adZones, setAdZones] = useState([]);
    const [areas, setAreas] = useState([]);
    const [zones, setZones] = useState([]);
    const [sectors, setSectors] = useState([]);
    const [unitTypes, setUnitTypes] = useState([]);   // ✅ renamed from ownerships

    const [views, setViews] = useState([]);

    const [loadingAreas, setLoadingAreas] = useState(false);
    const [loadingZones, setLoadingZones] = useState(false);
    const [loadingSectors, setLoadingSectors] = useState(false);

    const [showAddOwner, setShowAddOwner] = useState(false);
    const [showAddView, setShowAddView] = useState(false);

    const [titleDeedFile, setTitleDeedFile] = useState(null);
    const [existingTitleDeedUrl, setExistingTitleDeedUrl] = useState(null);

    const [clearedFields, setClearedFields] = useState(new Set());

    const [formData, setFormData] = useState({
        property_status: "draft",
        property_category: "residential",
        property_offer: "sale",
        property_type: "",

        listing_owner: "",
        listing_source: "",

        need_followup: false,
        owner_followup_date: "",

        empty: false,
        occupied: false,
        evacuation_date: "",

        confirmed: false,

        reference_no: "",

        title: "",
        age: "",                          // ✅ NEW
        view: "",
        hot_deal: false,
        marketing: false,

        // ✅ NEW: unit_type (replaces ownership) + status + tenure
        unit_type: "",
        unit_type_status: "",
        tenure: "",

        unit_no: "",
        bedrooms: "",
        bathrooms: "",
        parking: "",
        furnished: "",
        size: "",                          // UI-only (kept for legacy)
        built_up_area: "",
        plot_size: "",
        Total_area: "",                    // ✅ NEW
        project_status: "",                // UI-only
        project_name: "",

        // ✅ NEW: project metadata
        project_stage: "",
        developer_name: "",
        handover: "",
        payment_plan: "",

        // ✅ NEW: pricing — selling_price renamed from sale_price + original_price
        original_price: "",
        selling_price: "",                 // ✅ was sale_price
        selling_price_sqft: "",            // ✅ was sale_price_sqft
        payment_method: "",
        service_charge: "",

        rent_price: "",
        rent_price_yearly: "",
        rent_type: "",

        ad_zone: "",
        area: "",
        zone: "",
        sector: "",

        location_text: "",
        location_url: "",

        municipality: "",
        municipality_no: "",
        road_name: "",
        land_no: "",
        plot_no: "",
        plot_address: "",

        permit_type: "ADREC",
        adrec_permit_no: "",
        permit_status: "",
        issue_expiry: "",

        property_finder_request: false,
        property_finder: false,

        title_description: "",
        description: "",
        notes: "",

        central_ac: false, maids_room: false, built_in_wardrobes: false,
        walk_in_closet: false, balcony_or_terrace: false, built_in_kitchen_appliances: false,
        laundry_room: false, storage_areas: false, study_room: false,
        security: false, lobby_in_building: false, cleaning_services: false,
        private_pool: false, shared_pool: false, private_gym: false,
        shared_gym: false, jacuzzi: false, reception_waiting_room: false,
        atm_facility: false, cafeteria_or_canteen: false, private_garden: false,
        view_of_landmark: false, childrens_play_area: false, barbeque_area: false,
        pets_allowed: false, covered_parking: false, view_of_water: false,
        driver_room: false,                 // ✅ added missing amenity
    });

    const [coverImage, setCoverImage] = useState(null);
    const [video1, setVideo1] = useState(null);
    const [video2, setVideo2] = useState(null);
    const [galleryImages, setGalleryImages] = useState([]);

    const [coverPreview, setCoverPreview] = useState(null);
    const [galleryPreviews, setGalleryPreviews] = useState([]);

    const [video1Name, setVideo1Name] = useState("");
    const [video2Name, setVideo2Name] = useState("");

    const [manualRentYearly, setManualRentYearly] = useState(false);

    // =========================================================
    // FETCH DATA
    // =========================================================
    const fetchOwners = async () => {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        try {
            const res = await fetch(`${BASE}/api/landlord/`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const d = await res.json();
                setOwners(Array.isArray(d) ? d : d.results || []);
            }
        } catch (err) {
            console.error("Error refreshing owners:", err);
        }
    };

    const fetchViews = async () => {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        try {
            const res = await fetch(`${BASE}/api/listingview/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                const d = await res.json();
                setViews(Array.isArray(d) ? d : d.results || d.views || []);
            }
        } catch (err) {
            console.error("Error refreshing views:", err);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem("access_token");
            if (!token) return;

            try {
                const [ownersRes, usersRes, adzRes, ownerRes, viewsRes] = await Promise.all([
                    fetch(`${BASE}/api/landlord/`, { headers: { Authorization: `Bearer ${token}` } }),
                    fetch(`${BASE}/api/users/`, { headers: { Authorization: `Bearer ${token}` } }),
                    fetch(`${BASE}/api/ad-zones/`, { headers: { Authorization: `Bearer ${token}` } }),
                    fetch(`${BASE}/api/ownerships/`, { headers: { Authorization: `Bearer ${token}` } }),
                    fetch(`${BASE}/api/listingview/`, { headers: { Authorization: `Bearer ${token}` } }),
                ]);

                if (ownersRes.ok) {
                    const d = await ownersRes.json();
                    setOwners(Array.isArray(d) ? d : d.results || []);
                }
                if (usersRes.ok) {
                    const d = await usersRes.json();
                    setUsers(Array.isArray(d) ? d : d.results || d.users || []);
                }
                if (adzRes.ok) {
                    const d = await adzRes.json();
                    setAdZones(Array.isArray(d) ? d : d.results || []);
                }
                if (ownerRes.ok) {
                    const d = await ownerRes.json();
                    setUnitTypes(Array.isArray(d) ? d : d.results || []);   // ✅ renamed
                }
                if (viewsRes.ok) {
                    const d = await viewsRes.json();
                    setViews(Array.isArray(d) ? d : d.results || d.views || []);
                }
            } catch (err) {
                console.error("Error fetching data:", err);
            }
        };

        fetchData();

        if (isEditMode && listing) {
            setFormData((prev) => ({
                ...prev,
                ...listing,
                property_status: listing.property_status || "draft",
                property_category: listing.property_category || "residential",
                property_offer: listing.property_offer || "sale",
                property_type: listing.property_type || "",
                hot_deal: !!listing.hot_deal,
                marketing: !!listing.marketing,
                property_finder_request: !!listing.property_finder_request,
                property_finder: !!listing.property_finder,

                need_followup: listing.need_followup ?? false,
                owner_followup_date: listing.owner_followup_date || "",
                confirmed: !!listing.confirmed,
                reference_no: listing.reference_no || "",

                view: listing.view || "",
                age: listing.age || "",                                    // ✅ NEW
                unit_type: listing.unit_type || "",                        // ✅ renamed from ownership
                unit_type_status: listing.unit_type_status || "",          // ✅ NEW
                tenure: listing.tenure || "",                              // ✅ now a real model field

                project_name: listing.project_name || "",
                project_stage: listing.project_stage || "",                // ✅ NEW
                developer_name: listing.developer_name || "",              // ✅ NEW
                handover: listing.handover || "",                          // ✅ NEW
                payment_plan: listing.payment_plan || "",                  // ✅ NEW

                size: listing.size || "",
                built_up_area: listing.built_up_area || "",
                plot_size: listing.plot_size || "",
                Total_area: listing.Total_area || "",                      // ✅ NEW

                original_price: listing.original_price || "",              // ✅ NEW
                selling_price: listing.selling_price || listing.sale_price || "",   // ✅ renamed
                selling_price_sqft: listing.selling_price_sqft || listing.sale_price_sqft || "", // ✅ renamed
                payment_method: listing.payment_method || "",
                service_charge: listing.service_charge || "",
                rent_price: listing.rent_price || "",
                rent_price_yearly: listing.rent_price_yearly || "",
                rent_type: listing.rent_type || "",
                issue_expiry: listing.issue_expiry || "",
                location_text: listing.location_text || "",
                location_url: listing.location_url || "",
                listing_owner: listing.listing_owner || "",
                listing_source: listing.listing_source || "",
                adrec_permit_no: listing.permit_no || "",
                permit_type: listing.permit_type || "ADREC",
                ad_zone: listing.ad_zone || "",
                area: listing.area || "",
                zone: listing.zone || "",
                sector: listing.sector || "",
                empty: !!listing.empty,
                occupied: !!listing.occupied,
                evacuation_date: listing.evacuation_date || "",
                permit_status: listing.permit_status || "",
            }));
            if (listing.cover_image) setCoverPreview(listing.cover_image);
            if (listing.gallery_images) setGalleryPreviews(listing.gallery_images.map((img) => img.image));
            if (listing.video_1) setVideo1Name(listing.video_1.split('/').pop());
            if (listing.video_2) setVideo2Name(listing.video_2.split('/').pop());

            if (listing.title_deed_url || listing.title_deed) {
                setExistingTitleDeedUrl(listing.title_deed_url || listing.title_deed);
            }

            if (listing.rent_price_yearly && listing.rent_price_yearly !== listing.rent_price) {
                setManualRentYearly(true);
            }
        }
    }, [isEditMode, listing]);

    // =========================================================
    // HIERARCHY FETCHERS
    // =========================================================
    const fetchAreas = async (adZoneId) => {
        if (!adZoneId) { setAreas([]); return; }
        setLoadingAreas(true);
        try {
            const token = localStorage.getItem("access_token");
            const res = await fetch(`${BASE}/api/areas/?ad_zone=${adZoneId}`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const d = await res.json();
                setAreas(Array.isArray(d) ? d : d.results || []);
            }
        } finally { setLoadingAreas(false); }
    };

    const fetchZones = async (areaId) => {
        if (!areaId) { setZones([]); return; }
        setLoadingZones(true);
        try {
            const token = localStorage.getItem("access_token");
            const res = await fetch(`${BASE}/api/zones/?area=${areaId}`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const d = await res.json();
                setZones(Array.isArray(d) ? d : d.results || []);
            }
        } finally { setLoadingZones(false); }
    };

    const fetchSectors = async (zoneId) => {
        if (!zoneId) { setSectors([]); return; }
        setLoadingSectors(true);
        try {
            const token = localStorage.getItem("access_token");
            const res = await fetch(`${BASE}/api/sectors/?zone=${zoneId}`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const d = await res.json();
                setSectors(Array.isArray(d) ? d : d.results || []);
            }
        } finally { setLoadingSectors(false); }
    };

    useEffect(() => { if (formData.ad_zone) fetchAreas(formData.ad_zone); }, [formData.ad_zone]);
    useEffect(() => { if (formData.area) fetchZones(formData.area); }, [formData.area]);
    useEffect(() => { if (formData.zone) fetchSectors(formData.zone); }, [formData.zone]);

    // =========================================================
    // HANDLERS
    // =========================================================
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (name === "occupied" && !checked) {
            setFormData((prev) => ({ ...prev, occupied: false, evacuation_date: "" }));
            setErrors((prev) => ({ ...prev, occupied: "", evacuation_date: "" }));
            return;
        }

        if (name === "need_followup" && !checked) {
            setFormData((prev) => ({ ...prev, need_followup: false, owner_followup_date: "" }));
            setErrors((prev) => ({ ...prev, need_followup: "", owner_followup_date: "" }));
            return;
        }

        if (name === "permit_type") {
            setFormData((prev) => ({
                ...prev,
                permit_type: value,
                property_finder: value === "ADREC",
            }));
        } else if (name === "rent_price" && !manualRentYearly) {
            setFormData((prev) => ({
                ...prev,
                rent_price: value,
                rent_price_yearly: value,
            }));
        } else if (name === "rent_price_yearly") {
            setManualRentYearly(true);
            setFormData((prev) => ({ ...prev, rent_price_yearly: value }));
        } else {
            setFormData((prev) => ({
                ...prev,
                [name]: type === "checkbox" ? checked : value,
            }));
        }

        if (isEditMode && type !== "checkbox" && (value === "" || value === null)) {
            if (["unit_no", "permit_no", "reference_no", "adrec_permit_no"].includes(name)) {
                setClearedFields((prev) => new Set(prev).add(name === "adrec_permit_no" ? "permit_no" : name));
            }
        } else if (isEditMode && value !== "") {
            setClearedFields((prev) => {
                const copy = new Set(prev);
                copy.delete(name === "adrec_permit_no" ? "permit_no" : name);
                return copy;
            });
        }

        setErrors((prev) => ({ ...prev, [name]: "" }));
    };

    const handleAdZoneChange = (e) => {
        const val = e.target.value;
        setFormData(prev => ({ ...prev, ad_zone: val, area: "", zone: "", sector: "" }));
        setAreas([]); setZones([]); setSectors([]);
        if (val) fetchAreas(val);
    };

    const handleAreaChange = (e) => {
        const val = e.target.value;
        setFormData(prev => ({ ...prev, area: val, zone: "", sector: "" }));
        setZones([]); setSectors([]);
        if (val) fetchZones(val);
    };

    const handleZoneChange = (e) => {
        const val = e.target.value;
        setFormData(prev => ({ ...prev, zone: val, sector: "" }));
        setSectors([]);
        if (val) fetchSectors(val);
    };

    const handleEnterNavigation = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const form = e.target.form;
            if (!form) return;
            const focusableElements = Array.from(
                form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')
            ).filter(el => el.offsetParent !== null);
            const index = focusableElements.indexOf(e.target);
            if (index > -1 && index < focusableElements.length - 1) {
                focusableElements[index + 1].focus();
            }
        }
    };

    const handleImageChange = (e, type) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        if (type === "cover") {
            setCoverImage(files[0]);
            setCoverPreview(URL.createObjectURL(files[0]));
        } else if (type === "gallery") {
            const newFiles = Array.from(files);
            setGalleryImages((prev) => [...prev, ...newFiles]);
            setGalleryPreviews((prev) => [...prev, ...newFiles.map((f) => URL.createObjectURL(f))]);
        }
    };

    const handleVideoChange = (e, type) => {
        const file = e.target.files[0];
        if (!file) return;
        if (type === "video1") { setVideo1(file); setVideo1Name(file.name); }
        else if (type === "video2") { setVideo2(file); setVideo2Name(file.name); }
    };

    const handleTitleDeedChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const ext = file.name.split(".").pop().toLowerCase();
        const allowed = ["pdf", "jpg", "jpeg", "png", "webp"];
        if (!allowed.includes(ext)) {
            toast.error("Invalid file type. Allowed: PDF, JPG, PNG, WEBP.");
            return;
        }
        if (file.size > MAX_DEED_MB * 1024 * 1024) {
            toast.error(`File too large. Max ${MAX_DEED_MB} MB.`);
            return;
        }
        setTitleDeedFile(file);
    };

    const handleOwnerCreated = async () => {
        setShowAddOwner(false);
        await fetchOwners();
        toast.success("Owner added successfully. You can select it now.");
    };

    const handleViewCreated = async () => {
        setShowAddView(false);
        await fetchViews();
        toast.success("View added successfully. You can select it now.");
    };

    // =========================================================
    // SUBMIT
    // =========================================================
    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        if (loading) return;

        setLoading(true);
        setErrors({});

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("Please login to continue");
                setLoading(false);
                return;
            }

            if (!formData.title) {
                toast.error("Title is required.");
                setActiveTab(1);
                setLoading(false);
                return;
            }

            const data = new FormData();

            // ✅ Only genuinely UI-only fields — tenure is now a real model field
            const UI_ONLY = new Set(["size", "project_status"]);
            const FILE_FIELDS = new Set(["cover_image", "video_1", "video_2", "gallery_images", "title_deed"]);

            Object.keys(formData).forEach((key) => {
                if (FILE_FIELDS.has(key) || UI_ONLY.has(key)) return;

                const value = formData[key];
                const apiKey = key === "adrec_permit_no" ? "permit_no" : key;

                if (typeof value === "boolean") {
                    data.append(apiKey, value ? "true" : "false");
                    return;
                }

                if (value === "" || value === null || value === undefined) {
                    if (isEditMode && clearedFields.has(apiKey)) {
                        data.append(apiKey, "");
                    }
                    return;
                }

                data.append(apiKey, value);
            });

            if (coverImage) data.append("cover_image", coverImage);
            if (video1) data.append("video_1", video1);
            if (video2) data.append("video_2", video2);
            if (galleryImages.length > 0) {
                galleryImages.forEach((img) => data.append("gallery_images", img));
            }
            if (titleDeedFile) data.append("title_deed", titleDeedFile);

            const url = isEditMode
                ? `${BASE}/api/crmlistings/${listing.id}/update/`
                : `${BASE}/api/crmlistings/create/`;

            const response = await fetch(url, {
                method: isEditMode ? "PATCH" : "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: data,
            });

            if (!response.ok) {
                let errorData = {};
                try { errorData = await response.json(); } catch (e) { /* non-JSON */ }

                const firstKey = Object.keys(errorData)[0];
                if (firstKey) {
                    let msg = errorData[firstKey];
                    if (Array.isArray(msg)) msg = msg[0];
                    if (typeof msg === "object" && msg !== null) {
                        msg = msg.detail || msg.message || JSON.stringify(msg);
                    }

                    if (firstKey === "unit_no" && String(msg).toLowerCase().includes("exist")) {
                        toast.error("A listing with this Unit Number already exists.");
                        setActiveTab(1);
                    } else if (firstKey === "permit_no") {
                        toast.error("A listing with this Permit Number already exists.");
                        setActiveTab(5);
                    } else {
                        toast.error(`Error on ${firstKey}: ${msg}`);
                    }
                    setErrors({ [firstKey]: msg });
                } else {
                    toast.error("Validation failed. Please check the form.");
                }
                throw new Error("Validation failed");
            }

            toast.success(isEditMode ? "✅ Listing updated!" : "✅ Listing saved!");
            if (onSuccess) onSuccess();
            if (onClose) onClose();

        } catch (error) {
            console.error("Submit error:", error);
            if (!error.message.includes("Validation")) {
                toast.error(error.message || "An error occurred");
            }
        } finally {
            setLoading(false);
        }
    };

    // =========================================================
    // UI HELPERS
    // =========================================================
    const isFilled = (val) => val !== undefined && val !== null && String(val).trim() !== "" && val !== false;

    const inputStyle = (filled) => ({
        borderTopColor: "transparent", borderBottomColor: "transparent",
        borderRightColor: "transparent", borderLeftColor: filled ? "#1e3a8a" : "#ef4444",
        borderWidth: "2px", borderStyle: "solid",
        boxShadow: filled ? "0 0 0 3px rgba(30, 58, 138, 0.1)" : "0 0 0 3px rgba(239, 68, 68, 0.1)",
    });

    const getFieldIndicatorColor = (filled) => (filled ? "bg-[#1e3a8a]" : "bg-red-500");

    const renderInput = (label, name, type = "text", placeholder = "", required = false) => {
        const filled = isFilled(formData[name]);
        return (
            <div className="flex flex-col gap-1.5 w-full">
                <label className="text-sm font-bold text-gray-700">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
                <div className={FIELD_WRAPPER}>
                    <input
                        type={type} name={name} value={formData[name] || ""}
                        onChange={handleChange} onKeyDown={handleEnterNavigation}
                        placeholder={placeholder} className={FIELD_BASE} style={inputStyle(filled)}
                    />
                    <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(filled)}`} />
                </div>
                {errors[name] && <p className="text-red-500 text-xs">{errors[name]}</p>}
            </div>
        );
    };

    const renderSelect = (label, name, options, placeholder = "Select...", required = false, disabled = false, onChangeFn = null, loadingOption = false) => {
        const filled = isFilled(formData[name]);
        return (
            <div className="flex flex-col gap-1.5 w-full">
                <label className="text-sm font-bold text-gray-700">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
                <div className={FIELD_WRAPPER}>
                    <select
                        name={name} value={formData[name] || ""}
                        onChange={onChangeFn || handleChange} onKeyDown={handleEnterNavigation}
                        className={`${FIELD_BASE} appearance-none cursor-pointer ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                        style={inputStyle(filled)} disabled={disabled}
                    >
                        <option value="">{loadingOption ? "Loading..." : placeholder}</option>
                        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                    <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
                    <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(filled)}`} />
                </div>
                {errors[name] && <p className="text-red-500 text-xs">{errors[name]}</p>}
            </div>
        );
    };

    const getManagerName = () => {
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const u = JSON.parse(userStr);
                return `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.username || "Active User";
            }
        } catch (e) {}
        return "Active User";
    };

    // ✅ Category-aware property type options
    const currentPropertyTypes =
        PROPERTY_TYPES[formData.property_category] ||
        PROPERTY_TYPES['residential'];

    // ✅ Type-aware size field visibility
    const sizeVisibility = getSizeFieldVisibility(formData.property_type);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-6" dir="ltr">
            <form onSubmit={handleSubmit} className="bg-[#f8f7f5] rounded-2xl shadow-2xl w-full max-w-7xl h-[95vh] flex flex-col overflow-hidden animate-fadeIn">

                {/* HEADER */}
                <div className="bg-white px-6 py-4 border-b border-gray-200 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-[#1e3a8a] flex items-center justify-center text-white shadow-md">
                            <FaBuilding size={22} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-extrabold text-gray-900">
                                    {isEditMode ? "Edit listing" : "New listing"}
                                </h3>
                                <span className="bg-[#1e3a8a]/10 text-[#1e3a8a] text-xs font-bold px-2.5 py-1 rounded-md capitalize">
                                    {formData.property_status}
                                </span>
                            </div>
                            <p className="text-sm text-gray-500 mt-0.5">
                                {formData.title || "Untitled"} • {formData.property_offer === 'rent' ? 'Rent' : formData.property_offer === 'sale' ? 'Sale' : 'Rent & Sale'} • {formData.property_category}
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} disabled={loading} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer">
                        <FaTimes size={20} />
                    </button>
                </div>

                {/* TABS */}
                <div className="bg-white px-6 py-3 border-b border-gray-200 shrink-0 grid grid-cols-5 gap-2 md:gap-4 overflow-x-auto">
                    {[
                        { id: 1, label: "Property" },
                        { id: 2, label: "Pricing & Loc" },
                        { id: 3, label: "Amenities" },
                        { id: 4, label: "Media" },
                        { id: 5, label: "Publishing" }
                    ].map((step) => (
                        <button
                            key={step.id} type="button"
                            onClick={(e) => { e.preventDefault(); setActiveTab(step.id); }}
                            className={`flex items-center justify-center gap-2 py-3 px-2 rounded-lg border-2 font-bold text-xs md:text-sm transition-all whitespace-nowrap cursor-pointer ${
                                activeTab === step.id ? "border-[#1e3a8a] bg-[#1e3a8a]/5 text-[#1e3a8a]" : "border-gray-100 bg-gray-50 text-gray-400 hover:bg-gray-100"
                            }`}
                        >
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] md:text-xs ${activeTab === step.id ? "bg-[#1e3a8a] text-white" : "bg-gray-200 text-gray-500"}`}>
                                {step.id}
                            </span>
                            {step.label}
                        </button>
                    ))}
                </div>

                {/* MAIN CONTENT */}
                <div className="flex-1 overflow-y-auto p-6 flex flex-col lg:flex-row gap-6 custom-scrollbar">

                    <div className="flex-1 space-y-6">

                        {/* TAB 1: PROPERTY */}
                        {activeTab === 1 && (
                            <div className="space-y-6 animate-fadeIn">
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-end">
                                    <div className="flex-1 w-full">
                                        {renderInput("Listing Title", "title", "text", "e.g. Luxury 2BHK with Sea View", true)}
                                    </div>
                                    <div className="w-full md:w-auto pb-1 flex gap-2">
                                        <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 cursor-pointer transition-all font-bold select-none ${formData.hot_deal ? "border-[#E53935]/50 bg-[#E53935]/10 text-[#E53935] shadow-sm" : "border-gray-200 bg-white text-gray-400 hover:border-gray-300"}`}>
                                            <input type="checkbox" name="hot_deal" checked={formData.hot_deal} onChange={handleChange} className="hidden cursor-pointer" />
                                            <FaFire size={18} className={`${formData.hot_deal ? "text-[#E53935] animate-pulse-slow" : "text-gray-400"}`} />
                                            Hot Deal
                                        </label>
                                        <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 cursor-pointer transition-all font-bold select-none ${formData.marketing ? "border-[#1e3a8a]/50 bg-[#1e3a8a]/10 text-[#1e3a8a] shadow-sm" : "border-gray-200 bg-white text-gray-400 hover:border-gray-300"}`}>
                                            <input type="checkbox" name="marketing" checked={formData.marketing} onChange={handleChange} className="hidden cursor-pointer" />
                                            <FaChartLine size={18} className={`${formData.marketing ? "text-[#1e3a8a]" : "text-gray-400"}`} />
                                            Marketing
                                        </label>
                                    </div>
                                </div>

                                {/* Category + Offer */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 block">Category</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {[
                                                { val: 'residential', label: 'Residential', icon: FaHome },
                                                { val: 'commercial', label: 'Commercial', icon: FaBuilding },
                                                { val: 'residential_and_commercial', label: 'Residential & Commercial', icon: FaBuilding },
                                                { val: 'agricultural', label: 'Agriculture', icon: FaTractor },
                                                { val: 'industrial', label: 'Industrial', icon: FaIndustry },
                                                { val: 'investment', label: 'Investment', icon: FaChartLine }
                                            ].map((cat) => (
                                                <button key={cat.val} type="button" onClick={() => setFormData({...formData, property_category: cat.val, property_type: ''})} className={`flex items-center justify-between p-2.5 rounded-lg border-2 transition-all cursor-pointer ${formData.property_category === cat.val ? 'border-[#1e3a8a] bg-[#1e3a8a]/5' : 'border-gray-200 hover:border-gray-300'}`}>
                                                    <div className="flex flex-row items-center gap-2">
                                                        <cat.icon className={formData.property_category === cat.val ? 'text-[#1e3a8a]' : 'text-gray-400'} size={16} />
                                                        <span className="font-bold text-gray-800 text-xs">{cat.label}</span>
                                                    </div>
                                                    {formData.property_category === cat.val && <FaCheckCircle className="text-[#1e3a8a]" size={14} />}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 block">Offer</label>
                                        <div className="flex flex-col gap-2">
                                            {[
                                                { val: 'sale', label: 'For Sale', icon: FaTag },
                                                { val: 'rent', label: 'For Rent', icon: FaExchangeAlt },
                                                { val: 'rent_and_sale', label: 'Rent & Sale', icon: FaExchangeAlt },
                                            ].map((off) => (
                                                <button key={off.val} type="button" onClick={() => setFormData({...formData, property_offer: off.val})} className={`flex items-center justify-between p-2.5 rounded-lg border-2 transition-all cursor-pointer ${formData.property_offer === off.val ? 'border-[#1e3a8a] bg-[#1e3a8a]/5' : 'border-gray-200 hover:border-gray-300'}`}>
                                                    <div className="flex flex-row items-center gap-2">
                                                        <off.icon className={formData.property_offer === off.val ? 'text-[#1e3a8a]' : 'text-gray-400'} size={16} />
                                                        <span className="font-bold text-gray-800 text-xs">{off.label}</span>
                                                    </div>
                                                    {formData.property_offer === off.val && <FaCheckCircle className="text-[#1e3a8a]" size={14} />}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* The property */}
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaHome className="text-gray-400"/> The property</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                                        {renderSelect("Property type", "property_type", currentPropertyTypes.map(t => ({value: t, label: t})), "Select Type", true)}

                                        {renderInput("Age", "age", "text", "e.g. 5 years")}

                                        {renderInput("Project Name (Off-plan)", "project_name", "text", "e.g. Pixel Tower")}
                                        {renderInput("Project Stage", "project_stage", "text", "e.g. Phase 1")}
                                        {renderInput("Developer Name", "developer_name", "text", "e.g. Aldar")}
                                        {renderInput("Handover", "handover", "text", "e.g. Q4 2026")}
                                        {renderInput("Payment Plan", "payment_plan", "text", "e.g. 30-70% paid 30%")}

                                        {/* ✅ UNIT TYPE (was ownership) */}
                                        {renderSelect("Unit Type", "unit_type", unitTypes.map(o => ({value: o.id, label: o.name})), "Select Unit Type")}

                                        {/* ✅ UNIT TYPE STATUS */}
                                        {renderSelect("Unit Type Status", "unit_type_status", UNIT_TYPE_STATUS_OPTIONS, "Select Status")}

                                        {/* ✅ TENURE */}
                                        {renderSelect("Tenure", "tenure", TENURE_OPTIONS, "Select Tenure")}

                                        {/* ✅ VIEW + ➕ */}
                                        <div className="flex flex-col gap-1.5 w-full">
                                            <label className="text-sm font-bold text-gray-700">View</label>
                                            <div className={FIELD_WRAPPER + " flex gap-2"}>
                                                <div className="relative flex-1">
                                                    <select
                                                        name="view"
                                                        value={formData.view || ""}
                                                        onChange={handleChange}
                                                        onKeyDown={handleEnterNavigation}
                                                        className={`${FIELD_BASE} appearance-none cursor-pointer`}
                                                        style={inputStyle(isFilled(formData.view))}
                                                    >
                                                        <option value="">Select View</option>
                                                        {views.map((v) => (
                                                            <option key={v.id} value={v.id}>{v.name}</option>
                                                        ))}
                                                    </select>
                                                    <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
                                                    <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(isFilled(formData.view))}`} />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowAddView(true)}
                                                    disabled={loading}
                                                    title="Add new view"
                                                    className="shrink-0 w-12 h-12 rounded-sm bg-[#1e3a8a] text-white flex items-center justify-center hover:bg-[#172554] transition-colors shadow-sm cursor-pointer disabled:opacity-50"
                                                >
                                                    <FaPlus size={16} />
                                                </button>
                                            </div>
                                            {errors.view && <p className="text-red-500 text-xs">{errors.view}</p>}
                                        </div>

                                        {renderSelect("Bedrooms", "bedrooms", [1,2,3,4,5,6,7].map(n => ({value: n, label: n})), "Beds")}
                                        {renderSelect("Bathrooms", "bathrooms", [1,2,3,4,5].map(n => ({value: n, label: n})), "Baths")}

                                        {/* ✅ TYPE-AWARE SIZE FIELDS */}
                                        {sizeVisibility.showPlot && renderInput("Plot size (sqft)", "plot_size", "number", "e.g. 2,500")}
                                        {sizeVisibility.showBuiltUp && renderInput("Built-up area (sqft)", "built_up_area", "number", "e.g. 1,400")}
                                        {sizeVisibility.showTotal && renderInput("Total area (sqft)", "Total_area", "number", "e.g. 2,000")}

                                        {renderInput("Unit no.", "unit_no", "text", "e.g. 1203")}
                                        {renderInput("Reference No.", "reference_no", "text", "Auto-generated if blank")}
                                        {renderSelect("Parking", "parking", [1,2,3,4].map(n => ({value: n, label: n})), "Parking")}
                                        {renderSelect("Furnished", "furnished", [{value: 'furnished', label: 'Furnished'}, {value: 'unfurnished', label: 'Unfurnished'}], "Furnished")}
                                    </div>
                                </div>

                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaListUl className="text-gray-400"/> Description</h4>
                                    <div className="space-y-4">
                                        {renderInput("Title Description", "title_description", "text", "Short summary title")}
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-sm font-bold text-gray-700">Description</label>
                                            <textarea name="description" value={formData.description || ""} onChange={handleChange} onKeyDown={handleEnterNavigation} rows="4" className={FIELD_BASE} placeholder="Describe the property..."></textarea>
                                        </div>
                                        {renderInput("Notes", "notes", "text", "Additional private notes")}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: PRICING & LOCATION */}
                        {activeTab === 2 && (
                            <div className="space-y-6 animate-fadeIn">
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaMoneyBillWave className="text-gray-400"/> Pricing</h4>

                                    <div className="flex flex-row items-center gap-2 mb-4 bg-[#f8f7f5] p-3 rounded-lg border border-gray-100 w-fit">
                                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">ASKING PRICE FOR:</span>
                                        <span className="text-sm font-extrabold uppercase px-2 py-0.5 rounded bg-[#1e3a8a]/10 text-[#1e3a8a]">
                                            {formData.property_offer === 'rent' ? 'RENT' : formData.property_offer === 'sale' ? 'SALE' : 'RENT & SALE'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {(formData.property_offer === 'sale' || formData.property_offer === 'rent_and_sale') && (
                                            <div className="border border-gray-100 p-4 rounded-lg bg-gray-50/50 space-y-4">
                                                <h5 className="font-bold text-gray-700 text-sm border-b pb-2">Sale Pricing</h5>
                                                {renderInput("Original Price (AED)", "original_price", "number", "In case off-plan")}
                                                {renderInput("Selling Price (AED)", "selling_price", "number", "e.g. 1500000")}
                                                {renderInput("Selling Price / sqft", "selling_price_sqft", "number")}
                                                {renderSelect("Payment Method", "payment_method", [
                                                    {value: 'Cash', label: 'Cash'},
                                                    {value: 'Mortgage', label: 'Mortgage'},
                                                    {value: 'Cheques', label: 'Cheques'},
                                                    {value: 'Bank Transfer', label: 'Bank Transfer'}
                                                ], "Select Method")}
                                                {renderInput("Service Charge", "service_charge", "number", "e.g. 5000")}
                                            </div>
                                        )}

                                        {(formData.property_offer === 'rent' || formData.property_offer === 'rent_and_sale') && (
                                            <div className="border border-gray-100 p-4 rounded-lg bg-gray-50/50 space-y-4">
                                                <h5 className="font-bold text-gray-700 text-sm border-b pb-2">Rent Pricing</h5>
                                                {renderInput("Rent Price (AED)", "rent_price", "number", "e.g. 10000")}
                                                {renderInput("Yearly Rent (AED)", "rent_price_yearly", "number", "e.g. 120000")}
                                                {renderSelect("Rent Type", "rent_type", [
                                                    {value: 'Yearly', label: 'Yearly'},
                                                    {value: 'Monthly', label: 'Monthly'},
                                                    {value: 'Daily', label: 'Daily'}
                                                ], "Select Rent Type")}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaMapMarkerAlt className="text-gray-400"/> Location</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {renderSelect("Ad Zone", "ad_zone", adZones.map(z => ({value: z.id, label: z.name})), "Select Ad Zone", false, false, handleAdZoneChange)}
                                        {renderSelect("Area", "area", areas.map(a => ({value: a.id, label: a.name})), "Select Area", false, !formData.ad_zone, handleAreaChange, loadingAreas)}
                                        {renderSelect("Zone", "zone", zones.map(z => ({value: z.id, label: z.name})), "Select Zone", false, !formData.area, handleZoneChange, loadingZones)}
                                        {renderSelect("Sector", "sector", sectors.map(s => ({value: s.id, label: s.name})), "Select Sector", false, !formData.zone, handleChange, loadingSectors)}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5 pt-5 border-t border-gray-100">
                                        {renderInput("Location Text", "location_text", "text", "e.g. Tower 2, Floor 8")}
                                        {renderInput("Location URL", "location_url", "url", "https://maps.google.com/...")}
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-gray-100">
                                        {renderInput("Municipality", "municipality", "text", "e.g. Abu Dhabi")}
                                        {renderInput("Municipality No.", "municipality_no", "text")}
                                        {renderInput("Road Name", "road_name", "text")}
                                        {renderInput("Land No.", "land_no", "text")}
                                        {renderInput("Plot No.", "plot_no", "text")}
                                        {renderInput("Plot Address", "plot_address", "text")}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: AMENITIES */}
                        {activeTab === 3 && (
                            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm animate-fadeIn">
                                <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaCheck className="text-green-500"/> Select Amenities</h4>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {Object.keys(formData).filter(k => typeof formData[k] === 'boolean' && !['hot_deal', 'marketing', 'property_finder', 'property_finder_request', 'empty', 'occupied', 'need_followup', 'confirmed'].includes(k)).map((amenity) => (
                                        <label key={amenity} className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData[amenity] ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                                            <input type="checkbox" name={amenity} checked={formData[amenity]} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
                                            <span className="text-sm text-gray-700 capitalize truncate">{amenity.replace(/_/g, ' ')}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* TAB 4: MEDIA */}
                        {activeTab === 4 && (
                            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-8 animate-fadeIn">
                                <div>
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaImage className="text-gray-400"/> Cover Image</h4>
                                    <div className="flex gap-4 items-center">
                                        <label className="w-40 h-40 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
                                            <FiUploadCloud size={24} className="text-gray-400 mb-2" />
                                            <span className="text-sm text-gray-500 font-bold">Upload</span>
                                            <input type="file" accept="image/*" className="hidden cursor-pointer" onChange={(e) => handleImageChange(e, 'cover')} />
                                        </label>
                                        {coverPreview && (
                                            <div className="w-40 h-40 rounded-xl overflow-hidden border border-gray-200">
                                                <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="border-t border-gray-200 pt-6">
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaImage className="text-gray-400"/> Gallery Images</h4>
                                    <div className="flex flex-wrap gap-4">
                                        {galleryPreviews.map((src, i) => (
                                            <div key={i} className="w-28 h-28 rounded-lg overflow-hidden border border-gray-200">
                                                <img src={src} alt={`Gallery ${i}`} className="w-full h-full object-cover" />
                                            </div>
                                        ))}
                                        <label className="w-28 h-28 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
                                            <FiUploadCloud size={20} className="text-gray-400" />
                                            <input type="file" accept="image/*" multiple className="hidden cursor-pointer" onChange={(e) => handleImageChange(e, 'gallery')} />
                                        </label>
                                    </div>
                                </div>
                                <div className="border-t border-gray-200 pt-6">
                                    <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaVideo className="text-gray-400"/> Videos (Optional)</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-sm font-bold text-gray-700">Video 1</label>
                                            <input type="file" accept="video/*" onChange={(e) => handleVideoChange(e, 'video1')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-sm file:border-0 file:text-sm file:font-bold file:bg-[#1e3a8a]/10 file:text-[#1e3a8a] hover:file:bg-[#1e3a8a]/20 cursor-pointer border border-gray-200 rounded-sm bg-white" />
                                            {video1Name && <p className="text-xs text-green-600 font-medium">Selected: {video1Name}</p>}
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-sm font-bold text-gray-700">Video 2</label>
                                            <input type="file" accept="video/*" onChange={(e) => handleVideoChange(e, 'video2')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-sm file:border-0 file:text-sm file:font-bold file:bg-[#1e3a8a]/10 file:text-[#1e3a8a] hover:file:bg-[#1e3a8a]/20 cursor-pointer border border-gray-200 rounded-sm bg-white" />
                                            {video2Name && <p className="text-xs text-green-600 font-medium">Selected: {video2Name}</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 5: PUBLISHING */}
                        {activeTab === 5 && (
                            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-6 animate-fadeIn">
                                <h4 className="font-extrabold text-gray-800 mb-2 flex items-center gap-2">
                                    <FaFileSignature className="text-gray-400"/> Publishing Status
                                </h4>
                                <p className="text-sm text-gray-500 mb-4">Select the current status of this listing.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {PROPERTY_STATUS.map((status) => (
                                        <button
                                            key={status.value} type="button" onClick={() => setFormData(prev => ({ ...prev, property_status: status.value }))}
                                            className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                                formData.property_status === status.value ? "border-[#1e3a8a] bg-[#1e3a8a]/5" : "border-gray-200 bg-white hover:border-gray-300"
                                            }`}
                                        >
                                            <span className={`font-bold ${formData.property_status === status.value ? "text-[#1e3a8a]" : "text-gray-700"}`}>
                                                {status.label}
                                            </span>
                                            {formData.property_status === status.value && <FaCheckCircle className="text-[#1e3a8a]" />}
                                        </button>
                                    ))}
                                </div>

                                {/* Occupancy */}
                                <div className="pt-5 border-t border-gray-100 space-y-4">
                                    <h5 className="font-bold text-gray-700 text-sm">Occupancy</h5>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.empty ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                                            <input type="checkbox" name="empty" checked={formData.empty} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
                                            <span className={`text-sm font-bold ${formData.empty ? 'text-[#1e3a8a]' : 'text-gray-700'}`}>Empty (unfurnished / vacant)</span>
                                        </label>

                                        <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.occupied ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                                            <input type="checkbox" name="occupied" checked={formData.occupied} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
                                            <span className={`text-sm font-bold ${formData.occupied ? 'text-[#1e3a8a]' : 'text-gray-700'}`}>Occupied</span>
                                        </label>
                                    </div>

                                    {formData.occupied && (
                                        <div className="animate-fadeIn">
                                            {renderInput("Evacuation date", "evacuation_date", "date")}
                                        </div>
                                    )}
                                </div>

                                {/* Follow-up + confirmed */}
                                <div className="pt-5 border-t border-gray-100 space-y-4">
                                    <h5 className="font-bold text-gray-700 text-sm">Follow-up & Confirmation</h5>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.need_followup ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                                            <input type="checkbox" name="need_followup" checked={formData.need_followup} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
                                            <span className={`text-sm font-bold ${formData.need_followup ? 'text-[#1e3a8a]' : 'text-gray-700'}`}>Needs follow-up</span>
                                        </label>

                                        <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.confirmed ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-gray-200 hover:border-emerald-300'}`}>
                                            <input type="checkbox" name="confirmed" checked={formData.confirmed} onChange={handleChange} className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer" />
                                            <span className={`text-sm font-bold ${formData.confirmed ? 'text-emerald-700' : 'text-gray-700'}`}>Confirmed</span>
                                        </label>
                                    </div>

                                    {formData.need_followup && (
                                        <div className="animate-fadeIn">
                                            {renderInput("Owner follow-up date", "owner_followup_date", "datetime-local")}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="w-full lg:w-[350px] space-y-6">
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="bg-[#f8f7f5] px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                                <FaUserTie className="text-purple-500" />
                                <h4 className="font-bold text-sm text-gray-800">Assignment</h4>
                            </div>
                            <div className="p-4 space-y-4">
                                <div className="text-xs text-gray-500 flex items-center gap-1">
                                    Managed by: <span className="font-bold text-gray-800">{getManagerName()}</span>
                                </div>

                                <div className="flex flex-col gap-1.5 w-full">
                                    <label className="text-sm font-bold text-gray-700">Listing Owner</label>
                                    <div className={FIELD_WRAPPER + " flex gap-2"}>
                                        <div className="relative flex-1">
                                            <select
                                                name="listing_owner" value={formData.listing_owner || ""}
                                                onChange={handleChange} onKeyDown={handleEnterNavigation}
                                                className={`${FIELD_BASE} appearance-none cursor-pointer`}
                                                style={inputStyle(isFilled(formData.listing_owner))}
                                            >
                                                <option value="">Select Owner</option>
                                                {owners.map((o) => {
                                                    let label = o.name || o.company || o.phone;
                                                    if (!label || label.trim() === "") label = `Owner #${o.id}`;
                                                    return <option key={o.id} value={o.id}>{label}</option>;
                                                })}
                                            </select>
                                            <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
                                            <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(isFilled(formData.listing_owner))}`} />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowAddOwner(true)}
                                            disabled={loading}
                                            title="Add new owner"
                                            className="shrink-0 w-12 h-12 rounded-sm bg-[#1e3a8a] text-white flex items-center justify-center hover:bg-[#172554] transition-colors shadow-sm cursor-pointer disabled:opacity-50"
                                        >
                                            <FaPlus size={16} />
                                        </button>
                                    </div>
                                </div>

                                {renderSelect(
                                    "Listing Source", "listing_source",
                                    users.map(u => ({ value: u.profile_id || u.id, label: u.first_name ? `${u.first_name} ${u.last_name || ''}` : u.username })),
                                    "Select Source"
                                )}
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="bg-[#f8f7f5] px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                                <FaCheckCircle className="text-[#1e3a8a]" />
                                <h4 className="font-bold text-sm text-gray-800">Compliance & permit</h4>
                            </div>
                            <div className="p-4 space-y-4">
                                {renderSelect("Permit type", "permit_type", [
                                    {value: 'ADREC', label: 'ADREC'},
                                    {value: 'EXEMPT', label: 'EXEMPT'}
                                ], "Select")}

                                {formData.permit_type !== 'EXEMPT' && (
                                    <>
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-sm font-bold text-gray-700">Permit no.</label>
                                            <div className="flex gap-2">
                                                <input type="text" name="adrec_permit_no" value={formData.adrec_permit_no || ""} onChange={handleChange} onKeyDown={handleEnterNavigation} placeholder="7XXXXXXXXX" className={FIELD_BASE} />
                                                <button type="button" className="bg-white border border-gray-300 text-[#1e3a8a] px-3 rounded-sm text-xs font-bold hover:bg-gray-50 cursor-pointer">Validate</button>
                                            </div>
                                        </div>

                                        {renderSelect(
                                            "Permit status",
                                            "permit_status",
                                            [
                                                { value: "Permit request",  label: "Permit request" },
                                                { value: "Owner approved",  label: "Owner approved" },
                                                { value: "Paid",            label: "Paid" },
                                                { value: "Completed",       label: "Completed" },
                                            ],
                                            "Select Permit Status"
                                        )}

                                        {renderInput("Issue → expiry", "issue_expiry", "date")}
                                    </>
                                )}

                                <div className="pt-2">
                                    <label className={`flex items-center gap-2 p-3 rounded-sm border-2 cursor-pointer transition-colors ${formData.property_finder_request ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-gray-200 hover:border-emerald-300'}`}>
                                        <input
                                            type="checkbox"
                                            name="property_finder_request"
                                            checked={formData.property_finder_request}
                                            onChange={handleChange}
                                            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                                        />
                                        <FaHome
                                            className={formData.property_finder_request ? "text-emerald-600" : "text-gray-400"}
                                            size={18}
                                        />
                                        <span className={`text-sm font-bold ${formData.property_finder_request ? 'text-emerald-700' : 'text-gray-700'}`}>
                                            Property Finder Request
                                        </span>
                                    </label>
                                </div>

                                <div className="pt-4 border-t border-gray-100">
                                    <label className="block mb-2 text-sm font-bold text-gray-700">
                                        Title Deed <span className="text-[10px] font-normal text-gray-400">(PDF/JPG/PNG/WEBP, max 10 MB)</span>
                                    </label>

                                    {existingTitleDeedUrl && !titleDeedFile && (
                                        <div className="flex items-center justify-between bg-white border border-gray-200 rounded-sm px-3 py-2 mb-2">
                                            <a href={existingTitleDeedUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[#1e3a8a] font-bold text-xs truncate">
                                                <FaFilePdf /> Current title deed
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => setExistingTitleDeedUrl(null)}
                                                disabled={loading}
                                                className="text-red-500 hover:text-red-700 p-1"
                                                title="Hide preview (backend keeps file)"
                                            >
                                                <FaTimes size={12} />
                                            </button>
                                        </div>
                                    )}

                                    <label htmlFor="title_deed_input" className="flex flex-col items-center justify-center h-28 rounded-sm border-2 border-dashed border-gray-300 bg-white cursor-pointer hover:border-[#1e3a8a] hover:bg-[#1e3a8a]/5 transition-all">
                                        <FaUpload className="text-[#1e3a8a] mb-1" size={18} />
                                        <span className="font-bold text-gray-700 text-xs">Upload title deed</span>
                                        <span className="text-[10px] text-gray-400 mt-1">
                                            {titleDeedFile?.name || "PDF, JPG, PNG, WEBP"}
                                        </span>
                                        <input
                                            id="title_deed_input"
                                            type="file"
                                            accept={DEED_ACCEPT}
                                            onChange={handleTitleDeedChange}
                                            className="hidden"
                                            disabled={loading}
                                        />
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* STICKY FOOTER */}
                <div className="bg-white px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
                    <div className="flex gap-3 w-full sm:w-auto">
                        <button type="button" onClick={onClose} className="flex-1 sm:flex-none px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors cursor-pointer">
                            Cancel
                        </button>
                        {activeTab > 1 && (
                            <button type="button" onClick={(e) => { e.preventDefault(); setActiveTab(activeTab - 1); }} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors cursor-pointer">
                                <FaArrowLeft /> Back
                            </button>
                        )}
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto">
                        {activeTab < 5 ? (
                            <button type="button" onClick={(e) => { e.preventDefault(); setActiveTab(activeTab + 1); }} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-2.5 rounded-lg font-bold bg-[#1e3a8a] text-white hover:bg-[#172554] shadow-md transition-all cursor-pointer">
                                Next <FaArrowRight />
                            </button>
                        ) : (
                            <button type="submit" disabled={loading} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-2.5 rounded-lg font-bold transition-all bg-[#1e3a8a] text-white hover:bg-[#172554] shadow-md cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed">
                                {loading ? "Saving..." : (isEditMode ? "Update Listing" : "Save and Publish")}
                            </button>
                        )}
                    </div>
                </div>
            </form>

            {/* Modals */}
            {showAddOwner && (
                <AddEditLandLord
                    onClose={() => setShowAddOwner(false)}
                    onSuccess={handleOwnerCreated}
                />
            )}

            {showAddView && (
                <AddView
                    onClose={() => setShowAddView(false)}
                    onSuccess={handleViewCreated}
                />
            )}
        </div>
    );
};

export default AddEditListing;



// import React, { useState, useEffect } from "react";
// import toast from "react-hot-toast";
// import {
//     FaSave, FaTimes, FaHome, FaImage, FaMapMarkerAlt, FaMoneyBillWave,
//     FaListUl, FaBuilding, FaTag, FaExchangeAlt, FaCheckCircle, FaArrowRight,
//     FaArrowLeft, FaFileSignature, FaUserTie, FaCheck, FaFire, FaVideo,
//     FaIndustry, FaTractor, FaChartLine, FaPlus, FaFilePdf, FaUpload,
// } from "react-icons/fa";
// import { FiChevronDown, FiUploadCloud } from "react-icons/fi";
// import AddEditLandLord from './AddEditLandLoard';
// import AddView from "./AddView";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const FIELD_BASE = "w-full px-4 py-3 text-base sm:text-sm bg-white rounded-sm shadow-sm focus:outline-none transition-all duration-300 text-left";
// const FIELD_WRAPPER = "relative rounded-sm transition-shadow focus-within:ring-2 focus-within:ring-[#1e3a8a]/30";

// const PROPERTY_TYPES = {
//     residential: ["Apartment", "Commercial Building", "Compound", "Land", "Building", "Studio", "Townhouse", "Villa", "Twin villa"],
//     commercial: ["Apartment", "Commercial Building", "Building", "Land", "Villa", "Office", "Shop"],
//     agricultural: ["Farm", "Land"],
//     industrial: ["Land"],
//     investment: ["Apartment", "Villa", "Office", "Shop", "Building"],
// };

// const PROPERTY_STATUS = [
//     { value: 'draft', label: 'Draft' },
//     { value: 'live', label: 'Live' },
//     { value: 'under_mou', label: 'Under MOU' },
//     { value: 'under_reservation', label: 'Under Reservation' },
//     { value: 'sold', label: 'Sold' },
//     { value: 'rented', label: 'Rented' },
// ];

// const MAX_DEED_MB = 10;
// const DEED_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

// const AddEditListing = ({ listing, onClose, onSuccess }) => {
//     const isEditMode = !!listing;

//     const [loading, setLoading] = useState(false);
//     const [errors, setErrors] = useState({});
//     const [activeTab, setActiveTab] = useState(1);

//     const [owners, setOwners] = useState([]);
//     const [users, setUsers] = useState([]);

//     const [adZones, setAdZones] = useState([]);
//     const [areas, setAreas] = useState([]);
//     const [zones, setZones] = useState([]);
//     const [sectors, setSectors] = useState([]);
//     const [ownerships, setOwnerships] = useState([]);

//     // ✅ NEW: views list
//     const [views, setViews] = useState([]);

//     const [loadingAreas, setLoadingAreas] = useState(false);
//     const [loadingZones, setLoadingZones] = useState(false);
//     const [loadingSectors, setLoadingSectors] = useState(false);

//     const [showAddOwner, setShowAddOwner] = useState(false);
//     // ✅ NEW: add-view modal
//     const [showAddView, setShowAddView] = useState(false);

//     const [titleDeedFile, setTitleDeedFile] = useState(null);
//     const [existingTitleDeedUrl, setExistingTitleDeedUrl] = useState(null);

//     const [clearedFields, setClearedFields] = useState(new Set());

//     const [formData, setFormData] = useState({
//         property_status: "draft",
//         property_category: "residential",
//         property_offer: "sale",
//         property_type: "",

//         listing_owner: "",
//         listing_source: "",

//         need_followup: false,
//         owner_followup_date: "",

//         empty: false,
//         occupied: false,
//         evacuation_date: "",

//         confirmed: false,

//         reference_no: "",

//         title: "",
//         // ✅ NEW: view FK
//         view: "",
//         hot_deal: false,
//         marketing: false,
//         unit_no: "",
//         tenure: "",
//         bedrooms: "",
//         bathrooms: "",
//         parking: "",
//         furnished: "",
//         size: "",
//         built_up_area: "",
//         plot_size: "",
//         project_status: "",
//         project_name: "",
//         // ✅ NEW: property_project
//         property_project: "",

//         sale_price: "",
//         sale_price_sqft: "",
//         payment_method: "",
//         service_charge: "",

//         rent_price: "",
//         rent_price_yearly: "",
//         rent_type: "",

//         ad_zone: "",
//         area: "",
//         zone: "",
//         sector: "",
//         ownership: "",

//         location_text: "",
//         location_url: "",

//         municipality: "",
//         municipality_no: "",
//         road_name: "",
//         land_no: "",
//         plot_no: "",
//         plot_address: "",

//         permit_type: "ADREC",
//         adrec_permit_no: "",
//         // ✅ NEW: permit_status
//         permit_status: "",
//         issue_expiry: "",

//         property_finder_request: false,
//         property_finder: false,

//         title_description: "",
//         description: "",
//         notes: "",

//         central_ac: false, maids_room: false, built_in_wardrobes: false,
//         walk_in_closet: false, balcony_or_terrace: false, built_in_kitchen_appliances: false,
//         laundry_room: false, storage_areas: false, study_room: false,
//         security: false, lobby_in_building: false, cleaning_services: false,
//         private_pool: false, shared_pool: false, private_gym: false,
//         shared_gym: false, jacuzzi: false, reception_waiting_room: false,
//         atm_facility: false, cafeteria_or_canteen: false, private_garden: false,
//         view_of_landmark: false, childrens_play_area: false, barbeque_area: false,
//         pets_allowed: false, covered_parking: false, view_of_water: false,
//     });

//     const [coverImage, setCoverImage] = useState(null);
//     const [video1, setVideo1] = useState(null);
//     const [video2, setVideo2] = useState(null);
//     const [galleryImages, setGalleryImages] = useState([]);

//     const [coverPreview, setCoverPreview] = useState(null);
//     const [galleryPreviews, setGalleryPreviews] = useState([]);

//     const [video1Name, setVideo1Name] = useState("");
//     const [video2Name, setVideo2Name] = useState("");

//     const [manualRentYearly, setManualRentYearly] = useState(false);

//     // =========================================================
//     // FETCH OWNERS + VIEWS
//     // =========================================================
//     const fetchOwners = async () => {
//         const token = localStorage.getItem("access_token");
//         if (!token) return;
//         try {
//             const res = await fetch(`${BASE}/api/landlord/`, { headers: { Authorization: `Bearer ${token}` } });
//             if (res.ok) {
//                 const d = await res.json();
//                 setOwners(Array.isArray(d) ? d : d.results || []);
//             }
//         } catch (err) {
//             console.error("Error refreshing owners:", err);
//         }
//     };

//     // ✅ NEW: fetch views from /api/listingview/
//     const fetchViews = async () => {
//         const token = localStorage.getItem("access_token");
//         if (!token) return;
//         try {
//             const res = await fetch(`${BASE}/api/listingview/`, {
//                 headers: { Authorization: `Bearer ${token}` },
//             });
//             if (res.ok) {
//                 const d = await res.json();
//                 setViews(Array.isArray(d) ? d : d.results || d.views || []);
//             }
//         } catch (err) {
//             console.error("Error refreshing views:", err);
//         }
//     };

//     useEffect(() => {
//         const fetchData = async () => {
//             const token = localStorage.getItem("access_token");
//             if (!token) return;

//             try {
//                 const [ownersRes, usersRes, adzRes, ownerRes, viewsRes] = await Promise.all([
//                     fetch(`${BASE}/api/landlord/`, { headers: { Authorization: `Bearer ${token}` } }),
//                     fetch(`${BASE}/api/users/`, { headers: { Authorization: `Bearer ${token}` } }),
//                     fetch(`${BASE}/api/ad-zones/`, { headers: { Authorization: `Bearer ${token}` } }),
//                     fetch(`${BASE}/api/ownerships/`, { headers: { Authorization: `Bearer ${token}` } }),
//                     fetch(`${BASE}/api/listingview/`, { headers: { Authorization: `Bearer ${token}` } }), // ✅ NEW
//                 ]);

//                 if (ownersRes.ok) {
//                     const d = await ownersRes.json();
//                     setOwners(Array.isArray(d) ? d : d.results || []);
//                 }
//                 if (usersRes.ok) {
//                     const d = await usersRes.json();
//                     setUsers(Array.isArray(d) ? d : d.results || d.users || []);
//                 }
//                 if (adzRes.ok) {
//                     const d = await adzRes.json();
//                     setAdZones(Array.isArray(d) ? d : d.results || []);
//                 }
//                 if (ownerRes.ok) {
//                     const d = await ownerRes.json();
//                     setOwnerships(Array.isArray(d) ? d : d.results || []);
//                 }
//                 if (viewsRes.ok) {
//                     const d = await viewsRes.json();
//                     setViews(Array.isArray(d) ? d : d.results || d.views || []);
//                 }
//             } catch (err) {
//                 console.error("Error fetching data:", err);
//             }
//         };

//         fetchData();

//         if (isEditMode && listing) {
//             setFormData((prev) => ({
//                 ...prev,
//                 ...listing,
//                 property_status: listing.property_status || "draft",
//                 property_category: listing.property_category || "residential",
//                 property_offer: listing.property_offer || "sale",
//                 property_type: listing.property_type || "",
//                 hot_deal: !!listing.hot_deal,
//                 marketing: !!listing.marketing,
//                 property_finder_request: !!listing.property_finder_request,
//                 property_finder: !!listing.property_finder,

//                 need_followup: listing.need_followup ?? false,
//                 owner_followup_date: listing.owner_followup_date || "",
//                 confirmed: !!listing.confirmed,
//                 reference_no: listing.reference_no || "",

//                 // ✅ NEW: view
//                 view: listing.view || "",

//                 // ✅ NEW: property_project
//                 property_project: listing.property_project || "",

//                 // ✅ NEW: permit_status
//                 permit_status: listing.permit_status || "",

//                 size: listing.size || "",
//                 sale_price: listing.sale_price || "",
//                 sale_price_sqft: listing.sale_price_sqft || "",
//                 payment_method: listing.payment_method || "",
//                 service_charge: listing.service_charge || "",
//                 rent_price: listing.rent_price || "",
//                 rent_price_yearly: listing.rent_price_yearly || "",
//                 rent_type: listing.rent_type || "",
//                 issue_expiry: listing.issue_expiry || "",
//                 location_text: listing.location_text || "",
//                 location_url: listing.location_url || "",
//                 listing_owner: listing.listing_owner || "",
//                 listing_source: listing.listing_source || "",
//                 adrec_permit_no: listing.permit_no || "",
//                 permit_type: listing.permit_type || "ADREC",
//                 tenure: listing.tenure || "",
//                 ad_zone: listing.ad_zone || "",
//                 area: listing.area || "",
//                 zone: listing.zone || "",
//                 sector: listing.sector || "",
//                 ownership: listing.ownership || "",
//                 empty: !!listing.empty,
//                 occupied: !!listing.occupied,
//                 evacuation_date: listing.evacuation_date || "",
//             }));
//             if (listing.cover_image) setCoverPreview(listing.cover_image);
//             if (listing.gallery_images) setGalleryPreviews(listing.gallery_images.map((img) => img.image));
//             if (listing.video_1) setVideo1Name(listing.video_1.split('/').pop());
//             if (listing.video_2) setVideo2Name(listing.video_2.split('/').pop());

//             if (listing.title_deed_url || listing.title_deed) {
//                 setExistingTitleDeedUrl(listing.title_deed_url || listing.title_deed);
//             }

//             if (listing.rent_price_yearly && listing.rent_price_yearly !== listing.rent_price) {
//                 setManualRentYearly(true);
//             }
//         }
//     }, [isEditMode, listing]);

//     // =========================================================
//     // HIERARCHY FETCHERS
//     // =========================================================
//     const fetchAreas = async (adZoneId) => {
//         if (!adZoneId) { setAreas([]); return; }
//         setLoadingAreas(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             const res = await fetch(`${BASE}/api/areas/?ad_zone=${adZoneId}`, { headers: { Authorization: `Bearer ${token}` } });
//             if (res.ok) {
//                 const d = await res.json();
//                 setAreas(Array.isArray(d) ? d : d.results || []);
//             }
//         } finally { setLoadingAreas(false); }
//     };

//     const fetchZones = async (areaId) => {
//         if (!areaId) { setZones([]); return; }
//         setLoadingZones(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             const res = await fetch(`${BASE}/api/zones/?area=${areaId}`, { headers: { Authorization: `Bearer ${token}` } });
//             if (res.ok) {
//                 const d = await res.json();
//                 setZones(Array.isArray(d) ? d : d.results || []);
//             }
//         } finally { setLoadingZones(false); }
//     };

//     const fetchSectors = async (zoneId) => {
//         if (!zoneId) { setSectors([]); return; }
//         setLoadingSectors(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             const res = await fetch(`${BASE}/api/sectors/?zone=${zoneId}`, { headers: { Authorization: `Bearer ${token}` } });
//             if (res.ok) {
//                 const d = await res.json();
//                 setSectors(Array.isArray(d) ? d : d.results || []);
//             }
//         } finally { setLoadingSectors(false); }
//     };

//     useEffect(() => { if (formData.ad_zone) fetchAreas(formData.ad_zone); }, [formData.ad_zone]);
//     useEffect(() => { if (formData.area) fetchZones(formData.area); }, [formData.area]);
//     useEffect(() => { if (formData.zone) fetchSectors(formData.zone); }, [formData.zone]);

//     // =========================================================
//     // HANDLERS
//     // =========================================================
//     const handleChange = (e) => {
//         const { name, value, type, checked } = e.target;

//         if (name === "occupied" && !checked) {
//             setFormData((prev) => ({ ...prev, occupied: false, evacuation_date: "" }));
//             setErrors((prev) => ({ ...prev, occupied: "", evacuation_date: "" }));
//             return;
//         }

//         if (name === "need_followup" && !checked) {
//             setFormData((prev) => ({ ...prev, need_followup: false, owner_followup_date: "" }));
//             setErrors((prev) => ({ ...prev, need_followup: "", owner_followup_date: "" }));
//             return;
//         }

//         if (name === "permit_type") {
//             setFormData((prev) => ({
//                 ...prev,
//                 permit_type: value,
//                 property_finder: value === "ADREC",
//             }));
//         } else if (name === "rent_price" && !manualRentYearly) {
//             setFormData((prev) => ({
//                 ...prev,
//                 rent_price: value,
//                 rent_price_yearly: value,
//             }));
//         } else if (name === "rent_price_yearly") {
//             setManualRentYearly(true);
//             setFormData((prev) => ({ ...prev, rent_price_yearly: value }));
//         } else {
//             setFormData((prev) => ({
//                 ...prev,
//                 [name]: type === "checkbox" ? checked : value,
//             }));
//         }

//         if (isEditMode && type !== "checkbox" && (value === "" || value === null)) {
//             if (["unit_no", "permit_no", "reference_no", "adrec_permit_no"].includes(name)) {
//                 setClearedFields((prev) => new Set(prev).add(name === "adrec_permit_no" ? "permit_no" : name));
//             }
//         } else if (isEditMode && value !== "") {
//             setClearedFields((prev) => {
//                 const copy = new Set(prev);
//                 copy.delete(name === "adrec_permit_no" ? "permit_no" : name);
//                 return copy;
//             });
//         }

//         setErrors((prev) => ({ ...prev, [name]: "" }));
//     };

//     const handleAdZoneChange = (e) => {
//         const val = e.target.value;
//         setFormData(prev => ({ ...prev, ad_zone: val, area: "", zone: "", sector: "" }));
//         setAreas([]); setZones([]); setSectors([]);
//         if (val) fetchAreas(val);
//     };

//     const handleAreaChange = (e) => {
//         const val = e.target.value;
//         setFormData(prev => ({ ...prev, area: val, zone: "", sector: "" }));
//         setZones([]); setSectors([]);
//         if (val) fetchZones(val);
//     };

//     const handleZoneChange = (e) => {
//         const val = e.target.value;
//         setFormData(prev => ({ ...prev, zone: val, sector: "" }));
//         setSectors([]);
//         if (val) fetchSectors(val);
//     };

//     const handleEnterNavigation = (e) => {
//         if (e.key === "Enter") {
//             e.preventDefault();
//             const form = e.target.form;
//             if (!form) return;
//             const focusableElements = Array.from(
//                 form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')
//             ).filter(el => el.offsetParent !== null);
//             const index = focusableElements.indexOf(e.target);
//             if (index > -1 && index < focusableElements.length - 1) {
//                 focusableElements[index + 1].focus();
//             }
//         }
//     };

//     const handleImageChange = (e, type) => {
//         const files = e.target.files;
//         if (!files || files.length === 0) return;
//         if (type === "cover") {
//             setCoverImage(files[0]);
//             setCoverPreview(URL.createObjectURL(files[0]));
//         } else if (type === "gallery") {
//             const newFiles = Array.from(files);
//             setGalleryImages((prev) => [...prev, ...newFiles]);
//             setGalleryPreviews((prev) => [...prev, ...newFiles.map((f) => URL.createObjectURL(f))]);
//         }
//     };

//     const handleVideoChange = (e, type) => {
//         const file = e.target.files[0];
//         if (!file) return;
//         if (type === "video1") { setVideo1(file); setVideo1Name(file.name); }
//         else if (type === "video2") { setVideo2(file); setVideo2Name(file.name); }
//     };

//     const handleTitleDeedChange = (e) => {
//         const file = e.target.files?.[0];
//         if (!file) return;
//         const ext = file.name.split(".").pop().toLowerCase();
//         const allowed = ["pdf", "jpg", "jpeg", "png", "webp"];
//         if (!allowed.includes(ext)) {
//             toast.error("Invalid file type. Allowed: PDF, JPG, PNG, WEBP.");
//             return;
//         }
//         if (file.size > MAX_DEED_MB * 1024 * 1024) {
//             toast.error(`File too large. Max ${MAX_DEED_MB} MB.`);
//             return;
//         }
//         setTitleDeedFile(file);
//     };

//     const handleOwnerCreated = async () => {
//         setShowAddOwner(false);
//         await fetchOwners();
//         toast.success("Owner added successfully. You can select it now.");
//     };

//     // ✅ NEW: refresh views after AddView
//     const handleViewCreated = async () => {
//         setShowAddView(false);
//         await fetchViews();
//         toast.success("View added successfully. You can select it now.");
//     };

//     // =========================================================
//     // SUBMIT
//     // =========================================================
//     const handleSubmit = async (e) => {
//         if (e) e.preventDefault();
//         if (loading) return;

//         setLoading(true);
//         setErrors({});

//         try {
//             const token = localStorage.getItem("access_token");
//             if (!token) {
//                 toast.error("Please login to continue");
//                 setLoading(false);
//                 return;
//             }

//             if (!formData.title) {
//                 toast.error("Title is required.");
//                 setActiveTab(1);
//                 setLoading(false);
//                 return;
//             }

//             const data = new FormData();

//             const UI_ONLY = new Set(["size", "tenure", "project_status"]);
//             const FILE_FIELDS = new Set(["cover_image", "video_1", "video_2", "gallery_images", "title_deed"]);

//             Object.keys(formData).forEach((key) => {
//                 if (FILE_FIELDS.has(key) || UI_ONLY.has(key)) return;

//                 const value = formData[key];
//                 const apiKey = key === "adrec_permit_no" ? "permit_no" : key;

//                 if (typeof value === "boolean") {
//                     data.append(apiKey, value ? "true" : "false");
//                     return;
//                 }

//                 if (value === "" || value === null || value === undefined) {
//                     if (isEditMode && clearedFields.has(apiKey)) {
//                         data.append(apiKey, "");
//                     }
//                     return;
//                 }

//                 data.append(apiKey, value);
//             });

//             if (coverImage) data.append("cover_image", coverImage);
//             if (video1) data.append("video_1", video1);
//             if (video2) data.append("video_2", video2);
//             if (galleryImages.length > 0) {
//                 galleryImages.forEach((img) => data.append("gallery_images", img));
//             }
//             if (titleDeedFile) data.append("title_deed", titleDeedFile);

//             const url = isEditMode
//                 ? `${BASE}/api/crmlistings/${listing.id}/update/`
//                 : `${BASE}/api/crmlistings/create/`;

//             const response = await fetch(url, {
//                 method: isEditMode ? "PATCH" : "POST",
//                 headers: { Authorization: `Bearer ${token}` },
//                 body: data,
//             });

//             if (!response.ok) {
//                 let errorData = {};
//                 try { errorData = await response.json(); } catch (e) { /* non-JSON */ }

//                 const firstKey = Object.keys(errorData)[0];
//                 if (firstKey) {
//                     let msg = errorData[firstKey];
//                     if (Array.isArray(msg)) msg = msg[0];
//                     if (typeof msg === "object" && msg !== null) {
//                         msg = msg.detail || msg.message || JSON.stringify(msg);
//                     }

//                     if (firstKey === "unit_no" && String(msg).toLowerCase().includes("exist")) {
//                         toast.error("A listing with this Unit Number already exists.");
//                         setActiveTab(1);
//                     } else if (firstKey === "permit_no") {
//                         toast.error("A listing with this Permit Number already exists.");
//                         setActiveTab(5);
//                     } else {
//                         toast.error(`Error on ${firstKey}: ${msg}`);
//                     }
//                     setErrors({ [firstKey]: msg });
//                 } else {
//                     toast.error("Validation failed. Please check the form.");
//                 }
//                 throw new Error("Validation failed");
//             }

//             toast.success(isEditMode ? "✅ Listing updated!" : "✅ Listing saved!");
//             if (onSuccess) onSuccess();
//             if (onClose) onClose();

//         } catch (error) {
//             console.error("Submit error:", error);
//             if (!error.message.includes("Validation")) {
//                 toast.error(error.message || "An error occurred");
//             }
//         } finally {
//             setLoading(false);
//         }
//     };

//     // =========================================================
//     // UI HELPERS
//     // =========================================================
//     const isFilled = (val) => val !== undefined && val !== null && String(val).trim() !== "" && val !== false;

//     const inputStyle = (filled) => ({
//         borderTopColor: "transparent", borderBottomColor: "transparent",
//         borderRightColor: "transparent", borderLeftColor: filled ? "#1e3a8a" : "#ef4444",
//         borderWidth: "2px", borderStyle: "solid",
//         boxShadow: filled ? "0 0 0 3px rgba(30, 58, 138, 0.1)" : "0 0 0 3px rgba(239, 68, 68, 0.1)",
//     });

//     const getFieldIndicatorColor = (filled) => (filled ? "bg-[#1e3a8a]" : "bg-red-500");

//     const renderInput = (label, name, type = "text", placeholder = "", required = false) => {
//         const filled = isFilled(formData[name]);
//         return (
//             <div className="flex flex-col gap-1.5 w-full">
//                 <label className="text-sm font-bold text-gray-700">
//                     {label} {required && <span className="text-red-500">*</span>}
//                 </label>
//                 <div className={FIELD_WRAPPER}>
//                     <input
//                         type={type} name={name} value={formData[name] || ""}
//                         onChange={handleChange} onKeyDown={handleEnterNavigation}
//                         placeholder={placeholder} className={FIELD_BASE} style={inputStyle(filled)}
//                     />
//                     <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(filled)}`} />
//                 </div>
//                 {errors[name] && <p className="text-red-500 text-xs">{errors[name]}</p>}
//             </div>
//         );
//     };

//     const renderSelect = (label, name, options, placeholder = "Select...", required = false, disabled = false, onChangeFn = null, loadingOption = false) => {
//         const filled = isFilled(formData[name]);
//         return (
//             <div className="flex flex-col gap-1.5 w-full">
//                 <label className="text-sm font-bold text-gray-700">
//                     {label} {required && <span className="text-red-500">*</span>}
//                 </label>
//                 <div className={FIELD_WRAPPER}>
//                     <select
//                         name={name} value={formData[name] || ""}
//                         onChange={onChangeFn || handleChange} onKeyDown={handleEnterNavigation}
//                         className={`${FIELD_BASE} appearance-none cursor-pointer ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
//                         style={inputStyle(filled)} disabled={disabled}
//                     >
//                         <option value="">{loadingOption ? "Loading..." : placeholder}</option>
//                         {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
//                     </select>
//                     <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
//                     <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(filled)}`} />
//                 </div>
//                 {errors[name] && <p className="text-red-500 text-xs">{errors[name]}</p>}
//             </div>
//         );
//     };

//     const getManagerName = () => {
//         try {
//             const userStr = localStorage.getItem("user");
//             if (userStr) {
//                 const u = JSON.parse(userStr);
//                 return `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.username || "Active User";
//             }
//         } catch (e) {}
//         return "Active User";
//     };

//     const currentPropertyTypes = PROPERTY_TYPES[formData.property_category] || PROPERTY_TYPES['residential'];

//     return (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-6" dir="ltr">
//             <form onSubmit={handleSubmit} className="bg-[#f8f7f5] rounded-2xl shadow-2xl w-full max-w-7xl h-[95vh] flex flex-col overflow-hidden animate-fadeIn">

//                 {/* HEADER */}
//                 <div className="bg-white px-6 py-4 border-b border-gray-200 flex justify-between items-center shrink-0">
//                     <div className="flex items-center gap-4">
//                         <div className="w-12 h-12 rounded-xl bg-[#1e3a8a] flex items-center justify-center text-white shadow-md">
//                             <FaBuilding size={22} />
//                         </div>
//                         <div>
//                             <div className="flex items-center gap-3">
//                                 <h3 className="text-xl font-extrabold text-gray-900">
//                                     {isEditMode ? "Edit listing" : "New listing"}
//                                 </h3>
//                                 <span className="bg-[#1e3a8a]/10 text-[#1e3a8a] text-xs font-bold px-2.5 py-1 rounded-md capitalize">
//                                     {formData.property_status}
//                                 </span>
//                             </div>
//                             <p className="text-sm text-gray-500 mt-0.5">
//                                 {formData.title || "Untitled"} • {formData.property_offer === 'rent' ? 'Rent' : formData.property_offer === 'sale' ? 'Sale' : 'Rent & Sale'} • {formData.property_category}
//                             </p>
//                         </div>
//                     </div>
//                     <button type="button" onClick={onClose} disabled={loading} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer">
//                         <FaTimes size={20} />
//                     </button>
//                 </div>

//                 {/* TABS */}
//                 <div className="bg-white px-6 py-3 border-b border-gray-200 shrink-0 grid grid-cols-5 gap-2 md:gap-4 overflow-x-auto">
//                     {[
//                         { id: 1, label: "Property" },
//                         { id: 2, label: "Pricing & Loc" },
//                         { id: 3, label: "Amenities" },
//                         { id: 4, label: "Media" },
//                         { id: 5, label: "Publishing" }
//                     ].map((step) => (
//                         <button
//                             key={step.id} type="button"
//                             onClick={(e) => { e.preventDefault(); setActiveTab(step.id); }}
//                             className={`flex items-center justify-center gap-2 py-3 px-2 rounded-lg border-2 font-bold text-xs md:text-sm transition-all whitespace-nowrap cursor-pointer ${
//                                 activeTab === step.id ? "border-[#1e3a8a] bg-[#1e3a8a]/5 text-[#1e3a8a]" : "border-gray-100 bg-gray-50 text-gray-400 hover:bg-gray-100"
//                             }`}
//                         >
//                             <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] md:text-xs ${activeTab === step.id ? "bg-[#1e3a8a] text-white" : "bg-gray-200 text-gray-500"}`}>
//                                 {step.id}
//                             </span>
//                             {step.label}
//                         </button>
//                     ))}
//                 </div>

//                 {/* MAIN CONTENT */}
//                 <div className="flex-1 overflow-y-auto p-6 flex flex-col lg:flex-row gap-6 custom-scrollbar">

//                     <div className="flex-1 space-y-6">

//                         {/* TAB 1: PROPERTY */}
//                         {activeTab === 1 && (
//                             <div className="space-y-6 animate-fadeIn">
//                                 <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-end">
//                                     <div className="flex-1 w-full">
//                                         {renderInput("Listing Title", "title", "text", "e.g. Luxury 2BHK with Sea View", true)}
//                                     </div>
//                                     <div className="w-full md:w-auto pb-1 flex gap-2">
//                                         <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 cursor-pointer transition-all font-bold select-none ${formData.hot_deal ? "border-[#E53935]/50 bg-[#E53935]/10 text-[#E53935] shadow-sm" : "border-gray-200 bg-white text-gray-400 hover:border-gray-300"}`}>
//                                             <input type="checkbox" name="hot_deal" checked={formData.hot_deal} onChange={handleChange} className="hidden cursor-pointer" />
//                                             <FaFire size={18} className={`${formData.hot_deal ? "text-[#E53935] animate-pulse-slow" : "text-gray-400"}`} />
//                                             Hot Deal
//                                         </label>
//                                         <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 cursor-pointer transition-all font-bold select-none ${formData.marketing ? "border-[#1e3a8a]/50 bg-[#1e3a8a]/10 text-[#1e3a8a] shadow-sm" : "border-gray-200 bg-white text-gray-400 hover:border-gray-300"}`}>
//                                             <input type="checkbox" name="marketing" checked={formData.marketing} onChange={handleChange} className="hidden cursor-pointer" />
//                                             <FaChartLine size={18} className={`${formData.marketing ? "text-[#1e3a8a]" : "text-gray-400"}`} />
//                                             Marketing
//                                         </label>
//                                     </div>
//                                 </div>

//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
//                                     <div>
//                                         <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 block">Category</label>
//                                         <div className="grid grid-cols-2 gap-2">
//                                             {[
//                                                 { val: 'residential', label: 'Residential', icon: FaHome },
//                                                 { val: 'commercial', label: 'Commercial', icon: FaBuilding },
//                                                 { val: 'agricultural', label: 'Agriculture', icon: FaTractor },
//                                                 { val: 'industrial', label: 'Industrial', icon: FaIndustry },
//                                                 { val: 'investment', label: 'Investment', icon: FaChartLine }
//                                             ].map((cat) => (
//                                                 <button key={cat.val} type="button" onClick={() => setFormData({...formData, property_category: cat.val, property_type: ''})} className={`flex items-center justify-between p-2.5 rounded-lg border-2 transition-all cursor-pointer ${formData.property_category === cat.val ? 'border-[#1e3a8a] bg-[#1e3a8a]/5' : 'border-gray-200 hover:border-gray-300'}`}>
//                                                     <div className="flex flex-row items-center gap-2">
//                                                         <cat.icon className={formData.property_category === cat.val ? 'text-[#1e3a8a]' : 'text-gray-400'} size={16} />
//                                                         <span className="font-bold text-gray-800 text-xs">{cat.label}</span>
//                                                     </div>
//                                                     {formData.property_category === cat.val && <FaCheckCircle className="text-[#1e3a8a]" size={14} />}
//                                                 </button>
//                                             ))}
//                                         </div>
//                                     </div>
//                                     <div>
//                                         <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 block">Offer</label>
//                                         <div className="flex flex-col gap-2">
//                                             {[
//                                                 { val: 'sale', label: 'For Sale', icon: FaTag },
//                                                 { val: 'rent', label: 'For Rent', icon: FaExchangeAlt },
//                                                 { val: 'rent_and_sale', label: 'Rent & Sale', icon: FaExchangeAlt },
//                                             ].map((off) => (
//                                                 <button key={off.val} type="button" onClick={() => setFormData({...formData, property_offer: off.val})} className={`flex items-center justify-between p-2.5 rounded-lg border-2 transition-all cursor-pointer ${formData.property_offer === off.val ? 'border-[#1e3a8a] bg-[#1e3a8a]/5' : 'border-gray-200 hover:border-gray-300'}`}>
//                                                     <div className="flex flex-row items-center gap-2">
//                                                         <off.icon className={formData.property_offer === off.val ? 'text-[#1e3a8a]' : 'text-gray-400'} size={16} />
//                                                         <span className="font-bold text-gray-800 text-xs">{off.label}</span>
//                                                     </div>
//                                                     {formData.property_offer === off.val && <FaCheckCircle className="text-[#1e3a8a]" size={14} />}
//                                                 </button>
//                                             ))}
//                                         </div>
//                                     </div>
//                                 </div>

//                                 <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaHome className="text-gray-400"/> The property</h4>
//                                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
//                                         {renderSelect("Property type", "property_type", currentPropertyTypes.map(t => ({value: t, label: t})), "Select Type", true)}
//                                         {renderInput("Project Name (Off-plan)", "project_name", "text", "e.g. Pixel Tower")}

//                                         {/* ✅ NEW: property_project select — right after Project Name */}
//                                         {renderSelect(
//                                             "Project Phase",
//                                             "property_project",
//                                             [
//                                                 { value: "Ready", label: "Ready" },
//                                                 { value: "offplan primmary", label: "offplan primmary" },
//                                                 { value: "offplan secondry", label: "offplan secondry" },
//                                             ],
//                                             "Select Project Phase"
//                                         )}

//                                         {/* ✅ NEW: view select + ➕ button */}
//                                         <div className="flex flex-col gap-1.5 w-full">
//                                             <label className="text-sm font-bold text-gray-700">View</label>
//                                             <div className={FIELD_WRAPPER + " flex gap-2"}>
//                                                 <div className="relative flex-1">
//                                                     <select
//                                                         name="view"
//                                                         value={formData.view || ""}
//                                                         onChange={handleChange}
//                                                         onKeyDown={handleEnterNavigation}
//                                                         className={`${FIELD_BASE} appearance-none cursor-pointer`}
//                                                         style={inputStyle(isFilled(formData.view))}
//                                                     >
//                                                         <option value="">Select View</option>
//                                                         {views.map((v) => (
//                                                             <option key={v.id} value={v.id}>{v.name}</option>
//                                                         ))}
//                                                     </select>
//                                                     <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
//                                                     <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(isFilled(formData.view))}`} />
//                                                 </div>
//                                                 <button
//                                                     type="button"
//                                                     onClick={() => setShowAddView(true)}
//                                                     disabled={loading}
//                                                     title="Add new view"
//                                                     className="shrink-0 w-12 h-12 rounded-sm bg-[#1e3a8a] text-white flex items-center justify-center hover:bg-[#172554] transition-colors shadow-sm cursor-pointer disabled:opacity-50"
//                                                 >
//                                                     <FaPlus size={16} />
//                                                 </button>
//                                             </div>
//                                             {errors.view && <p className="text-red-500 text-xs">{errors.view}</p>}
//                                         </div>

//                                         {renderSelect("Bedrooms", "bedrooms", [1,2,3,4,5,6,7].map(n => ({value: n, label: n})), "Beds")}
//                                         {renderSelect("Bathrooms", "bathrooms", [1,2,3,4,5].map(n => ({value: n, label: n})), "Baths")}
//                                         {renderInput("Built-up area (sqft)", "built_up_area", "number", "e.g. 1,400")}
//                                         {renderInput("Plot size (sqft)", "plot_size", "number", "e.g. 2,500")}
//                                         {renderInput("Unit no.", "unit_no", "text", "e.g. 1203")}
//                                         {renderInput("Reference No.", "reference_no", "text", "Auto-generated if blank")}
//                                         {renderSelect("Parking", "parking", [1,2,3,4].map(n => ({value: n, label: n})), "Parking")}
//                                         {renderSelect("Furnished", "furnished", [{value: 'furnished', label: 'Furnished'}, {value: 'unfurnished', label: 'Unfurnished'}], "Furnished")}
//                                     </div>
//                                 </div>

//                                 <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaListUl className="text-gray-400"/> Description</h4>
//                                     <div className="space-y-4">
//                                         {renderInput("Title Description", "title_description", "text", "Short summary title")}
//                                         <div className="flex flex-col gap-1.5">
//                                             <label className="text-sm font-bold text-gray-700">Description</label>
//                                             <textarea name="description" value={formData.description || ""} onChange={handleChange} onKeyDown={handleEnterNavigation} rows="4" className={FIELD_BASE} placeholder="Describe the property..."></textarea>
//                                         </div>
//                                         {renderInput("Notes", "notes", "text", "Additional private notes")}
//                                     </div>
//                                 </div>
//                             </div>
//                         )}

//                         {/* TAB 2: PRICING & LOCATION */}
//                         {activeTab === 2 && (
//                             <div className="space-y-6 animate-fadeIn">
//                                 <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaMoneyBillWave className="text-gray-400"/> Pricing</h4>

//                                     <div className="flex flex-row items-center gap-2 mb-4 bg-[#f8f7f5] p-3 rounded-lg border border-gray-100 w-fit">
//                                         <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">ASKING PRICE FOR:</span>
//                                         <span className="text-sm font-extrabold uppercase px-2 py-0.5 rounded bg-[#1e3a8a]/10 text-[#1e3a8a]">
//                                             {formData.property_offer === 'rent' ? 'RENT' : formData.property_offer === 'sale' ? 'SALE' : 'RENT & SALE'}
//                                         </span>
//                                     </div>

//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//                                         {(formData.property_offer === 'sale' || formData.property_offer === 'rent_and_sale') && (
//                                             <div className="border border-gray-100 p-4 rounded-lg bg-gray-50/50 space-y-4">
//                                                 <h5 className="font-bold text-gray-700 text-sm border-b pb-2">Sale Pricing</h5>
//                                                 {renderInput("Sale Price (AED)", "sale_price", "number", "e.g. 1500000")}
//                                                 {renderInput("Sale Price / sqft", "sale_price_sqft", "number")}
//                                                 {renderSelect("Payment Method", "payment_method", [
//                                                     {value: 'Cash', label: 'Cash'},
//                                                     {value: 'Mortgage', label: 'Mortgage'},
//                                                     {value: 'Cheques', label: 'Cheques'},
//                                                     {value: 'Bank Transfer', label: 'Bank Transfer'}
//                                                 ], "Select Method")}
//                                                 {renderInput("Service Charge", "service_charge", "number", "e.g. 5000")}
//                                             </div>
//                                         )}

//                                         {(formData.property_offer === 'rent' || formData.property_offer === 'rent_and_sale') && (
//                                             <div className="border border-gray-100 p-4 rounded-lg bg-gray-50/50 space-y-4">
//                                                 <h5 className="font-bold text-gray-700 text-sm border-b pb-2">Rent Pricing</h5>
//                                                 {renderInput("Rent Price (AED)", "rent_price", "number", "e.g. 10000")}
//                                                 {renderInput("Yearly Rent (AED)", "rent_price_yearly", "number", "e.g. 120000")}
//                                                 {renderSelect("Rent Type", "rent_type", [
//                                                     {value: 'Yearly', label: 'Yearly'},
//                                                     {value: 'Monthly', label: 'Monthly'},
//                                                     {value: 'Daily', label: 'Daily'}
//                                                 ], "Select Rent Type")}
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>

//                                 <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaMapMarkerAlt className="text-gray-400"/> Location</h4>
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//                                         {renderSelect("Ad Zone", "ad_zone", adZones.map(z => ({value: z.id, label: z.name})), "Select Ad Zone", false, false, handleAdZoneChange)}
//                                         {renderSelect("Area", "area", areas.map(a => ({value: a.id, label: a.name})), "Select Area", false, !formData.ad_zone, handleAreaChange, loadingAreas)}
//                                         {renderSelect("Zone", "zone", zones.map(z => ({value: z.id, label: z.name})), "Select Zone", false, !formData.area, handleZoneChange, loadingZones)}
//                                         {renderSelect("Sector", "sector", sectors.map(s => ({value: s.id, label: s.name})), "Select Sector", false, !formData.zone, handleChange, loadingSectors)}
//                                         {renderSelect("Ownership", "ownership", ownerships.map(o => ({value: o.id, label: o.name})), "Select Ownership")}
//                                     </div>

//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5 pt-5 border-t border-gray-100">
//                                         {renderInput("Location Text", "location_text", "text", "e.g. Tower 2, Floor 8")}
//                                         {renderInput("Location URL", "location_url", "url", "https://maps.google.com/...")}
//                                     </div>

//                                     <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-gray-100">
//                                         {renderInput("Municipality", "municipality", "text", "e.g. Abu Dhabi")}
//                                         {renderInput("Municipality No.", "municipality_no", "text")}
//                                         {renderInput("Road Name", "road_name", "text")}
//                                         {renderInput("Land No.", "land_no", "text")}
//                                         {renderInput("Plot No.", "plot_no", "text")}
//                                         {renderInput("Plot Address", "plot_address", "text")}
//                                     </div>
//                                 </div>
//                             </div>
//                         )}

//                         {/* TAB 3: AMENITIES */}
//                         {activeTab === 3 && (
//                             <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm animate-fadeIn">
//                                 <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaCheck className="text-green-500"/> Select Amenities</h4>
//                                 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
//                                     {Object.keys(formData).filter(k => typeof formData[k] === 'boolean' && !['hot_deal', 'marketing', 'property_finder', 'property_finder_request', 'empty', 'occupied', 'need_followup', 'confirmed'].includes(k)).map((amenity) => (
//                                         <label key={amenity} className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData[amenity] ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
//                                             <input type="checkbox" name={amenity} checked={formData[amenity]} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
//                                             <span className="text-sm text-gray-700 capitalize truncate">{amenity.replace(/_/g, ' ')}</span>
//                                         </label>
//                                     ))}
//                                 </div>
//                             </div>
//                         )}

//                         {/* TAB 4: MEDIA */}
//                         {activeTab === 4 && (
//                             <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-8 animate-fadeIn">
//                                 <div>
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaImage className="text-gray-400"/> Cover Image</h4>
//                                     <div className="flex gap-4 items-center">
//                                         <label className="w-40 h-40 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
//                                             <FiUploadCloud size={24} className="text-gray-400 mb-2" />
//                                             <span className="text-sm text-gray-500 font-bold">Upload</span>
//                                             <input type="file" accept="image/*" className="hidden cursor-pointer" onChange={(e) => handleImageChange(e, 'cover')} />
//                                         </label>
//                                         {coverPreview && (
//                                             <div className="w-40 h-40 rounded-xl overflow-hidden border border-gray-200">
//                                                 <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>
//                                 <div className="border-t border-gray-200 pt-6">
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaImage className="text-gray-400"/> Gallery Images</h4>
//                                     <div className="flex flex-wrap gap-4">
//                                         {galleryPreviews.map((src, i) => (
//                                             <div key={i} className="w-28 h-28 rounded-lg overflow-hidden border border-gray-200">
//                                                 <img src={src} alt={`Gallery ${i}`} className="w-full h-full object-cover" />
//                                             </div>
//                                         ))}
//                                         <label className="w-28 h-28 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
//                                             <FiUploadCloud size={20} className="text-gray-400" />
//                                             <input type="file" accept="image/*" multiple className="hidden cursor-pointer" onChange={(e) => handleImageChange(e, 'gallery')} />
//                                         </label>
//                                     </div>
//                                 </div>
//                                 <div className="border-t border-gray-200 pt-6">
//                                     <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><FaVideo className="text-gray-400"/> Videos (Optional)</h4>
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                                         <div className="flex flex-col gap-1.5">
//                                             <label className="text-sm font-bold text-gray-700">Video 1</label>
//                                             <input type="file" accept="video/*" onChange={(e) => handleVideoChange(e, 'video1')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-sm file:border-0 file:text-sm file:font-bold file:bg-[#1e3a8a]/10 file:text-[#1e3a8a] hover:file:bg-[#1e3a8a]/20 cursor-pointer border border-gray-200 rounded-sm bg-white" />
//                                             {video1Name && <p className="text-xs text-green-600 font-medium">Selected: {video1Name}</p>}
//                                         </div>
//                                         <div className="flex flex-col gap-1.5">
//                                             <label className="text-sm font-bold text-gray-700">Video 2</label>
//                                             <input type="file" accept="video/*" onChange={(e) => handleVideoChange(e, 'video2')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-sm file:border-0 file:text-sm file:font-bold file:bg-[#1e3a8a]/10 file:text-[#1e3a8a] hover:file:bg-[#1e3a8a]/20 cursor-pointer border border-gray-200 rounded-sm bg-white" />
//                                             {video2Name && <p className="text-xs text-green-600 font-medium">Selected: {video2Name}</p>}
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         )}

//                         {/* TAB 5: PUBLISHING */}
//                         {activeTab === 5 && (
//                             <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-6 animate-fadeIn">
//                                 <h4 className="font-extrabold text-gray-800 mb-2 flex items-center gap-2">
//                                     <FaFileSignature className="text-gray-400"/> Publishing Status
//                                 </h4>
//                                 <p className="text-sm text-gray-500 mb-4">Select the current status of this listing.</p>
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                                     {PROPERTY_STATUS.map((status) => (
//                                         <button
//                                             key={status.value} type="button" onClick={() => setFormData(prev => ({ ...prev, property_status: status.value }))}
//                                             className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all cursor-pointer ${
//                                                 formData.property_status === status.value ? "border-[#1e3a8a] bg-[#1e3a8a]/5" : "border-gray-200 bg-white hover:border-gray-300"
//                                             }`}
//                                         >
//                                             <span className={`font-bold ${formData.property_status === status.value ? "text-[#1e3a8a]" : "text-gray-700"}`}>
//                                                 {status.label}
//                                             </span>
//                                             {formData.property_status === status.value && <FaCheckCircle className="text-[#1e3a8a]" />}
//                                         </button>
//                                     ))}
//                                 </div>

//                                 {/* Occupancy */}
//                                 <div className="pt-5 border-t border-gray-100 space-y-4">
//                                     <h5 className="font-bold text-gray-700 text-sm">Occupancy</h5>

//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                                         <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.empty ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
//                                             <input type="checkbox" name="empty" checked={formData.empty} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
//                                             <span className={`text-sm font-bold ${formData.empty ? 'text-[#1e3a8a]' : 'text-gray-700'}`}>Empty (unfurnished / vacant)</span>
//                                         </label>

//                                         <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.occupied ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
//                                             <input type="checkbox" name="occupied" checked={formData.occupied} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
//                                             <span className={`text-sm font-bold ${formData.occupied ? 'text-[#1e3a8a]' : 'text-gray-700'}`}>Occupied</span>
//                                         </label>
//                                     </div>

//                                     {formData.occupied && (
//                                         <div className="animate-fadeIn">
//                                             {renderInput("Evacuation date", "evacuation_date", "date")}
//                                         </div>
//                                     )}
//                                 </div>

//                                 {/* Follow-up + confirmed */}
//                                 <div className="pt-5 border-t border-gray-100 space-y-4">
//                                     <h5 className="font-bold text-gray-700 text-sm">Follow-up & Confirmation</h5>

//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                                         <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.need_followup ? 'bg-[#1e3a8a]/5 border-[#1e3a8a]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
//                                             <input type="checkbox" name="need_followup" checked={formData.need_followup} onChange={handleChange} className="w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer" />
//                                             <span className={`text-sm font-bold ${formData.need_followup ? 'text-[#1e3a8a]' : 'text-gray-700'}`}>Needs follow-up</span>
//                                         </label>

//                                         <label className={`flex items-center gap-2 p-3 rounded-sm border cursor-pointer transition-colors ${formData.confirmed ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-gray-200 hover:border-emerald-300'}`}>
//                                             <input type="checkbox" name="confirmed" checked={formData.confirmed} onChange={handleChange} className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer" />
//                                             <span className={`text-sm font-bold ${formData.confirmed ? 'text-emerald-700' : 'text-gray-700'}`}>Confirmed</span>
//                                         </label>
//                                     </div>

//                                     {formData.need_followup && (
//                                         <div className="animate-fadeIn">
//                                             {renderInput("Owner follow-up date", "owner_followup_date", "datetime-local")}
//                                         </div>
//                                     )}
//                                 </div>
//                             </div>
//                         )}
//                     </div>

//                     {/* RIGHT COLUMN */}
//                     <div className="w-full lg:w-[350px] space-y-6">
//                         <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
//                             <div className="bg-[#f8f7f5] px-4 py-3 border-b border-gray-100 flex items-center gap-2">
//                                 <FaUserTie className="text-purple-500" />
//                                 <h4 className="font-bold text-sm text-gray-800">Assignment</h4>
//                             </div>
//                             <div className="p-4 space-y-4">
//                                 <div className="text-xs text-gray-500 flex items-center gap-1">
//                                     Managed by: <span className="font-bold text-gray-800">{getManagerName()}</span>
//                                 </div>

//                                 <div className="flex flex-col gap-1.5 w-full">
//                                     <label className="text-sm font-bold text-gray-700">Listing Owner</label>
//                                     <div className={FIELD_WRAPPER + " flex gap-2"}>
//                                         <div className="relative flex-1">
//                                             <select
//                                                 name="listing_owner" value={formData.listing_owner || ""}
//                                                 onChange={handleChange} onKeyDown={handleEnterNavigation}
//                                                 className={`${FIELD_BASE} appearance-none cursor-pointer`}
//                                                 style={inputStyle(isFilled(formData.listing_owner))}
//                                             >
//                                                 <option value="">Select Owner</option>
//                                                 {owners.map((o) => {
//                                                     let label = o.name || o.company || o.phone;
//                                                     if (!label || label.trim() === "") label = `Owner #${o.id}`;
//                                                     return <option key={o.id} value={o.id}>{label}</option>;
//                                                 })}
//                                             </select>
//                                             <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
//                                             <div className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${getFieldIndicatorColor(isFilled(formData.listing_owner))}`} />
//                                         </div>
//                                         <button
//                                             type="button"
//                                             onClick={() => setShowAddOwner(true)}
//                                             disabled={loading}
//                                             title="Add new owner"
//                                             className="shrink-0 w-12 h-12 rounded-sm bg-[#1e3a8a] text-white flex items-center justify-center hover:bg-[#172554] transition-colors shadow-sm cursor-pointer disabled:opacity-50"
//                                         >
//                                             <FaPlus size={16} />
//                                         </button>
//                                     </div>
//                                 </div>

//                                 {renderSelect(
//                                     "Listing Source", "listing_source",
//                                     users.map(u => ({ value: u.profile_id || u.id, label: u.first_name ? `${u.first_name} ${u.last_name || ''}` : u.username })),
//                                     "Select Source"
//                                 )}
//                             </div>
//                         </div>

//                         <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
//                             <div className="bg-[#f8f7f5] px-4 py-3 border-b border-gray-100 flex items-center gap-2">
//                                 <FaCheckCircle className="text-[#1e3a8a]" />
//                                 <h4 className="font-bold text-sm text-gray-800">Compliance & permit</h4>
//                             </div>
//                             <div className="p-4 space-y-4">
//                                 {renderSelect("Permit type", "permit_type", [
//                                     {value: 'ADREC', label: 'ADREC'},
//                                     {value: 'EXEMPT', label: 'EXEMPT'}
//                                 ], "Select")}

//                                 {formData.permit_type !== 'EXEMPT' && (
//                                     <>
//                                         <div className="flex flex-col gap-1.5">
//                                             <label className="text-sm font-bold text-gray-700">Permit no.</label>
//                                             <div className="flex gap-2">
//                                                 <input type="text" name="adrec_permit_no" value={formData.adrec_permit_no || ""} onChange={handleChange} onKeyDown={handleEnterNavigation} placeholder="7XXXXXXXXX" className={FIELD_BASE} />
//                                                 <button type="button" className="bg-white border border-gray-300 text-[#1e3a8a] px-3 rounded-sm text-xs font-bold hover:bg-gray-50 cursor-pointer">Validate</button>
//                                             </div>
//                                         </div>

//                                         {/* ✅ NEW: permit_status select */}
//                                         {renderSelect(
//                                             "Permit status",
//                                             "permit_status",
//                                             [
//                                                 { value: "Permit request",  label: "Permit request" },
//                                                 { value: "Owner approved",  label: "Owner approved" },
//                                                 { value: "Paid",            label: "Paid" },
//                                                 { value: "Completed",       label: "Completed" },
//                                             ],
//                                             "Select Permit Status"
//                                         )}

//                                         {renderInput("Issue → expiry", "issue_expiry", "date")}
//                                     </>
//                                 )}

//                                 <div className="pt-2">
//                                     <label className={`flex items-center gap-2 p-3 rounded-sm border-2 cursor-pointer transition-colors ${formData.property_finder_request ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-gray-200 hover:border-emerald-300'}`}>
//                                         <input
//                                             type="checkbox"
//                                             name="property_finder_request"
//                                             checked={formData.property_finder_request}
//                                             onChange={handleChange}
//                                             className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
//                                         />
//                                         <FaHome
//                                             className={formData.property_finder_request ? "text-emerald-600" : "text-gray-400"}
//                                             size={18}
//                                         />
//                                         <span className={`text-sm font-bold ${formData.property_finder_request ? 'text-emerald-700' : 'text-gray-700'}`}>
//                                             Property Finder Request
//                                         </span>
//                                     </label>
//                                 </div>

//                                 <div className="pt-4 border-t border-gray-100">
//                                     <label className="block mb-2 text-sm font-bold text-gray-700">
//                                         Title Deed <span className="text-[10px] font-normal text-gray-400">(PDF/JPG/PNG/WEBP, max 10 MB)</span>
//                                     </label>

//                                     {existingTitleDeedUrl && !titleDeedFile && (
//                                         <div className="flex items-center justify-between bg-white border border-gray-200 rounded-sm px-3 py-2 mb-2">
//                                             <a href={existingTitleDeedUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[#1e3a8a] font-bold text-xs truncate">
//                                                 <FaFilePdf /> Current title deed
//                                             </a>
//                                             <button
//                                                 type="button"
//                                                 onClick={() => setExistingTitleDeedUrl(null)}
//                                                 disabled={loading}
//                                                 className="text-red-500 hover:text-red-700 p-1"
//                                                 title="Hide preview (backend keeps file)"
//                                             >
//                                                 <FaTimes size={12} />
//                                             </button>
//                                         </div>
//                                     )}

//                                     <label htmlFor="title_deed_input" className="flex flex-col items-center justify-center h-28 rounded-sm border-2 border-dashed border-gray-300 bg-white cursor-pointer hover:border-[#1e3a8a] hover:bg-[#1e3a8a]/5 transition-all">
//                                         <FaUpload className="text-[#1e3a8a] mb-1" size={18} />
//                                         <span className="font-bold text-gray-700 text-xs">Upload title deed</span>
//                                         <span className="text-[10px] text-gray-400 mt-1">
//                                             {titleDeedFile?.name || "PDF, JPG, PNG, WEBP"}
//                                         </span>
//                                         <input
//                                             id="title_deed_input"
//                                             type="file"
//                                             accept={DEED_ACCEPT}
//                                             onChange={handleTitleDeedChange}
//                                             className="hidden"
//                                             disabled={loading}
//                                         />
//                                     </label>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {/* STICKY FOOTER */}
//                 <div className="bg-white px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
//                     <div className="flex gap-3 w-full sm:w-auto">
//                         <button type="button" onClick={onClose} className="flex-1 sm:flex-none px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors cursor-pointer">
//                             Cancel
//                         </button>
//                         {activeTab > 1 && (
//                             <button type="button" onClick={(e) => { e.preventDefault(); setActiveTab(activeTab - 1); }} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors cursor-pointer">
//                                 <FaArrowLeft /> Back
//                             </button>
//                         )}
//                     </div>
//                     <div className="flex gap-3 w-full sm:w-auto">
//                         {activeTab < 5 ? (
//                             <button type="button" onClick={(e) => { e.preventDefault(); setActiveTab(activeTab + 1); }} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-2.5 rounded-lg font-bold bg-[#1e3a8a] text-white hover:bg-[#172554] shadow-md transition-all cursor-pointer">
//                                 Next <FaArrowRight />
//                             </button>
//                         ) : (
//                             <button type="submit" disabled={loading} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-2.5 rounded-lg font-bold transition-all bg-[#1e3a8a] text-white hover:bg-[#172554] shadow-md cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed">
//                                 {loading ? "Saving..." : (isEditMode ? "Update Listing" : "Save and Publish")}
//                             </button>
//                         )}
//                     </div>
//                 </div>
//             </form>

//             {/* ✅ AddEditLandLord modal */}
//             {showAddOwner && (
//                 <AddEditLandLord
//                     onClose={() => setShowAddOwner(false)}
//                     onSuccess={handleOwnerCreated}
//                 />
//             )}

//             {/* ✅ AddView modal */}
//             {showAddView && (
//                 <AddView
//                     onClose={() => setShowAddView(false)}
//                     onSuccess={handleViewCreated}
//                 />
//             )}
//         </div>
//     );
// };

// export default AddEditListing;


