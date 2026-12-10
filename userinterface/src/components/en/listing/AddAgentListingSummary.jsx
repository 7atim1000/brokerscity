import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import {
    FaSave,
    FaTimes,
    FaUserShield,
    FaHome,
    FaBed,
    FaBath,          // ✅ NEW
    FaTag,
    FaMapMarkerAlt,
    FaLink,
    FaPhone,
    FaUserCheck,
} from "react-icons/fa";
import { FiEdit2, FiPlus } from "react-icons/fi";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Shared field classes (mirrors AddEditPermit)
============================================================ */
const FIELD_BASE =
    "w-full px-4 py-3 text-base sm:text-sm bg-white rounded-sm shadow-sm focus:outline-none transition-all duration-300 text-left";
const FIELD_WRAPPER =
    "relative rounded-sm transition-shadow focus-within:ring-2 focus-within:ring-[#1e3a8a]/30";

/* ============================================================
   Property Offer options
============================================================ */
const OFFER_OPTIONS = [
    { value: "sale", label: "Sale" },
    { value: "rent", label: "Rent" },
    { value: "rent_and_sale", label: "Rent and Sale" },
];

/* ============================================================
   Component
============================================================ */
const AddAgentListingSummary = ({ listing, onClose, onSuccess }) => {
    const isEditMode = !!listing;

    /* --------------------------------------------------------
       State
    -------------------------------------------------------- */
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const defaultFormData = {
        title: "",
        bedrooms: "",
        bathrooms: "",   // ✅ NEW
        property_offer: "",
        zone: "",
        location_text: "",
        location_url: "",
        owner_phone: "",
        listing_source: "",
    };

    const [formData, setFormData] = useState(defaultFormData);

    // Users for "listing_source" dropdown
    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);

    const firstInputRef = useRef(null);

    /* --------------------------------------------------------
       Initial data + users fetch
    -------------------------------------------------------- */
    useEffect(() => {
        const fetchUsers = async () => {
            setLoadingUsers(true);
            try {
                const token = localStorage.getItem("access_token");
                const res = await fetch(`${BASE}/api/users/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                    const data = await res.json();
                    const list = Array.isArray(data)
                        ? data
                        : data.results || data.users || [];
                    setUsers(list);
                }
            } catch (err) {
                console.error("Failed to load users:", err);
            } finally {
                setLoadingUsers(false);
            }
        };

        fetchUsers();

        if (isEditMode && listing) {
            setFormData({
                title: listing.title || "",
                bedrooms: listing.bedrooms ?? "",
                bathrooms: listing.bathrooms ?? "",   // ✅ NEW
                property_offer: listing.property_offer || "",
                zone: listing.zone || "",
                location_text: listing.location_text || "",
                location_url: listing.location_url || "",
                owner_phone: listing.owner_phone || "",
                listing_source:
                    listing.listing_source != null
                        ? String(listing.listing_source)
                        : "",
            });
        }

        setTimeout(() => firstInputRef.current?.focus(), 100);
    }, [isEditMode, listing]);

    /* --------------------------------------------------------
       Handlers
    -------------------------------------------------------- */
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: "" }));
    };

    const handleEnterNavigation = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const form = e.target.form;
            const idx = Array.prototype.indexOf.call(form.elements, e.target);
            if (form.elements[idx + 1]) form.elements[idx + 1].focus();
        }
    };

    /* --------------------------------------------------------
       Submit
    -------------------------------------------------------- */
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

            // Basic client-side checks
            const newErrors = {};
            if (!formData.title.trim()) {
                newErrors.title = "Title is required";
            }
            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                toast.error("Please fix the highlighted fields");
                setLoading(false);
                return;
            }

            // Build payload — only writable fields
            const payload = {
                title: formData.title.trim(),
                bedrooms:
                    formData.bedrooms === "" ? null : Number(formData.bedrooms),
                bathrooms:                                    // ✅ NEW
                    formData.bathrooms === ""
                        ? null
                        : Number(formData.bathrooms),
                property_offer: formData.property_offer || null,
                zone: formData.zone.trim(),
                location_text: formData.location_text.trim() || null,
                location_url: formData.location_url.trim() || null,
                owner_phone: formData.owner_phone.trim() || null,
                listing_source:
                    formData.listing_source === ""
                        ? null
                        : Number(formData.listing_source),
            };

            const url = isEditMode
                ? `${BASE}/api/crm-agent-listings/${listing.id}/update/`
                : `${BASE}/api/crm-agent-listings/create/`;

            const method = isEditMode ? "PATCH" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            let data = null;
            try {
                data = await response.json();
            } catch {
                data = null;
            }

            if (!response.ok) {
                if (data?.errors && typeof data.errors === "object") {
                    const flat = {};
                    Object.keys(data.errors).forEach((key) => {
                        flat[key] = Array.isArray(data.errors[key])
                            ? data.errors[key][0]
                            : data.errors[key];
                    });
                    setErrors(flat);
                }
                throw new Error(
                    data?.message || `Failed to save (HTTP ${response.status})`
                );
            }

            toast.success(
                isEditMode
                    ? "✅ Listing updated successfully"
                    : "✅ Listing created successfully"
            );

            onSuccess?.();
            onClose?.();
        } catch (error) {
            console.error("Submit error:", error);
            toast.error(error.message || "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    /* --------------------------------------------------------
       Field styling helpers
    -------------------------------------------------------- */
    const isFilled = (val) =>
        val !== undefined && val !== null && String(val).trim() !== "";

    const inputStyle = (filled, hasError) => ({
        borderTopColor: "transparent",
        borderBottomColor: "transparent",
        borderRightColor: "transparent",
        borderLeftColor: hasError
            ? "#ef4444"
            : filled
            ? "#1e3a8a"
            : "#ef4444",
        borderWidth: "2px",
        borderStyle: "solid",
        boxShadow: hasError
            ? "0 0 0 3px rgba(239, 68, 68, 0.1)"
            : filled
            ? "0 0 0 3px rgba(30, 58, 138, 0.1)"
            : "0 0 0 3px rgba(239, 68, 68, 0.1)",
    });

    const indicatorColor = (filled, hasError) =>
        hasError
            ? "bg-red-500"
            : filled
            ? "bg-[#1e3a8a]"
            : "bg-red-500";

    /* --------------------------------------------------------
       Header manager name
    -------------------------------------------------------- */
    const getManagerName = () => {
        if (isEditMode) {
            return (
                listing?.created_by_name ||
                listing?.listing_source_name ||
                "System User"
            );
        }
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const u = JSON.parse(userStr);
                return (
                    `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
                    u.username
                );
            }
        } catch {
            /* ignore */
        }
        return (
            localStorage.getItem("user_name") ||
            localStorage.getItem("first_name") ||
            "Active User"
        );
    };

    /* --------------------------------------------------------
       Render
    -------------------------------------------------------- */
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6"
            dir="ltr"
        >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] flex flex-col overflow-hidden animate-fadeIn">
                {/* HEADER */}
                <div className="relative flex justify-between items-center px-6 py-5 border-b border-gray-100 bg-white sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#a47d52]/10 flex items-center justify-center border border-[#a47d52]/20 shrink-0">
                            {isEditMode ? (
                                <FiEdit2 className="text-[#a47d52]" size={18} />
                            ) : (
                                <FiPlus className="text-[#a47d52]" size={18} />
                            )}
                        </div>
                        <h3 className="text-lg font-extrabold text-gray-800 whitespace-nowrap">
                            {isEditMode ? "Edit Agent Listing" : "Add Agent Listing"}
                        </h3>
                    </div>

                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                        <div className="flex items-center gap-2 bg-[#1e3a8a]/5 border border-[#1e3a8a]/20 px-4 py-1.5 rounded-full shadow-sm cursor-default hover:bg-[#1e3a8a]/10 transition-colors">
                            <FaUserCheck
                                className={
                                    isEditMode ? "text-green-500" : "text-[#1e3a8a]"
                                }
                                size={14}
                            />
                            <span className="text-xs text-gray-600 font-medium whitespace-nowrap">
                                {isEditMode ? "Updated by" : "Managed by"}:{" "}
                                <span className="font-bold text-[#1e3a8a]">
                                    {getManagerName()}
                                </span>
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                    >
                        <FaTimes size={18} />
                    </button>
                </div>

                {/* FORM */}
                <form
                    onSubmit={handleSubmit}
                    className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-[#f8f7f5]/30"
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-2">
                        {/* Title */}
                        <div className="md:col-span-2 flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaHome className="text-[#1e3a8a]" /> Title
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    ref={firstInputRef}
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. 2BR Marina View Apartment"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.title),
                                        errors.title
                                    )}
                                    maxLength={250}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.title),
                                        errors.title
                                    )}`}
                                />
                            </div>
                            {errors.title && (
                                <p className="text-red-500 text-xs">{errors.title}</p>
                            )}
                        </div>

                        {/* Bedrooms */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaBed className="text-[#1e3a8a]" /> Bedrooms
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="number"
                                    name="bedrooms"
                                    value={formData.bedrooms}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. 2"
                                    min="0"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.bedrooms),
                                        errors.bedrooms
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.bedrooms),
                                        errors.bedrooms
                                    )}`}
                                />
                            </div>
                            {errors.bedrooms && (
                                <p className="text-red-500 text-xs">{errors.bedrooms}</p>
                            )}
                        </div>

                        {/* ✅ Bathrooms (NEW) */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaBath className="text-[#1e3a8a]" /> Bathrooms
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="number"
                                    name="bathrooms"
                                    value={formData.bathrooms}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. 3"
                                    min="0"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.bathrooms),
                                        errors.bathrooms
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.bathrooms),
                                        errors.bathrooms
                                    )}`}
                                />
                            </div>
                            {errors.bathrooms && (
                                <p className="text-red-500 text-xs">{errors.bathrooms}</p>
                            )}
                        </div>

                        {/* Property Offer */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaTag className="text-[#1e3a8a]" /> Property Offer
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <select
                                    name="property_offer"
                                    value={formData.property_offer}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    className={`${FIELD_BASE} cursor-pointer appearance-none pr-10`}
                                    style={inputStyle(
                                        isFilled(formData.property_offer),
                                        errors.property_offer
                                    )}
                                >
                                    <option value="">-- Select Offer --</option>
                                    {OFFER_OPTIONS.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.property_offer),
                                        errors.property_offer
                                    )}`}
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            d="M19 9l-7 7-7-7"
                                        />
                                    </svg>
                                </div>
                            </div>
                            {errors.property_offer && (
                                <p className="text-red-500 text-xs">{errors.property_offer}</p>
                            )}
                        </div>

                        {/* Zone */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaMapMarkerAlt className="text-[#1e3a8a]" /> Zone
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="text"
                                    name="zone"
                                    value={formData.zone}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. Marina Square"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.zone),
                                        errors.zone
                                    )}
                                    maxLength={250}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.zone),
                                        errors.zone
                                    )}`}
                                />
                            </div>
                            {errors.zone && (
                                <p className="text-red-500 text-xs">{errors.zone}</p>
                            )}
                        </div>

                        {/* Listing Source */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaUserShield className="text-[#1e3a8a]" /> Listing Source
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <select
                                    name="listing_source"
                                    value={formData.listing_source}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    className={`${FIELD_BASE} cursor-pointer appearance-none pr-10`}
                                    style={inputStyle(
                                        isFilled(formData.listing_source),
                                        errors.listing_source
                                    )}
                                    disabled={loadingUsers}
                                >
                                    <option value="">-- Select Agent --</option>
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.first_name || u.username}{" "}
                                            {u.last_name || ""}
                                            {u.email ? ` — ${u.email}` : ""}
                                        </option>
                                    ))}
                                </select>
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.listing_source),
                                        errors.listing_source
                                    )}`}
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            d="M19 9l-7 7-7-7"
                                        />
                                    </svg>
                                </div>
                            </div>
                            {loadingUsers && (
                                <p className="text-xs text-blue-500 mt-1">Loading agents...</p>
                            )}
                            {!loadingUsers && users.length === 0 && (
                                <p className="text-xs text-red-500 mt-1">
                                    No eligible users found.
                                </p>
                            )}
                            {errors.listing_source && (
                                <p className="text-red-500 text-xs">
                                    {errors.listing_source}
                                </p>
                            )}
                        </div>

                        {/* Location Text */}
                        <div className="flex flex-col gap-1.5 md:col-span-2">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaMapMarkerAlt className="text-[#1e3a8a]" /> Area
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="text"
                                    name="location_text"
                                    value={formData.location_text}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. Dubai Marina, Tower 2, Floor 8"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.location_text),
                                        errors.location_text
                                    )}
                                    maxLength={255}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.location_text),
                                        errors.location_text
                                    )}`}
                                />
                            </div>
                            {errors.location_text && (
                                <p className="text-red-500 text-xs">
                                    {errors.location_text}
                                </p>
                            )}
                        </div>

                        {/* Location URL */}
                        <div className="flex flex-col gap-1.5 md:col-span-2">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaLink className="text-[#1e3a8a]" /> Location URL
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="url"
                                    name="location_url"
                                    value={formData.location_url}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="https://maps.google.com/?q=..."
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.location_url),
                                        errors.location_url
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.location_url),
                                        errors.location_url
                                    )}`}
                                />
                            </div>
                            {errors.location_url && (
                                <p className="text-red-500 text-xs">
                                    {errors.location_url}
                                </p>
                            )}
                        </div>

                        {/* Owner Phone */}
                        <div className="flex flex-col gap-1.5 md:col-span-2">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaPhone className="text-[#1e3a8a]" /> Owner Phone
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="tel"
                                    name="owner_phone"
                                    value={formData.owner_phone}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="+971 50 570 5444"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.owner_phone),
                                        errors.owner_phone
                                    )}
                                    maxLength={255}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.owner_phone),
                                        errors.owner_phone
                                    )}`}
                                />
                            </div>
                            {errors.owner_phone && (
                                <p className="text-red-500 text-xs">{errors.owner_phone}</p>
                            )}
                        </div>
                    </div>
                </form>

                {/* FOOTER */}
                <div className="px-6 py-4 border-t border-gray-100 bg-white flex justify-end gap-3 sticky bottom-0">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-6 py-2.5 rounded-sm border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex items-center gap-2 px-8 py-2.5 rounded-sm bg-[#a47d52] text-white font-bold hover:bg-[#8a6a44] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <FaSave />
                        )}
                        {loading
                            ? "Saving..."
                            : isEditMode
                            ? "Update Listing"
                            : "Save Listing"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddAgentListingSummary;


// import React, { useState, useEffect, useRef } from "react";
// import toast from "react-hot-toast";
// import {
//     FaSave,
//     FaTimes,
//     FaUserShield,
//     FaHome,
//     FaBed,
//     FaTag,
//     FaMapMarkerAlt,
//     FaLink,
//     FaPhone,
//     FaUserCheck,
// } from "react-icons/fa";
// import { FiEdit2, FiPlus } from "react-icons/fi";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// /* ============================================================
//    Shared field classes (mirrors AddEditPermit)
// ============================================================ */
// const FIELD_BASE =
//     "w-full px-4 py-3 text-base sm:text-sm bg-white rounded-sm shadow-sm focus:outline-none transition-all duration-300 text-left";
// const FIELD_WRAPPER =
//     "relative rounded-sm transition-shadow focus-within:ring-2 focus-within:ring-[#1e3a8a]/30";

// /* ============================================================
//    Property Offer options
// ============================================================ */
// const OFFER_OPTIONS = [
//     { value: "sale", label: "Sale" },
//     { value: "rent", label: "Rent" },
//     { value: "rent_and_sale", label: "Rent and Sale" },
// ];

// /* ============================================================
//    Component
// ============================================================ */
// const AddAgentListingSummary = ({ listing, onClose, onSuccess }) => {
//     const isEditMode = !!listing;

//     /* --------------------------------------------------------
//        State
//     -------------------------------------------------------- */
//     const [loading, setLoading] = useState(false);
//     const [errors, setErrors] = useState({});

//     const defaultFormData = {
//         title: "",
//         bedrooms: "",
//         property_offer: "",
//         zone: "",
//         location_text: "",
//         location_url: "",
//         owner_phone: "",
//         listing_source: "",
//     };

//     const [formData, setFormData] = useState(defaultFormData);

//     // Users for "listing_source" dropdown
//     const [users, setUsers] = useState([]);
//     const [loadingUsers, setLoadingUsers] = useState(false);

//     const firstInputRef = useRef(null);

//     /* --------------------------------------------------------
//        Initial data + users fetch
//     -------------------------------------------------------- */
//     useEffect(() => {
//         const fetchUsers = async () => {
//             setLoadingUsers(true);
//             try {
//                 const token = localStorage.getItem("access_token");
//                 const res = await fetch(`${BASE}/api/users/`, {
//                     headers: { Authorization: `Bearer ${token}` },
//                 });
//                 if (res.ok) {
//                     const data = await res.json();
//                     const list = Array.isArray(data)
//                         ? data
//                         : data.results || data.users || [];
//                     setUsers(list);
//                 }
//             } catch (err) {
//                 console.error("Failed to load users:", err);
//             } finally {
//                 setLoadingUsers(false);
//             }
//         };

//         fetchUsers();

//         if (isEditMode && listing) {
//             setFormData({
//                 title: listing.title || "",
//                 bedrooms: listing.bedrooms ?? "",
//                 property_offer: listing.property_offer || "",
//                 zone: listing.zone || "",
//                 location_text: listing.location_text || "",
//                 location_url: listing.location_url || "",
//                 owner_phone: listing.owner_phone || "",
//                 listing_source:
//                     listing.listing_source != null
//                         ? String(listing.listing_source)
//                         : "",
//             });
//         }

//         setTimeout(() => firstInputRef.current?.focus(), 100);
//     }, [isEditMode, listing]);

//     /* --------------------------------------------------------
//        Handlers
//     -------------------------------------------------------- */
//     const handleChange = (e) => {
//         const { name, value } = e.target;
//         setFormData((prev) => ({ ...prev, [name]: value }));
//         setErrors((prev) => ({ ...prev, [name]: "" }));
//     };

//     const handleEnterNavigation = (e) => {
//         if (e.key === "Enter") {
//             e.preventDefault();
//             const form = e.target.form;
//             const idx = Array.prototype.indexOf.call(form.elements, e.target);
//             if (form.elements[idx + 1]) form.elements[idx + 1].focus();
//         }
//     };

//     /* --------------------------------------------------------
//        Submit
//     -------------------------------------------------------- */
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

//             // Basic client-side checks
//             const newErrors = {};
//             if (!formData.title.trim()) {
//                 newErrors.title = "Title is required";
//             }
//             if (Object.keys(newErrors).length > 0) {
//                 setErrors(newErrors);
//                 toast.error("Please fix the highlighted fields");
//                 setLoading(false);
//                 return;
//             }

//             // Build payload — only writable fields
//             const payload = {
//                 title: formData.title.trim(),
//                 bedrooms:
//                     formData.bedrooms === "" ? null : Number(formData.bedrooms),
//                 property_offer: formData.property_offer || null,
//                 zone: formData.zone.trim(),
//                 location_text: formData.location_text.trim() || null,
//                 location_url: formData.location_url.trim() || null,
//                 owner_phone: formData.owner_phone.trim() || null,
//                 listing_source:
//                     formData.listing_source === ""
//                         ? null
//                         : Number(formData.listing_source),
//             };

//             // created_by auto-filled on backend from request.user,
//             // so we only need to send it on create if the backend requires it.
//             // (The Django view already auto-fills it.)

//             const url = isEditMode
//                 ? `${BASE}/api/crm-agent-listings/${listing.id}/update/`
//                 : `${BASE}/api/crm-agent-listings/create/`;

//             const method = isEditMode ? "PATCH" : "POST";

//             const response = await fetch(url, {
//                 method,
//                 headers: {
//                     "Content-Type": "application/json",
//                     Authorization: `Bearer ${token}`,
//                 },
//                 body: JSON.stringify(payload),
//             });

//             let data = null;
//             try {
//                 data = await response.json();
//             } catch {
//                 data = null;
//             }

//             if (!response.ok) {
//                 if (data?.errors && typeof data.errors === "object") {
//                     const flat = {};
//                     Object.keys(data.errors).forEach((key) => {
//                         flat[key] = Array.isArray(data.errors[key])
//                             ? data.errors[key][0]
//                             : data.errors[key];
//                     });
//                     setErrors(flat);
//                 }
//                 throw new Error(
//                     data?.message || `Failed to save (HTTP ${response.status})`
//                 );
//             }

//             toast.success(
//                 isEditMode
//                     ? "✅ Listing updated successfully"
//                     : "✅ Listing created successfully"
//             );

//             onSuccess?.();
//             onClose?.();
//         } catch (error) {
//             console.error("Submit error:", error);
//             toast.error(error.message || "An error occurred");
//         } finally {
//             setLoading(false);
//         }
//     };

//     /* --------------------------------------------------------
//        Field styling helpers
//     -------------------------------------------------------- */
//     const isFilled = (val) =>
//         val !== undefined && val !== null && String(val).trim() !== "";

//     const inputStyle = (filled, hasError) => ({
//         borderTopColor: "transparent",
//         borderBottomColor: "transparent",
//         borderRightColor: "transparent",
//         borderLeftColor: hasError
//             ? "#ef4444"
//             : filled
//             ? "#1e3a8a"
//             : "#ef4444",
//         borderWidth: "2px",
//         borderStyle: "solid",
//         boxShadow: hasError
//             ? "0 0 0 3px rgba(239, 68, 68, 0.1)"
//             : filled
//             ? "0 0 0 3px rgba(30, 58, 138, 0.1)"
//             : "0 0 0 3px rgba(239, 68, 68, 0.1)",
//     });

//     const indicatorColor = (filled, hasError) =>
//         hasError
//             ? "bg-red-500"
//             : filled
//             ? "bg-[#1e3a8a]"
//             : "bg-red-500";

//     /* --------------------------------------------------------
//        Header manager name
//     -------------------------------------------------------- */
//     const getManagerName = () => {
//         if (isEditMode) {
//             return (
//                 listing?.created_by_name ||
//                 listing?.listing_source_name ||
//                 "System User"
//             );
//         }
//         try {
//             const userStr = localStorage.getItem("user");
//             if (userStr) {
//                 const u = JSON.parse(userStr);
//                 return (
//                     `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
//                     u.username
//                 );
//             }
//         } catch {
//             /* ignore */
//         }
//         return (
//             localStorage.getItem("user_name") ||
//             localStorage.getItem("first_name") ||
//             "Active User"
//         );
//     };

