import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Toaster } from "react-hot-toast";

import {
    FaSave,
    FaUserTie,
    FaPhone,
    FaIdCard,
    FaEnvelope,
    FaMoneyBillWave,
    FaGlobe,
    FaUserShield,
    FaSearch,
} from "react-icons/fa";

import { MdClose } from "react-icons/md";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const EditRental = ({
    rentalId,
    rental: passedRental,
    onClose,
    onSuccess,
}) => {
    const [formData, setFormData] = useState({
        owner: "",              // ← NEW: optional owner id
        name: "",
        nationality: "",
        phone_1: "",
        phone_2: "",
        id_number: "",
        email: "",
        insurance_balance: "",
        balance: "",
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(true);

    // ---------------------------------------------------------
    // OWNERS — fetched from GET /api/owners/
    // ---------------------------------------------------------
    const [owners, setOwners] = useState([]);
    const [ownersLoading, setOwnersLoading] = useState(false);
    const [ownerSearch, setOwnerSearch] = useState("");
    const [ownerDropOpen, setOwnerDropOpen] = useState(false);
    const ownerDropRef = useRef(null);

    const nameRef = useRef(null);
    const nationalityRef = useRef(null);
    const phone1Ref = useRef(null);
    const phone2Ref = useRef(null);
    const idNumberRef = useRef(null);
    const emailRef = useRef(null);
    const insuranceRef = useRef(null);
    const balanceRef = useRef(null);

    // ---------------------------------------------------------
    // Load owners
    // ---------------------------------------------------------
    useEffect(() => {
        let cancelled = false;
        const fetchOwners = async () => {
            setOwnersLoading(true);
            try {
                const token = localStorage.getItem("access_token");
                const res = await fetch(`${BASE}/api/owners/`, {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const list = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.results)
                    ? data.results
                    : Array.isArray(data?.owners)
                    ? data.owners
                    : [];
                if (!cancelled) setOwners(list);
            } catch (err) {
                console.error("Failed to load owners:", err);
            } finally {
                if (!cancelled) setOwnersLoading(false);
            }
        };
        fetchOwners();
        return () => { cancelled = true; };
    }, []);

    // Close owner dropdown on outside click
    useEffect(() => {
        const handler = (e) => {
            if (ownerDropRef.current && !ownerDropRef.current.contains(e.target)) {
                setOwnerDropOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // ---------------------------------------------------------
    // Load rental data
    // ---------------------------------------------------------
    useEffect(() => {
        let cancelled = false;

        const applyRental = (rental) => {
            setFormData({
                owner:
                    rental.owner !== null && rental.owner !== undefined
                        ? String(rental.owner)
                        : "",
                name: rental.name ?? "",
                nationality: rental.nationality ?? "",
                phone_1: rental.phone_1 ?? "",
                phone_2: rental.phone_2 ?? "",
                id_number: rental.id_number ?? "",
                email: rental.email ?? "",
                insurance_balance: rental.insurance_balance ?? "",
                balance: rental.balance ?? "",
            });
        };

        const loadRental = async () => {
            if (passedRental) {
                if (!cancelled) {
                    applyRental(passedRental);
                    setLoadingData(false);
                }
                return;
            }

            if (!rentalId) {
                if (!cancelled) {
                    toast.error("معرف المستأجر غير موجود");
                    setLoadingData(false);
                }
                return;
            }

            try {
                const token = localStorage.getItem("access_token");
                const response = await fetch(`${BASE}/api/rentals/${rentalId}/`, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!response.ok) throw new Error("فشل تحميل بيانات المستأجر");

                const data = await response.json();
                const rental = data?.rental || data;

                if (!cancelled) applyRental(rental);
            } catch (error) {
                console.error("Error loading rental:", error);
                if (!cancelled) {
                    toast.error(error.message || "حدث خطأ أثناء تحميل البيانات");
                }
            } finally {
                if (!cancelled) setLoadingData(false);
            }
        };

        loadRental();

        return () => { cancelled = true; };
    }, [rentalId, passedRental]);

    // Focus name when ready
    useEffect(() => {
        if (!loadingData && nameRef.current) nameRef.current.focus();
    }, [loadingData]);

    // ---------------------------------------------------------
    // Filled states
    // ---------------------------------------------------------
    const isOwnerFilled = !!formData.owner;
    const isNameFilled = String(formData.name || "").trim() !== "";
    const isNationalityFilled = String(formData.nationality || "").trim() !== "";
    const isPhone1Filled = String(formData.phone_1 || "").trim() !== "";
    const isPhone2Filled = String(formData.phone_2 || "").trim() !== "";
    const isIdNumberFilled = String(formData.id_number || "").trim() !== "";
    const isEmailFilled = String(formData.email || "").trim() !== "";
    const isInsuranceFilled = String(formData.insurance_balance || "").trim() !== "";
    const isBalanceFilled = String(formData.balance || "").trim() !== "";

    // ---------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------
    const getFieldBorderColor = (filled, error) => {
        if (error) return "#ef4444";
        if (filled) return "#a47d52";
        return "#ef4444";
    };
    const getIndicatorColor = (filled, error) => {
        if (error) return "bg-red-500";
        if (filled) return "bg-[#a47d52]";
        return "bg-red-500";
    };
    const getFieldBoxShadow = (filled, error) => {
        if (error) return "0 0 0 3px rgba(239,68,68,.1)";
        if (filled) return "0 0 0 3px rgba(164,125,82,.1)";
        return "0 0 0 3px rgba(239,68,68,.1)";
    };
    const fieldStyle = (filled, error) => ({
        borderTopColor: "transparent",
        borderBottomColor: "white",
        borderLeftColor: "transparent",
        borderRightColor: getFieldBorderColor(filled, error),
        borderWidth: "2px",
        borderStyle: "solid",
        boxShadow: getFieldBoxShadow(filled, error),
    });

    // ---------------------------------------------------------
    // Change / navigation
    // ---------------------------------------------------------
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: "" }));
    };
    const handleKeyDown = (e, nextRef) => {
        if (e.key === "Enter" && nextRef?.current) {
            e.preventDefault();
            nextRef.current.focus();
        }
    };

    // ---------------------------------------------------------
    // Owner selection
    // ---------------------------------------------------------
    const selectedOwner = owners.find(
        (o) => String(o.id) === String(formData.owner)
    );

    const filteredOwners = owners.filter((o) => {
        const q = ownerSearch.trim().toLowerCase();
        if (!q) return true;
        const name = String(o.name ?? o.full_name ?? o.username ?? "").toLowerCase();
        const phone = String(o.phone_1 ?? o.phone ?? "").toLowerCase();
        return name.includes(q) || phone.includes(q);
    });

    const handleSelectOwner = (owner) => {
        setFormData((prev) => ({
            ...prev,
            owner: owner ? String(owner.id) : "",
        }));
        setErrors((prev) => ({ ...prev, owner: "" }));
        setOwnerDropOpen(false);
        setOwnerSearch("");
    };

    // ---------------------------------------------------------
    // Submit
    // ---------------------------------------------------------
    const handleSubmit = async (e) => {
        e.preventDefault();

        const newErrors = {};

        if (!String(formData.name).trim()) {
            newErrors.name = "اسم المستأجر مطلوب";
        }
        if (
            formData.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(formData.email).trim())
        ) {
            newErrors.email = "يرجى إدخال بريد إلكتروني صحيح";
        }
        if (
            formData.insurance_balance !== "" &&
            Number.isNaN(Number(formData.insurance_balance))
        ) {
            newErrors.insurance_balance = "يرجى إدخال قيمة مالية صحيحة";
        }
        if (formData.balance !== "" && Number.isNaN(Number(formData.balance))) {
            newErrors.balance = "يرجى إدخال قيمة مالية صحيحة";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            toast.error("يرجى مراجعة البيانات المدخلة");
            return;
        }

        setLoading(true);

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("يرجى تسجيل الدخول");
                return;
            }

            const requestData = {
                // Optional owner — null clears it
                owner: formData.owner ? Number(formData.owner) : null,
                name: String(formData.name).trim() || null,
                nationality: String(formData.nationality).trim() || null,
                phone_1: String(formData.phone_1).trim() || null,
                phone_2: String(formData.phone_2).trim() || null,
                id_number: String(formData.id_number).trim() || null,
                email: String(formData.email).trim() || null,
                insurance_balance:
                    formData.insurance_balance === ""
                        ? 0
                        : Number(formData.insurance_balance),
                balance:
                    formData.balance === ""
                        ? 0
                        : Number(formData.balance),
            };

            // Use PATCH so `owner: null` correctly clears an existing owner.
            const response = await fetch(
                `${BASE}/api/rentals/${rentalId}/update/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(requestData),
                }
            );

            const responseText = await response.text();
            let data;
            try {
                data = responseText ? JSON.parse(responseText) : null;
            } catch {
                data = null;
            }

            if (!response.ok) {
                let errorMessage = "حدث خطأ أثناء تحديث المستأجر";
                if (data && typeof data === "object") {
                    if (data.errors && typeof data.errors === "object") {
                        setErrors(data.errors);
                    }
                    errorMessage =
                        data.detail ||
                        data.message ||
                        Object.entries(data.errors || {})
                            .map(
                                ([field, messages]) =>
                                    `${field}: ${
                                        Array.isArray(messages)
                                            ? messages.join(", ")
                                            : messages
                                    }`
                            )
                            .join("; ") ||
                        errorMessage;
                }
                throw new Error(errorMessage);
            }

            toast.success("✅ تم تحديث المستأجر بنجاح");
            if (onSuccess) onSuccess(data);
            onClose();
        } catch (error) {
            console.error("Error updating rental:", error);
            toast.error(`❌ ${error.message || "حدث خطأ أثناء تحديث المستأجر"}`);
        } finally {
            setLoading(false);
        }
    };

    // ---------------------------------------------------------
    // Loading screen
    // ---------------------------------------------------------
    if (loadingData) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full text-center">
                    <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-gray-200 border-t-[#a47d52] animate-spin" />
                    <p className="font-bold text-gray-700">
                        جاري تحميل بيانات المستأجر...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <Toaster position="top-center" reverseOrder={false} />

            <div
                className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto"
                dir="rtl"
            >
                {/* HEADER */}
                <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-[#f8f7f5] z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#e9e6e1] flex items-center justify-center">
                            <FaUserTie className="text-[#a47d52]" size={21} />
                        </div>
                        <div>
                            <h3 className="text-xl md:text-2xl font-extrabold text-gray-800">
                                تعديل بيانات المستأجر
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                تحديث بيانات المستأجر والمالك
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="text-red-600 cursor-pointer hover:text-gray-600 text-2xl font-light hover:rotate-90 transition-transform"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <MdClose size={28} />
                    </button>
                </div>

                {/* FORM */}
                <div className="p-6">
                    <form onSubmit={handleSubmit}>

                        {/* ---------- OWNER (OPTIONAL) ---------- */}
                        <div className="mb-6" ref={ownerDropRef}>
                            <div className="flex items-center justify-between mb-2">
                                <label className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                    <FaUserShield className="text-[#a47d52]" />
                                    المالك
                                    <span className="text-[10px] font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                                        اختياري
                                    </span>
                                </label>

                                {formData.owner && (
                                    <button
                                        type="button"
                                        onClick={() => handleSelectOwner(null)}
                                        className="text-xs font-bold text-red-500 hover:text-red-600 hover:underline"
                                    >
                                        إزالة
                                    </button>
                                )}
                            </div>

                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => !loading && setOwnerDropOpen((v) => !v)}
                                    disabled={loading}
                                    className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right flex items-center justify-between gap-2"
                                    style={fieldStyle(isOwnerFilled, errors.owner)}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <FaUserShield className="text-gray-400 shrink-0" />
                                        {selectedOwner ? (
                                            <span className="text-sm font-bold text-gray-800 truncate">
                                                {selectedOwner.name ??
                                                    selectedOwner.full_name ??
                                                    selectedOwner.username ??
                                                    `مالك #${selectedOwner.id}`}
                                                {selectedOwner.phone_1 && (
                                                    <span className="text-xs font-normal text-gray-500 mr-2">
                                                        · {selectedOwner.phone_1}
                                                    </span>
                                                )}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-gray-400">
                                                بدون مالك
                                            </span>
                                        )}
                                    </div>
                                    <span
                                        className={`text-gray-400 text-xs transition-transform ${
                                            ownerDropOpen ? "rotate-180" : ""
                                        }`}
                                    >
                                        ▼
                                    </span>
                                </button>

                                <div
                                    className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                        isOwnerFilled,
                                        errors.owner
                                    )}`}
                                />

                                {ownerDropOpen && (
                                    <div className="absolute z-30 mt-2 w-full bg-white border border-gray-200 rounded-lg shadow-2xl overflow-hidden">
                                        <div className="relative p-2 border-b border-gray-100 bg-[#f8f7f5]">
                                            <FaSearch
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                                                size={12}
                                            />
                                            <input
                                                type="text"
                                                value={ownerSearch}
                                                onChange={(e) => setOwnerSearch(e.target.value)}
                                                placeholder="ابحث عن مالك بالاسم أو الهاتف..."
                                                className="w-full pr-9 pl-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#a47d52]/30"
                                                autoFocus
                                            />
                                        </div>

                                        <div className="max-h-64 overflow-y-auto">
                                            {ownersLoading ? (
                                                <div className="px-4 py-6 text-center text-sm text-gray-400">
                                                    جاري تحميل الملاك...
                                                </div>
                                            ) : filteredOwners.length === 0 ? (
                                                <div className="px-4 py-6 text-center text-sm text-gray-400">
                                                    {owners.length === 0
                                                        ? "لا يوجد ملاك متاحون"
                                                        : "لا نتائج مطابقة"}
                                                </div>
                                            ) : (
                                                filteredOwners.map((owner) => {
                                                    const isSelected =
                                                        String(owner.id) === String(formData.owner);
                                                    return (
                                                        <button
                                                            key={owner.id}
                                                            type="button"
                                                            onClick={() => handleSelectOwner(owner)}
                                                            className={`w-full text-right px-4 py-2.5 flex items-center justify-between gap-3 transition-colors border-b border-gray-50 last:border-b-0 ${
                                                                isSelected
                                                                    ? "bg-[#a47d52]/10"
                                                                    : "hover:bg-[#f8f7f5]"
                                                            }`}
                                                        >
                                                            <div className="min-w-0 flex flex-col">
                                                                <span className="text-sm font-bold text-gray-800 truncate">
                                                                    {owner.name ??
                                                                        owner.full_name ??
                                                                        owner.username ??
                                                                        `مالك #${owner.id}`}
                                                                </span>
                                                                <span className="text-xs text-gray-500 truncate">
                                                                    {owner.phone_1 ||
                                                                        owner.phone ||
                                                                        owner.email ||
                                                                        "—"}
                                                                </span>
                                                            </div>
                                                            {isSelected && (
                                                                <span className="text-[#a47d52] text-xs font-black">✓</span>
                                                            )}
                                                        </button>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                )}

                                {errors.owner && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {typeof errors.owner === "string"
                                            ? errors.owner
                                            : Array.isArray(errors.owner)
                                            ? errors.owner.join(", ")
                                            : "خطأ في المالك"}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* ---------- MAIN FIELDS ---------- */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {/* NAME */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    اسم المستأجر <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        ref={nameRef}
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, nationalityRef)}
                                        placeholder="أدخل اسم المستأجر"
                                        disabled={loading}
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isNameFilled, errors.name)}
                                    />
                                    <FaUserTie className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isNameFilled,
                                            errors.name
                                        )}`}
                                    />
                                </div>
                                {errors.name && (
                                    <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                                )}
                            </div>

                            {/* NATIONALITY */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    الجنسية
                                </label>
                                <div className="relative">
                                    <input
                                        ref={nationalityRef}
                                        type="text"
                                        name="nationality"
                                        value={formData.nationality}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, phone1Ref)}
                                        placeholder="أدخل الجنسية"
                                        disabled={loading}
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isNationalityFilled, errors.nationality)}
                                    />
                                    <FaGlobe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isNationalityFilled,
                                            errors.nationality
                                        )}`}
                                    />
                                </div>
                            </div>

                            {/* PHONE 1 */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    رقم الهاتف 1
                                </label>
                                <div className="relative">
                                    <input
                                        ref={phone1Ref}
                                        type="tel"
                                        name="phone_1"
                                        value={formData.phone_1}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, phone2Ref)}
                                        placeholder="أدخل رقم الهاتف الأول"
                                        disabled={loading}
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isPhone1Filled, errors.phone_1)}
                                    />
                                    <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isPhone1Filled,
                                            errors.phone_1
                                        )}`}
                                    />
                                </div>
                            </div>

                            {/* PHONE 2 */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    رقم الهاتف 2
                                </label>
                                <div className="relative">
                                    <input
                                        ref={phone2Ref}
                                        type="tel"
                                        name="phone_2"
                                        value={formData.phone_2}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, idNumberRef)}
                                        placeholder="أدخل رقم الهاتف الثاني"
                                        disabled={loading}
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isPhone2Filled, errors.phone_2)}
                                    />
                                    <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isPhone2Filled,
                                            errors.phone_2
                                        )}`}
                                    />
                                </div>
                            </div>

                            {/* ID NUMBER */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    رقم الهوية
                                </label>
                                <div className="relative">
                                    <input
                                        ref={idNumberRef}
                                        type="text"
                                        name="id_number"
                                        value={formData.id_number}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, emailRef)}
                                        placeholder="أدخل رقم الهوية"
                                        disabled={loading}
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isIdNumberFilled, errors.id_number)}
                                    />
                                    <FaIdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isIdNumberFilled,
                                            errors.id_number
                                        )}`}
                                    />
                                </div>
                            </div>

                            {/* EMAIL */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    البريد الإلكتروني
                                </label>
                                <div className="relative">
                                    <input
                                        ref={emailRef}
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, insuranceRef)}
                                        placeholder="example@mail.com"
                                        disabled={loading}
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isEmailFilled, errors.email)}
                                    />
                                    <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isEmailFilled,
                                            errors.email
                                        )}`}
                                    />
                                </div>
                                {errors.email && (
                                    <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                                )}
                            </div>

                            {/* INSURANCE BALANCE */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    رصيد التأمين
                                </label>
                                <div className="relative">
                                    <input
                                        ref={insuranceRef}
                                        type="number"
                                        step="0.01"
                                        name="insurance_balance"
                                        value={formData.insurance_balance}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, balanceRef)}
                                        placeholder="0.00"
                                        disabled={loading}
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isInsuranceFilled, errors.insurance_balance)}
                                    />
                                    <FaMoneyBillWave className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a47d52]" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isInsuranceFilled,
                                            errors.insurance_balance
                                        )}`}
                                    />
                                </div>
                                {errors.insurance_balance && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.insurance_balance}
                                    </p>
                                )}
                            </div>

                            {/* BALANCE */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    الرصيد
                                </label>
                                <div className="relative">
                                    <input
                                        ref={balanceRef}
                                        type="number"
                                        step="0.01"
                                        name="balance"
                                        value={formData.balance}
                                        onChange={handleChange}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleSubmit(e);
                                            }
                                        }}
                                        placeholder="0.00"
                                        disabled={loading}
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
                                        style={fieldStyle(isBalanceFilled, errors.balance)}
                                    />
                                    <FaMoneyBillWave className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a47d52]" />
                                    <div
                                        className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
                                            isBalanceFilled,
                                            errors.balance
                                        )}`}
                                    />
                                </div>
                                {errors.balance && (
                                    <p className="text-red-500 text-sm mt-1">{errors.balance}</p>
                                )}
                            </div>
                        </div>

                        {/* BUTTONS */}
                        <div className="flex gap-3 mt-10 border-t border-gray-200 pt-8">
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-[5] flex items-center justify-center gap-2 cursor-pointer font-extrabold bg-gradient-to-l from-[#b88d63]/40 to-[#a47d52] text-white px-6 py-3 rounded-lg transition-all duration-300 hover:bg-[#8a6a44] hover:scale-105 disabled:opacity-50"
                            >
                                <FaSave size={18} />
                                {loading ? "جاري التحديث..." : "حفظ التعديلات"}
                            </button>

                            <button
                                type="button"
                                onClick={onClose}
                                disabled={loading}
                                className="flex-1 cursor-pointer font-extrabold bg-gray-300 text-red-600 px-6 py-3 rounded-lg transition-all duration-300 hover:bg-gray-400"
                            >
                                إلغاء
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditRental;


// import React, { useEffect, useRef, useState } from "react";
// import toast from "react-hot-toast"; // ✅ Changed to react-hot-toast
// import { Toaster } from "react-hot-toast";

// import {
//     FaSave,
//     FaUserTie,
//     FaPhone,
//     FaIdCard,
//     FaEnvelope,
//     FaMoneyBillWave,
//     FaGlobe,
// } from "react-icons/fa";

// import { MdClose } from "react-icons/md";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const EditRental = ({
//     rentalId,
//     rental: passedRental,
//     onClose,
//     onSuccess,
// }) => {
//     const [formData, setFormData] = useState({
//         name: "",
//         nationality: "",
//         phone_1: "",
//         phone_2: "",
//         id_number: "",
//         email: "",
//         insurance_balance: "",
//         balance: "",
//     });

//     const [errors, setErrors] = useState({});
//     const [loading, setLoading] = useState(false);
//     const [loadingData, setLoadingData] = useState(true);

//     const nameRef = useRef(null);
//     const nationalityRef = useRef(null);
//     const phone1Ref = useRef(null);
//     const phone2Ref = useRef(null);
//     const idNumberRef = useRef(null);
//     const emailRef = useRef(null);
//     const insuranceRef = useRef(null);
//     const balanceRef = useRef(null);

//     // ---------------------------------------------------------
//     // Fetch rental data (if not passed in as prop)
//     // ---------------------------------------------------------
//     useEffect(() => {
//         let cancelled = false;

//         const loadRental = async () => {
//             // If a full rental object was passed, use it directly
//             if (passedRental) {
//                 if (!cancelled) {
//                     setFormData({
//                         name: passedRental.name ?? "",
//                         nationality:
//                             passedRental.nationality ?? "",
//                         phone_1: passedRental.phone_1 ?? "",
//                         phone_2: passedRental.phone_2 ?? "",
//                         id_number:
//                             passedRental.id_number ?? "",
//                         email: passedRental.email ?? "",
//                         insurance_balance:
//                             passedRental.insurance_balance ??
//                             "",
//                         balance: passedRental.balance ?? "",
//                     });
//                     setLoadingData(false);
//                 }
//                 return;
//             }

//             if (!rentalId) {
//                 if (!cancelled) {
//                     toast.error("معرف المستأجر غير موجود");
//                     setLoadingData(false);
//                 }
//                 return;
//             }

//             try {
//                 const token =
//                     localStorage.getItem("access_token");

//                 const response = await fetch(
//                     `${BASE}/api/rentals/${rentalId}/`,
//                     {
//                         method: "GET",
//                         headers: {
//                             "Content-Type":
//                                 "application/json",
//                             Authorization: `Bearer ${token}`,
//                         },
//                     }
//                 );

//                 if (!response.ok) {
//                     throw new Error(
//                         "فشل تحميل بيانات المستأجر"
//                     );
//                 }

//                 const data = await response.json();
//                 const rental = data?.rental || data;

//                 if (cancelled) return;

//                 setFormData({
//                     name: rental.name ?? "",
//                     nationality: rental.nationality ?? "",
//                     phone_1: rental.phone_1 ?? "",
//                     phone_2: rental.phone_2 ?? "",
//                     id_number: rental.id_number ?? "",
//                     email: rental.email ?? "",
//                     insurance_balance:
//                         rental.insurance_balance ?? "",
//                     balance: rental.balance ?? "",
//                 });
//             } catch (error) {
//                 console.error(
//                     "Error loading rental:",
//                     error
//                 );

//                 if (!cancelled) {
//                     toast.error(
//                         error.message ||
//                             "حدث خطأ أثناء تحميل البيانات"
//                     );
//                 }
//             } finally {
//                 if (!cancelled) {
//                     setLoadingData(false);
//                 }
//             }
//         };

//         loadRental();

//         return () => {
//             cancelled = true;
//         };
//     }, [rentalId, passedRental]);

//     // Focus name when ready
//     useEffect(() => {
//         if (!loadingData && nameRef.current) {
//             nameRef.current.focus();
//         }
//     }, [loadingData]);

//     // ---------------------------------------------------------
//     // Filled states
//     // ---------------------------------------------------------
//     const isNameFilled =
//         String(formData.name || "").trim() !== "";
//     const isNationalityFilled =
//         String(formData.nationality || "").trim() !== "";
//     const isPhone1Filled =
//         String(formData.phone_1 || "").trim() !== "";
//     const isPhone2Filled =
//         String(formData.phone_2 || "").trim() !== "";
//     const isIdNumberFilled =
//         String(formData.id_number || "").trim() !== "";
//     const isEmailFilled =
//         String(formData.email || "").trim() !== "";
//     const isInsuranceFilled =
//         String(formData.insurance_balance || "").trim() !==
//         "";
//     const isBalanceFilled =
//         String(formData.balance || "").trim() !== "";

//     // ---------------------------------------------------------
//     // Helpers
//     // ---------------------------------------------------------
//     const getFieldBorderColor = (filled, error) => {
//         if (error) return "#ef4444";
//         if (filled) return "#a47d52";
//         return "#ef4444";
//     };

//     const getIndicatorColor = (filled, error) => {
//         if (error) return "bg-red-500";
//         if (filled) return "bg-[#a47d52]";
//         return "bg-red-500";
//     };

//     const getFieldBoxShadow = (filled, error) => {
//         if (error) return "0 0 0 3px rgba(239,68,68,.1)";
//         if (filled) return "0 0 0 3px rgba(164,125,82,.1)";
//         return "0 0 0 3px rgba(239,68,68,.1)";
//     };

//     const fieldStyle = (filled, error) => ({
//         borderTopColor: "transparent",
//         borderBottomColor: "white",
//         borderLeftColor: "transparent",
//         borderRightColor: getFieldBorderColor(filled, error),
//         borderWidth: "2px",
//         borderStyle: "solid",
//         boxShadow: getFieldBoxShadow(filled, error),
//     });

//     // ---------------------------------------------------------
//     // Change
//     // ---------------------------------------------------------
//     const handleChange = (e) => {
//         const { name, value } = e.target;

//         setFormData((prev) => ({
//             ...prev,
//             [name]: value,
//         }));

//         setErrors((prev) => ({
//             ...prev,
//             [name]: "",
//         }));
//     };

//     const handleKeyDown = (e, nextRef) => {
//         if (e.key === "Enter" && nextRef?.current) {
//             e.preventDefault();
//             nextRef.current.focus();
//         }
//     };

//     // ---------------------------------------------------------
//     // Submit
//     // ---------------------------------------------------------
//     const handleSubmit = async (e) => {
//         e.preventDefault();

//         const newErrors = {};

//         if (!String(formData.name).trim()) {
//             newErrors.name = "اسم المستأجر مطلوب";
//         }

//         if (
//             formData.email &&
//             !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
//                 String(formData.email).trim()
//             )
//         ) {
//             newErrors.email =
//                 "يرجى إدخال بريد إلكتروني صحيح";
//         }

//         if (
//             formData.insurance_balance !== "" &&
//             Number.isNaN(
//                 Number(formData.insurance_balance)
//             )
//         ) {
//             newErrors.insurance_balance =
//                 "يرجى إدخال قيمة مالية صحيحة";
//         }

//         if (
//             formData.balance !== "" &&
//             Number.isNaN(Number(formData.balance))
//         ) {
//             newErrors.balance =
//                 "يرجى إدخال قيمة مالية صحيحة";
//         }

//         if (Object.keys(newErrors).length > 0) {
//             setErrors(newErrors);
//             toast.error("يرجى مراجعة البيانات المدخلة"); // ✅ Updated to toast.error
//             return;
//         }

//         setLoading(true);

//         try {
//             const token = localStorage.getItem("access_token");

//             if (!token) {
//                 toast.error("يرجى تسجيل الدخول");
//                 return;
//             }

//             const requestData = {
//                 name: String(formData.name).trim() || null,
//                 nationality:
//                     String(formData.nationality).trim() || null,
//                 phone_1:
//                     String(formData.phone_1).trim() || null,
//                 phone_2:
//                     String(formData.phone_2).trim() || null,
//                 id_number:
//                     String(formData.id_number).trim() || null,
//                 email:
//                     String(formData.email).trim() || null,
//                 insurance_balance:
//                     formData.insurance_balance === ""
//                         ? 0
//                         : Number(formData.insurance_balance),
//                 balance:
//                     formData.balance === ""
//                         ? 0
//                         : Number(formData.balance),
//             };

//             const response = await fetch(
//                 `${BASE}/api/rentals/${rentalId}/update/`,
//                 {
//                     method: "PUT",
//                     headers: {
//                         "Content-Type": "application/json",
//                         Authorization: `Bearer ${token}`,
//                     },
//                     body: JSON.stringify(requestData),
//                 }
//             );

//             const responseText = await response.text();

//             let data;

//             try {
//                 data = responseText
//                     ? JSON.parse(responseText)
//                     : null;
//             } catch {
//                 data = null;
//             }

//             if (!response.ok) {
//                 let errorMessage =
//                     "حدث خطأ أثناء تحديث المستأجر";

//                 if (data && typeof data === "object") {
//                     errorMessage =
//                         data.detail ||
//                         data.message ||
//                         Object.entries(data)
//                             .map(
//                                 ([field, messages]) =>
//                                     `${field}: ${
//                                         Array.isArray(messages)
//                                             ? messages.join(", ")
//                                             : messages
//                                     }`
//                             )
//                             .join("; ") ||
//                         errorMessage;
//                 }

//                 throw new Error(errorMessage);
//             }

//             toast.success("✅ تم تحديث المستأجر بنجاح");

//             if (onSuccess) {
//                 onSuccess(data);
//             }

//             onClose();
//         } catch (error) {
//             console.error("Error updating rental:", error);
//             toast.error(
//                 `❌ ${
//                     error.message ||
//                     "حدث خطأ أثناء تحديث المستأجر"
//                 }`
//             );
//         } finally {
//             setLoading(false);
//         }
//     };

//     // ---------------------------------------------------------
//     // Loading screen
//     // ---------------------------------------------------------
//     if (loadingData) {
//         return (
//             <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
//                 <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full text-center">
//                     <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-gray-200 border-t-[#a47d52] animate-spin" />

//                     <p className="font-bold text-gray-700">
//                         جاري تحميل بيانات المستأجر...
//                     </p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
//             <Toaster position="top-center" reverseOrder={false} />

//             <div
//                 className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto"
//                 dir="rtl"
//             >
//                 {/* HEADER */}
//                 <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-[#f8f7f5] z-10">
//                     <div className="flex items-center gap-3">
//                         <div className="w-11 h-11 rounded-xl bg-[#e9e6e1] flex items-center justify-center">
//                             <FaUserTie
//                                 className="text-[#a47d52]"
//                                 size={21}
//                             />
//                         </div>

//                         <div>
//                             <h3 className="text-xl md:text-2xl font-extrabold text-gray-800">
//                                 تعديل بيانات المستأجر
//                             </h3>

//                             <p className="text-sm text-gray-500 mt-1">
//                                 تحديث بيانات المستأجر
//                             </p>
//                         </div>
//                     </div>

//                     <button
//                         type="button"
//                         className="text-red-600 cursor-pointer hover:text-gray-600 text-2xl font-light hover:rotate-90 transition-transform"
//                         onClick={onClose}
//                         disabled={loading}
//                     >
//                         <MdClose size={28} />
//                     </button>
//                 </div>

//                 {/* FORM */}
//                 <div className="p-6">
//                     <form onSubmit={handleSubmit}>
//                         {/* ✅ Changed to md:grid-cols-3 */}
//                         <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            
//                             {/* NAME */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     اسم المستأجر{" "}
//                                     <span className="text-red-500">
//                                         *
//                                     </span>
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={nameRef}
//                                         type="text"
//                                         name="name"
//                                         value={formData.name}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 nationalityRef
//                                             )
//                                         }
//                                         placeholder="أدخل اسم المستأجر"
//                                         disabled={loading}
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isNameFilled,
//                                             errors.name
//                                         )}
//                                     />

//                                     <FaUserTie className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isNameFilled,
//                                             errors.name
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.name && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.name}
//                                     </p>
//                                 )}
//                             </div>

