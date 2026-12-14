import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
    FiSearch,
    FiRefreshCw,
    FiGrid,
    FiList,
    FiPhone,
    FiMail,
    FiGlobe,
    FiHash,
    FiArrowLeft,
    FiX,
} from "react-icons/fi";
import {
    FaUserTie,
    FaMoneyBillWave,
    FaUserCircle,
    FaUserShield,
} from "react-icons/fa";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Response extractor
============================================================ */
const extractRentals = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.rentals)) return data.rentals;
    if (Array.isArray(data?.rental)) return data.rental;
    return [];
};

/* ============================================================
   Pagination bar
============================================================ */
const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];

const getPageNumbers = (current, total) => {
    const pages = [];
    const delta = 2;
    for (let i = 1; i <= total; i++) {
        if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
            pages.push(i);
        } else if (pages[pages.length - 1] !== "...") {
            pages.push("...");
        }
    }
    return pages;
};

const Pagination = ({ page, pageSize, totalCount, loading, onPageChange, onPageSizeChange }) => {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, totalCount);

    const btn = "min-w-[36px] px-3 py-1.5 text-sm font-bold border rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

    return (
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 border-t border-gray-100 bg-[#f8f7f5]">
            <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="font-bold">{from}–{to} of {totalCount}</span>
                <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none"
                    disabled={loading}
                >
                    {PAGE_SIZE_OPTIONS.map((n) => (
                        <option key={n} value={n}>{n} / page</option>
                    ))}
                </select>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <button
                    className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
                    disabled={page <= 1 || loading}
                    onClick={() => onPageChange(page - 1)}
                    title="السابق"
                >
                    ‹
                </button>
                {getPageNumbers(page, totalPages).map((p, idx) =>
                    p === "..." ? (
                        <span key={`dots-${idx}`} className="px-2 text-gray-400">…</span>
                    ) : (
                        <button
                            key={p}
                            disabled={loading}
                            onClick={() => onPageChange(p)}
                            className={`${btn} ${
                                p === page
                                    ? "bg-[#1e3a8a] border-[#1e3a8a] text-white"
                                    : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
                            }`}
                        >
                            {p}
                        </button>
                    )
                )}
                <button
                    className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
                    disabled={page >= totalPages || loading}
                    onClick={() => onPageChange(page + 1)}
                    title="التالي"
                >
                    ›
                </button>
            </div>
        </div>
    );
};

