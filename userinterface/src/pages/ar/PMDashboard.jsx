import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";



import {
    FaUsers,
    FaBuilding,
    FaKey,
    FaFileContract,
    FaMoneyBillWave,
    FaFolderOpen,
    FaArrowLeft,
    FaSyncAlt,
    FaHome,
} from "react-icons/fa";

import { MdApartment, MdPayments } from "react-icons/md";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const PMDashboard = () => {
    const [owners, setOwners] = useState([]);
    const [selectedOwner, setSelectedOwner] = useState("");
    const [stats, setStats] = useState({
        owners_count: 0,
        units_count: 0,
        rentals_count: 0,
        rents_count: 0,
    });

    const [loading, setLoading] = useState(true);
    const [ownersLoading, setOwnersLoading] = useState(true);
    const [error, setError] = useState(false);

    const API_BASE = `${BASE}/api`;

    // =====================================================
    // FETCH OWNERS
    // =====================================================
    const fetchOwners = useCallback(async () => {
        setOwnersLoading(true);

        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                window.location.href = "/login";
                return;
            }

            const response = await fetch(`${API_BASE}/owners/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.status === 401) {
                localStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (!response.ok) {
                throw new Error("Failed to load owners");
            }

            const data = await response.json();

            setOwners(Array.isArray(data.owners) ? data.owners : []);
        } catch (err) {
            console.error("Owners error:", err);
            toast.error("تعذر تحميل قائمة الملاك");
        } finally {
            setOwnersLoading(false);
        }
    }, [API_BASE]);

    // =====================================================
    // FETCH DASHBOARD STATISTICS
    // =====================================================
    const fetchStats = useCallback(async () => {
        setLoading(true);
        setError(false);

        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                window.location.href = "/login";
                return;
            }

            const params = new URLSearchParams();

            if (selectedOwner) {
                params.append("owner_id", selectedOwner);
            }

            const response = await fetch(
                `${API_BASE}/properties-dashboard-stats/?${params.toString()}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (response.status === 401) {
                localStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (!response.ok) {
                throw new Error("Failed to load dashboard statistics");
            }

            const data = await response.json();

            setStats({
                owners_count: Number(data.owners_count) || 0,
                units_count: Number(data.units_count) || 0,
                rentals_count: Number(data.rentals_count) || 0,
                rents_count: Number(data.rents_count) || 0,
            });
        } catch (err) {
            console.error("Dashboard statistics error:", err);
            setError(true);
            // toast.error("تعذر تحميل إحصائيات إدارة العقارات");
        } finally {
            setLoading(false);
        }
    }, [API_BASE, selectedOwner]);

    // =====================================================
    // INITIAL LOAD
    // =====================================================
    useEffect(() => {
        fetchOwners();
    }, [fetchOwners]);

    // Reload statistics whenever owner changes
    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    // =====================================================
    // STATISTICS CARDS
    // =====================================================
    const statistics = [
        {
            title: "إجمالي الملاك",
            english: "Total Owners",
            count: stats.owners_count,
            icon: FaUsers,
            color: "#1e3a8a",
            bg: "bg-blue-50",
            description: "عدد الملاك المسجلين",
        },
        {
            title: "إجمالي الوحدات",
            english: "Total Units",
            count: stats.units_count,
            icon: MdApartment,
            color: "#a47d52",
            bg: "bg-amber-50",
            description: "عدد الوحدات العقارية",
        },
        {
            title: "المستأجرين",
            english: "Total Rentals",
            count: stats.rentals_count,
            icon: FaBuilding,
            color: "#0f766e",
            bg: "bg-teal-50",
            description: "عدد المستأجرين",
        },
        {
            title: "عقود الإيجار",
            english: "Total Rents",
            count: stats.rents_count,
            icon: FaFileContract,
            color: "#7c3aed",
            bg: "bg-purple-50",
            description: "عدد عقود الإيجار",
        },
    ];

    // =====================================================
    // MANAGEMENT LINKS
    // =====================================================
    const managementPages = [
        {
            name: "إدارة الملاك",
            nameEn: "Owners Management",
            path: "/ar/owner",
            icon: FaUsers,
            description: "إضافة وتعديل وإدارة بيانات الملاك",
            color: "#1e3a8a",
        },
        {
            name: "إدارة الوحدات",
            nameEn: "Units Management",
            path: "/ar/unit",
            icon: MdApartment,
            description: "إدارة الوحدات العقارية وبياناتها",
            color: "#a47d52",
        },
        {
            name: "تصنيفات العقارات",
            nameEn: "Property Categories",
            path: "/ar/category",
            icon: FaFolderOpen,
            description: "إدارة تصنيفات وأنواع العقارات",
            color: "#0f766e",
        },
        {
            name: "ادارة المستأجرين",
            nameEn: "Rentals Management",
            path: "/ar/rentals",
            icon: FaBuilding,
            description: "عرض وإدارة العقارات المسجلة",
            color: "#2563eb",
        },
        {
            name: "إدارة عقود الإيجار",
            nameEn: "Rent Contracts",
            path: "/ar/rent",
            icon: FaFileContract,
            description: "متابعة عقود الإيجار وتفاصيلها",
            color: "#7c3aed",
        },
        {
            name: "الدفعات الشهرية",
            nameEn: "Monthly Payments",
            path: "/ar/monthly-payment",
            icon: MdPayments,
            description: "متابعة وإدارة الدفعات الشهرية",
            color: "#d97706",
        },
    ];

    // =====================================================
    // RENDER
    // =====================================================
    return (
        <div
            dir="rtl"
            className="min-h-screen bg-[#f8f7f5] py-6 px-3 sm:py-10 sm:px-5 md:px-8 font-sans"
        >
            <ToastContainer position="top-left" theme="light" />

            <div className="max-w-7xl mx-auto">

              

                {/* ================= FILTER ================= */}
                {/* 
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

                        <div>
                            <h2 className="text-lg font-extrabold text-gray-800">
                                تصفية الإحصائيات حسب المالك
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                اختر مالكاً لعرض إحصائيات العقارات والوحدات وعقود الإيجار الخاصة به
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">

                            <select
                                value={selectedOwner}
                                onChange={(e) => setSelectedOwner(e.target.value)}
                                disabled={ownersLoading}
                                className="w-full md:w-72 px-4 py-3 rounded-lg border border-gray-200 bg-[#f8f7f5] text-gray-700 font-bold text-sm outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] transition-all"
                            >
                                <option value="">جميع الملاك</option>

                                {owners.map((owner) => (
                                    <option key={owner.id} value={owner.id}>
                                        {owner.owner_name ||
                                            owner.name ||
                                            owner.full_name ||
                                            `مالك رقم ${owner.id}`}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                onClick={fetchStats}
                                disabled={loading}
                                className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1e3a8a] text-white font-bold text-sm hover:bg-[#172554] transition-all disabled:opacity-60 whitespace-nowrap"
                            >
                                <FaSyncAlt className={loading ? "animate-spin" : ""} />
                                تحديث الإحصائيات
                            </button>

                        </div>
                    </div>

                    {selectedOwner && (
                        <div className="mt-4 flex items-center gap-2 text-sm text-[#a47d52] font-bold">
                            <span className="w-2 h-2 rounded-full bg-[#a47d52]"></span>
                            يتم عرض الإحصائيات الخاصة بالمالك المحدد
                        </div>
                    )}
                </div>
                */}

                {/* ================= STATISTICS ================= */}
                {/* ✅ Hidden (commented out) per request — summary section removed */}
                {/*
                <div className="mb-10">

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-800">
                                ملخص إدارة العقارات
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                نظرة عامة على البيانات المسجلة في النظام
                            </p>
                        </div>

                        <span className="text-xs font-bold text-gray-400">
                            {selectedOwner ? "إحصائيات المالك المحدد" : "الإحصائيات العامة"}
                        </span>
                    </div>

                    {loading ? (
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-4">
                            <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin"></div>
                            <p className="text-[#1e3a8a] font-bold">
                                جاري تحميل الإحصائيات...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="bg-white rounded-xl border border-red-100 p-10 text-center">
                            <p className="text-red-500 font-bold mb-4">
                                حدث خطأ أثناء تحميل الإحصائيات
                            </p>

                            <button
                                onClick={fetchStats}
                                className="px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg font-bold hover:bg-[#172554]"
                            >
                                إعادة المحاولة
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                            {statistics.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <div
                                        key={item.title}
                                        className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1"
                                    >
                                        <div
                                            className="h-1.5 w-full transition-all duration-300 group-hover:h-2"
                                            style={{ backgroundColor: item.color }}
                                        />

                                        <div className="p-5 sm:p-6">

                                            <div className="flex items-center justify-between gap-3 mb-5">

                                                <div
                                                    className={`w-14 h-14 rounded-xl ${item.bg} flex items-center justify-center border-b-2`}
                                                    style={{ borderBottomColor: item.color }}
                                                >
                                                    <Icon
                                                        size={28}
                                                        style={{ color: item.color }}
                                                    />
                                                </div>

                                                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">
                                                    {item.english}
                                                </span>

                                            </div>

                                            <h3 className="text-base font-extrabold text-gray-700 mb-2">
                                                {item.title}
                                            </h3>

                                            <div className="flex items-end justify-between gap-2">

                                                <span className="text-4xl font-extrabold text-gray-800 tabular-nums">
                                                    {Number(item.count).toLocaleString("en-US")}
                                                </span>

                                                <span
                                                    className="text-xs font-bold px-3 py-1.5 rounded-full"
                                                    style={{
                                                        color: item.color,
                                                        backgroundColor: `${item.color}15`,
                                                    }}
                                                >
                                                    سجل
                                                </span>

                                            </div>

                                            <p className="text-xs text-gray-400 mt-3">
                                                {item.description}
                                            </p>

                                        </div>
                                    </div>
                                );
                            })}

                        </div>
                    )}
                </div>
                */}

                {/* ================= MANAGEMENT LINKS ================= */}
                <div className="mb-8">

                    <div className="mb-6">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-800">
                            أقسام إدارة العقارات
                        </h2>

                        <p className="text-sm text-gray-500 mt-1">
                            اختر القسم الذي تريد الدخول إليه وإدارة بياناته
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">

                        {managementPages.map((page) => {
                            const Icon = page.icon;

                            return (
                                <Link
                                    key={page.path}
                                    to={page.path}
                                    className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-2"
                                >
                                    {/* Top colored strip */}
                                    <div
                                        className="h-1.5 w-full group-hover:h-2 transition-all duration-300"
                                        style={{ backgroundColor: page.color }}
                                    />

                                    <div className="p-6 sm:p-7 flex flex-col items-center text-center">

                                        {/* Icon */}
                                        <div
                                            className="w-20 h-20 rounded-full flex items-center justify-center mb-5 border-b-2 transition-all duration-300 group-hover:scale-110"
                                            style={{
                                                backgroundColor: `${page.color}15`,
                                                borderBottomColor: page.color,
                                            }}
                                        >
                                            <Icon
                                                size={36}
                                                style={{ color: page.color }}
                                                className="transition-transform duration-300 group-hover:rotate-6"
                                            />
                                        </div>

                                        {/* Arabic title */}
                                        <h3 className="text-xl font-extrabold text-gray-800 mb-2">
                                            {page.name}
                                        </h3>

                                        {/* English title */}
                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">
                                            {page.nameEn}
                                        </p>

                                        {/* Description */}
                                        <p className="text-sm text-gray-500 leading-relaxed min-h-[42px] mb-6">
                                            {page.description}
                                        </p>

                                        {/* Action button */}
                                        <div className="w-full border-t border-gray-100 pt-5 mt-auto">

                                            <div
                                                className="w-full py-3 px-4 rounded-lg text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all duration-300 group-hover:shadow-lg group-hover:scale-[1.03]"
                                                style={{ backgroundColor: page.color }}
                                            >
                                                الدخول إلى القسم
                                                <FaArrowLeft className="text-xs" />
                                            </div>

                                        </div>

                                    </div>
                                </Link>
                            );
                        })}

                    </div>
                </div>

                {/* ================= FOOTER ================= */}
                <div className="text-center border-t border-gray-200 pt-6 mt-10">
                    <p className="text-xs text-gray-400">
                        © {new Date().getFullYear()} Broker City Properties — جميع الحقوق محفوظة
                    </p>
                </div>

            </div>
        </div>
    );
};