//                             {/* NATIONALITY */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     الجنسية
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={nationalityRef}
//                                         type="text"
//                                         name="nationality"
//                                         value={formData.nationality}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 phone1Ref
//                                             )
//                                         }
//                                         placeholder="أدخل الجنسية"
//                                         disabled={loading}
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isNationalityFilled,
//                                             errors.nationality
//                                         )}
//                                     />

//                                     <FaGlobe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isNationalityFilled,
//                                             errors.nationality
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* PHONE 1 */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رقم الهاتف 1
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={phone1Ref}
//                                         type="tel"
//                                         name="phone_1"
//                                         value={formData.phone_1}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 phone2Ref
//                                             )
//                                         }
//                                         placeholder="أدخل رقم الهاتف الأول"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isPhone1Filled,
//                                             errors.phone_1
//                                         )}
//                                     />

//                                     <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isPhone1Filled,
//                                             errors.phone_1
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* PHONE 2 */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رقم الهاتف 2
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={phone2Ref}
//                                         type="tel"
//                                         name="phone_2"
//                                         value={formData.phone_2}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 idNumberRef
//                                             )
//                                         }
//                                         placeholder="أدخل رقم الهاتف الثاني"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isPhone2Filled,
//                                             errors.phone_2
//                                         )}
//                                     />

//                                     <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isPhone2Filled,
//                                             errors.phone_2
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* ID NUMBER */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رقم الهوية
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={idNumberRef}
//                                         type="text"
//                                         name="id_number"
//                                         value={formData.id_number}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 emailRef
//                                             )
//                                         }
//                                         placeholder="أدخل رقم الهوية"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isIdNumberFilled,
//                                             errors.id_number
//                                         )}
//                                     />

//                                     <FaIdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isIdNumberFilled,
//                                             errors.id_number
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* EMAIL */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     البريد الإلكتروني
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={emailRef}
//                                         type="email"
//                                         name="email"
//                                         value={formData.email}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 insuranceRef
//                                             )
//                                         }
//                                         placeholder="example@mail.com"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isEmailFilled,
//                                             errors.email
//                                         )}
//                                     />

//                                     <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isEmailFilled,
//                                             errors.email
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.email && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.email}
//                                     </p>
//                                 )}
//                             </div>

//                             {/* INSURANCE BALANCE */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رصيد التأمين
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={insuranceRef}
//                                         type="number"
//                                         step="0.01"
//                                         name="insurance_balance"
//                                         value={
//                                             formData.insurance_balance
//                                         }
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 balanceRef
//                                             )
//                                         }
//                                         placeholder="0.00"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isInsuranceFilled,
//                                             errors.insurance_balance
//                                         )}
//                                     />

//                                     <FaMoneyBillWave className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a47d52]" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isInsuranceFilled,
//                                             errors.insurance_balance
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.insurance_balance && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.insurance_balance}
//                                     </p>
//                                 )}
//                             </div>

//                             {/* BALANCE */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     الرصيد
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={balanceRef}
//                                         type="number"
//                                         step="0.01"
//                                         name="balance"
//                                         value={formData.balance}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => {
//                                             if (e.key === "Enter") {
//                                                 e.preventDefault();
//                                                 handleSubmit(e);
//                                             }
//                                         }}
//                                         placeholder="0.00"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isBalanceFilled,
//                                             errors.balance
//                                         )}
//                                     />

//                                     <FaMoneyBillWave className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a47d52]" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isBalanceFilled,
//                                             errors.balance
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.balance && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.balance}
//                                     </p>
//                                 )}
//                             </div>
//                         </div>

//                         {/* BUTTONS */}
//                         <div className="flex gap-3 mt-10 border-t border-gray-200 pt-8">
//                             <button
//                                 type="submit"
//                                 disabled={loading}
//                                 className="flex-5 flex items-center justify-center gap-2 cursor-pointer font-extrabold bg-gradient-to-l from-[#b88d63]/40 to-[#a47d52] text-white px-6 py-3 rounded-lg transition-all duration-300 hover:bg-[#8a6a44] hover:scale-105 disabled:opacity-50"
//                             >
//                                 <FaSave size={18} />

//                                 {loading
//                                     ? "جاري التحديث..."
//                                     : "حفظ التعديلات"}
//                             </button>

//                             <button
//                                 type="button"
//                                 onClick={onClose}
//                                 disabled={loading}
//                                 className="flex-1 cursor-pointer font-extrabold bg-gray-300 text-red-600 px-6 py-3 rounded-lg transition-all duration-300 hover:bg-gray-400"
//                             >
//                                 إلغاء
//                             </button>
//                         </div>
//                     </form>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default EditRental;


// import React, { useEffect, useRef, useState } from "react";
// import { toast } from "react-toastify";
// import "react-toastify/dist/ReactToastify.css";

// import {
//     FaSave,
//     FaUserTie,
//     FaPhone,
//     FaIdCard,
//     FaEnvelope,
//     FaMoneyBillWave,
//     FaGlobe,
// } from "react-icons/fa";

// import { MdClose } from "react-icons/md";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const EditRental = ({
//     rentalId,
//     rental: passedRental,
//     onClose,
//     onSuccess,
// }) => {
//     const [formData, setFormData] = useState({
//         name: "",
//         nationality: "",
//         phone_1: "",
//         phone_2: "",
//         id_number: "",
//         email: "",
//         insurance_balance: "",
//         balance: "",
//     });