//     /* --------------------------------------------------------
//        Render
//     -------------------------------------------------------- */
//     return (
//         <div
//             className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6"
//             dir="ltr"
//         >
//             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] flex flex-col overflow-hidden animate-fadeIn">
//                 {/* HEADER */}
//                 <div className="relative flex justify-between items-center px-6 py-5 border-b border-gray-100 bg-white sticky top-0 z-10">
//                     <div className="flex items-center gap-3">
//                         <div className="w-10 h-10 rounded-full bg-[#a47d52]/10 flex items-center justify-center border border-[#a47d52]/20 shrink-0">
//                             {isEditMode ? (
//                                 <FiEdit2 className="text-[#a47d52]" size={18} />
//                             ) : (
//                                 <FiPlus className="text-[#a47d52]" size={18} />
//                             )}
//                         </div>
//                         <h3 className="text-lg font-extrabold text-gray-800 whitespace-nowrap">
//                             {isEditMode ? "Edit Agent Listing" : "Add Agent Listing"}
//                         </h3>
//                     </div>

//                     <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
//                         <div className="flex items-center gap-2 bg-[#1e3a8a]/5 border border-[#1e3a8a]/20 px-4 py-1.5 rounded-full shadow-sm cursor-default hover:bg-[#1e3a8a]/10 transition-colors">
//                             <FaUserCheck
//                                 className={
//                                     isEditMode ? "text-green-500" : "text-[#1e3a8a]"
//                                 }
//                                 size={14}
//                             />
//                             <span className="text-xs text-gray-600 font-medium whitespace-nowrap">
//                                 {isEditMode ? "Updated by" : "Managed by"}:{" "}
//                                 <span className="font-bold text-[#1e3a8a]">
//                                     {getManagerName()}
//                                 </span>
//                             </span>
//                         </div>
//                     </div>