export default PMDashboard



// import React, { useState, useEffect, useCallback } from "react";
// import { Link } from "react-router-dom";
// import { toast, ToastContainer } from "react-toastify";
// import "react-toastify/dist/ReactToastify.css";



// import {
//     FaUsers,
//     FaBuilding,
//     FaKey,
//     FaFileContract,
//     FaMoneyBillWave,
//     FaFolderOpen,
//     FaArrowLeft,
//     FaSyncAlt,
//     FaHome,
// } from "react-icons/fa";

// import { MdApartment, MdPayments } from "react-icons/md";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const PMDashboard = () => {
//     const [owners, setOwners] = useState([]);
//     const [selectedOwner, setSelectedOwner] = useState("");
//     const [stats, setStats] = useState({
//         owners_count: 0,
//         units_count: 0,
//         rentals_count: 0,
//         rents_count: 0,
//     });

//     const [loading, setLoading] = useState(true);
//     const [ownersLoading, setOwnersLoading] = useState(true);
//     const [error, setError] = useState(false);

//     const API_BASE = `${BASE}/api`;

//     // =====================================================
//     // FETCH OWNERS
//     // =====================================================
//     const fetchOwners = useCallback(async () => {
//         setOwnersLoading(true);

//         try {
//             const token = localStorage.getItem("access_token");

