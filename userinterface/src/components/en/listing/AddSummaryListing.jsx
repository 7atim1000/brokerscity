import React, { useState, useEffect, useRef, useMemo } from "react";
import toast from "react-hot-toast";
import {
    FaSave,
    FaTimes,
    FaUserCheck,
    FaCalendarAlt,
    FaShoppingCart,
    FaKey,
    FaClock,
    FaCheckCircle,
    FaMapMarkedAlt,
} from "react-icons/fa";
import { FiEdit2, FiPlus } from "react-icons/fi";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Shared field classes (mirrors AddAgentListingSummary)
============================================================ */
const FIELD_BASE =
    "w-full px-4 py-3 text-base sm:text-sm bg-white rounded-sm shadow-sm focus:outline-none transition-all duration-300 text-left";
const FIELD_WRAPPER =
    "relative rounded-sm transition-shadow focus-within:ring-2 focus-within:ring-[#1e3a8a]/30";

/* ============================================================
   Abu Dhabi zones (default + options)
============================================================ */
const DEFAULT_ZONE = "Abu Dhabi";
const ABU_DHABI_ZONES = [
    "Alraha Gardens",
    "Alraha Beach",
    "Alraha Golf Gardens",
    "Alreef",
    "Bloom Living",
    "Bloom Gardens",
    "Yas Island",
    "Alreeman",
    "Alreeman-1",
    "Alreeman-2",
    "Alreeman Living",
    "Fay Alreeman",
    "Al Maryah Island",
    "Al Reem Island",
    "Al Raha Beach",
    "Al Reef",
    "Al Shamkha",
    "Al Khalidiyah",
    "Al Bateen",
    "Al Mushrif",
    "Al Rowdah",
    "Al Zahiyah",
    "Al Danah",
    "Al Markaziyah",
    "Corniche",
    "Khalifa City",
    "Masdar City",
    "Mohammed Bin Zayed City",
    "Saadiyat Island",
    "Yas Island",
    "Marina Square",
    "Tourist Club Area",
    "Business Tower",
    "Airport Road",
    "Mussafah",
    "Baniyas",
    "Al Wathba",
    "Al Shahama",
];

/* ============================================================
   Helpers
============================================================ */

/** Count full months between two YYYY-MM-DD strings (inclusive of start). */
const monthsBetween = (fromStr, toStr) => {
    if (!fromStr || !toStr) return null;
    const from = new Date(fromStr);
    const to = new Date(toStr);
    if (isNaN(from) || isNaN(to) || to < from) return null;
    return (
        (to.getFullYear() - from.getFullYear()) * 12 +
        (to.getMonth() - from.getMonth())
    );
};

/** Return { label, icon, className } based on total months. */
const getPeriodBadge = (months) => {
    if (months === 4) {
        return {
            label: "Quarterly",
            icon: FaClock,
            className: "bg-amber-50 text-amber-700 border-amber-200",
        };
    }
    if (months === 12) {
        return {
            label: "Yearly",
            icon: FaCalendarAlt,
            className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        };
    }
    return null;
};