//                     <button
//                         onClick={onClose}
//                         disabled={loading}
//                         className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
//                     >
//                         <FaTimes size={18} />
//                     </button>
//                 </div>

//                 {/* FORM */}
//                 <form
//                     onSubmit={handleSubmit}
//                     className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-[#f8f7f5]/30"
//                 >
//                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-2">
//                         {/* Title */}
//                         <div className="md:col-span-2 flex flex-col gap-1.5">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaHome className="text-[#1e3a8a]" /> Title
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <input
//                                     ref={firstInputRef}
//                                     type="text"
//                                     name="title"
//                                     value={formData.title}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     placeholder="e.g. 2BR Marina View Apartment"
//                                     className={FIELD_BASE}
//                                     style={inputStyle(
//                                         isFilled(formData.title),
//                                         errors.title
//                                     )}
//                                     maxLength={250}
//                                 />
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.title),
//                                         errors.title
//                                     )}`}
//                                 />
//                             </div>
//                             {errors.title && (
//                                 <p className="text-red-500 text-xs">{errors.title}</p>
//                             )}
//                         </div>

//                         {/* Bedrooms */}
//                         <div className="flex flex-col gap-1.5">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaBed className="text-[#1e3a8a]" /> Bedrooms
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <input
//                                     type="number"
//                                     name="bedrooms"
//                                     value={formData.bedrooms}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     placeholder="e.g. 2"
//                                     min="0"
//                                     className={FIELD_BASE}
//                                     style={inputStyle(
//                                         isFilled(formData.bedrooms),
//                                         errors.bedrooms
//                                     )}
//                                 />
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.bedrooms),
//                                         errors.bedrooms
//                                     )}`}
//                                 />
//                             </div>
//                             {errors.bedrooms && (
//                                 <p className="text-red-500 text-xs">{errors.bedrooms}</p>
//                             )}
//                         </div>