//             if (!token) {
//                 window.location.href = "/login";
//                 return;
//             }

//             const response = await fetch(`${API_BASE}/owners/`, {
//                 headers: {
//                     Authorization: `Bearer ${token}`,
//                 },
//             });

//             if (response.status === 401) {
//                 localStorage.removeItem("access_token");
//                 window.location.href = "/login";
//                 return;
//             }

//             if (!response.ok) {
//                 throw new Error("Failed to load owners");
//             }

//             const data = await response.json();

//             setOwners(Array.isArray(data.owners) ? data.owners : []);
//         } catch (err) {
//             console.error("Owners error:", err);
//             toast.error("تعذر تحميل قائمة الملاك");
//         } finally {
//             setOwnersLoading(false);
//         }
//     }, [API_BASE]);

//     // =====================================================
//     // FETCH DASHBOARD STATISTICS
//     // =====================================================
//     const fetchStats = useCallback(async () => {
//         setLoading(true);
//         setError(false);

//         try {
//             const token = localStorage.getItem("access_token");

//             if (!token) {
//                 window.location.href = "/login";
//                 return;
//             }

//             const params = new URLSearchParams();

//             if (selectedOwner) {
//                 params.append("owner_id", selectedOwner);
//             }

//             const response = await fetch(
//                 `${API_BASE}/properties-dashboard-stats/?${params.toString()}`,
//                 {
//                     headers: {
//                         Authorization: `Bearer ${token}`,
//                     },
//                 }
//             );

//             if (response.status === 401) {
//                 localStorage.removeItem("access_token");
//                 window.location.href = "/login";
//                 return;
//             }

//             if (!response.ok) {
//                 throw new Error("Failed to load dashboard statistics");
//             }

//             const data = await response.json();

//             setStats({
//                 owners_count: Number(data.owners_count) || 0,
//                 units_count: Number(data.units_count) || 0,
//                 rentals_count: Number(data.rentals_count) || 0,
//                 rents_count: Number(data.rents_count) || 0,
//             });
//         } catch (err) {
//             console.error("Dashboard statistics error:", err);
//             setError(true);
//             toast.error("تعذر تحميل إحصائيات إدارة العقارات");
//         } finally {
//             setLoading(false);
//         }
//     }, [API_BASE, selectedOwner]);

//     // =====================================================
//     // INITIAL LOAD
//     // =====================================================
//     useEffect(() => {
//         fetchOwners();
//     }, [fetchOwners]);

//     // Reload statistics whenever owner changes
//     useEffect(() => {
//         fetchStats();
//     }, [fetchStats]);

//     // =====================================================
//     // STATISTICS CARDS
//     // =====================================================
//     const statistics = [
//         {
//             title: "إجمالي الملاك",
//             english: "Total Owners",
//             count: stats.owners_count,
//             icon: FaUsers,
//             color: "#1e3a8a",
//             bg: "bg-blue-50",
//             description: "عدد الملاك المسجلين",
//         },
//         {
//             title: "إجمالي الوحدات",
//             english: "Total Units",
//             count: stats.units_count,
//             icon: MdApartment,
//             color: "#a47d52",
//             bg: "bg-amber-50",
//             description: "عدد الوحدات العقارية",
//         },
//         {
//             title: "المستأجرين",
//             english: "Total Rentals",
//             count: stats.rentals_count,
//             icon: FaBuilding,
//             color: "#0f766e",
//             bg: "bg-teal-50",
//             description: "عدد المستأجرين",
//         },
//         {
//             title: "عقود الإيجار",
//             english: "Total Rents",
//             count: stats.rents_count,
//             icon: FaFileContract,
//             color: "#7c3aed",
//             bg: "bg-purple-50",
//             description: "عدد عقود الإيجار",
//         },
//     ];

//     // =====================================================
//     // MANAGEMENT LINKS
//     // =====================================================
//     const managementPages = [
//         {
//             name: "إدارة الملاك",
//             nameEn: "Owners Management",
//             path: "/ar/owner",
//             icon: FaUsers,
//             description: "إضافة وتعديل وإدارة بيانات الملاك",
//             color: "#1e3a8a",
//         },
//         {
//             name: "إدارة الوحدات",
//             nameEn: "Units Management",
//             path: "/ar/unit",
//             icon: MdApartment,
//             description: "إدارة الوحدات العقارية وبياناتها",
//             color: "#a47d52",
//         },
//         {
//             name: "تصنيفات العقارات",
//             nameEn: "Property Categories",
//             path: "/ar/category",
//             icon: FaFolderOpen,
//             description: "إدارة تصنيفات وأنواع العقارات",
//             color: "#0f766e",
//         },
//         {
//             name: "ادارة المستأجرين",
//             nameEn: "Rentals Management",
//             path: "/ar/rentals",
//             icon: FaBuilding,
//             description: "عرض وإدارة العقارات المسجلة",
//             color: "#2563eb",
//         },
//         {
//             name: "إدارة عقود الإيجار",
//             nameEn: "Rent Contracts",
//             path: "/ar/rent",
//             icon: FaFileContract,
//             description: "متابعة عقود الإيجار وتفاصيلها",
//             color: "#7c3aed",
//         },
//         {
//             name: "الدفعات الشهرية",
//             nameEn: "Monthly Payments",
//             path: "/ar/monthly-payment",
//             icon: MdPayments,
//             description: "متابعة وإدارة الدفعات الشهرية",
//             color: "#d97706",
//         },
//     ];

//     // =====================================================
//     // RENDER
//     // =====================================================
//     return (
//         <div
//             dir="rtl"
//             className="min-h-screen bg-[#f8f7f5] py-6 px-3 sm:py-10 sm:px-5 md:px-8 font-sans"
//         >
//             <ToastContainer position="top-left" theme="light" />

//             <div className="max-w-7xl mx-auto">

              

//                 {/* ================= FILTER ================= */}
//                 <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-8">
//                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