/* ============================================================
   Component
============================================================ */
const RentalOwner = () => {
    const navigate = useNavigate();

    const [rentals, setRentals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState("");
    const [searchOwner, setSearchOwner] = useState("");

    const [viewMode, setViewMode] = useState("cards");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const [totalCount, setTotalCount] = useState(0);

    const requestId = useRef(0);

    // ✅ Get logged-in owner username
    const loggedUser = (() => {
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const u = JSON.parse(userStr);
                return u.username || u.first_name || "";
            }
        } catch {}
        return "";
    })();

    /* =========================================================
       FETCH
    ========================================================= */
    const fetchRentals = async () => {
        const myRequest = ++requestId.current;
        setLoading(true);
        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("يرجى تسجيل الدخول");
                return;
            }

            const params = new URLSearchParams();
            if (searchTerm.trim()) params.append("search", searchTerm.trim());
            if (searchOwner) params.append("has_owner", searchOwner);
            params.append("page", page);
            params.append("page_size", pageSize);

            const response = await fetch(`${BASE}/api/rentals/?${params.toString()}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error("انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى");
                } else {
                    toast.error("فشل تحميل المستأجرين");
                }
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (myRequest !== requestId.current) return;

            let list = extractRentals(data);

            // ✅ FILTER: Only show rentals where the owner matches the logged-in user
            if (loggedUser) {
                list = list.filter((rental) => {
                    const owner = String(rental.owner_name || "").trim().toLowerCase();
                    return owner === loggedUser.trim().toLowerCase();
                });
            } else {
                list = [];
            }

            setRentals(list);
            setTotalCount(list.length);
        } catch (error) {
            if (myRequest !== requestId.current) return;
            console.error("Error fetching rentals:", error);
            if (!error.message?.includes("401") && error.message !== "Failed to fetch") {
                toast.error("❌ حدث خطأ أثناء جلب المستأجرين");
            }
        } finally {
            if (myRequest === requestId.current) {
                setLoading(false);
                setInitialLoading(false);
            }
        }
    };

    // Debounced fetch on filter change
    useEffect(() => {
        const t = setTimeout(fetchRentals, 400);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchTerm, searchOwner, page, pageSize]);

    const clearFilters = () => {
        setSearchTerm("");
        setSearchOwner("");
        setPage(1);
    };
    const activeFilterCount = [searchTerm, searchOwner].filter(Boolean).length;

    /* =========================================================
       HELPERS
    ========================================================= */
    const formatAmount = (amount) => {
        const n = Number(amount || 0);
        return n.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    /* =========================================================
       CARD VIEW (✅ read-only, responsive, no delete/edit/details)
    ========================================================= */
    const renderCardsView = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 md:gap-6 lg:gap-8 max-w-7xl mx-auto px-2 sm:px-3 md:px-6">
            {rentals.map((rental) => (
                <div
                    key={rental.id}
                    className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1"
                >
                    {/* Top accent */}
                    <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#1e3a8a] via-[#2563eb] to-[#172554]" />

                    {/* Corner glow */}
                    {/* <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#f8f7f5] group-hover:bg-[#f1ece4] transition-colors duration-500" /> */}

                    <div className="relative p-4 sm:p-6 pt-8 sm:pt-10 flex flex-col items-center">
                        {/* Avatar */}
                        <div className="relative mb-3 sm:mb-4">
                            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#f8f7f5] flex items-center justify-center ring-4 ring-white shadow-sm transition-transform duration-500 group-hover:scale-105">
                                <FaUserCircle className="text-[#1e3a8a]" size={56} />
                            </div>
                            {rental.id_number && (
                                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1e3a8a] text-white text-[10px] font-bold shadow-md whitespace-nowrap">
                                    <FiHash size={10} />
                                    {rental.id_number}
                                </span>
                            )}
                        </div>

                        {/* Name + owner + nationality */}
                        <div className="text-center mb-3 sm:mb-4 min-h-[70px] sm:min-h-[76px] w-full">
                            <h3 className="text-base sm:text-lg font-extrabold text-gray-800 line-clamp-1">
                                {rental.name || "بدون اسم"}
                            </h3>

                            {rental.owner_name ? (
                                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full max-w-full truncate">
                                    <FaUserShield size={11} className="shrink-0" />
                                    <span className="truncate">{rental.owner_name}</span>
                                </p>
                            ) : (
                                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                                    بدون مالك
                                </p>
                            )}

                            {rental.nationality && (
                                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-gray-600 bg-[#f8f7f5] px-2 py-0.5 rounded-full">
                                    <FiGlobe size={10} />
                                    {rental.nationality}
                                </p>
                            )}
                        </div>

                        {/* Contact */}
                        <div className="w-full space-y-2 mb-4">
                            {rental.phone_1 && (
                                <div className="flex items-center gap-2 text-xs text-gray-600">
                                    <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                        <FiPhone size={13} />
                                    </span>
                                    <span dir="ltr" className="truncate font-medium">
                                        {rental.phone_1}
                                    </span>
                                </div>
                            )}
                            {rental.email && (
                                <div className="flex items-center gap-2 text-xs text-gray-600">
                                    <span className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                                        <FiMail size={13} />
                                    </span>
                                    <span className="truncate font-medium">{rental.email}</span>
                                </div>
                            )}
                        </div>

                        {/* ✅ Actions block REMOVED — no details / edit / delete buttons */}
                    </div>
                </div>
            ))}
        </div>
    );

    /* =========================================================
       TABLE VIEW (✅ read-only, responsive, no actions column)
    ========================================================= */
    const renderTableView = () => (
        <div className="max-w-full mx-auto px-2 sm:px-3 md:px-3">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full whitespace-nowrap">
                        <thead className="bg-[#f8f7f5] border-b border-gray-200">
                            <tr>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الاسم</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">المالك</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الجنسية</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الهاتف 1</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الهاتف 2</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">رقم الهوية</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">البريد الإلكتروني</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">رصيد التأمين</th>
                                <th className="px-3 sm:px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الرصيد</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {rentals.map((rental, index) => (
                                <tr
                                    key={rental.id}
                                    className="hover:bg-gray-50 transition-colors duration-200"
                                >
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700">{index + 1}</td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm font-bold text-gray-800">
                                        {rental.name || "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm">
                                        {rental.owner_name ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                                                <FaUserShield size={11} />
                                                {rental.owner_name}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700">
                                                بدون مالك
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700">
                                        {rental.nationality || "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700" dir="ltr">
                                        {rental.phone_1 || "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700" dir="ltr">
                                        {rental.phone_2 || "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700" dir="ltr">
                                        {rental.id_number || "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700">
                                        {rental.email || "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700">
                                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-700">
                                            <FaMoneyBillWave size={12} />
                                            {formatAmount(rental.insurance_balance)}
                                        </span>
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-right text-sm text-gray-700">
                                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700">
                                            <FaMoneyBillWave size={12} />
                                            {formatAmount(rental.balance)}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    /* =========================================================
       RENDER
    ========================================================= */
    return (
        <div
            className="min-h-screen bg-[#f8f7f5] py-4 sm:py-6 md:py-8 px-2 sm:px-3 md:px-6 lg:px-8 rtl pb-24"
            dir="rtl"
        >
            <ToastContainer
                position="top-center"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={true}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
            />

            {/* HEADER (✅ totalCount added next to title) */}
            <div className="flex flex-col lg:flex-row justify-between items-center max-w-full mx-auto px-2 md:px-2 mb-5 sm:mb-6 md:mb-8 gap-3 sm:gap-4 lg:shadow-sm rounded-xl bg-white p-3 sm:p-4">
                <div className="text-center lg:text-right flex items-center gap-3 sm:gap-4 w-full lg:w-auto">
                    {/* Back Button */}
                    <button
                        onClick={() => navigate(-1)}
                        className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100 shrink-0"
                        title="رجوع"
                    >
                        <FiArrowLeft size={20} />
                    </button>

                    <div className="flex items-center gap-3 mx-auto lg:mx-0">
                        <div className="hidden sm:flex w-12 h-12 rounded-xl bg-[#1e3a8a]/10 items-center justify-center shrink-0">
                            <FaUserTie className="text-[#1e3a8a]" size={24} />
                        </div>
                        <div className="text-center lg:text-right">
                            <div className="flex items-center justify-center lg:justify-start gap-2 flex-wrap">
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-800 tracking-wide">
                                    قائمة المستأجرين
                                </h2>
                                {/* ✅ Count badge next to title */}
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1e3a8a]/10 text-[#1e3a8a] text-xs sm:text-sm font-extrabold">
                                    {totalCount}
                                    <span className="hidden sm:inline">مستأجر</span>
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-gray-500 mt-1">
                                إدارة المستأجرين الخاصين بك
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full lg:w-auto">
                    <div className="flex bg-[#f8f7f5] p-1.5 rounded-lg border border-gray-200 shadow-sm shrink-0 justify-center">
                        <button
                            onClick={() => setViewMode("cards")}
                            className={`p-2 rounded-md transition-all ${
                                viewMode === "cards"
                                    ? "bg-[#1e3a8a] text-white shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            }`}
                            title="عرض البطاقات"
                        >
                            <FiGrid size={18} />
                        </button>
                        <button
                            onClick={() => setViewMode("table")}
                            className={`p-2 rounded-md transition-all ${
                                viewMode === "table"
                                    ? "bg-[#1e3a8a] text-white shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            }`}
                            title="عرض الجدول"
                        >
                            <FiList size={18} />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={fetchRentals}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 bg-gray-100 cursor-pointer text-gray-600 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full lg:w-auto"
                    >
                        <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        <span className="sm:hidden">تحديث</span>
                    </button>
                </div>
            </div>

            {/* FILTER BAR */}
            

            <hr className="border-t-2 border-gray-100 max-w-full mx-auto mb-6 sm:mb-8" />

            {/* CONTENT */}
            {initialLoading ? (
                <div className="flex justify-center items-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
                </div>
            ) : rentals.length === 0 ? (
                <div className="max-w-full mx-auto px-2 md:px-2">
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 text-center py-16 sm:py-20 px-4">
                        <FaUserTie className="mx-auto text-gray-300 mb-4" size={50} />
                        <p className="text-gray-500 text-base sm:text-lg font-bold">لا يوجد مستأجرون خاصون بك</p>
                        <p className="text-gray-400 text-xs sm:text-sm mt-2">لم يتم تعيينك كمالك لأي مستأجر حتى الآن</p>
                    </div>
                </div>
            ) : viewMode === "cards" ? (
                <div className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
                    {renderCardsView()}
                </div>
            ) : (
                <div className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
                    {renderTableView()}
                </div>
            )}

            {/* PAGINATION */}
            {rentals.length > 0 && (
                <div className="max-w-full mx-auto px-2 md:px-2 mt-6 sm:mt-8">
                    <Pagination
                        page={page}
                        pageSize={pageSize}
                        totalCount={totalCount}
                        loading={loading}
                        onPageChange={(p) => {
                            setPage(p);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        onPageSizeChange={(s) => {
                            setPageSize(s);
                            setPage(1);
                        }}
                    />
                </div>
            )}

            {/* ✅ MODALS (EditRental / DetailRental) REMOVED — read-only view */}
            {/* ✅ DELETE CONFIRM MODAL REMOVED — read-only view */}
        </div>
    );
};

export default RentalOwner;


// import React, { useEffect, useRef, useState } from "react";
// import { useNavigate } from "react-router-dom"; 
// import { toast, ToastContainer } from "react-toastify";
// import "react-toastify/dist/ReactToastify.css";

// import EditRental from "../../components/ar/propertymanagement/EditRental";
// import DetailRental from "../../components/ar/propertymanagement/DetailRental";

// import { CiEdit } from "react-icons/ci";
// import { MdDeleteForever, MdClose, MdModeEdit, MdVisibility } from "react-icons/md";
// import {
//     FiEye,
//     FiSearch,
//     FiRefreshCw,
//     FiGrid,
//     FiList,
//     FiPhone,
//     FiMail,
//     FiUser,
//     FiGlobe,
//     FiHash,
//     FiShield,
//     FiAlertTriangle,
//     FiX,
//     FiArrowLeft, // ✅ Added for Back button
// } from "react-icons/fi";
// import {
//     FaUserTie,
//     FaMoneyBillWave,
//     FaUserCircle,
//     FaUserShield,
// } from "react-icons/fa";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// /* ============================================================
//    Response extractor
// ============================================================ */
// const extractRentals = (data) => {
//     if (Array.isArray(data)) return data;
//     if (Array.isArray(data?.results)) return data.results;
//     if (Array.isArray(data?.rentals)) return data.rentals;
//     if (Array.isArray(data?.rental)) return data.rental;
//     console.warn("Unexpected /api/rentals/ response shape:", data);
//     return [];
// };

// /* ============================================================
//    Pagination bar
// ============================================================ */
// const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];

// const getPageNumbers = (current, total) => {
//     const pages = [];
//     const delta = 2;
//     for (let i = 1; i <= total; i++) {
//         if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
//             pages.push(i);
//         } else if (pages[pages.length - 1] !== "...") {
//             pages.push("...");
//         }
//     }
//     return pages;
// };

// const Pagination = ({ page, pageSize, totalCount, loading, onPageChange, onPageSizeChange }) => {
//     const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
//     const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
//     const to = Math.min(page * pageSize, totalCount);

//     const btn = "min-w-[36px] px-3 py-1.5 text-sm font-bold border rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

//     return (
//         <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 border-t border-gray-100 bg-[#f8f7f5]">
//             <div className="flex items-center gap-3 text-sm text-gray-600">
//                 <span className="font-bold">{from}–{to} of {totalCount}</span>
//                 <select
//                     value={pageSize}
//                     onChange={(e) => onPageSizeChange(Number(e.target.value))}
//                     className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none"
//                     disabled={loading}
//                 >
//                     {PAGE_SIZE_OPTIONS.map((n) => (
//                         <option key={n} value={n}>{n} / page</option>
//                     ))}
//                 </select>
//             </div>

//             <div className="flex items-center gap-1.5 flex-wrap justify-center">
//                 <button
//                     className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
//                     disabled={page <= 1 || loading}
//                     onClick={() => onPageChange(page - 1)}
//                     title="السابق"
//                 >
//                     ‹
//                 </button>
//                 {getPageNumbers(page, totalPages).map((p, idx) =>
//                     p === "..." ? (
//                         <span key={`dots-${idx}`} className="px-2 text-gray-400">…</span>
//                     ) : (
//                         <button
//                             key={p}
//                             disabled={loading}
//                             onClick={() => onPageChange(p)}
//                             className={`${btn} ${
//                                 p === page
//                                     ? "bg-[#1e3a8a] border-[#1e3a8a] text-white"
//                                     : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
//                             }`}
//                         >
//                             {p}
//                         </button>
//                     )
//                 )}
//                 <button
//                     className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
//                     disabled={page >= totalPages || loading}
//                     onClick={() => onPageChange(page + 1)}
//                     title="التالي"
//                 >
//                     ›
//                 </button>
//             </div>
//         </div>
//     );
// };

// /* ============================================================
//    Component
// ============================================================ */
// const RentalOwner = () => {
//     const navigate = useNavigate(); 

//     const [rentals, setRentals] = useState([]);
//     const [loading, setLoading] = useState(false);
//     const [initialLoading, setInitialLoading] = useState(true);

//     const [showEditModal, setShowEditModal] = useState(false);
//     const [showDetailModal, setShowDetailModal] = useState(false);

//     const [selectedRental, setSelectedRental] = useState(null);
//     const [deleteConfirm, setDeleteConfirm] = useState(null);
//     const [deletingId, setDeletingId] = useState(null);

//     const [searchTerm, setSearchTerm] = useState("");
//     const [searchOwner, setSearchOwner] = useState(""); 

//     const [viewMode, setViewMode] = useState("cards");

//     const [page, setPage] = useState(1);
//     const [pageSize, setPageSize] = useState(50);
//     const [totalCount, setTotalCount] = useState(0);

//     const requestId = useRef(0);

//     // ✅ Get logged-in owner username
//     const loggedUser = (() => {
//         try {
//             const userStr = localStorage.getItem("user");
//             if (userStr) {
//                 const u = JSON.parse(userStr);
//                 return u.username || u.first_name || "";
//             }
//         } catch {}
//         return "";
//     })();

//     /* =========================================================
//        FETCH
//     ========================================================= */
//     const fetchRentals = async () => {
//         const myRequest = ++requestId.current;
//         setLoading(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             if (!token) {
//                 toast.error("يرجى تسجيل الدخول");
//                 return;
//             }

//             const params = new URLSearchParams();
//             if (searchTerm.trim()) params.append("search", searchTerm.trim());
//             if (searchOwner) params.append("has_owner", searchOwner);
//             params.append("page", page);
//             params.append("page_size", pageSize);

//             const response = await fetch(`${BASE}/api/rentals/?${params.toString()}`, {
//                 method: "GET",
//                 headers: {
//                     "Content-Type": "application/json",
//                     Authorization: `Bearer ${token}`,
//                 },
//             });

//             if (!response.ok) {
//                 if (response.status === 401) {
//                     toast.error("انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى");
//                 } else {
//                     toast.error("فشل تحميل المستأجرين");
//                 }
//                 throw new Error(`HTTP error! status: ${response.status}`);
//             }

//             const data = await response.json();
//             if (myRequest !== requestId.current) return;

//             let list = extractRentals(data);
            
//             // ✅ FILTER: Only show rentals where the owner matches the logged-in user
//             if (loggedUser) {
//                 list = list.filter((rental) => {
//                     const owner = String(rental.owner_name || "").trim().toLowerCase();
//                     return owner === loggedUser.trim().toLowerCase();
//                 });
//             } else {
//                 // If no user, show nothing
//                 list = [];
//             }

//             setRentals(list);
//             // Note: totalCount might be inaccurate if backend doesn't support owner filtering natively.
//             // We set it to the length of the filtered array.
//             setTotalCount(list.length);
//         } catch (error) {
//             if (myRequest !== requestId.current) return;
//             console.error("Error fetching rentals:", error);
//             if (!error.message?.includes("401") && error.message !== "Failed to fetch") {
//                 toast.error("❌ حدث خطأ أثناء جلب المستأجرين");
//             }
//         } finally {
//             if (myRequest === requestId.current) {
//                 setLoading(false);
//                 setInitialLoading(false);
//             }
//         }
//     };

//     // Debounced fetch on filter change
//     useEffect(() => {
//         const t = setTimeout(fetchRentals, 400);
//         return () => clearTimeout(t);
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [searchTerm, searchOwner, page, pageSize]);

//     /* =========================================================
//        DELETE
//     ========================================================= */
//     const handleDelete = async () => {
//         if (!deleteConfirm) return;
//         const id = deleteConfirm.id;
//         setDeletingId(id);
//         try {
//             const token = localStorage.getItem("access_token");
//             const response = await fetch(`${BASE}/api/rentals/${id}/delete/`, {
//                 method: "DELETE",
//                 headers: { Authorization: `Bearer ${token}` },
//             });

//             const text = await response.text();
//             let data = null;
//             try { data = text ? JSON.parse(text) : null; } catch { data = null; }

//             if (!response.ok) {
//                 throw new Error(data?.detail || data?.message || "فشل حذف المستأجر");
//             }

//             toast.success("✅ تم حذف المستأجر بنجاح");
//             setDeleteConfirm(null);
//             fetchRentals();
//         } catch (error) {
//             toast.error(`❌ ${error.message || "حدث خطأ أثناء حذف المستأجر"}`);
//         } finally {
//             setDeletingId(null);
//         }
//     };

//     /* =========================================================
//        HANDLERS
//     ========================================================= */
//     const handleEdit = (r) => { setSelectedRental(r); setShowEditModal(true); };
//     const handleDetails = (r) => { setSelectedRental(r); setShowDetailModal(true); };
//     const handleModalClose = () => {
//         setShowEditModal(false);
//         setShowDetailModal(false);
//         setSelectedRental(null);
//         setDeleteConfirm(null);
//     };
//     const handleSuccess = () => { handleModalClose(); fetchRentals(); };

//     const clearFilters = () => {
//         setSearchTerm("");
//         setSearchOwner("");
//         setPage(1);
//     };
//     const activeFilterCount = [searchTerm, searchOwner].filter(Boolean).length;

//     /* =========================================================
//        HELPERS
//     ========================================================= */
//     const formatAmount = (amount) => {
//         const n = Number(amount || 0);
//         return n.toLocaleString("en-US", {
//             minimumFractionDigits: 2,
//             maximumFractionDigits: 2,
//         });
//     };

//     /* =========================================================
//        CARD VIEW
//     ========================================================= */
//     const renderCardsView = () => (
//         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8 max-w-7xl mx-auto px-4 md:px-6">
//             {rentals.map((rental) => (
//                 <div
//                     key={rental.id}
//                     className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1"
//                 >
//                     {/* Top accent */}
//                     <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#1e3a8a] via-[#2563eb] to-[#172554]" />

//                     {/* Corner glow */}
//                     <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#f8f7f5] group-hover:bg-[#f1ece4] transition-colors duration-500" />

//                     {/* Delete */}
//                     <div className="absolute top-4 left-4 z-20">
//                         <button
//                             onClick={() => setDeleteConfirm(rental)}
//                             className="w-9 h-9 cursor-pointer flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm border border-red-100 text-red-500 shadow-sm transition-all duration-300 hover:bg-red-500 hover:text-white hover:scale-110 active:scale-95"
//                             title="حذف المستأجر"
//                         >
//                             <MdDeleteForever size={18} />
//                         </button>
//                     </div>

//                     {/* Edit */}
//                     <div className="absolute top-4 right-4 z-20">
//                         <button
//                             onClick={() => handleEdit(rental)}
//                             className="w-9 h-9 cursor-pointer flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm border border-gray-200 text-[#1e3a8a] shadow-sm transition-all duration-300 hover:bg-[#1e3a8a] hover:text-white hover:scale-110 active:scale-95"
//                             title="تعديل المستأجر"
//                         >
//                             <CiEdit size={18} />
//                         </button>
//                     </div>

//                     <div className="relative p-6 pt-16 flex flex-col items-center">
//                         {/* Avatar */}
//                         <div className="relative mb-4">
//                             <div className="w-24 h-24 rounded-full bg-[#f8f7f5] flex items-center justify-center ring-4 ring-white shadow-sm transition-transform duration-500 group-hover:scale-105">
//                                 <FaUserCircle className="text-[#1e3a8a]" size={64} />
//                             </div>
//                             {rental.id_number && (
//                                 <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1e3a8a] text-white text-[10px] font-bold shadow-md whitespace-nowrap">
//                                     <FiHash size={10} />
//                                     {rental.id_number}
//                                 </span>
//                             )}
//                         </div>

//                         {/* Name + owner + nationality */}
//                         <div className="text-center mb-4 min-h-[76px]">
//                             <h3 className="text-lg font-extrabold text-gray-800 line-clamp-1">
//                                 {rental.name || "بدون اسم"}
//                             </h3>

//                             {rental.owner_name ? (
//                                 <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
//                                     <FaUserShield size={11} />
//                                     {rental.owner_name}
//                                 </p>
//                             ) : (
//                                 <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
//                                     <FiAlertTriangle size={11} />
//                                     بدون مالك
//                                 </p>
//                             )}

//                             {rental.nationality && (
//                                 <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-gray-600 bg-[#f8f7f5] px-2 py-0.5 rounded-full">
//                                     <FiGlobe size={10} />
//                                     {rental.nationality}
//                                 </p>
//                             )}
//                         </div>

//                         {/* Contact */}
//                         <div className="w-full space-y-2 mb-4">
//                             {rental.phone_1 && (
//                                 <div className="flex items-center gap-2 text-xs text-gray-600">
//                                     <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
//                                         <FiPhone size={13} />
//                                     </span>
//                                     <span dir="ltr" className="truncate font-medium">
//                                         {rental.phone_1}
//                                     </span>
//                                 </div>
//                             )}
//                             {rental.email && (
//                                 <div className="flex items-center gap-2 text-xs text-gray-600">
//                                     <span className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
//                                         <FiMail size={13} />
//                                     </span>
//                                     <span className="truncate font-medium">{rental.email}</span>
//                                 </div>
//                             )}
//                         </div>


//                         {/* Actions */}
//                         <div className="w-full flex gap-2 mt-auto">
//                             <button
//                                 onClick={() => handleDetails(rental)}
//                                 className="flex-1 cursor-pointer bg-white border border-gray-200 text-[#1e3a8a] py-2.5 rounded-lg font-extrabold text-xs transition-all duration-300 hover:bg-gray-50 hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-1.5"
//                             >
//                                 <FiEye size={15} />
//                                 التفاصيل
//                             </button>
//                             <button
//                                 onClick={() => handleEdit(rental)}
//                                 className="flex-1 cursor-pointer bg-[#1e3a8a] text-white py-2.5 rounded-lg font-extrabold text-xs shadow-sm transition-all duration-300 hover:bg-[#172554] hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-1.5"
//                             >
//                                 <CiEdit size={15} />
//                                 تعديل
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             ))}
//         </div>
//     );