//                         {/* Property Offer */}
//                         <div className="flex flex-col gap-1.5">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaTag className="text-[#1e3a8a]" /> Property Offer
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <select
//                                     name="property_offer"
//                                     value={formData.property_offer}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     className={`${FIELD_BASE} cursor-pointer appearance-none pr-10`}
//                                     style={inputStyle(
//                                         isFilled(formData.property_offer),
//                                         errors.property_offer
//                                     )}
//                                 >
//                                     <option value="">-- Select Offer --</option>
//                                     {OFFER_OPTIONS.map((o) => (
//                                         <option key={o.value} value={o.value}>
//                                             {o.label}
//                                         </option>
//                                     ))}
//                                 </select>
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.property_offer),
//                                         errors.property_offer
//                                     )}`}
//                                 />
//                                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
//                                     <svg
//                                         className="w-4 h-4"
//                                         fill="none"
//                                         stroke="currentColor"
//                                         viewBox="0 0 24 24"
//                                     >
//                                         <path
//                                             strokeLinecap="round"
//                                             strokeLinejoin="round"
//                                             strokeWidth="2"
//                                             d="M19 9l-7 7-7-7"
//                                         />
//                                     </svg>
//                                 </div>
//                             </div>
//                             {errors.property_offer && (
//                                 <p className="text-red-500 text-xs">{errors.property_offer}</p>
//                             )}
//                         </div>

//                         {/* Zone */}
//                         <div className="flex flex-col gap-1.5">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaMapMarkerAlt className="text-[#1e3a8a]" /> Zone
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <input
//                                     type="text"
//                                     name="zone"
//                                     value={formData.zone}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     placeholder="e.g. Marina Square"
//                                     className={FIELD_BASE}
//                                     style={inputStyle(
//                                         isFilled(formData.zone),
//                                         errors.zone
//                                     )}
//                                     maxLength={250}
//                                 />
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.zone),
//                                         errors.zone
//                                     )}`}
//                                 />
//                             </div>
//                             {errors.zone && (
//                                 <p className="text-red-500 text-xs">{errors.zone}</p>
//                             )}
//                         </div>

//                         {/* Listing Source */}
//                         <div className="flex flex-col gap-1.5">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaUserShield className="text-[#1e3a8a]" /> Listing Source
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <select
//                                     name="listing_source"
//                                     value={formData.listing_source}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     className={`${FIELD_BASE} cursor-pointer appearance-none pr-10`}
//                                     style={inputStyle(
//                                         isFilled(formData.listing_source),
//                                         errors.listing_source
//                                     )}
//                                     disabled={loadingUsers}
//                                 >
//                                     <option value="">-- Select Agent --</option>
//                                     {users.map((u) => (
//                                         <option key={u.id} value={u.id}>
//                                             {u.first_name || u.username}{" "}
//                                             {u.last_name || ""}
//                                             {u.email ? ` — ${u.email}` : ""}
//                                         </option>
//                                     ))}
//                                 </select>
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.listing_source),
//                                         errors.listing_source
//                                     )}`}
//                                 />
//                                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
//                                     <svg
//                                         className="w-4 h-4"
//                                         fill="none"
//                                         stroke="currentColor"
//                                         viewBox="0 0 24 24"
//                                     >
//                                         <path
//                                             strokeLinecap="round"
//                                             strokeLinejoin="round"
//                                             strokeWidth="2"
//                                             d="M19 9l-7 7-7-7"
//                                         />
//                                     </svg>
//                                 </div>
//                             </div>
//                             {loadingUsers && (
//                                 <p className="text-xs text-blue-500 mt-1">Loading agents...</p>
//                             )}
//                             {!loadingUsers && users.length === 0 && (
//                                 <p className="text-xs text-red-500 mt-1">
//                                     No eligible users found.
//                                 </p>
//                             )}
//                             {errors.listing_source && (
//                                 <p className="text-red-500 text-xs">
//                                     {errors.listing_source}
//                                 </p>
//                             )}
//                         </div>