//                         <div>
//                             <h2 className="text-lg font-extrabold text-gray-800">
//                                 تصفية الإحصائيات حسب المالك
//                             </h2>

//                             <p className="text-sm text-gray-500 mt-1">
//                                 اختر مالكاً لعرض إحصائيات العقارات والوحدات وعقود الإيجار الخاصة به
//                             </p>
//                         </div>

//                         <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">

//                             <select
//                                 value={selectedOwner}
//                                 onChange={(e) => setSelectedOwner(e.target.value)}
//                                 disabled={ownersLoading}
//                                 className="w-full md:w-72 px-4 py-3 rounded-lg border border-gray-200 bg-[#f8f7f5] text-gray-700 font-bold text-sm outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] transition-all"
//                             >
//                                 <option value="">جميع الملاك</option>

//                                 {owners.map((owner) => (
//                                     <option key={owner.id} value={owner.id}>
//                                         {owner.owner_name ||
//                                             owner.name ||
//                                             owner.full_name ||
//                                             `مالك رقم ${owner.id}`}
//                                     </option>
//                                 ))}
//                             </select>

//                             <button
//                                 type="button"
//                                 onClick={fetchStats}
//                                 disabled={loading}
//                                 className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1e3a8a] text-white font-bold text-sm hover:bg-[#172554] transition-all disabled:opacity-60 whitespace-nowrap"
//                             >
//                                 <FaSyncAlt className={loading ? "animate-spin" : ""} />
//                                 تحديث الإحصائيات
//                             </button>

//                         </div>
//                     </div>

//                     {selectedOwner && (
//                         <div className="mt-4 flex items-center gap-2 text-sm text-[#a47d52] font-bold">
//                             <span className="w-2 h-2 rounded-full bg-[#a47d52]"></span>
//                             يتم عرض الإحصائيات الخاصة بالمالك المحدد
//                         </div>
//                     )}
//                 </div>

//                 {/* ================= STATISTICS ================= */}
//                 <div className="mb-10">

//                     <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
//                         <div>
//                             <h2 className="text-xl sm:text-2xl font-extrabold text-gray-800">
//                                 ملخص إدارة العقارات
//                             </h2>

//                             <p className="text-sm text-gray-500 mt-1">
//                                 نظرة عامة على البيانات المسجلة في النظام
//                             </p>
//                         </div>

//                         <span className="text-xs font-bold text-gray-400">
//                             {selectedOwner ? "إحصائيات المالك المحدد" : "الإحصائيات العامة"}
//                         </span>
//                     </div>

//                     {loading ? (
//                         <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-4">
//                             <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin"></div>
//                             <p className="text-[#1e3a8a] font-bold">
//                                 جاري تحميل الإحصائيات...
//                             </p>
//                         </div>
//                     ) : error ? (
//                         <div className="bg-white rounded-xl border border-red-100 p-10 text-center">
//                             <p className="text-red-500 font-bold mb-4">
//                                 حدث خطأ أثناء تحميل الإحصائيات
//                             </p>

//                             <button
//                                 onClick={fetchStats}
//                                 className="px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg font-bold hover:bg-[#172554]"
//                             >
//                                 إعادة المحاولة
//                             </button>
//                         </div>
//                     ) : (
//                         <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

//                             {statistics.map((item) => {
//                                 const Icon = item.icon;

//                                 return (
//                                     <div
//                                         key={item.title}
//                                         className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1"
//                                     >
//                                         {/* Colored top border */}
//                                         <div
//                                             className="h-1.5 w-full transition-all duration-300 group-hover:h-2"
//                                             style={{ backgroundColor: item.color }}
//                                         />

//                                         <div className="p-5 sm:p-6">

//                                             <div className="flex items-center justify-between gap-3 mb-5">

//                                                 <div
//                                                     className={`w-14 h-14 rounded-xl ${item.bg} flex items-center justify-center border-b-2`}
//                                                     style={{ borderBottomColor: item.color }}
//                                                 >
//                                                     <Icon
//                                                         size={28}
//                                                         style={{ color: item.color }}
//                                                     />
//                                                 </div>