//     /* =========================================================
//        TABLE VIEW
//     ========================================================= */
//     const renderTableView = () => (
//         <div className="max-w-full mx-auto px-4 md:px-3">
//             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
//                 <div className="overflow-x-auto">
//                     <table className="w-full">
//                         <thead className="bg-[#f8f7f5] border-b border-gray-200">
//                             <tr>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الاسم</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">المالك</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الجنسية</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الهاتف 1</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الهاتف 2</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">رقم الهوية</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">البريد الإلكتروني</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">رصيد التأمين</th>
//                                 <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">الرصيد</th>
//                                 <th className="px-4 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">الإجراءات</th>
//                             </tr>
//                         </thead>
//                         <tbody className="divide-y divide-gray-100">
//                             {rentals.map((rental, index) => (
//                                 <tr
//                                     key={rental.id}
//                                     className="hover:bg-gray-50 transition-colors duration-200"
//                                 >
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700">{index + 1}</td>
//                                     <td className="px-4 py-4 text-right text-sm font-bold text-gray-800">
//                                         {rental.name || "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm">
//                                         {rental.owner_name ? (
//                                             <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
//                                                 <FaUserShield size={11} />
//                                                 {rental.owner_name}
//                                             </span>
//                                         ) : (
//                                             <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700">
//                                                 <FiAlertTriangle size={11} />
//                                                 بدون مالك
//                                             </span>
//                                         )}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700">
//                                         {rental.nationality || "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700" dir="ltr">
//                                         {rental.phone_1 || "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700" dir="ltr">
//                                         {rental.phone_2 || "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700" dir="ltr">
//                                         {rental.id_number || "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700">
//                                         {rental.email || "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700">
//                                         <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-700">
//                                             <FaMoneyBillWave size={12} />
//                                             {formatAmount(rental.insurance_balance)}
//                                         </span>
//                                     </td>
//                                     <td className="px-4 py-4 text-right text-sm text-gray-700">
//                                         <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700">
//                                             <FaMoneyBillWave size={12} />
//                                             {formatAmount(rental.balance)}
//                                         </span>
//                                     </td>
//                                     <td className="px-4 py-4 text-center">
//                                         <div className="flex justify-center gap-1">
//                                             <button
//                                                 type="button"
//                                                 onClick={() => handleDetails(rental)}
//                                                 className="p-2 cursor-pointer text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors"
//                                                 title="التفاصيل"
//                                             >
//                                                 <FiEye size={18} />
//                                             </button>
//                                             <button
//                                                 type="button"
//                                                 onClick={() => handleEdit(rental)}
//                                                 className="p-2 cursor-pointer text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors"
//                                                 title="تعديل"
//                                             >
//                                                 <CiEdit size={18} />
//                                             </button>
//                                             <button
//                                                 type="button"
//                                                 onClick={() => setDeleteConfirm(rental)}
//                                                 className="p-2 cursor-pointer text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
//                                                 title="حذف"
//                                             >
//                                                 <MdDeleteForever size={18} />
//                                             </button>
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ))}
//                         </tbody>
//                     </table>
//                 </div>
//             </div>
//         </div>
//     );

//     /* =========================================================
//        RENDER
//     ========================================================= */
//     return (
//         <div
//             className="min-h-screen bg-[#f8f7f5] py-6 px-3 md:py-8 md:px-6 lg:py-6 lg:px-8 rtl pb-24"
//             dir="rtl"
//         >
//             <ToastContainer
//                 position="top-center"
//                 autoClose={3000}
//                 hideProgressBar={false}
//                 newestOnTop={false}
//                 closeOnClick
//                 rtl={true}
//                 pauseOnFocusLoss
//                 draggable
//                 pauseOnHover
//                 theme="light"
//             />

//             {/* HEADER */}
//             <div className="flex flex-col lg:flex-row justify-between items-center max-w-full mx-auto px-2 md:px-2 mb-6 md:mb-8 gap-4 lg:shadow-sm rounded-xl bg-white p-4">
//                 <div className="text-center lg:text-right flex items-center gap-4 w-full lg:w-auto">
//                     {/* ✅ Added Back Button */}
//                     <button
//                         onClick={() => navigate(-1)}
//                         className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100"
//                         title="رجوع"
//                     >
//                         <FiArrowLeft size={20} />
//                     </button>

//                     <div className="flex items-center gap-3">
//                         <div className="hidden sm:flex w-12 h-12 rounded-xl bg-[#1e3a8a]/10 items-center justify-center">
//                             <FaUserTie className="text-[#1e3a8a]" size={24} />
//                         </div>
//                         <div>
//                             <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-800 tracking-wide">
//                                 قائمة المستأجرين
//                             </h2>
                           
