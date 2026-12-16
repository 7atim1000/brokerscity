import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
    FaArrowLeft,
    FaSyncAlt,
    FaArrowDown,
    FaArrowUp,
    FaWallet,
    FaUniversity,
    FaExchangeAlt,
    FaCreditCard,
    FaFileInvoiceDollar,
    FaCoins,
} from "react-icons/fa";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const TRDashboard = () => {
    const [stats, setStats] = useState({
        total_count: 0,
        deposit_count: 0,
        withdraw_count: 0,
        currency_totals: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const API_BASE = `${BASE}/api`;

    // =====================================================
    // FETCH TRANSACTION DASHBOARD STATISTICS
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
                `${API_BASE}/transaction-dashboard-stats/`,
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
                throw new Error("Failed to load transaction dashboard statistics");
            }

            const data = await response.json();

            setStats({
                total_count: Number(data.total_count) || 0,
                deposit_count: Number(data.deposit_count) || 0,
                withdraw_count: Number(data.withdraw_count) || 0,
                currency_totals: Array.isArray(data.currency_totals)
                    ? data.currency_totals
                    : [],
            });
        } catch (err) {
            console.error("Transaction dashboard statistics error:", err);
            setError(true);
            toast.error("تعذر تحميل إحصائيات المعاملات المالية");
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
    // FORMATTERS
    // =====================================================
    const formatNumber = (value) =>
        Number(value || 0).toLocaleString("en-US");

    const formatAmount = (value) =>
        Number(value || 0).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

    // =====================================================
    // TOP STATISTICS CARDS
    // =====================================================
    const statistics = [
        {
            title: "إجمالي المعاملات",
            english: "Total Transactions",
            count: stats.total_count,
            icon: FaExchangeAlt,
            color: "#0f766e",
            bg: "bg-teal-50",
            description: "عدد جميع المعاملات المالية المسجلة",
        },
        {
            title: "الإيداعات",
            english: "Deposits",
            count: stats.deposit_count,
            icon: FaArrowDown,
            color: "#15803d",
            bg: "bg-green-50",
            description: "عدد معاملات الإيداع (الدخل)",
        },
        {
            title: "السحوبات",
            english: "Withdrawals",
            count: stats.withdraw_count,
            icon: FaArrowUp,
            color: "#b91c1c",
            bg: "bg-red-50",
            description: "عدد معاملات السحب (المصروف)",
        },
    ];

    // =====================================================
    // MANAGEMENT LINKS
    // =====================================================
    const managementPages = [
        
        {
            name: "المعاملات المالية",
            nameEn: "Transactions",
            path: "/ar/transaction",
            icon: FaFileInvoiceDollar,
            description: "متابعة وإدارة جميع المعاملات المالية",
            color: "#b91c1c",
        },
        
        {
            name: "إدارة البنوك",
            nameEn: "Banks Management",
            path: "/ar/bank",
            icon: FaUniversity,
            description: "إضافة وتعديل وإدارة بيانات البنوك",
            color: "#1d4ed8",
        },
        {
            name: "إدارة الصناديق",
            nameEn: "Cash Boxes",
            path: "/ar/cash",
            icon: FaWallet,
            description: "إدارة صناديق النقد والأرصدة",
            color: "#a16207",
        },
        {
            name: "طرق الدفع",
            nameEn: "Payment Methods",
            path: "/ar/paymethod",
            icon: FaCreditCard,
            description: "إدارة طرق الدفع المتاحة",
            color: "#7c3aed",
        },
        {
            name: "الحسابات",
            nameEn: "Accounts",
            path: "/ar/accounts",
            icon: FaCoins,
            description: "عرض وإدارة الحسابات المالية",
            color: "#0f766e",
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

                {/* ================= FILTER / HEADER ================= */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

                        <div>
                            <h2 className="text-lg font-extrabold text-gray-800">
                                لوحة تحكم المعاملات المالية
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                نظرة عامة على المعاملات المالية والتفاصيل حسب العملة
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">

                            <button
                                type="button"
                                onClick={fetchStats}
                                disabled={loading}
                                className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0f766e] text-white font-bold text-sm hover:bg-[#115e59] transition-all disabled:opacity-60 whitespace-nowrap"
                            >
                                <FaSyncAlt className={loading ? "animate-spin" : ""} />
                                تحديث الإحصائيات
                            </button>

                            <Link
                                to="/ar-dashboard"
                                className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#0f766e] text-[#0f766e] bg-white hover:bg-[#0f766e] hover:text-white font-extrabold text-sm transition-all duration-300 hover:shadow-md whitespace-nowrap"
                            >
                                <FaArrowLeft />
                                العودة للوحة التحكم
                            </Link>

                        </div>
                    </div>
                </div>

                {/* ================= SINGLE ROW: 3 STATS + CURRENCY CARDS ================= */}
                <div className="mb-10">

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-800">
                                ملخص المعاملات المالية
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                إجمالي المعاملات، الإيداعات، السحوبات، والتفاصيل حسب العملة في صف واحد
                            </p>
                        </div>

                        <span className="text-xs font-bold text-gray-400">
                            الإحصائيات العامة
                        </span>
                    </div>

                    {loading ? (
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-4">
                            <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#0f766e] rounded-full animate-spin"></div>
                            <p className="text-[#0f766e] font-bold">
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
                                className="px-6 py-2.5 bg-[#0f766e] text-white rounded-lg font-bold hover:bg-[#115e59]"
                            >
                                إعادة المحاولة
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

                            {/* ---- The 3 fixed stat cards ---- */}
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
                                                        size={26}
                                                        style={{ color: item.color }}
                                                    />
                                                </div>

                                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide text-left">
                                                    {item.english}
                                                </span>

                                            </div>

                                            <h3 className="text-base font-extrabold text-gray-700 mb-2">
                                                {item.title}
                                            </h3>

                                            <div className="flex items-end justify-between gap-2">

                                                <span className="text-4xl font-extrabold text-gray-800 tabular-nums">
                                                    {formatNumber(item.count)}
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

                            {/* ---- Currency cards (same row) ---- */}
                            {stats.currency_totals.length === 0 ? (
                                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                                    <div className="h-1.5 w-full bg-teal-700" />
                                    <div className="p-5 sm:p-6 flex flex-col items-center justify-center text-center min-h-[200px]">
                                        <FaExchangeAlt className="text-4xl text-gray-300 mb-3" />
                                        <h3 className="text-base font-extrabold text-gray-700 mb-2">
                                            التفاصيل حسب العملة
                                        </h3>
                                        <p className="text-xs text-gray-400">
                                            لا توجد معاملات مسجلة بعد
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                stats.currency_totals.map((row) => {
                                    const net = Number(row.net_total) || 0;
                                    const isPositive = net >= 0;

                                    return (
                                        <div
                                            key={row.currency}
                                            className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1"
                                        >
                                            <div
                                                className="h-1.5 w-full transition-all duration-300 group-hover:h-2"
                                                style={{
                                                    backgroundColor: isPositive
                                                        ? "#15803d"
                                                        : "#b91c1c",
                                                }}
                                            />

                                            <div className="p-5 sm:p-6">

                                                <div className="flex items-center justify-between gap-3 mb-5">

                                                    <div className="w-14 h-14 rounded-xl bg-teal-50 flex items-center justify-center border-b-2 border-teal-700">
                                                        <FaExchangeAlt
                                                            size={26}
                                                            className="text-teal-700"
                                                        />
                                                    </div>

                                                    <div className="text-left">
                                                        <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                                                            Currency
                                                        </span>
                                                        <span className="block text-sm font-extrabold text-gray-700">
                                                            {row.currency || "—"}
                                                        </span>
                                                    </div>

                                                </div>

                                                <h3 className="text-base font-extrabold text-gray-700 mb-2">
                                                    التفاصيل حسب العملة
                                                </h3>

                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between bg-green-50 rounded-lg px-2.5 py-1.5">
                                                        <span className="text-[11px] font-bold text-green-700">
                                                            إيداعات ({formatNumber(row.deposit_count)})
                                                        </span>
                                                        <span className="text-xs font-extrabold text-green-700 tabular-nums">
                                                            {formatAmount(row.deposit_total)}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between bg-red-50 rounded-lg px-2.5 py-1.5">
                                                        <span className="text-[11px] font-bold text-red-700">
                                                            سحوبات ({formatNumber(row.withdraw_count)})
                                                        </span>
                                                        <span className="text-xs font-extrabold text-red-700 tabular-nums">
                                                            {formatAmount(row.withdraw_total)}
                                                        </span>
                                                    </div>

                                                    <div
                                                        className="flex items-center justify-between rounded-lg px-2.5 py-1.5"
                                                        style={{
                                                            backgroundColor: isPositive
                                                                ? "#15803d15"
                                                                : "#b91c1c15",
                                                        }}
                                                    >
                                                        <span
                                                            className="text-[11px] font-extrabold"
                                                            style={{
                                                                color: isPositive
                                                                    ? "#15803d"
                                                                    : "#b91c1c",
                                                            }}
                                                        >
                                                            صافي الرصيد
                                                        </span>
                                                        <span
                                                            className="text-xs font-extrabold tabular-nums"
                                                            style={{
                                                                color: isPositive
                                                                    ? "#15803d"
                                                                    : "#b91c1c",
                                                            }}
                                                        >
                                                            {formatAmount(net)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-3">
                                                    <span className="text-[11px] font-bold text-gray-500">
                                                        إجمالي الحجم
                                                    </span>
                                                    <span className="text-xs font-extrabold text-gray-800 tabular-nums">
                                                        {formatAmount(row.amount_total)}
                                                    </span>
                                                </div>

                                            </div>
                                        </div>
                                    );
                                })
                            )}

                        </div>
                    )}
                </div>

                {/* ================= MANAGEMENT LINKS ================= */}
                <div className="mb-8">

                    <div className="mb-6">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-800">
                            أقسام المعاملات المالية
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
                                    <div
                                        className="h-1.5 w-full group-hover:h-2 transition-all duration-300"
                                        style={{ backgroundColor: page.color }}
                                    />

                                    <div className="p-6 sm:p-7 flex flex-col items-center text-center">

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

                                        <h3 className="text-xl font-extrabold text-gray-800 mb-2">
                                            {page.name}
                                        </h3>

                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">
                                            {page.nameEn}
                                        </p>

                                        <p className="text-sm text-gray-500 leading-relaxed min-h-[42px] mb-6">
                                            {page.description}
                                        </p>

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



export default TRDashboard;