//                         {/* Location Text */}
//                         <div className="flex flex-col gap-1.5 md:col-span-2">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaMapMarkerAlt className="text-[#1e3a8a]" /> Area
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <input
//                                     type="text"
//                                     name="location_text"
//                                     value={formData.location_text}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     placeholder="e.g. Dubai Marina, Tower 2, Floor 8"
//                                     className={FIELD_BASE}
//                                     style={inputStyle(
//                                         isFilled(formData.location_text),
//                                         errors.location_text
//                                     )}
//                                     maxLength={255}
//                                 />
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.location_text),
//                                         errors.location_text
//                                     )}`}
//                                 />
//                             </div>
//                             {errors.location_text && (
//                                 <p className="text-red-500 text-xs">
//                                     {errors.location_text}
//                                 </p>
//                             )}
//                         </div>

//                         {/* Location URL */}
//                         <div className="flex flex-col gap-1.5 md:col-span-2">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaLink className="text-[#1e3a8a]" /> Location URL
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <input
//                                     type="url"
//                                     name="location_url"
//                                     value={formData.location_url}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     placeholder="https://maps.google.com/?q=..."
//                                     className={FIELD_BASE}
//                                     style={inputStyle(
//                                         isFilled(formData.location_url),
//                                         errors.location_url
//                                     )}
//                                 />
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.location_url),
//                                         errors.location_url
//                                     )}`}
//                                 />
//                             </div>
//                             {errors.location_url && (
//                                 <p className="text-red-500 text-xs">
//                                     {errors.location_url}
//                                 </p>
//                             )}
//                         </div>