//                         </div>
//                     </div>
//                 </div>

//                 <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
//                     <div className="flex bg-[#f8f7f5] p-1.5 rounded-lg border border-gray-200 shadow-sm shrink-0">
//                         <button
//                             onClick={() => setViewMode("cards")}
//                             className={`p-2 rounded-md transition-all ${
//                                 viewMode === "cards"
//                                     ? "bg-[#1e3a8a] text-white shadow-sm"
//                                     : "text-gray-500 hover:text-gray-700"
//                             }`}
//                             title="عرض البطاقات"
//                         >
//                             <FiGrid size={18} />
//                         </button>
//                         <button
//                             onClick={() => setViewMode("table")}
//                             className={`p-2 rounded-md transition-all ${
//                                 viewMode === "table"
//                                     ? "bg-[#1e3a8a] text-white shadow-sm"
//                                     : "text-gray-500 hover:text-gray-700"
//                             }`}
//                             title="عرض الجدول"
//                         >
//                             <FiList size={18} />
//                         </button>
//                     </div>

//                     <button
//                         type="button"
//                         onClick={fetchRentals}
//                         disabled={loading}
//                         className="flex items-center justify-center gap-2 bg-gray-100 cursor-pointer text-gray-600 px-5 py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full lg:w-auto"
//                     >
//                         <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
//                     </button>
//                 </div>
//             </div>