/* ============================================================
   Component
============================================================ */
const AddSummaryListing = ({ summary, onClose, onSuccess }) => {
    const isEditMode = !!summary;

    /* --------------------------------------------------------
       State
    -------------------------------------------------------- */
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const defaultFormData = {
        zone: DEFAULT_ZONE,
        date_from: "",
        date_to: "",
        sales_no: "",
        rent_no: "",
    };

    const [formData, setFormData] = useState(defaultFormData);

    const zoneRef = useRef(null);
    const firstInputRef = useRef(null);

    /* --------------------------------------------------------
       Initial data
    -------------------------------------------------------- */
    useEffect(() => {
        if (isEditMode && summary) {
            setFormData({
                zone: summary.zone || DEFAULT_ZONE,
                date_from: summary.date_from || "",
                date_to: summary.date_to || "",
                sales_no:
                    summary.sales_no !== null && summary.sales_no !== undefined
                        ? String(summary.sales_no)
                        : "",
                rent_no:
                    summary.rent_no !== null && summary.rent_no !== undefined
                        ? String(summary.rent_no)
                        : "",
            });
        }
        setTimeout(() => zoneRef.current?.focus(), 100);
    }, [isEditMode, summary]);

    /* --------------------------------------------------------
       Computed period
    -------------------------------------------------------- */
    const computedMonths = useMemo(
        () => monthsBetween(formData.date_from, formData.date_to),
        [formData.date_from, formData.date_to]
    );

    const periodBadge = useMemo(
        () => getPeriodBadge(computedMonths),
        [computedMonths]
    );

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

            // Client-side checks
            const newErrors = {};
            if (!formData.date_from) newErrors.date_from = "Date from is required";
            if (!formData.date_to) newErrors.date_to = "Date to is required";
            if (
                formData.date_from &&
                formData.date_to &&
                new Date(formData.date_to) < new Date(formData.date_from)
            ) {
                newErrors.date_to = "Date to must be after Date from";
            }

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                toast.error("Please fix the highlighted fields");
                setLoading(false);
                return;
            }

            const payload = {
                zone: formData.zone.trim(),
                date_from: formData.date_from,
                date_to: formData.date_to,
                sales_no:
                    formData.sales_no === ""
                        ? null
                        : Number(formData.sales_no),
                rent_no:
                    formData.rent_no === ""
                        ? null
                        : Number(formData.rent_no),
            };

            // Summary listings are stored on the SAME CrmAgentListing model,
            // so both create/update go through the same endpoints.
            const url = isEditMode
                ? `${BASE}/api/crm-agent-listings/${summary.id}/update/`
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
                    ? "✅ Summary updated successfully"
                    : "✅ Summary created successfully"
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
                summary?.created_by_name ||
                summary?.listing_source_name ||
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
                        <div className="w-10 h-10 rounded-full bg-[#1e3a8a]/10 flex items-center justify-center border border-[#1e3a8a]/20 shrink-0">
                            {isEditMode ? (
                                <FiEdit2 className="text-[#1e3a8a]" size={18} />
                            ) : (
                                <FiPlus className="text-[#1e3a8a]" size={18} />
                            )}
                        </div>
                        <h3 className="text-lg font-extrabold text-gray-800 whitespace-nowrap">
                            {isEditMode ? "Edit Summary Listing" : "Add Summary Listing"}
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
                        {/* Zone (Abu Dhabi default) */}
                        <div className="flex flex-col gap-1.5 md:col-span-2">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaMapMarkedAlt className="text-[#1e3a8a]" /> Zone
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <select
                                    ref={zoneRef}
                                    name="zone"
                                    value={formData.zone}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    className={`${FIELD_BASE} cursor-pointer appearance-none pr-10`}
                                    style={inputStyle(
                                        isFilled(formData.zone),
                                        errors.zone
                                    )}
                                >
                                    {ABU_DHABI_ZONES.map((z) => (
                                        <option key={z} value={z}>
                                            {z}
                                        </option>
                                    ))}
                                </select>
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.zone),
                                        errors.zone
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
                            {errors.zone && (
                                <p className="text-red-500 text-xs">{errors.zone}</p>
                            )}
                        </div>

                        {/* Date From */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaCalendarAlt className="text-[#1e3a8a]" /> Date From
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    ref={firstInputRef}
                                    type="date"
                                    name="date_from"
                                    value={formData.date_from}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.date_from),
                                        errors.date_from
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.date_from),
                                        errors.date_from
                                    )}`}
                                />
                            </div>
                            {errors.date_from && (
                                <p className="text-red-500 text-xs">{errors.date_from}</p>
                            )}
                        </div>

                        {/* Date To */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaCalendarAlt className="text-[#1e3a8a]" /> Date To
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="date"
                                    name="date_to"
                                    value={formData.date_to}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.date_to),
                                        errors.date_to
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.date_to),
                                        errors.date_to
                                    )}`}
                                />
                            </div>
                            {errors.date_to && (
                                <p className="text-red-500 text-xs">{errors.date_to}</p>
                            )}
                        </div>

                        {/* Sales Count */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaShoppingCart className="text-[#1e3a8a]" /> Number of Sales
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="number"
                                    name="sales_no"
                                    value={formData.sales_no}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. 12"
                                    min="0"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.sales_no),
                                        errors.sales_no
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.sales_no),
                                        errors.sales_no
                                    )}`}
                                />
                            </div>
                            {errors.sales_no && (
                                <p className="text-red-500 text-xs">{errors.sales_no}</p>
                            )}
                        </div>

                        {/* Rent Count */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <FaKey className="text-[#1e3a8a]" /> Number of Rent
                            </label>
                            <div className={FIELD_WRAPPER}>
                                <input
                                    type="number"
                                    name="rent_no"
                                    value={formData.rent_no}
                                    onChange={handleChange}
                                    onKeyDown={handleEnterNavigation}
                                    placeholder="e.g. 5"
                                    min="0"
                                    className={FIELD_BASE}
                                    style={inputStyle(
                                        isFilled(formData.rent_no),
                                        errors.rent_no
                                    )}
                                />
                                <div
                                    className={`absolute left-0 top-0 h-full w-1 rounded-l-sm transition-all duration-300 pointer-events-none ${indicatorColor(
                                        isFilled(formData.rent_no),
                                        errors.rent_no
                                    )}`}
                                />
                            </div>
                            {errors.rent_no && (
                                <p className="text-red-500 text-xs">{errors.rent_no}</p>
                            )}
                        </div>

                        {/* Auto-calculated period badge */}
                        {periodBadge && (
                            <div className="md:col-span-2 mt-1">
                                <div
                                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border font-bold text-sm ${periodBadge.className}`}
                                >
                                    <periodBadge.icon size={14} />
                                    <span>{periodBadge.label}</span>
                                    <span className="text-xs font-medium opacity-75">
                                        ({computedMonths} months)
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Non-matching months hint */}
                        {computedMonths !== null &&
                            computedMonths !== 4 &&
                            computedMonths !== 12 && (
                                <div className="md:col-span-2 -mt-2">
                                    <p className="text-xs text-gray-400 flex items-center gap-1.5">
                                        <FaCheckCircle size={11} />
                                        Period length: {computedMonths} month
                                        {computedMonths === 1 ? "" : "s"}
                                    </p>
                                </div>
                            )}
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
                        className="flex items-center gap-2 px-8 py-2.5 rounded-sm bg-[#1e3a8a] text-white font-bold hover:bg-[#172554] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <FaSave />
                        )}
                        {loading
                            ? "Saving..."
                            : isEditMode
                            ? "Update Summary"
                            : "Save Summary"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddSummaryListing;