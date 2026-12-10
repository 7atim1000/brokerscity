import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

import {
    FaSyncAlt,
    FaChartBar,
    FaShoppingCart,
    FaKey,
    FaMapMarkedAlt,
    FaPlus,
    FaClock,
    FaFilePdf,
    FaTimes,
} from "react-icons/fa";

import AddSummaryListing from "../../components/en/listing/AddSummaryListing";
import { usePermissions } from "../context/PermissionsContext";

import logo from "../../assets/images/logogo-removebg-old.png";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Helpers
============================================================ */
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

const getPeriodBadge = (months) => {
    if (months === 4)
        return {
            label: "ربع سنوي (Quarterly)",
            bg: "bg-amber-50",
            border: "border-amber-200",
            text: "text-amber-700",
        };
    if (months === 12)
        return {
            label: "سنوي (Yearly)",
            bg: "bg-emerald-50",
            border: "border-emerald-200",
            text: "text-emerald-700",
        };
    return null;
};

/**
 * Only keep zones where sales_total > 1 OR rent_total > 1.
 * Zones with 0 or 1 are dropped from both the UI and the PDF.
 */
const filterActiveZones = (zones) =>
    (Array.isArray(zones) ? zones : []).filter(
        (z) => Number(z.sales_total || 0) > 1 || Number(z.rent_total || 0) > 1
    );

/* ============================================================
   PDF Template (bigger fonts + active zones only)
============================================================ */
const PDF_PAGE_W = 1123;
const PDF_PAD = 40;
const PDF_FONT =
    '"Segoe UI", Tahoma, "Noto Sans Arabic", "Arial Unicode MS", Arial, sans-serif';