//             {/* FILTER BAR */}
//             <div className="max-w-full mx-auto px-2 md:px-2 mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
//                 <div className="flex flex-col md:flex-row gap-3 items-stretch">
//                     <div className="relative flex-1">
//                         <FiSearch
//                             className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
//                             size={18}
//                         />
//                         <input
//                             type="text"
//                             placeholder="بحث بالاسم، الهاتف، الهوية، البريد..."
//                             className="w-full px-4 py-3 pl-12 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent bg-white text-right"
//                             value={searchTerm}
//                             onChange={(e) => {
//                                 setSearchTerm(e.target.value);
//                                 setPage(1);
//                             }}
//                         />
//                     </div>

//                     <select
//                         value={searchOwner}
//                         onChange={(e) => {
//                             setSearchOwner(e.target.value);
//                             setPage(1);
//                         }}
//                         className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] min-w-[180px]"
//                     >
//                         <option value="">كل المستأجرين</option>
//                         <option value="true">لديهم مالك</option>
//                         <option value="false">بدون مالك (يحتاج تحديث)</option>
//                     </select>

//                     <button
//                         onClick={clearFilters}
//                         disabled={activeFilterCount === 0}
//                         className="flex items-center justify-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
//                     >
//                         <FiX /> مسح{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
//                     </button>