//     const [errors, setErrors] = useState({});
//     const [loading, setLoading] = useState(false);
//     const [loadingData, setLoadingData] = useState(true);

//     const nameRef = useRef(null);
//     const nationalityRef = useRef(null);
//     const phone1Ref = useRef(null);
//     const phone2Ref = useRef(null);
//     const idNumberRef = useRef(null);
//     const emailRef = useRef(null);
//     const insuranceRef = useRef(null);
//     const balanceRef = useRef(null);

//     // ---------------------------------------------------------
//     // Fetch rental data (if not passed in as prop)
//     // ---------------------------------------------------------
//     useEffect(() => {
//         let cancelled = false;

//         const loadRental = async () => {
//             // If a full rental object was passed, use it directly
//             if (passedRental) {
//                 if (!cancelled) {
//                     setFormData({
//                         name: passedRental.name ?? "",
//                         nationality:
//                             passedRental.nationality ?? "",
//                         phone_1: passedRental.phone_1 ?? "",
//                         phone_2: passedRental.phone_2 ?? "",
//                         id_number:
//                             passedRental.id_number ?? "",
//                         email: passedRental.email ?? "",
//                         insurance_balance:
//                             passedRental.insurance_balance ??
//                             "",
//                         balance: passedRental.balance ?? "",
//                     });
//                     setLoadingData(false);
//                 }
//                 return;
//             }

//             if (!rentalId) {
//                 if (!cancelled) {
//                     toast.error("معرف المستأجر غير موجود");
//                     setLoadingData(false);
//                 }
//                 return;
//             }

//             try {
//                 const token =
//                     localStorage.getItem("access_token");

//                 const response = await fetch(
//                     `${BASE}/api/rentals/${rentalId}/`,
//                     {
//                         method: "GET",
//                         headers: {
//                             "Content-Type":
//                                 "application/json",
//                             Authorization: `Bearer ${token}`,
//                         },
//                     }
//                 );

//                 if (!response.ok) {
//                     throw new Error(
//                         "فشل تحميل بيانات المستأجر"
//                     );
//                 }

//                 const data = await response.json();
//                 const rental = data?.rental || data;

//                 if (cancelled) return;

//                 setFormData({
//                     name: rental.name ?? "",
//                     nationality: rental.nationality ?? "",
//                     phone_1: rental.phone_1 ?? "",
//                     phone_2: rental.phone_2 ?? "",
//                     id_number: rental.id_number ?? "",
//                     email: rental.email ?? "",
//                     insurance_balance:
//                         rental.insurance_balance ?? "",
//                     balance: rental.balance ?? "",
//                 });
//             } catch (error) {
//                 console.error(
//                     "Error loading rental:",
//                     error
//                 );

//                 if (!cancelled) {
//                     toast.error(
//                         error.message ||
//                             "حدث خطأ أثناء تحميل البيانات"
//                     );
//                 }
//             } finally {
//                 if (!cancelled) {
//                     setLoadingData(false);
//                 }
//             }
//         };

//         loadRental();

//         return () => {
//             cancelled = true;
//         };
//     }, [rentalId, passedRental]);