const PdfDashboardTemplate = React.forwardRef(
    ({ overall, zones, filters, periodLabel }, ref) => {
        const activeZones = filterActiveZones(zones);

        const card = {
            padding: "28px",
            borderRadius: "14px",
            border: "1px solid #e5e7eb",
            backgroundColor: "#ffffff",
        };

        return (
            <div
                ref={ref}
                data-pdf-root
                dir="rtl"
                lang="ar"
                style={{
                    width: `${PDF_PAGE_W}px`,
                    boxSizing: "border-box",
                    padding: `${PDF_PAD}px`,
                    backgroundColor: "#f8f7f5",
                    fontFamily: PDF_FONT,
                    position: "fixed",
                    left: "-9999px",
                    top: 0,
                    zIndex: -1,
                }}
            >
                {/* HEADER */}
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        borderBottom: "3px solid #1e3a8a",
                        paddingBottom: "22px",
                        marginBottom: "28px",
                    }}
                >
                    <img
                        src={logo}
                        alt="الشعار"
                        crossOrigin="anonymous"
                        style={{ height: "80px", objectFit: "contain" }}
                    />
                    <div style={{ marginRight: "24px" }}>
                        <h1
                            style={{
                                fontSize: "34px",
                                fontWeight: "900",
                                color: "#1e3a8a",
                                margin: 0,
                                lineHeight: 1.2,
                            }}
                        >
                            ملخص عقارات بروكر سيتي العقارية
                        </h1>
                        <p
                            style={{
                                fontSize: "16px",
                                color: "#4b5563",
                                margin: "10px 0 0 0",
                                lineHeight: 1.5,
                            }}
                        >
                            تم الإنشاء: {new Date().toLocaleString("ar-AE")}
                            {filters?.date_from && ` — من ${filters.date_from}`}
                            {filters?.date_to && ` إلى ${filters.date_to}`}
                            {filters?.zone && ` — المنطقة: ${filters.zone}`}
                            {periodLabel && ` — ${periodLabel}`}
                        </p>
                    </div>
                </div>

                {/* STAT CARDS — Sales + Rents only */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, 1fr)",
                        gap: "20px",
                        marginBottom: "32px",
                    }}
                >
                    <div style={{ ...card, borderTop: "6px solid #1e3a8a" }}>
                        <div
                            style={{
                                fontSize: "15px",
                                fontWeight: "bold",
                                color: "#1e3a8a",
                                marginBottom: "10px",
                                letterSpacing: "1px",
                            }}
                        >
                            TOTAL SALES
                        </div>
                        <div
                            style={{
                                fontSize: "46px",
                                fontWeight: "900",
                                color: "#1e3a8a",
                                lineHeight: 1.1,
                            }}
                        >
                            {(overall?.sales_total ?? 0).toLocaleString("en-US")}
                        </div>
                        <div
                            style={{
                                fontSize: "16px",
                                color: "#6b7280",
                                marginTop: "8px",
                                fontWeight: "600",
                            }}
                        >
                            إجمالي عمليات البيع
                        </div>
                    </div>

                    <div style={{ ...card, borderTop: "6px solid #0f766e" }}>
                        <div
                            style={{
                                fontSize: "15px",
                                fontWeight: "bold",
                                color: "#0f766e",
                                marginBottom: "10px",
                                letterSpacing: "1px",
                            }}
                        >
                            TOTAL RENTS
                        </div>
                        <div
                            style={{
                                fontSize: "46px",
                                fontWeight: "900",
                                color: "#0f766e",
                                lineHeight: 1.1,
                            }}
                        >
                            {(overall?.rent_total ?? 0).toLocaleString("en-US")}
                        </div>
                        <div
                            style={{
                                fontSize: "16px",
                                color: "#6b7280",
                                marginTop: "8px",
                                fontWeight: "600",
                            }}
                        >
                            إجمالي عمليات الإيجار
                        </div>
                    </div>
                </div>

                {/* ZONES TABLE */}
                <div
                    style={{
                        backgroundColor: "#ffffff",
                        borderRadius: "14px",
                        border: "1px solid #e5e7eb",
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            padding: "18px 22px",
                            backgroundColor: "#1e3a8a",
                            color: "#ffffff",
                            fontSize: "18px",
                            fontWeight: "bold",
                        }}
                    >
                        توزيع الإحصائيات حسب المنطقة
                    </div>

                    <table
                        style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            tableLayout: "fixed",
                        }}
                    >
                        <thead>
                            <tr style={{ backgroundColor: "#f8f7f5" }}>
                                <th
                                    style={{
                                        padding: "16px",
                                        textAlign: "right",
                                        fontSize: "16px",
                                        fontWeight: "bold",
                                        color: "#374151",
                                        borderBottom: "2px solid #e5e7eb",
                                    }}
                                >
                                    المنطقة
                                </th>
                                <th
                                    style={{
                                        padding: "16px",
                                        textAlign: "center",
                                        fontSize: "16px",
                                        fontWeight: "bold",
                                        color: "#1e3a8a",
                                        borderBottom: "2px solid #e5e7eb",
                                    }}
                                >
                                    البيع
                                </th>
                                <th
                                    style={{
                                        padding: "16px",
                                        textAlign: "center",
                                        fontSize: "16px",
                                        fontWeight: "bold",
                                        color: "#0f766e",
                                        borderBottom: "2px solid #e5e7eb",
                                    }}
                                >
                                    الإيجار
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {activeZones.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={3}
                                        style={{
                                            padding: "36px",
                                            textAlign: "center",
                                            fontSize: "16px",
                                            color: "#9ca3af",
                                            fontWeight: "600",
                                        }}
                                    >
                                        لا توجد مناطق بإحصائيات أكبر من 1
                                    </td>
                                </tr>
                            ) : (
                                activeZones.map((z, i) => (
                                    <tr
                                        key={i}
                                        style={{
                                            backgroundColor:
                                                i % 2 === 0 ? "#ffffff" : "#fafafa",
                                            borderBottom: "1px solid #f3f4f6",
                                        }}
                                    >
                                        <td
                                            style={{
                                                padding: "16px",
                                                fontSize: "16px",
                                                fontWeight: "bold",
                                                color: "#111827",
                                                textAlign: "right",
                                            }}
                                        >
                                            {z.zone || "(بدون منطقة)"}
                                        </td>
                                        <td
                                            style={{
                                                padding: "16px",
                                                fontSize: "16px",
                                                fontWeight: "bold",
                                                color: "#1e3a8a",
                                                textAlign: "center",
                                            }}
                                        >
                                            {Number(z.sales_total || 0).toLocaleString("en-US")}
                                        </td>
                                        <td
                                            style={{
                                                padding: "16px",
                                                fontSize: "16px",
                                                fontWeight: "bold",
                                                color: "#0f766e",
                                                textAlign: "center",
                                            }}
                                        >
                                            {Number(z.rent_total || 0).toLocaleString("en-US")}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* FOOTER */}
                <div
                    style={{
                        marginTop: "28px",
                        textAlign: "center",
                        fontSize: "13px",
                        color: "#9ca3af",
                    }}
                >
                    © {new Date().getFullYear()} Broker City Properties — جميع الحقوق محفوظة
                </div>
            </div>
        );
    }
);