//                                                 <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">
//                                                     {item.english}
//                                                 </span>

//                                             </div>

//                                             <h3 className="text-base font-extrabold text-gray-700 mb-2">
//                                                 {item.title}
//                                             </h3>

//                                             <div className="flex items-end justify-between gap-2">

//                                                 <span className="text-4xl font-extrabold text-gray-800 tabular-nums">
//                                                     {Number(item.count).toLocaleString("en-US")}
//                                                 </span>

//                                                 <span
//                                                     className="text-xs font-bold px-3 py-1.5 rounded-full"
//                                                     style={{
//                                                         color: item.color,
//                                                         backgroundColor: `${item.color}15`,
//                                                     }}
//                                                 >
//                                                     سجل
//                                                 </span>

//                                             </div>

//                                             <p className="text-xs text-gray-400 mt-3">
//                                                 {item.description}
//                                             </p>

//                                         </div>
//                                     </div>
//                                 );
//                             })}

//                         </div>
//                     )}
//                 </div>

//                 {/* ================= MANAGEMENT LINKS ================= */}
//                 <div className="mb-8">

//                     <div className="mb-6">
//                         <h2 className="text-xl sm:text-2xl font-extrabold text-gray-800">
//                             أقسام إدارة العقارات
//                         </h2>

//                         <p className="text-sm text-gray-500 mt-1">
//                             اختر القسم الذي تريد الدخول إليه وإدارة بياناته
//                         </p>
//                     </div>

//                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">

//                         {managementPages.map((page) => {
//                             const Icon = page.icon;

//                             return (
//                                 <Link
//                                     key={page.path}
//                                     to={page.path}
//                                     className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-2"
//                                 >
//                                     {/* Top colored strip */}
//                                     <div
//                                         className="h-1.5 w-full group-hover:h-2 transition-all duration-300"
//                                         style={{ backgroundColor: page.color }}
//                                     />

//                                     <div className="p-6 sm:p-7 flex flex-col items-center text-center">

//                                         {/* Icon */}
//                                         <div
//                                             className="w-20 h-20 rounded-full flex items-center justify-center mb-5 border-b-2 transition-all duration-300 group-hover:scale-110"
//                                             style={{
//                                                 backgroundColor: `${page.color}15`,
//                                                 borderBottomColor: page.color,
//                                             }}
//                                         >
//                                             <Icon
//                                                 size={36}
//                                                 style={{ color: page.color }}
//                                                 className="transition-transform duration-300 group-hover:rotate-6"
//                                             />
//                                         </div>

//                                         {/* Arabic title */}
//                                         <h3 className="text-xl font-extrabold text-gray-800 mb-2">
//                                             {page.name}
//                                         </h3>

//                                         {/* English title */}
//                                         <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">
//                                             {page.nameEn}
//                                         </p>

//                                         {/* Description */}
//                                         <p className="text-sm text-gray-500 leading-relaxed min-h-[42px] mb-6">
//                                             {page.description}
//                                         </p>

//                                         {/* Action button */}
//                                         <div className="w-full border-t border-gray-100 pt-5 mt-auto">

//                                             <div
//                                                 className="w-full py-3 px-4 rounded-lg text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all duration-300 group-hover:shadow-lg group-hover:scale-[1.03]"
//                                                 style={{ backgroundColor: page.color }}
//                                             >
//                                                 الدخول إلى القسم
//                                                 <FaArrowLeft className="text-xs" />
//                                             </div>

//                                         </div>

//                                     </div>
//                                 </Link>
//                             );
//                         })}

//                     </div>
//                 </div>

//                 {/* ================= FOOTER ================= */}
//                 <div className="text-center border-t border-gray-200 pt-6 mt-10">
//                     <p className="text-xs text-gray-400">
//                         © {new Date().getFullYear()} Broker City Properties — جميع الحقوق محفوظة
//                     </p>
//                 </div>

//             </div>
//         </div>
//     );
// };


// export default PMDashboard