//     // Focus name when ready
//     useEffect(() => {
//         if (!loadingData && nameRef.current) {
//             nameRef.current.focus();
//         }
//     }, [loadingData]);

//     // ---------------------------------------------------------
//     // Filled states
//     // ---------------------------------------------------------
//     const isNameFilled =
//         String(formData.name || "").trim() !== "";
//     const isNationalityFilled =
//         String(formData.nationality || "").trim() !== "";
//     const isPhone1Filled =
//         String(formData.phone_1 || "").trim() !== "";
//     const isPhone2Filled =
//         String(formData.phone_2 || "").trim() !== "";
//     const isIdNumberFilled =
//         String(formData.id_number || "").trim() !== "";
//     const isEmailFilled =
//         String(formData.email || "").trim() !== "";
//     const isInsuranceFilled =
//         String(formData.insurance_balance || "").trim() !==
//         "";
//     const isBalanceFilled =
//         String(formData.balance || "").trim() !== "";

//     // ---------------------------------------------------------
//     // Helpers
//     // ---------------------------------------------------------
//     const getFieldBorderColor = (filled, error) => {
//         if (error) return "#ef4444";
//         if (filled) return "#a47d52";
//         return "#ef4444";
//     };

//     const getIndicatorColor = (filled, error) => {
//         if (error) return "bg-red-500";
//         if (filled) return "bg-[#a47d52]";
//         return "bg-red-500";
//     };

//     const getFieldBoxShadow = (filled, error) => {
//         if (error) return "0 0 0 3px rgba(239,68,68,.1)";
//         if (filled) return "0 0 0 3px rgba(164,125,82,.1)";
//         return "0 0 0 3px rgba(239,68,68,.1)";
//     };

//     const fieldStyle = (filled, error) => ({
//         borderTopColor: "transparent",
//         borderBottomColor: "white",
//         borderLeftColor: "transparent",
//         borderRightColor: getFieldBorderColor(filled, error),
//         borderWidth: "2px",
//         borderStyle: "solid",
//         boxShadow: getFieldBoxShadow(filled, error),
//     });

//     // ---------------------------------------------------------
//     // Change
//     // ---------------------------------------------------------
//     const handleChange = (e) => {
//         const { name, value } = e.target;

//         setFormData((prev) => ({
//             ...prev,
//             [name]: value,
//         }));

//         setErrors((prev) => ({
//             ...prev,
//             [name]: "",
//         }));
//     };

//     const handleKeyDown = (e, nextRef) => {
//         if (e.key === "Enter" && nextRef?.current) {
//             e.preventDefault();
//             nextRef.current.focus();
//         }
//     };

//     // ---------------------------------------------------------
//     // Submit
//     // ---------------------------------------------------------
//     const handleSubmit = async (e) => {
//         e.preventDefault();

//         const newErrors = {};

//         if (!String(formData.name).trim()) {
//             newErrors.name = "اسم المستأجر مطلوب";
//         }

//         if (
//             formData.email &&
//             !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
//                 String(formData.email).trim()
//             )
//         ) {
//             newErrors.email =
//                 "يرجى إدخال بريد إلكتروني صحيح";
//         }

//         if (
//             formData.insurance_balance !== "" &&
//             Number.isNaN(
//                 Number(formData.insurance_balance)
//             )
//         ) {
//             newErrors.insurance_balance =
//                 "يرجى إدخال قيمة مالية صحيحة";
//         }

//         if (
//             formData.balance !== "" &&
//             Number.isNaN(Number(formData.balance))
//         ) {
//             newErrors.balance =
//                 "يرجى إدخال قيمة مالية صحيحة";
//         }

//         if (Object.keys(newErrors).length > 0) {
//             setErrors(newErrors);
//             toast.warning("يرجى مراجعة البيانات المدخلة");
//             return;
//         }

//         setLoading(true);

//         try {
//             const token = localStorage.getItem("access_token");

//             if (!token) {
//                 toast.error("يرجى تسجيل الدخول");
//                 return;
//             }

//             const requestData = {
//                 name: String(formData.name).trim() || null,
//                 nationality:
//                     String(formData.nationality).trim() || null,
//                 phone_1:
//                     String(formData.phone_1).trim() || null,
//                 phone_2:
//                     String(formData.phone_2).trim() || null,
//                 id_number:
//                     String(formData.id_number).trim() || null,
//                 email:
//                     String(formData.email).trim() || null,
//                 insurance_balance:
//                     formData.insurance_balance === ""
//                         ? 0
//                         : Number(formData.insurance_balance),
//                 balance:
//                     formData.balance === ""
//                         ? 0
//                         : Number(formData.balance),
//             };

//             const response = await fetch(
//                 `${BASE}/api/rentals/${rentalId}/update/`,
//                 {
//                     method: "PUT",
//                     headers: {
//                         "Content-Type": "application/json",
//                         Authorization: `Bearer ${token}`,
//                     },
//                     body: JSON.stringify(requestData),
//                 }
//             );

//             const responseText = await response.text();

//             let data;

//             try {
//                 data = responseText
//                     ? JSON.parse(responseText)
//                     : null;
//             } catch {
//                 data = null;
//             }

//             if (!response.ok) {
//                 let errorMessage =
//                     "حدث خطأ أثناء تحديث المستأجر";

//                 if (data && typeof data === "object") {
//                     errorMessage =
//                         data.detail ||
//                         data.message ||
//                         Object.entries(data)
//                             .map(
//                                 ([field, messages]) =>
//                                     `${field}: ${
//                                         Array.isArray(messages)
//                                             ? messages.join(", ")
//                                             : messages
//                                     }`
//                             )
//                             .join("; ") ||
//                         errorMessage;
//                 }

//                 throw new Error(errorMessage);
//             }

//             toast.success("✅ تم تحديث المستأجر بنجاح");

//             if (onSuccess) {
//                 onSuccess(data);
//             }

//             onClose();
//         } catch (error) {
//             console.error("Error updating rental:", error);
//             toast.error(
//                 `❌ ${
//                     error.message ||
//                     "حدث خطأ أثناء تحديث المستأجر"
//                 }`
//             );
//         } finally {
//             setLoading(false);
//         }
//     };

//     // ---------------------------------------------------------
//     // Loading screen
//     // ---------------------------------------------------------
//     if (loadingData) {
//         return (
//             <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
//                 <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full text-center">
//                     <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-gray-200 border-t-[#a47d52] animate-spin" />

//                     <p className="font-bold text-gray-700">
//                         جاري تحميل بيانات المستأجر...
//                     </p>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
//             <div
//                 className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto"
//                 dir="rtl"
//             >
//                 {/* HEADER */}
//                 <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 bg-[#f8f7f5] z-10">
//                     <div className="flex items-center gap-3">
//                         <div className="w-11 h-11 rounded-xl bg-[#e9e6e1] flex items-center justify-center">
//                             <FaUserTie
//                                 className="text-[#a47d52]"
//                                 size={21}
//                             />
//                         </div>