/* ============================================================
   Component
============================================================ */
const ListingSummary = () => {
    const { permissions } = usePermissions();

    const [summary, setSummary] = useState({
        overall: { sales_total: 0, rent_total: 0, listings: 0 },
        zones: [],
        filters: { date_from: null, date_to: null, zone: null },
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [zoneFilter, setZoneFilter] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedSummary, setSelectedSummary] = useState(null);

    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [pdfData, setPdfData] = useState(null);
    const pdfRef = useRef(null);

    const API_BASE = `${BASE}/api`;

    const canViewSummary = permissions?.view_all_agent_listing_summary === true;
    const canCreate = permissions?.create_new_listing_agent === true;

    /* --------------------------------------------------------
       Fetch zone summary
    -------------------------------------------------------- */
    const fetchSummary = useCallback(async () => {
        setLoading(true);
        setError(false);

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                window.location.href = "/login";
                return;
            }

            const params = new URLSearchParams();
            if (dateFrom) params.append("date_from", dateFrom);
            if (dateTo) params.append("date_to", dateTo);
            if (zoneFilter.trim()) params.append("zone", zoneFilter.trim());

            const response = await fetch(
                `${API_BASE}/crm-agent-listings/zone-summary/?${params.toString()}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.status === 401) {
                localStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (!response.ok) throw new Error("Failed to load statistics");

            const data = await response.json();

            setSummary({
                overall: {
                    sales_total: Number(data?.overall?.sales_total) || 0,
                    rent_total: Number(data?.overall?.rent_total) || 0,
                    listings: Number(data?.overall?.listings) || 0,
                },
                zones: Array.isArray(data?.zones) ? data.zones : [],
                filters: data?.filters || { date_from: null, date_to: null, zone: null },
            });
        } catch (err) {
            console.error("Zone summary error:", err);
            setError(true);
            toast.error("تعذر تحميل الإحصائيات");
        } finally {
            setLoading(false);
        }
    }, [API_BASE, dateFrom, dateTo, zoneFilter]);

    useEffect(() => {
        const t = setTimeout(fetchSummary, 350);
        return () => clearTimeout(t);
    }, [fetchSummary]);

    /* --------------------------------------------------------
       Period badge
    -------------------------------------------------------- */
    const months = useMemo(
        () => monthsBetween(dateFrom, dateTo),
        [dateFrom, dateTo]
    );
    const periodBadge = useMemo(() => getPeriodBadge(months), [months]);

    /* --------------------------------------------------------
       Active zones (sales > 1 OR rent > 1) — used in UI and PDF
    -------------------------------------------------------- */
    const activeZones = useMemo(
        () => filterActiveZones(summary.zones),
        [summary.zones]
    );

    /* --------------------------------------------------------
       PDF Export
    -------------------------------------------------------- */
    const handleExportPDF = async () => {
        if (activeZones.length === 0 && summary.overall.listings === 0) {
            return toast.error("لا توجد بيانات للتصدير");
        }

        setIsGeneratingPdf(true);
        const toastId = toast.loading("جاري إنشاء ملف PDF...");

        try {
            setPdfData({
                overall: summary.overall,
                zones: activeZones, // only pass active zones
                filters: {
                    date_from: dateFrom || null,
                    date_to: dateTo || null,
                    zone: zoneFilter.trim() || null,
                },
                periodLabel: periodBadge?.label || null,
            });

            await new Promise((r) =>
                requestAnimationFrame(() => requestAnimationFrame(r))
            );

            const node = pdfRef.current;
            if (!node) throw new Error("PDF template not mounted");
            if (document.fonts?.ready) await document.fonts.ready;

            const canvas = await html2canvas(node, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#f8f7f5",
                windowWidth: PDF_PAGE_W,
            });

            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4",
            });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();

            let w = pageW;
            let h = (canvas.height * w) / canvas.width;

            if (h <= pageH) {
                pdf.addImage(
                    canvas.toDataURL("image/jpeg", 0.92),
                    "JPEG",
                    0,
                    0,
                    w,
                    h
                );
            } else {
                const imgData = canvas.toDataURL("image/jpeg", 0.92);
                let y = 0;
                let remaining = h;
                while (remaining > 0) {
                    const sliceH = Math.min(pageH, remaining);
                    pdf.addImage(imgData, "JPEG", 0, -y, w, h);
                    remaining -= sliceH;
                    y += sliceH;
                    if (remaining > 0) pdf.addPage();
                }
            }

            pdf.setFontSize(11);
            pdf.setTextColor(120);
            pdf.text(
                `تم الإنشاء: ${new Date().toLocaleString("ar-AE")}`,
                pageW / 2,
                pageH - 6,
                { align: "center" }
            );

            pdf.save(
                `Agent_Listing_Summary_${new Date().toISOString().slice(0, 10)}.pdf`
            );
            toast.update(toastId, {
                render: "✅ تم تنزيل ملف PDF",
                type: "success",
                isLoading: false,
                autoClose: 3000,
            });
        } catch (err) {
            console.error("PDF error:", err);
            toast.update(toastId, {
                render: "❌ فشل إنشاء ملف PDF",
                type: "error",
                isLoading: false,
                autoClose: 4000,
            });
        } finally {
            setPdfData(null);
            setIsGeneratingPdf(false);
        }
    };

    /* --------------------------------------------------------
       Modal handlers
    -------------------------------------------------------- */
    const handleOpenCreate = () => {
        if (!canCreate) return toast.error("لا تملك صلاحية الإضافة");
        setSelectedSummary(null);
        setShowAddModal(true);
    };
    const handleCloseModal = () => {
        setShowAddModal(false);
        setSelectedSummary(null);
    };
    const clearFilters = () => {
        setDateFrom("");
        setDateTo("");
        setZoneFilter("");
    };
    const hasFilters = !!(dateFrom || dateTo || zoneFilter);

    /* --------------------------------------------------------
       Stats cards — only Sales & Rents
    -------------------------------------------------------- */
    const statistics = [
        {
            title: "إجمالي عمليات البيع",
            english: "TOTAL SALES",
            count: summary.overall.sales_total,
            icon: FaShoppingCart,
            color: "#1e3a8a",
            bg: "bg-blue-50",
            description: "مجموع أرقام البيع المسجلة",
        },
        {
            title: "إجمالي عمليات الإيجار",
            english: "TOTAL RENTS",
            count: summary.overall.rent_total,
            icon: FaKey,
            color: "#0f766e",
            bg: "bg-teal-50",
            description: "مجموع أرقام الإيجار المسجلة",
        },
    ];

    /* --------------------------------------------------------
       Permission gate
    -------------------------------------------------------- */
    if (!canViewSummary) {
        return (
            <div
                dir="rtl"
                className="min-h-screen bg-[#f8f7f5] flex items-center justify-center p-6"
            >
                <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-10 max-w-md text-center">
                    <FaMapMarkedAlt
                        className="mx-auto text-amber-500 mb-4"
                        size={40}
                    />
                    <h2 className="text-lg font-extrabold text-gray-800 mb-2">
                        لا تملك صلاحية عرض الملخص
                    </h2>
                    <p className="text-sm text-gray-500">
                        تواصل مع الإدارة لمنحك صلاحية "عرض ملخص عقارات الوكلاء".
                    </p>
                </div>
            </div>
        );
    }

    /* --------------------------------------------------------
       Render
    -------------------------------------------------------- */
    return (
        <div
            dir="rtl"
            className="min-h-screen bg-[#f8f7f5] py-6 px-3 sm:py-10 sm:px-5 md:px-8 font-sans"
        >
            <ToastContainer position="top-left" theme="light" />

            <div className="max-w-7xl mx-auto">
                {/* HEADER */}
                <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6 md:p-7 mb-6 sm:mb-8">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="text-center sm:text-right w-full sm:w-auto">
                            <div className="flex items-center justify-center sm:justify-start gap-3 mb-2">
                                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#1e3a8a]/10 flex items-center justify-center shrink-0">
                                    <FaChartBar className="text-[#1e3a8a] text-xl sm:text-2xl" />
                                </div>
                                <h1 className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-800">
                                    ملخص عقارات بروكر سيتي العقارية
                                </h1>
                            </div>
                            <p className="text-xs sm:text-sm md:text-base text-gray-500 mt-2">
                                إحصائيات البيع والإيجار موزّعة حسب المنطقة والفترة
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={handleExportPDF}
                                disabled={
                                    isGeneratingPdf ||
                                    (activeZones.length === 0 &&
                                        summary.overall.listings === 0)
                                }
                                className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 bg-white border border-gray-300 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <FaFilePdf className="text-red-600" />
                                {isGeneratingPdf ? "جاري الإنشاء..." : "تصدير PDF"}
                            </button>

                            <button
                                type="button"
                                onClick={handleOpenCreate}
                                className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg font-extrabold text-xs sm:text-sm transition-all duration-300 whitespace-nowrap ${
                                    canCreate
                                        ? "bg-[#1e3a8a] text-white hover:bg-[#172554] hover:shadow-md"
                                        : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                }`}
                            >
                                <FaPlus /> إضافة ملخص
                            </button>
                        </div>
                    </div>
                </div>

                {/* FILTER */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5 mb-6 sm:mb-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">
                                من تاريخ
                            </label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-700 font-medium text-sm outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">
                                إلى تاريخ
                            </label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-700 font-medium text-sm outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">
                                المنطقة
                            </label>
                            <input
                                type="text"
                                value={zoneFilter}
                                onChange={(e) => setZoneFilter(e.target.value)}
                                placeholder="مثال: Abu Dhabi"
                                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-700 font-medium text-sm outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a]"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={fetchSummary}
                                disabled={loading}
                                className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#1e3a8a] text-white font-bold text-sm hover:bg-[#172554] transition-all disabled:opacity-60"
                            >
                                <FaSyncAlt
                                    className={loading ? "animate-spin" : ""}
                                />
                                تحديث
                            </button>

                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="flex items-center justify-center gap-1 px-3 py-2.5 rounded-lg bg-gray-100 text-gray-600 font-bold text-sm hover:bg-gray-200 transition-all"
                                >
                                    <FaTimes size={11} /> مسح
                                </button>
                            )}
                        </div>
                    </div>

                    {periodBadge && (
                        <div className="mt-4">
                            <span
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-bold text-xs ${periodBadge.bg} ${periodBadge.text} ${periodBadge.border}`}
                            >
                                <FaClock size={11} />
                                {periodBadge.label}
                                <span className="text-[10px] font-medium opacity-75">
                                    ({months} شهر)
                                </span>
                            </span>
                        </div>
                    )}
                </div>

                {/* STATISTICS — mobile 1 col, tablet 2 cols */}
                <div className="mb-8 sm:mb-10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 sm:mb-5">
                        <div>
                            <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-gray-800">
                                ملخص الإحصائيات
                            </h2>
                            <p className="text-xs sm:text-sm text-gray-500 mt-1">
                                نظرة عامة على أرقام البيع والإيجار ضمن الفترة المحددة
                            </p>
                        </div>
                        <span className="text-[11px] sm:text-xs font-bold text-gray-400">
                            {hasFilters
                                ? "إحصائيات الفترة المحددة"
                                : "الإحصائيات العامة"}
                        </span>
                    </div>

                    {loading ? (
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 sm:p-16 flex flex-col items-center justify-center gap-4">
                            <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin" />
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
                                onClick={fetchSummary}
                                className="px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg font-bold hover:bg-[#172554] text-sm"
                            >
                                إعادة المحاولة
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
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
                                                    style={{
                                                        borderBottomColor: item.color,
                                                    }}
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
                                                    {Number(item.count).toLocaleString(
                                                        "en-US"
                                                    )}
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

                {/* ZONES BREAKDOWN — mobile 1 col, active zones only */}
                <div className="mb-8">
                    <div className="mb-4 sm:mb-6">
                        <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-gray-800">
                            توزيع الإحصائيات حسب المنطقة
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                            المناطق التي تحتوي على أكثر من عملية بيع أو إيجار واحدة
                        </p>
                    </div>

                    {activeZones.length === 0 ? (
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-10 sm:p-12 text-center">
                            <FaMapMarkedAlt
                                className="mx-auto text-gray-300 mb-3"
                                size={44}
                            />
                            <p className="text-gray-500 font-bold text-sm sm:text-base">
                                لا توجد مناطق بإحصائيات أكبر من 1
                            </p>
                            <p className="text-gray-400 text-xs sm:text-sm mt-1">
                                جرّب تغيير الفترة أو مسح المرشّحات
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5">
                            {activeZones.map((z, idx) => (
                                <div
                                    key={`${z.zone}-${idx}`}
                                    className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1"
                                >
                                    <div className="h-1.5 w-full bg-gradient-to-l from-[#1e3a8a] via-[#2563eb] to-[#7c3aed] group-hover:h-2 transition-all duration-300" />
                                    <div className="p-4 sm:p-5">
                                        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#1e3a8a]/10 flex items-center justify-center shrink-0">
                                                <FaMapMarkedAlt
                                                    className="text-[#1e3a8a]"
                                                    size={16}
                                                />
                                            </div>
                                            <h3 className="text-sm sm:text-base font-extrabold text-gray-800 truncate">
                                                {z.zone || "(بدون منطقة)"}
                                            </h3>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="rounded-xl bg-blue-50 border border-blue-100 p-2.5 sm:p-3">
                                                <div className="flex items-center gap-1.5 text-blue-700 mb-1">
                                                    <FaShoppingCart size={10} />
                                                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide">
                                                        بيع
                                                    </span>
                                                </div>
                                                <p className="text-lg sm:text-xl font-extrabold text-blue-800 tabular-nums">
                                                    {Number(
                                                        z.sales_total || 0
                                                    ).toLocaleString("en-US")}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5 sm:p-3">
                                                <div className="flex items-center gap-1.5 text-emerald-700 mb-1">
                                                    <FaKey size={10} />
                                                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide">
                                                        إيجار
                                                    </span>
                                                </div>
                                                <p className="text-lg sm:text-xl font-extrabold text-emerald-800 tabular-nums">
                                                    {Number(
                                                        z.rent_total || 0
                                                    ).toLocaleString("en-US")}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* FOOTER */}
                <div className="text-center border-t border-gray-200 pt-6 mt-8 sm:mt-10">
                    <p className="text-[11px] sm:text-xs text-gray-400">
                        © {new Date().getFullYear()} Broker City Properties — جميع
                        الحقوق محفوظة
                    </p>
                </div>
            </div>

            {/* ADD MODAL */}
            {showAddModal && (
                <AddSummaryListing
                    summary={selectedSummary}
                    onClose={handleCloseModal}
                    onSuccess={() => {
                        handleCloseModal();
                        fetchSummary();
                    }}
                />
            )}

            {/* PDF TEMPLATE */}
            {pdfData && (
                <PdfDashboardTemplate
                    ref={pdfRef}
                    overall={pdfData.overall}
                    zones={pdfData.zones}
                    filters={pdfData.filters}
                    periodLabel={pdfData.periodLabel}
                />
            )}
        </div>
    );
};

export default ListingSummary;