//                     <span className="flex items-center justify-center gap-2 text-xs font-bold text-gray-500 px-2">
//                         {loading && (
//                             <span className="w-4 h-4 border-2 border-[#1e3a8a] border-t-transparent rounded-full animate-spin"></span>
//                         )}
//                         {totalCount} {totalCount === 1 ? "سجل" : "سجلات"}
//                     </span>
//                 </div>
//             </div>

//             <hr className="border-t-2 border-gray-100 max-w-full mx-auto mb-8" />

//             {/* CONTENT */}
//             {initialLoading ? (
//                 <div className="flex justify-center items-center py-20">
//                     <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
//                 </div>
//             ) : rentals.length === 0 ? (
//                 <div className="max-w-full mx-auto px-2 md:px-2">
//                     <div className="bg-white rounded-xl shadow-sm border border-gray-100 text-center py-20">
//                         <FaUserTie className="mx-auto text-gray-300 mb-4" size={50} />
//                         <p className="text-gray-500 text-lg">لا يوجد مستأجرون خاصون بك</p>
//                         <p className="text-gray-400 text-sm mt-2">لم يتم تعيينك كمالك لأي مستأجر حتى الآن</p>
//                     </div>
//                 </div>
//             ) : viewMode === "cards" ? (
//                 <div className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
//                     {renderCardsView()}
//                 </div>
//             ) : (
//                 <div className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
//                     {renderTableView()}
//                 </div>
//             )}