//                         <div>
//                             <h3 className="text-xl md:text-2xl font-extrabold text-gray-800">
//                                 تعديل بيانات المستأجر
//                             </h3>

//                             <p className="text-sm text-gray-500 mt-1">
//                                 تحديث بيانات المستأجر
//                             </p>
//                         </div>
//                     </div>

//                     <button
//                         type="button"
//                         className="text-red-600 cursor-pointer hover:text-gray-600 text-2xl font-light hover:rotate-90 transition-transform"
//                         onClick={onClose}
//                         disabled={loading}
//                     >
//                         <MdClose size={28} />
//                     </button>
//                 </div>

//                 {/* FORM */}
//                 <div className="p-6">
//                     <form onSubmit={handleSubmit}>
//                         <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//                             {/* NAME */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     اسم المستأجر{" "}
//                                     <span className="text-red-500">
//                                         *
//                                     </span>
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={nameRef}
//                                         type="text"
//                                         name="name"
//                                         value={formData.name}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 nationalityRef
//                                             )
//                                         }
//                                         placeholder="أدخل اسم المستأجر"
//                                         disabled={loading}
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isNameFilled,
//                                             errors.name
//                                         )}
//                                     />

//                                     <FaUserTie className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isNameFilled,
//                                             errors.name
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.name && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.name}
//                                     </p>
//                                 )}
//                             </div>

//                             {/* NATIONALITY */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     الجنسية
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={nationalityRef}
//                                         type="text"
//                                         name="nationality"
//                                         value={formData.nationality}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 phone1Ref
//                                             )
//                                         }
//                                         placeholder="أدخل الجنسية"
//                                         disabled={loading}
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isNationalityFilled,
//                                             errors.nationality
//                                         )}
//                                     />

//                                     <FaGlobe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isNationalityFilled,
//                                             errors.nationality
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* PHONE 1 */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رقم الهاتف 1
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={phone1Ref}
//                                         type="tel"
//                                         name="phone_1"
//                                         value={formData.phone_1}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 phone2Ref
//                                             )
//                                         }
//                                         placeholder="أدخل رقم الهاتف الأول"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isPhone1Filled,
//                                             errors.phone_1
//                                         )}
//                                     />

//                                     <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isPhone1Filled,
//                                             errors.phone_1
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* PHONE 2 */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رقم الهاتف 2
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={phone2Ref}
//                                         type="tel"
//                                         name="phone_2"
//                                         value={formData.phone_2}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 idNumberRef
//                                             )
//                                         }
//                                         placeholder="أدخل رقم الهاتف الثاني"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isPhone2Filled,
//                                             errors.phone_2
//                                         )}
//                                     />

//                                     <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isPhone2Filled,
//                                             errors.phone_2
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* ID NUMBER */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رقم الهوية
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={idNumberRef}
//                                         type="text"
//                                         name="id_number"
//                                         value={formData.id_number}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 emailRef
//                                             )
//                                         }
//                                         placeholder="أدخل رقم الهوية"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isIdNumberFilled,
//                                             errors.id_number
//                                         )}
//                                     />

//                                     <FaIdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isIdNumberFilled,
//                                             errors.id_number
//                                         )}`}
//                                     />
//                                 </div>
//                             </div>

//                             {/* EMAIL */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     البريد الإلكتروني
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={emailRef}
//                                         type="email"
//                                         name="email"
//                                         value={formData.email}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 insuranceRef
//                                             )
//                                         }
//                                         placeholder="example@mail.com"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isEmailFilled,
//                                             errors.email
//                                         )}
//                                     />

//                                     <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isEmailFilled,
//                                             errors.email
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.email && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.email}
//                                     </p>
//                                 )}
//                             </div>

//                             {/* INSURANCE BALANCE */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     رصيد التأمين
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={insuranceRef}
//                                         type="number"
//                                         step="0.01"
//                                         name="insurance_balance"
//                                         value={
//                                             formData.insurance_balance
//                                         }
//                                         onChange={handleChange}
//                                         onKeyDown={(e) =>
//                                             handleKeyDown(
//                                                 e,
//                                                 balanceRef
//                                             )
//                                         }
//                                         placeholder="0.00"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isInsuranceFilled,
//                                             errors.insurance_balance
//                                         )}
//                                     />

//                                     <FaMoneyBillWave className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a47d52]" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isInsuranceFilled,
//                                             errors.insurance_balance
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.insurance_balance && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.insurance_balance}
//                                     </p>
//                                 )}
//                             </div>

//                             {/* BALANCE */}
//                             <div>
//                                 <label className="block text-sm font-semibold text-gray-700 mb-2">
//                                     الرصيد
//                                 </label>

//                                 <div className="relative">
//                                     <input
//                                         ref={balanceRef}
//                                         type="number"
//                                         step="0.01"
//                                         name="balance"
//                                         value={formData.balance}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => {
//                                             if (e.key === "Enter") {
//                                                 e.preventDefault();
//                                                 handleSubmit(e);
//                                             }
//                                         }}
//                                         placeholder="0.00"
//                                         disabled={loading}
//                                         dir="ltr"
//                                         className="w-full px-4 py-3 bg-white rounded-sm focus:outline-none transition-all duration-300 text-right"
//                                         style={fieldStyle(
//                                             isBalanceFilled,
//                                             errors.balance
//                                         )}
//                                     />

//                                     <FaMoneyBillWave className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a47d52]" />

//                                     <div
//                                         className={`absolute right-0 top-0 h-full w-1 rounded-r-lg ${getIndicatorColor(
//                                             isBalanceFilled,
//                                             errors.balance
//                                         )}`}
//                                     />
//                                 </div>

//                                 {errors.balance && (
//                                     <p className="text-red-500 text-sm mt-1">
//                                         {errors.balance}
//                                     </p>
//                                 )}
//                             </div>
//                         </div>

//                         {/* BUTTONS */}
//                         <div className="flex gap-3 mt-10 border-t border-gray-200 pt-8">
//                             <button
//                                 type="submit"
//                                 disabled={loading}
//                                 className="flex-5 flex items-center justify-center gap-2 cursor-pointer font-extrabold bg-gradient-to-l from-[#b88d63]/40 to-[#a47d52] text-white px-6 py-3 rounded-lg transition-all duration-300 hover:bg-[#8a6a44] hover:scale-105 disabled:opacity-50"
//                             >
//                                 <FaSave size={18} />

//                                 {loading
//                                     ? "جاري التحديث..."
//                                     : "حفظ التعديلات"}
//                             </button>

//                             <button
//                                 type="button"
//                                 onClick={onClose}
//                                 disabled={loading}
//                                 className="flex-1 cursor-pointer font-extrabold bg-gray-300 text-red-600 px-6 py-3 rounded-lg transition-all duration-300 hover:bg-gray-400"
//                             >
//                                 إلغاء
//                             </button>
//                         </div>
//                     </form>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default EditRental;