import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
    FaUsers,
    FaBuilding,
    FaFileContract,
    FaSyncAlt,
    FaUserShield,
    FaLock,
    FaHome,
    FaArrowLeft,
} from "react-icons/fa";

import { MdApartment } from "react-icons/md";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const OwnerDashboard = () => {
    const [stats, setStats] = useState({
        owners_count: 0,
        units_count: 0,
        rentals_count: 0,
        rents_count: 0,
    });
    const [isOwner, setIsOwner] = useState(true);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const API_BASE = `${BASE}/api`;

    // =====================================================
    // FETCH STATS (owner-scoped by the backend)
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

            const response = await fetch(
                `${API_BASE}/owner-dashboard-stats/`,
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
            setIsOwner(data.is_owner !== false);
        } catch (err) {
            console.error("Owner dashboard statistics error:", err);
            setError(true);
            toast.error("تعذر تحميل إحصائيات المالك");
        } finally {
            setLoading(false);
        }
    }, [API_BASE]);

    // =====================================================
    // INITIAL LOAD
    // =====================================================
    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    // =====================================================
    // STATISTICS CARDS  (✅ each has a `link`)
    // =====================================================
    const statistics = [
        {
            title: "الوحدات العقارية",
            english: "Total Units",
            count: stats.units_count,
            icon: MdApartment,
            color: "#a47d52",
            bg: "bg-amber-50",
            description: "الوحدات العقارية التابعة لك",
            link: "/ar/ownerunit",
        },
        {
            title: "المستأجرين",
            english: "Total Rentals",
            count: stats.rentals_count,
            icon: FaBuilding,
            color: "#0f766e",
            bg: "bg-teal-50",
            description: "المستأجرين المرتبطين بعقاراتك",
            link: "/ar/ownerrental",
        },
        {
            title: "عقود الإيجار",
            english: "Total Rents",
            count: stats.rents_count,
            icon: FaFileContract,
            color: "#7c3aed",
            bg: "bg-purple-50",
            description: "عقود الإيجار الخاصة بك",
            link: "/ar/ownercontracts",
        },
    ];

    // =====================================================
    // RENDER
    // =====================================================
    return (
        <div
            dir="rtl"
            className="min-h-screen bg-[#f8f7f5] py-4 sm:py-8 md:py-10 px-3 sm:px-5 md:px-8 font-sans"
        >
            <ToastContainer position="top-left" theme="light" />

            <div className="max-w-7xl mx-auto">

                {/* ================= HEADER ================= */}
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6 md:p-7 mb-6 sm:mb-8">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-5">

                        <div className="text-center sm:text-right w-full sm:w-auto">
                            <div className="flex items-center justify-center sm:justify-start gap-3 mb-2">
                                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#1e3a8a]/10 flex items-center justify-center shrink-0">
                                    <FaHome className="text-[#1e3a8a] text-xl sm:text-2xl" />
                                </div>

                                <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-800">
                                    لوحة المالك
                                </h1>
                            </div>

                            <p className="text-xs sm:text-sm md:text-base text-gray-500 mt-2">
                                إحصائيات الوحدات والمستأجرين وعقود الإيجار الخاصة بك
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={fetchStats}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-[#1e3a8a] text-white font-bold text-xs sm:text-sm hover:bg-[#172554] transition-all disabled:opacity-60 whitespace-nowrap w-full sm:w-auto"
                        >
                            <FaSyncAlt className={loading ? "animate-spin" : ""} />
                            تحديث الإحصائيات
                        </button>

                    </div>
                </div>

                {/* ================= NOT AN OWNER ================= */}
                {!loading && !error && !isOwner && (
                    <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-5 sm:p-8 md:p-10 mb-8 text-center">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                            <FaLock className="text-amber-600" size={26} />
                        </div>

                        <h2 className="text-base sm:text-lg md:text-xl font-extrabold text-gray-800 mb-2">
                            حسابك غير مرتبط بملف مالك
                        </h2>

                        <p className="text-xs sm:text-sm md:text-base text-gray-500 max-w-lg mx-auto leading-relaxed">
                            هذه اللوحة تعرض إحصائيات المالك فقط. تواصل مع الإدارة
                            لربط حسابك بملف مالك حتى تتمكن من رؤية الوحدات
                            والمستأجرين وعقود الإيجار الخاصة بك.
                        </p>
                    </div>
                )}

                {/* ================= STATISTICS ================= */}
                {isOwner && (
                    <div className="mb-8 sm:mb-10">

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 sm:mb-5">
                            <div>
                                <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-gray-800">
                                    ملخص محفظتك العقارية
                                </h2>

                                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                                    نظرة عامة على بياناتك المسجلة في النظام
                                </p>
                            </div>

                            <span className="text-[11px] sm:text-xs font-bold text-gray-400 flex items-center gap-1.5">
                                <FaUserShield className="text-[#a47d52]" size={12} />
                                إحصائيات المالك فقط
                            </span>
                        </div>

                        {loading ? (
                            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 sm:p-16 flex flex-col items-center justify-center gap-4">
                                <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin"></div>
                                <p className="text-[#1e3a8a] font-bold text-sm sm:text-base">
                                    جاري تحميل الإحصائيات...
                                </p>
                            </div>
                        ) : error ? (
                            <div className="bg-white rounded-xl border border-red-100 p-8 sm:p-10 text-center">
                                <p className="text-red-500 font-bold mb-4 text-sm sm:text-base">
                                    حدث خطأ أثناء تحميل الإحصائيات
                                </p>

                                <button
                                    onClick={fetchStats}
                                    className="px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg font-bold hover:bg-[#172554] text-sm"
                                >
                                    إعادة المحاولة
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">

                                {statistics.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <div
                                            key={item.title}
                                            className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col"
                                        >
                                            {/* Colored top border */}
                                            <div
                                                className="h-1.5 w-full transition-all duration-300 group-hover:h-2"
                                                style={{ backgroundColor: item.color }}
                                            />

                                            <div className="p-4 sm:p-5 md:p-6 flex flex-col flex-1">

                                                <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">

                                                    <div
                                                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${item.bg} flex items-center justify-center border-b-2 shrink-0`}
                                                        style={{ borderBottomColor: item.color }}
                                                    >
                                                        <Icon
                                                            size={24}
                                                            style={{ color: item.color }}
                                                        />
                                                    </div>

                                                    <span className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wide text-right">
                                                        {item.english}
                                                    </span>

                                                </div>

                                                <h3 className="text-sm sm:text-base font-extrabold text-gray-700 mb-2">
                                                    {item.title}
                                                </h3>

                                                <div className="flex items-end justify-between gap-2 flex-wrap mb-3">
                                                    <span className="text-3xl sm:text-4xl font-extrabold text-gray-800 tabular-nums">
                                                        {Number(item.count).toLocaleString("en-US")}
                                                    </span>

                                                    <span
                                                        className="text-[10px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full"
                                                        style={{
                                                            color: item.color,
                                                            backgroundColor: `${item.color}15`,
                                                        }}
                                                    >
                                                        سجل
                                                    </span>
                                                </div>

                                                <p className="text-[11px] sm:text-xs text-gray-400 mb-4">
                                                    {item.description}
                                                </p>

                                                {/* ✅ Details link button */}
                                                <div className="mt-auto pt-3 border-t border-gray-100">
                                                    <Link
                                                        to={item.link}
                                                        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-white font-extrabold text-xs sm:text-sm shadow-sm transition-all duration-300 hover:shadow-md hover:scale-[1.02] active:scale-95"
                                                        style={{ backgroundColor: item.color }}
                                                    >
                                                        التفاصيل
                                                        <FaArrowLeft size={12} />
                                                    </Link>
                                                </div>

                                            </div>
                                        </div>
                                    );
                                })}

                            </div>
                        )}
                    </div>
                )}

                {/* ================= FOOTER ================= */}
                <div className="text-center border-t border-gray-200 pt-6 mt-8 sm:mt-10">
                    <p className="text-[10px] sm:text-xs text-gray-400">
                        © {new Date().getFullYear()} Broker City Properties — جميع الحقوق محفوظة
                    </p>
                </div>

            </div>
        </div>
    );
};

export default OwnerDashboard;


// import React, { useState, useEffect, useCallback } from "react";
// import { toast, ToastContainer } from "react-toastify";
// import "react-toastify/dist/ReactToastify.css";

// import {
//     FaUsers,
//     FaBuilding,
//     FaFileContract,
//     FaSyncAlt,
//     FaUserShield,
//     FaLock,
//     FaHome,
// } from "react-icons/fa";

// import { MdApartment } from "react-icons/md";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const OwnerDashboard = () => {
//     const [stats, setStats] = useState({
//         owners_count: 0,
//         units_count: 0,
//         rentals_count: 0,
//         rents_count: 0,
//     });
//     const [isOwner, setIsOwner] = useState(true);

//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(false);

//     const API_BASE = `${BASE}/api`;

//     // =====================================================
//     // FETCH STATS (owner-scoped by the backend)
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

//             const response = await fetch(
//                 `${API_BASE}/owner-dashboard-stats/`,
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
//             setIsOwner(data.is_owner !== false); // default to true if omitted
//         } catch (err) {
//             console.error("Owner dashboard statistics error:", err);
//             setError(true);
//             toast.error("تعذر تحميل إحصائيات المالك");
//         } finally {
//             setLoading(false);
//         }
//     }, [API_BASE]);

//     // =====================================================
//     // INITIAL LOAD
//     // =====================================================
//     useEffect(() => {
//         fetchStats();
//     }, [fetchStats]);

//     // =====================================================
//     // STATISTICS CARDS (same style/colors as PM Dashboard)
//     // =====================================================
//     const statistics = [
//         // {
//         //     title: "المالك",
//         //     english: "Owner",
//         //     count: stats.owners_count,
//         //     icon: FaUsers,
//         //     color: "#1e3a8a",
//         //     bg: "bg-blue-50",
//         //     description: "حسابك كمالك مسجل",
//         // },
//         {
//             title: "الوحدات العقارية",
//             english: "Total Units",
//             count: stats.units_count,
//             icon: MdApartment,
//             color: "#a47d52",
//             bg: "bg-amber-50",
//             description: "الوحدات العقارية التابعة لك",
//         },
//         {
//             title: "المستأجرين",
//             english: "Total Rentals",
//             count: stats.rentals_count,
//             icon: FaBuilding,
//             color: "#0f766e",
//             bg: "bg-teal-50",
//             description: "المستأجرين المرتبطين بعقاراتك",
//         },
//         {
//             title: "عقود الإيجار",
//             english: "Total Rents",
//             count: stats.rents_count,
//             icon: FaFileContract,
//             color: "#7c3aed",
//             bg: "bg-purple-50",
//             description: "عقود الإيجار الخاصة بك",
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

//                 {/* ================= HEADER ================= */}
//                 <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-7 mb-8">
//                     <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-5">

//                         <div className="text-center sm:text-right w-full sm:w-auto">
//                             <div className="flex items-center justify-center sm:justify-start gap-3 mb-2">
//                                 <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#1e3a8a]/10 flex items-center justify-center shrink-0">
//                                     <FaHome className="text-[#1e3a8a] text-xl sm:text-2xl" />
//                                 </div>

//                                 <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-gray-800">
//                                     لوحة المالك
//                                 </h1>
//                             </div>

//                             <p className="text-xs sm:text-base text-gray-500 mt-2">
//                                 إحصائيات الوحدات والمستأجرين وعقود الإيجار الخاصة بك
//                             </p>
//                         </div>

//                         <button
//                             type="button"
//                             onClick={fetchStats}
//                             disabled={loading}
//                             className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-[#1e3a8a] text-white font-bold text-xs sm:text-sm hover:bg-[#172554] transition-all disabled:opacity-60 whitespace-nowrap w-full sm:w-auto"
//                         >
//                             <FaSyncAlt className={loading ? "animate-spin" : ""} />
//                             تحديث الإحصائيات
//                         </button>

//                     </div>
//                 </div>

//                 {/* ================= NOT AN OWNER ================= */}
//                 {!loading && !error && !isOwner && (
//                     <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-10 mb-8 text-center">
//                         <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
//                             <FaLock className="text-amber-600" size={26} />
//                         </div>

//                         <h2 className="text-lg sm:text-xl font-extrabold text-gray-800 mb-2">
//                             حسابك غير مرتبط بملف مالك
//                         </h2>

//                         <p className="text-sm text-gray-500 max-w-lg mx-auto leading-relaxed">
//                             هذه اللوحة تعرض إحصائيات المالك فقط. تواصل مع الإدارة
//                             لربط حسابك بملف مالك حتى تتمكن من رؤية الوحدات
//                             والمستأجرين وعقود الإيجار الخاصة بك.
//                         </p>
//                     </div>
//                 )}

//                 {/* ================= STATISTICS ================= */}
//                 {isOwner && (
//                     <div className="mb-10">

//                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
//                             <div>
//                                 <h2 className="text-lg sm:text-2xl font-extrabold text-gray-800">
//                                     ملخص محفظتك العقارية
//                                 </h2>

//                                 <p className="text-xs sm:text-sm text-gray-500 mt-1">
//                                     نظرة عامة على بياناتك المسجلة في النظام
//                                 </p>
//                             </div>

//                             <span className="text-[11px] sm:text-xs font-bold text-gray-400 flex items-center gap-1.5">
//                                 <FaUserShield className="text-[#a47d52]" size={12} />
//                                 إحصائيات المالك فقط
//                             </span>
//                         </div>

//                         {loading ? (
//                             <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 sm:p-16 flex flex-col items-center justify-center gap-4">
//                                 <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin"></div>
//                                 <p className="text-[#1e3a8a] font-bold text-sm sm:text-base">
//                                     جاري تحميل الإحصائيات...
//                                 </p>
//                             </div>
//                         ) : error ? (
//                             <div className="bg-white rounded-xl border border-red-100 p-8 sm:p-10 text-center">
//                                 <p className="text-red-500 font-bold mb-4 text-sm sm:text-base">
//                                     حدث خطأ أثناء تحميل الإحصائيات
//                                 </p>

//                                 <button
//                                     onClick={fetchStats}
//                                     className="px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg font-bold hover:bg-[#172554] text-sm"
//                                 >
//                                     إعادة المحاولة
//                                 </button>
//                             </div>
//                         ) : (
//                             <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">

//                                 {statistics.map((item) => {
//                                     const Icon = item.icon;

//                                     return (
//                                         <div
//                                             key={item.title}
//                                             className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1"
//                                         >
//                                             {/* Colored top border */}
//                                             <div
//                                                 className="h-1.5 w-full transition-all duration-300 group-hover:h-2"
//                                                 style={{ backgroundColor: item.color }}
//                                             />

//                                             <div className="p-4 sm:p-6">

//                                                 <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">

//                                                     <div
//                                                         className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${item.bg} flex items-center justify-center border-b-2 shrink-0`}
//                                                         style={{ borderBottomColor: item.color }}
//                                                     >
//                                                         <Icon
//                                                             size={24}
//                                                             style={{ color: item.color }}
//                                                         />
//                                                     </div>

//                                                     <span className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wide text-right">
//                                                         {item.english}
//                                                     </span>

//                                                 </div>

//                                                 <h3 className="text-sm sm:text-base font-extrabold text-gray-700 mb-2">
//                                                     {item.title}
//                                                 </h3>

//                                                 <div className="flex items-end justify-between gap-2 flex-wrap">
//                                                     <span className="text-3xl sm:text-4xl font-extrabold text-gray-800 tabular-nums">
//                                                         {Number(item.count).toLocaleString("en-US")}
//                                                     </span>

//                                                     <span
//                                                         className="text-[10px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full"
//                                                         style={{
//                                                             color: item.color,
//                                                             backgroundColor: `${item.color}15`,
//                                                         }}
//                                                     >
//                                                         سجل
//                                                     </span>
//                                                 </div>

//                                                 <p className="text-[11px] sm:text-xs text-gray-400 mt-3">
//                                                     {item.description}
//                                                 </p>

//                                             </div>
//                                         </div>
//                                     );
//                                 })}

//                             </div>
//                         )}
//                     </div>
//                 )}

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

// export default OwnerDashboard;