//             {/* PAGINATION */}
//             {rentals.length > 0 && (
//                 <div className="max-w-full mx-auto px-2 md:px-2 mt-8">
//                     <Pagination
//                         page={page}
//                         pageSize={pageSize}
//                         totalCount={totalCount}
//                         loading={loading}
//                         onPageChange={(p) => {
//                             setPage(p);
//                             window.scrollTo({ top: 0, behavior: "smooth" });
//                         }}
//                         onPageSizeChange={(s) => {
//                             setPageSize(s);
//                             setPage(1);
//                         }}
//                     />
//                 </div>
//             )}

//             {/* MODALS */}
//             {showEditModal && selectedRental && (
//                 <EditRental
//                     rentalId={selectedRental.id}
//                     onClose={handleModalClose}
//                     onSuccess={handleSuccess}
//                 />
//             )}

//             {showDetailModal && selectedRental && (
//                 <DetailRental
//                     rentalId={selectedRental.id}
//                     onClose={handleModalClose}
//                 />
//             )}

//             {/* DELETE CONFIRM */}
//             {deleteConfirm && (
//                 <div
//                     className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn"
//                     dir="rtl"
//                 >
//                     <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
//                         <div className="flex justify-center pt-6 pb-4">
//                             <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100">
//                                 <FiAlertTriangle className="text-red-500" size={32} />
//                             </div>
//                         </div>
//                         <div className="px-6 pb-6">
//                             <h3 className="text-xl font-extrabold text-gray-800 mb-2">
//                                 تأكيد الحذف
//                             </h3>
//                             <p className="text-sm text-gray-500 mb-6">
//                                 هل تريد حذف المستأجر{" "}
//                                 <span className="font-bold text-gray-800">
//                                     "{deleteConfirm.name || "هذا السجل"}"
//                                 </span>
//                                 ؟ لا يمكن التراجع عن هذا الإجراء.
//                             </p>
//                             <div className="flex gap-3">
//                                 <button
//                                     onClick={() => setDeleteConfirm(null)}
//                                     disabled={deletingId === deleteConfirm.id}
//                                     className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50"
//                                 >
//                                     إلغاء
//                                 </button>
//                                 <button
//                                     onClick={handleDelete}
//                                     disabled={deletingId === deleteConfirm.id}
//                                     className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
//                                 >
//                                     {deletingId === deleteConfirm.id ? (
//                                         <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
//                                     ) : (
//                                         <MdDeleteForever size={18} />
//                                     )}
//                                     حذف
//                                 </button>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };



// export default RentalOwner;