//                         {/* Owner Phone */}
//                         <div className="flex flex-col gap-1.5 md:col-span-2">
//                             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
//                                 <FaPhone className="text-[#1e3a8a]" /> Owner Phone
//                             </label>
//                             <div className={FIELD_WRAPPER}>
//                                 <input
//                                     type="tel"
//                                     name="owner_phone"
//                                     value={formData.owner_phone}
//                                     onChange={handleChange}
//                                     onKeyDown={handleEnterNavigation}
//                                     placeholder="+971 50 570 5444"
//                                     className={FIELD_BASE}
//                                     style={inputStyle(
//                                         isFilled(formData.owner_phone),
//                                         errors.owner_phone
//                                     )}
//                                     maxLength={255}
//                                 />
//                                 <div
//                                     className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
//                                         isFilled(formData.owner_phone),
//                                         errors.owner_phone
//                                     )}`}
//                                 />
//                             </div>
//                             {errors.owner_phone && (
//                                 <p className="text-red-500 text-xs">{errors.owner_phone}</p>
//                             )}
//                         </div>
//                     </div>
//                 </form>

//                 {/* FOOTER */}
//                 <div className="px-6 py-4 border-t border-gray-100 bg-white flex justify-end gap-3 sticky bottom-0">
//                     <button
//                         type="button"
//                         onClick={onClose}
//                         disabled={loading}
//                         className="px-6 py-2.5 rounded-sm border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
//                     >
//                         Cancel
//                     </button>
//                     <button
//                         type="button"
//                         onClick={handleSubmit}
//                         disabled={loading}
//                         className="flex items-center gap-2 px-8 py-2.5 rounded-sm bg-[#a47d52] text-white font-bold hover:bg-[#8a6a44] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
//                     >
//                         {loading ? (
//                             <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
//                         ) : (
//                             <FaSave />
//                         )}
//                         {loading
//                             ? "Saving..."
//                             : isEditMode
//                             ? "Update Listing"
//                             : "Save Listing"}
//                     </button>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default AddAgentListingSummary;