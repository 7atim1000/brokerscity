import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Toaster } from "react-hot-toast";
import {
    FaPlus,
    FaSyncAlt,
    FaTrash,
    FaFilePdf,
    FaCheckSquare,
    FaSquare,
    FaSearch,
    FaTimes,
    FaExclamationTriangle,
} from "react-icons/fa";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logo from "../../assets/images/logogo-removebg-old.png";
import AddListingRequest from "../../components/en/listing/AddListingRequest";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Helpers
============================================================ */
const formatAmount = (a) => {
    const n = Number(a || 0);
    return n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

/* ============================================================
   PDF Render Target (hidden — only checked rows included)
   ✅ rows are pre-sorted by Price ascending
   ✅ Handover / Status columns auto-hide when empty
   ✅ New header: Broker City Properties + Listing Department - Availabilities
============================================================ */
const PdfRenderTarget = ({ rows, generatedAt, refCallback }) => {
    // ✅ Detect whether EVERY row has an empty value for a given column.
    //    If so, that column is dropped from the PDF so the table uses the
    //    full page width more effectively.
    const hasHandover = rows.some(
        (r) => String(r.Handover ?? "").trim() !== ""
    );
    const hasStatus = rows.some(
        (r) => String(r.Property_status ?? "").trim() !== ""
    );

    // ✅ Column definitions — filter out the empty ones
    const columns = [
        { key: "__index", label: "#",           width: 60,  align: "center" },
        { key: "Reference", label: "Reference", width: 150, align: "center" },
        { key: "Title",     label: "Title",     width: 300, align: "left"   },
        { key: "Type",      label: "Type",      width: 130, align: "center" },
        { key: "Bedrooms",  label: "Bedrooms",  width: 100, align: "center" },
        { key: "Size_sqft", label: "Size (sqft)", width: 120, align: "center" },
        { key: "Price",     label: "Price",     width: 140, align: "center", isPrice: true },
        ...(hasHandover
            ? [{ key: "Handover", label: "Handover", width: 120, align: "center" }]
            : []),
        ...(hasStatus
            ? [{ key: "Property_status", label: "Status", width: 130, align: "center" }]
            : []),
    ];

    // ✅ Normalize widths so the table always fills 100% of the printable area
    const totalColsWidth = columns.reduce((sum, c) => sum + c.width, 0);
    const normalizeWidth = (w) => `${(w / totalColsWidth) * 100}%`;

    const renderCell = (r, idx, col) => {
        switch (col.key) {
            case "__index":
                return idx + 1;
            case "Price":
                return formatAmount(r.Price);
            case "Title":
                return r.Title || "—";
            case "Reference":
                return r.Reference || "—";
            case "Type":
                return r.Type || "—";
            case "Bedrooms":
                return r.Bedrooms || "—";
            case "Size_sqft":
                return r.Size_sqft || "—";
            case "Handover":
                return r.Handover || "—";
            case "Property_status":
                return r.Property_status || "—";
            default:
                return r[col.key] || "—";
        }
    };

    return (
        <div
            ref={refCallback}
            dir="ltr"
            lang="en"
            data-pdf-root="true"
            style={{
                width: "1123px", // A4 Landscape @ 96dpi
                padding: "15px 50px 40px 50px",
                background: "#ffffff",
                boxSizing: "border-box",
                fontFamily: "Arial, sans-serif",
                color: "#000000",
                position: "fixed",
                left: "-10000px",
                top: 0,
                zIndex: -1,
            }}
        >
            {/* Logo */}
            <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", marginBottom: "5px" }}>
                <img
                    src={logo}
                    alt="Logo"
                    crossOrigin="anonymous"
                    style={{ marginTop: "-45px", height: "160px", objectFit: "contain" }}
                />
            </div>

            {/* ✅ NEW Header — two lines */}
            <div style={{ textAlign: "center", marginBottom: "20px", marginTop: "-85px" }}>
                <h1
                    style={{
                        fontSize: "23px",
                        fontWeight: "bold",
                        margin: 0,
                        color: "#1e3a8a",
                    }}
                >
                    Broker City Properties
                </h1>
                <p
                    style={{
                        fontSize: "15px",
                        fontWeight: "600",
                        margin: "6px 0 0 0",
                        color: "#374151",
                    }}
                >
                    Listing Department - Availabilities
                </p>
            </div>

            {/* Meta */}
            <div style={{ marginBottom: "25px", fontSize: "14px", lineHeight: "1.8" }}>
                <div style={{ display: "flex" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Generated On</span>
                    <span>{generatedAt}</span>
                </div>
                <div style={{ display: "flex" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Total Rows</span>
                    <span>{rows.length}</span>
                </div>
                <div style={{ display: "flex" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Sorted By</span>
                    <span>Price (Min → Max)</span>
                </div>
            </div>

            {/* Table */}
            <table
                style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    tableLayout: "fixed",
                    fontFamily: "Arial, sans-serif",
                    direction: "ltr",
                }}
            >
                <colgroup>
                    {columns.map((c) => (
                        <col key={c.key} style={{ width: normalizeWidth(c.width) }} />
                    ))}
                </colgroup>
                <thead>
                    <tr style={{ backgroundColor: "#1e3a8a" }}>
                        {columns.map((c) => (
                            <th key={c.key} style={thPdf}>
                                <div className="text-white text-center pb-2">
                                    {c.label}
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, idx) => (
                        <tr
                            key={r.id ?? idx}
                            style={{
                                backgroundColor: idx % 2 === 0 ? "#FFFFFF" : "#F9FAFB",
                            }}
                        >
                            {columns.map((c) => (
                                <td
                                    key={c.key}
                                    style={{
                                        ...tdPdf,
                                        textAlign: c.align === "left" ? "left" : "center",
                                    }}
                                >
                                    {renderCell(r, idx, c)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Footer */}
            <div
                style={{
                    marginTop: "30px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "12px",
                    color: "#4b5563",
                    borderTop: "1px solid #e5e7eb",
                    paddingTop: "10px",
                }}
            >
                <div>Generated On: {generatedAt}</div>
                <div style={{ textAlign: "right", fontWeight: "bold" }}>
                    Total Rows: {rows.length}
                </div>
            </div>
        </div>
    );
};

const thPdf = {
    border: "1px solid #000",
    fontSize: 12,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    verticalAlign: "middle",
    whiteSpace: "nowrap",
    height: "30px",
    padding: "4px",
};
const tdPdf = {
    border: "1px solid #000",
    fontSize: 13,
    color: "#000",
    textAlign: "center",
    verticalAlign: "middle",
    wordBreak: "break-word",
    height: "30px",
    padding: "4px",
};

/* ============================================================
   MAIN COMPONENT
============================================================ */
const ListingRequest = () => {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);

    // Selection
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Delete confirmation
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // PDF
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [pdfRows, setPdfRows] = useState(null);
    const pdfRef = useRef(null);
    const isGeneratingRef = useRef(false);

    /* --------------------------------------------------------
       FETCH
    -------------------------------------------------------- */
    const fetchRows = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("يرجى تسجيل الدخول");
                return;
            }
            const res = await fetch(`${BASE}/api/listingrequests/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();

            const list = Array.isArray(data)
                ? data
                : Array.isArray(data?.results)
                ? data.results
                : [];

            setRows(list);
            setSelectedIds(new Set());
        } catch (err) {
            console.error(err);
            toast.error("❌ تعذر تحميل الطلبات");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRows();
    }, []);

    /* --------------------------------------------------------
       FILTERED ROWS (search)
    -------------------------------------------------------- */
    const filteredRows = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return rows;
        return rows.filter((r) => {
            return (
                String(r.Reference || "").toLowerCase().includes(q) ||
                String(r.Title || "").toLowerCase().includes(q) ||
                String(r.Type || "").toLowerCase().includes(q) ||
                String(r.Bedrooms || "").toLowerCase().includes(q) ||
                String(r.Handover || "").toLowerCase().includes(q) ||
                String(r.Property_status || "").toLowerCase().includes(q)
            );
        });
    }, [rows, searchTerm]);

    /* --------------------------------------------------------
       SELECTION
    -------------------------------------------------------- */
    const allFilteredSelected =
        filteredRows.length > 0 &&
        filteredRows.every((r) => selectedIds.has(r.id));

    const toggleRow = (id) => {
        setSelectedIds((prev) => {
            const copy = new Set(prev);
            if (copy.has(id)) copy.delete(id);
            else copy.add(id);
            return copy;
        });
    };

    const toggleSelectAll = () => {
        setSelectedIds((prev) => {
            const copy = new Set(prev);
            if (allFilteredSelected) {
                filteredRows.forEach((r) => copy.delete(r.id));
            } else {
                filteredRows.forEach((r) => copy.add(r.id));
            }
            return copy;
        });
    };

    const clearSelection = () => setSelectedIds(new Set());

    /* --------------------------------------------------------
       BULK DELETE
    -------------------------------------------------------- */
    const handleBulkDelete = async () => {
        if (selectedIds.size === 0) return;
        setDeleting(true);
        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("يرجى تسجيل الدخول");
                return;
            }

            const res = await fetch(`${BASE}/api/listingrequests/bulk-delete/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ ids: Array.from(selectedIds) }),
            });

            let data = {};
            try {
                data = await res.json();
            } catch {}

            if (!res.ok) {
                throw new Error(data?.error || "فشل الحذف");
            }

            toast.success(data?.message || `✅ تم حذف ${data?.deleted_count || selectedIds.size} طلب`);
            setShowDeleteConfirm(false);
            setSelectedIds(new Set());
            fetchRows();
        } catch (err) {
            console.error(err);
            toast.error(`❌ ${err.message || "حدث خطأ أثناء الحذف"}`);
        } finally {
            setDeleting(false);
        }
    };

    /* --------------------------------------------------------
       PDF EXPORT — only checked rows
       ✅ rows are sorted by Price ascending (min → max)
       ✅ paginated one A4-landscape page at a time
       ✅ Handover / Status columns hidden when empty for ALL rows
       ✅ New header text
    -------------------------------------------------------- */
    const handleDownloadPdf = async () => {
        if (selectedIds.size === 0) {
            return toast.error("❌ اختر صفاً واحداً على الأقل للتصدير");
        }
        if (isGeneratingRef.current) return;

        isGeneratingRef.current = true;
        setIsGeneratingPdf(true);

        try {
            // 1) Snapshot the selected rows
            const selectedRows = rows.filter((r) => selectedIds.has(r.id));

            // 2) ✅ Sort by Price ascending (min → max)
            const sortedRows = [...selectedRows].sort((a, b) => {
                const pa = Number(a.Price);
                const pb = Number(b.Price);
                const va = Number.isFinite(pa) ? pa : Number.POSITIVE_INFINITY;
                const vb = Number.isFinite(pb) ? pb : Number.POSITIVE_INFINITY;
                return va - vb;
            });

            setPdfRows(sortedRows);

            // Wait for React to render the hidden PDF target + fonts
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            if (document.fonts?.ready) await document.fonts.ready;

            const node = pdfRef.current;
            if (!node) throw new Error("PDF template not mounted");

            // 3) Measure the PDF target
            const pdfWidthPx = 1123;
            const pdfHeightPx = node.scrollHeight;
            const scale = 2.5;

            // Capture the full table once
            const fullCanvas = await html2canvas(node, {
                scale,
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false,
                windowWidth: pdfWidthPx,
                windowHeight: pdfHeightPx,
            });

            // 4) Create the PDF (A4 landscape)
            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4",
                compress: true,
            });

            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();

            const pxToMmX = pageW / fullCanvas.width;
            const pxToMmY = pxToMmX;

            const pageHeightPx = Math.floor(pageH / pxToMmY);
            const totalPages = Math.ceil(fullCanvas.height / pageHeightPx);

            // 5) Slice into per-page images
            for (let p = 0; p < totalPages; p++) {
                const srcY = p * pageHeightPx;
                const srcH = Math.min(pageHeightPx, fullCanvas.height - srcY);
                if (srcH <= 0) break;

                const sliceCanvas = document.createElement("canvas");
                sliceCanvas.width = fullCanvas.width;
                sliceCanvas.height = srcH;
                const ctx = sliceCanvas.getContext("2d");
                ctx.drawImage(
                    fullCanvas,
                    0,
                    srcY,
                    fullCanvas.width,
                    srcH,
                    0,
                    0,
                    fullCanvas.width,
                    srcH
                );

                const sliceImgData = sliceCanvas.toDataURL("image/jpeg", 0.95);

                if (p > 0) doc.addPage();
                doc.addImage(
                    sliceImgData,
                    "JPEG",
                    0,
                    0,
                    pageW,
                    srcH * pxToMmY,
                    undefined,
                    "FAST"
                );

                // Footer on every page
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.5);
                doc.setTextColor(30, 58, 138);
                doc.text(
                    `BROKER CITY PROPERTIES — Page ${p + 1} of ${totalPages}`,
                    pageW / 2,
                    pageH - 5,
                    { align: "center" }
                );
            }

            // 6) Save
            doc.save(`Listing_Requests_${new Date().toISOString().slice(0, 10)}.pdf`);
            toast.success(`✅ تم تحميل PDF (${sortedRows.length} صف)`);
        } catch (err) {
            console.error("PDF error:", err);
            toast.error("❌ تعذر إنشاء ملف PDF");
        } finally {
            setPdfRows(null);
            isGeneratingRef.current = false;
            setIsGeneratingPdf(false);
        }
    };

    /* ============================================================
       RENDER
    ============================================================ */
    return (
        <div
            dir="rtl"
            className="min-h-screen bg-[#f8f7f5] py-4 sm:py-6 md:py-8 px-2 sm:px-4 md:px-6 rtl relative"
        >
            <Toaster position="top-center" reverseOrder={false} />

            {/* ================= HEADER ================= */}
            <div className="max-w-7xl mx-auto mb-5 sm:mb-6 md:mb-8 bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="w-full md:w-auto">
                        <div className="flex items-center gap-3">
                            <span className="w-1.5 h-7 sm:h-8 rounded-full bg-[#a47d52] shrink-0" />
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1e3a8a] tracking-wide">
                                Listing Requests
                            </h1>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
                            إدارة طلبات العقارات — تحديد صفوف لتصدير PDF أو حذف جماعي
                        </p>
                    </div>

                    <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => setShowAddModal(true)}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 bg-[#1e3a8a] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg font-extrabold text-sm hover:bg-[#172554] transition-all shadow-sm disabled:opacity-50 w-full sm:w-auto"
                        >
                            <FaPlus size={14} />
                            إضافة طلبات (Bulk)
                        </button>
                        <button
                            type="button"
                            onClick={fetchRows}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg font-extrabold text-sm hover:bg-gray-200 transition-all disabled:opacity-50 w-full sm:w-auto"
                            title="تحديث"
                        >
                            <FaSyncAlt size={14} className={loading ? "animate-spin" : ""} />
                            تحديث
                        </button>
                    </div>
                </div>
            </div>

            {/* ================= SEARCH + SELECTION BAR ================= */}
            <div className="max-w-7xl mx-auto mb-4 sm:mb-5">
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 border-r-4 border-r-[#a47d52] p-3 sm:p-4">
                    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                        <div className="relative flex-1">
                            <FaSearch className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="بحث بـ Reference أو Title أو Type أو Handover..."
                                className="w-full pr-9 sm:pr-10 pl-3 sm:pl-4 py-2.5 sm:py-3 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm text-right"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a] text-xs sm:text-sm font-extrabold whitespace-nowrap">
                                <FaCheckSquare size={12} />
                                {selectedIds.size} محدد
                            </span>

                            {selectedIds.size > 0 && (
                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-gray-100 text-gray-600 text-xs sm:text-sm font-bold hover:bg-gray-200 transition-colors whitespace-nowrap"
                                >
                                    <FaTimes size={11} />
                                    مسح التحديد
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleDownloadPdf}
                                disabled={isGeneratingPdf || selectedIds.size === 0}
                                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs sm:text-sm font-extrabold hover:bg-[#172554] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
                                title={
                                    selectedIds.size === 0
                                        ? "اختر صفوفاً أولاً"
                                        : "تصدير الصفوف المحددة إلى PDF (مرتبة بالسعر)"
                                }
                            >
                                <FaFilePdf size={13} />
                                {isGeneratingPdf
                                    ? "جاري الإنشاء..."
                                    : `PDF (${selectedIds.size})`}
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowDeleteConfirm(true)}
                                disabled={selectedIds.size === 0 || deleting}
                                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-[#b91c1c] text-white text-xs sm:text-sm font-extrabold hover:bg-[#991b1b] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
                                title={
                                    selectedIds.size === 0
                                        ? "اختر صفوفاً أولاً"
                                        : "حذف الصفوف المحددة"
                                }
                            >
                                <FaTrash size={12} />
                                حذف ({selectedIds.size})
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* ================= TABLE ================= */}
            <div className="max-w-7xl mx-auto mb-6">
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 border-r-4 border-r-[#a47d52] overflow-hidden">
                    {loading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
                        </div>
                    ) : filteredRows.length === 0 ? (
                        <div className="text-center py-16 sm:py-20 px-4">
                            <FaFilePdf className="mx-auto text-gray-300 mb-3" size={50} />
                            <p className="text-gray-500 text-base sm:text-lg font-bold">
                                لا توجد طلبات
                            </p>
                            <p className="text-gray-400 text-xs sm:text-sm mt-2">
                                {searchTerm
                                    ? "لا توجد نتائج مطابقة للبحث"
                                    : "اضغط على «إضافة طلبات (Bulk)» لإنشاء طلبات جديدة"}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1050px]">
                                <thead className="bg-[#1e3a8a] text-white sticky top-0 z-10">
                                    <tr>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-center text-xs sm:text-sm font-bold w-10">
                                            <button
                                                type="button"
                                                onClick={toggleSelectAll}
                                                className="inline-flex items-center justify-center cursor-pointer"
                                                title={allFilteredSelected ? "مسح الكل" : "تحديد الكل"}
                                            >
                                                {allFilteredSelected ? (
                                                    <FaCheckSquare size={16} />
                                                ) : (
                                                    <FaSquare size={16} />
                                                )}
                                            </button>
                                        </th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">#</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Reference</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Title</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Type</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Bedrooms</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Size (sqft)</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Price</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Handover</th>
                                        <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredRows.map((r, idx) => {
                                        const isSel = selectedIds.has(r.id);
                                        return (
                                            <tr
                                                key={r.id}
                                                className={`transition-colors ${
                                                    isSel
                                                        ? "bg-[#1e3a8a]/10"
                                                        : idx % 2 === 0
                                                        ? "bg-white"
                                                        : "bg-gray-50"
                                                } hover:bg-[#1e3a8a]/5`}
                                                onClick={() => toggleRow(r.id)}
                                            >
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleRow(r.id);
                                                        }}
                                                        className="inline-flex items-center justify-center text-[#1e3a8a] cursor-pointer"
                                                        aria-label={
                                                            isSel
                                                                ? "إلغاء تحديد الصف"
                                                                : "تحديد الصف"
                                                        }
                                                    >
                                                        {isSel ? (
                                                            <FaCheckSquare size={16} />
                                                        ) : (
                                                            <FaSquare size={16} />
                                                        )}
                                                    </button>
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-mono font-bold text-[#1e3a8a]">
                                                    {r.Reference || "—"}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold text-gray-800 max-w-[240px] truncate" title={r.Title || ""}>
                                                    {r.Title || "—"}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
                                                    {r.Type || "—"}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
                                                    {r.Bedrooms || "—"}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
                                                    {r.Size_sqft || "—"}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-[#1e3a8a]" dir="ltr">
                                                    {formatAmount(r.Price)}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
                                                    {r.Handover || "—"}
                                                </td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">
                                                    {r.Property_status ? (
                                                        <span className="inline-flex px-2.5 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-bold whitespace-nowrap">
                                                            {r.Property_status}
                                                        </span>
                                                    ) : (
                                                        "—"
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {!loading && filteredRows.length > 0 && (
                        <div className="px-3 sm:px-5 py-3 sm:py-4 border-t border-gray-200 flex flex-wrap justify-between items-center gap-2 text-xs sm:text-sm text-gray-600">
                            <span>
                                عرض <b className="text-[#1e3a8a]">{filteredRows.length}</b> من إجمالي{" "}
                                <b className="text-[#1e3a8a]">{rows.length}</b> طلب
                            </span>
                            <span>
                                محدد <b className="text-[#1e3a8a]">{selectedIds.size}</b>
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* ================= ADD MODAL ================= */}
            {showAddModal && (
                <AddListingRequest
                    onClose={() => setShowAddModal(false)}
                    onSuccess={() => {
                        setShowAddModal(false);
                        fetchRows();
                    }}
                />
            )}

            {/* ================= DELETE CONFIRMATION ================= */}
            {showDeleteConfirm && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !deleting) {
                            setShowDeleteConfirm(false);
                        }
                    }}
                >
                    <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
                        <div className="flex items-center gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-100 bg-red-50">
                            <div className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-red-100 shrink-0">
                                <FaExclamationTriangle className="text-red-600" size={20} />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-base sm:text-lg font-bold text-gray-800">
                                    تأكيد الحذف الجماعي
                                </h3>
                                <p className="text-[11px] sm:text-xs text-gray-500">
                                    سيتم حذف الطلبات المحددة نهائياً
                                </p>
                            </div>
                        </div>
                        <div className="px-4 sm:px-5 py-4 sm:py-5">
                            <p className="text-sm text-gray-700 leading-7">
                                هل أنت متأكد من حذف{" "}
                                <span className="font-extrabold text-red-600">
                                    {selectedIds.size}
                                </span>{" "}
                                طلب؟ لا يمكن التراجع عن هذا الإجراء.
                            </p>
                        </div>
                        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 px-4 sm:px-5 py-3 sm:py-4 bg-gray-50 border-t border-gray-100">
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={() => setShowDeleteConfirm(false)}
                                className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-bold hover:bg-gray-100 transition-colors disabled:opacity-50"
                            >
                                إلغاء
                            </button>
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={handleBulkDelete}
                                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#b91c1c] text-white text-sm font-extrabold hover:bg-[#991b1b] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <FaTrash size={12} />
                                {deleting ? "جاري الحذف..." : "تأكيد الحذف"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ================= HIDDEN PDF TARGET ================= */}
            {pdfRows && (
                <PdfRenderTarget
                    rows={pdfRows}
                    generatedAt={new Date().toLocaleString("en-GB")}
                    refCallback={(el) => (pdfRef.current = el)}
                />
            )}
        </div>
    );
};

export default ListingRequest;


// import { useEffect, useMemo, useRef, useState } from "react";
// import toast from "react-hot-toast";
// import { Toaster } from "react-hot-toast";
// import {
//     FaPlus,
//     FaSyncAlt,
//     FaTrash,
//     FaFilePdf,
//     FaCheckSquare,
//     FaSquare,
//     FaSearch,
//     FaTimes,
//     FaExclamationTriangle,
// } from "react-icons/fa";

// import html2canvas from "html2canvas";
// import jsPDF from "jspdf";
// import logo from "../../assets/images/logogo-removebg-old.png";
// import AddListingRequest from "../../components/en/listing/AddListingRequest";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// /* ============================================================
//    Helpers
// ============================================================ */
// const formatAmount = (a) => {
//     const n = Number(a || 0);
//     return n.toLocaleString("en-US", {
//         minimumFractionDigits: 2,
//         maximumFractionDigits: 2,
//     });
// };

// /* ============================================================
//    PDF Render Target (hidden — only checked rows included)
//    ✅ rows are pre-sorted by Price ascending
//    ✅ designed to fit one page per group of rows
// ============================================================ */
// const PdfRenderTarget = ({ rows, generatedAt, refCallback }) => {
//     return (
//         <div
//             ref={refCallback}
//             dir="ltr"
//             lang="en"
//             data-pdf-root="true"
//             style={{
//                 width: "1123px", // A4 Landscape @ 96dpi
//                 padding: "15px 50px 40px 50px",
//                 background: "#ffffff",
//                 boxSizing: "border-box",
//                 fontFamily: "Arial, sans-serif",
//                 color: "#000000",
//                 position: "fixed",
//                 left: "-10000px",
//                 top: 0,
//                 zIndex: -1,
//             }}
//         >
//             {/* Logo */}
//             <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", marginBottom: "5px" }}>
//                 <img
//                     src={logo}
//                     alt="Logo"
//                     crossOrigin="anonymous"
//                     style={{ marginTop: "-45px", height: "160px", objectFit: "contain" }}
//                 />
//             </div>

//             {/* Title */}
//             <div style={{ textAlign: "center", marginBottom: "20px", marginTop: "-85px" }}>
//                 <h1 style={{ fontSize: "23px", fontWeight: "bold", margin: 0, color: "#1e3a8a" }}>
//                     Listing Requests Report
//                 </h1>
//             </div>

//             {/* Meta */}
//             <div style={{ marginBottom: "25px", fontSize: "14px", lineHeight: "1.8" }}>
//                 <div style={{ display: "flex" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Generated On</span>
//                     <span>{generatedAt}</span>
//                 </div>
//                 <div style={{ display: "flex" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Total Rows</span>
//                     <span>{rows.length}</span>
//                 </div>
//                 <div style={{ display: "flex" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Sorted By</span>
//                     <span>Price (Min → Max)</span>
//                 </div>
//             </div>

//             {/* Table */}
//             <table
//                 style={{
//                     width: "100%",
//                     borderCollapse: "collapse",
//                     tableLayout: "fixed",
//                     fontFamily: "Arial, sans-serif",
//                     direction: "ltr",
//                 }}
//             >
//                 <colgroup>
//                     <col style={{ width: "60px" }} />
//                     <col style={{ width: "140px" }} />
//                     <col style={{ width: "220px" }} />
//                     <col style={{ width: "110px" }} />
//                     <col style={{ width: "90px" }} />
//                     <col style={{ width: "100px" }} />
//                     <col style={{ width: "120px" }} />
//                     <col style={{ width: "100px" }} />
//                     <col style={{ width: "110px" }} />
//                 </colgroup>
//                 <thead>
//                     <tr style={{ backgroundColor: "#1e3a8a" }}>
//                         <th style={thPdf}><div className="text-white text-center pb-2">#</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Reference</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Title</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Type</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Bedrooms</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Size (sqft)</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Price</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Handover</div></th>
//                         <th style={thPdf}><div className="text-white text-center pb-2">Status</div></th>
//                     </tr>
//                 </thead>
//                 <tbody>
//                     {rows.map((r, idx) => (
//                         <tr
//                             key={r.id ?? idx}
//                             style={{ backgroundColor: idx % 2 === 0 ? "#FFFFFF" : "#F9FAFB" }}
//                         >
//                             <td style={tdPdf}>{idx + 1}</td>
//                             <td style={tdPdf}>{r.Reference || "—"}</td>
//                             <td style={{ ...tdPdf, textAlign: "left" }}>{r.Title || "—"}</td>
//                             <td style={tdPdf}>{r.Type || "—"}</td>
//                             <td style={tdPdf}>{r.Bedrooms || "—"}</td>
//                             <td style={tdPdf}>{r.Size_sqft || "—"}</td>
//                             <td style={tdPdf}>{formatAmount(r.Price)}</td>
//                             <td style={tdPdf}>{r.Handover || "—"}</td>
//                             <td style={tdPdf}>{r.Property_status || "—"}</td>
//                         </tr>
//                     ))}
//                 </tbody>
//             </table>

//             {/* Footer */}
//             <div
//                 style={{
//                     marginTop: "30px",
//                     display: "flex",
//                     justifyContent: "space-between",
//                     alignItems: "center",
//                     fontSize: "12px",
//                     color: "#4b5563",
//                     borderTop: "1px solid #e5e7eb",
//                     paddingTop: "10px",
//                 }}
//             >
//                 <div>Generated On: {generatedAt}</div>
//                 <div style={{ textAlign: "right", fontWeight: "bold" }}>
//                     Total Rows: {rows.length}
//                 </div>
//             </div>
//         </div>
//     );
// };

// const thPdf = {
//     border: "1px solid #000",
//     fontSize: 12,
//     fontWeight: "bold",
//     color: "#fff",
//     textAlign: "center",
//     verticalAlign: "middle",
//     whiteSpace: "nowrap",
//     height: "30px",
//     padding: "4px",
// };
// const tdPdf = {
//     border: "1px solid #000",
//     fontSize: 13,
//     color: "#000",
//     textAlign: "center",
//     verticalAlign: "middle",
//     wordBreak: "break-word",
//     height: "30px",
//     padding: "4px",
// };

// /* ============================================================
//    MAIN COMPONENT
// ============================================================ */
// const ListingRequest = () => {
//     const [rows, setRows] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [searchTerm, setSearchTerm] = useState("");

//     const [showAddModal, setShowAddModal] = useState(false);

//     // Selection
//     const [selectedIds, setSelectedIds] = useState(new Set());

//     // Delete confirmation
//     const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
//     const [deleting, setDeleting] = useState(false);

//     // PDF
//     const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
//     const [pdfRows, setPdfRows] = useState(null);
//     const pdfRef = useRef(null);
//     const isGeneratingRef = useRef(false);

//     /* --------------------------------------------------------
//        FETCH
//     -------------------------------------------------------- */
//     const fetchRows = async () => {
//         setLoading(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             if (!token) {
//                 toast.error("يرجى تسجيل الدخول");
//                 return;
//             }
//             const res = await fetch(`${BASE}/api/listingrequests/`, {
//                 headers: { Authorization: `Bearer ${token}` },
//             });
//             if (!res.ok) throw new Error("Failed to fetch");
//             const data = await res.json();

//             const list = Array.isArray(data)
//                 ? data
//                 : Array.isArray(data?.results)
//                 ? data.results
//                 : [];

//             setRows(list);
//             setSelectedIds(new Set());
//         } catch (err) {
//             console.error(err);
//             toast.error("❌ تعذر تحميل الطلبات");
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchRows();
//     }, []);

//     /* --------------------------------------------------------
//        FILTERED ROWS (search)
//     -------------------------------------------------------- */
//     const filteredRows = useMemo(() => {
//         const q = searchTerm.trim().toLowerCase();
//         if (!q) return rows;
//         return rows.filter((r) => {
//             return (
//                 String(r.Reference || "").toLowerCase().includes(q) ||
//                 String(r.Title || "").toLowerCase().includes(q) ||
//                 String(r.Type || "").toLowerCase().includes(q) ||
//                 String(r.Bedrooms || "").toLowerCase().includes(q) ||
//                 String(r.Handover || "").toLowerCase().includes(q) ||
//                 String(r.Property_status || "").toLowerCase().includes(q)
//             );
//         });
//     }, [rows, searchTerm]);

//     /* --------------------------------------------------------
//        SELECTION
//     -------------------------------------------------------- */
//     const allFilteredSelected =
//         filteredRows.length > 0 &&
//         filteredRows.every((r) => selectedIds.has(r.id));

//     const toggleRow = (id) => {
//         setSelectedIds((prev) => {
//             const copy = new Set(prev);
//             if (copy.has(id)) copy.delete(id);
//             else copy.add(id);
//             return copy;
//         });
//     };

//     const toggleSelectAll = () => {
//         setSelectedIds((prev) => {
//             const copy = new Set(prev);
//             if (allFilteredSelected) {
//                 filteredRows.forEach((r) => copy.delete(r.id));
//             } else {
//                 filteredRows.forEach((r) => copy.add(r.id));
//             }
//             return copy;
//         });
//     };

//     const clearSelection = () => setSelectedIds(new Set());

//     /* --------------------------------------------------------
//        BULK DELETE
//     -------------------------------------------------------- */
//     const handleBulkDelete = async () => {
//         if (selectedIds.size === 0) return;
//         setDeleting(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             if (!token) {
//                 toast.error("يرجى تسجيل الدخول");
//                 return;
//             }

//             const res = await fetch(`${BASE}/api/listingrequests/bulk-delete/`, {
//                 method: "POST",
//                 headers: {
//                     "Content-Type": "application/json",
//                     Authorization: `Bearer ${token}`,
//                 },
//                 body: JSON.stringify({ ids: Array.from(selectedIds) }),
//             });

//             let data = {};
//             try {
//                 data = await res.json();
//             } catch {}

//             if (!res.ok) {
//                 throw new Error(data?.error || "فشل الحذف");
//             }

//             toast.success(data?.message || `✅ تم حذف ${data?.deleted_count || selectedIds.size} طلب`);
//             setShowDeleteConfirm(false);
//             setSelectedIds(new Set());
//             fetchRows();
//         } catch (err) {
//             console.error(err);
//             toast.error(`❌ ${err.message || "حدث خطأ أثناء الحذف"}`);
//         } finally {
//             setDeleting(false);
//         }
//     };

//     /* --------------------------------------------------------
//        PDF EXPORT — only checked rows
//        ✅ rows are sorted by Price ascending (min → max)
//        ✅ paginated one A4-landscape page at a time
//     -------------------------------------------------------- */
//     const handleDownloadPdf = async () => {
//         if (selectedIds.size === 0) {
//             return toast.error("❌ اختر صفاً واحداً على الأقل للتصدير");
//         }
//         if (isGeneratingRef.current) return;

//         isGeneratingRef.current = true;
//         setIsGeneratingPdf(true);

//         try {
//             // 1) Snapshot the selected rows
//             const selectedRows = rows.filter((r) => selectedIds.has(r.id));

//             // 2) ✅ Sort by Price ascending (min → max)
//             //    Treat missing / non-numeric Price as +Infinity so they go last.
//             const sortedRows = [...selectedRows].sort((a, b) => {
//                 const pa = Number(a.Price);
//                 const pb = Number(b.Price);
//                 const va = Number.isFinite(pa) ? pa : Number.POSITIVE_INFINITY;
//                 const vb = Number.isFinite(pb) ? pb : Number.POSITIVE_INFINITY;
//                 return va - vb;
//             });

//             setPdfRows(sortedRows);

//             // Wait for React to render the hidden PDF target + fonts to load
//             await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
//             if (document.fonts?.ready) await document.fonts.ready;

//             const node = pdfRef.current;
//             if (!node) throw new Error("PDF template not mounted");

//             // 3) Measure the PDF target so we can slice it into pages cleanly
//             const pdfWidthPx = 1123; // design width from PdfRenderTarget
//             const pdfHeightPx = node.scrollHeight;

//             const scale = 2.5; // balance between quality and file size

//             // Capture the full table once
//             const fullCanvas = await html2canvas(node, {
//                 scale,
//                 useCORS: true,
//                 backgroundColor: "#ffffff",
//                 logging: false,
//                 windowWidth: pdfWidthPx,
//                 windowHeight: pdfHeightPx,
//             });

//             // 4) Create the PDF (A4 landscape)
//             const doc = new jsPDF({
//                 orientation: "landscape",
//                 unit: "mm",
//                 format: "a4",
//                 compress: true,
//             });

//             const pageW = doc.internal.pageSize.getWidth();
//             const pageH = doc.internal.pageSize.getHeight();

//             // CSS pixels → mm ratios: full image width maps to `pageW`
//             const pxToMmX = pageW / fullCanvas.width;
//             const pxToMmY = pxToMmX; // uniform scale

//             const pageHeightPx = Math.floor(pageH / pxToMmY);
//             const totalPages = Math.ceil(fullCanvas.height / pageHeightPx);

//             // 5) Slice the canvas into per-page images (separate page per slice)
//             let lastPageImg = null;
//             for (let p = 0; p < totalPages; p++) {
//                 const srcY = p * pageHeightPx;
//                 const srcH = Math.min(pageHeightPx, fullCanvas.height - srcY);
//                 if (srcH <= 0) break;

//                 const sliceCanvas = document.createElement("canvas");
//                 sliceCanvas.width = fullCanvas.width;
//                 sliceCanvas.height = srcH;
//                 const ctx = sliceCanvas.getContext("2d");
//                 ctx.drawImage(
//                     fullCanvas,
//                     0,
//                     srcY,
//                     fullCanvas.width,
//                     srcH,
//                     0,
//                     0,
//                     fullCanvas.width,
//                     srcH
//                 );

//                 const sliceImgData = sliceCanvas.toDataURL("image/jpeg", 0.95);

//                 if (p > 0) doc.addPage();
//                 doc.addImage(
//                     sliceImgData,
//                     "JPEG",
//                     0,
//                     0,
//                     pageW,
//                     srcH * pxToMmY,
//                     undefined,
//                     "FAST"
//                 );

//                 // Footer on every page
//                 doc.setFont("helvetica", "bold");
//                 doc.setFontSize(7.5);
//                 doc.setTextColor(30, 58, 138);
//                 doc.text(
//                     `BROKER CITY PROPERTIES — Page ${p + 1} of ${totalPages}`,
//                     pageW / 2,
//                     pageH - 5,
//                     { align: "center" }
//                 );

//                 lastPageImg = sliceImgData;
//             }

//             // 6) Save
//             doc.save(`Listing_Requests_${new Date().toISOString().slice(0, 10)}.pdf`);
//             toast.success(`✅ تم تحميل PDF (${sortedRows.length} صف)`);
//         } catch (err) {
//             console.error("PDF error:", err);
//             toast.error("❌ تعذر إنشاء ملف PDF");
//         } finally {
//             setPdfRows(null);
//             isGeneratingRef.current = false;
//             setIsGeneratingPdf(false);
//         }
//     };

//     /* ============================================================
//        RENDER
//     ============================================================ */
//     return (
//         <div
//             dir="rtl"
//             className="min-h-screen bg-[#f8f7f5] py-4 sm:py-6 md:py-8 px-2 sm:px-4 md:px-6 rtl relative"
//         >
//             <Toaster position="top-center" reverseOrder={false} />

//             {/* ================= HEADER ================= */}
//             <div className="max-w-7xl mx-auto mb-5 sm:mb-6 md:mb-8 bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
//                 <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
//                     <div className="w-full md:w-auto">
//                         <div className="flex items-center gap-3">
//                             <span className="w-1.5 h-7 sm:h-8 rounded-full bg-[#a47d52] shrink-0" />
//                             <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1e3a8a] tracking-wide">
//                                 Listing Requests
//                             </h1>
//                         </div>
//                         <p className="text-xs sm:text-sm text-gray-500 mt-1.5">
//                             إدارة طلبات العقارات — تحديد صفوف لتصدير PDF أو حذف جماعي
//                         </p>
//                     </div>

//                     <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 sm:gap-3">
//                         <button
//                             type="button"
//                             onClick={() => setShowAddModal(true)}
//                             disabled={loading}
//                             className="flex items-center justify-center gap-2 bg-[#1e3a8a] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg font-extrabold text-sm hover:bg-[#172554] transition-all shadow-sm disabled:opacity-50 w-full sm:w-auto"
//                         >
//                             <FaPlus size={14} />
//                             إضافة طلبات (Bulk)
//                         </button>
//                         <button
//                             type="button"
//                             onClick={fetchRows}
//                             disabled={loading}
//                             className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg font-extrabold text-sm hover:bg-gray-200 transition-all disabled:opacity-50 w-full sm:w-auto"
//                             title="تحديث"
//                         >
//                             <FaSyncAlt size={14} className={loading ? "animate-spin" : ""} />
//                             تحديث
//                         </button>
//                     </div>
//                 </div>
//             </div>

//             {/* ================= SEARCH + SELECTION BAR ================= */}
//             <div className="max-w-7xl mx-auto mb-4 sm:mb-5">
//                 <div className="bg-white rounded-xl shadow-sm border border-gray-100 border-r-4 border-r-[#a47d52] p-3 sm:p-4">
//                     <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
//                         <div className="relative flex-1">
//                             <FaSearch className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
//                             <input
//                                 type="text"
//                                 value={searchTerm}
//                                 onChange={(e) => setSearchTerm(e.target.value)}
//                                 placeholder="بحث بـ Reference أو Title أو Type أو Handover..."
//                                 className="w-full pr-9 sm:pr-10 pl-3 sm:pl-4 py-2.5 sm:py-3 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm text-right"
//                             />
//                         </div>

//                         <div className="flex flex-wrap items-center gap-2 sm:gap-3">
//                             <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a] text-xs sm:text-sm font-extrabold whitespace-nowrap">
//                                 <FaCheckSquare size={12} />
//                                 {selectedIds.size} محدد
//                             </span>

//                             {selectedIds.size > 0 && (
//                                 <button
//                                     type="button"
//                                     onClick={clearSelection}
//                                     className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-gray-100 text-gray-600 text-xs sm:text-sm font-bold hover:bg-gray-200 transition-colors whitespace-nowrap"
//                                 >
//                                     <FaTimes size={11} />
//                                     مسح التحديد
//                                 </button>
//                             )}

//                             <button
//                                 type="button"
//                                 onClick={handleDownloadPdf}
//                                 disabled={isGeneratingPdf || selectedIds.size === 0}
//                                 className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs sm:text-sm font-extrabold hover:bg-[#172554] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
//                                 title={
//                                     selectedIds.size === 0
//                                         ? "اختر صفوفاً أولاً"
//                                         : "تصدير الصفوف المحددة إلى PDF (مرتبة بالسعر)"
//                                 }
//                             >
//                                 <FaFilePdf size={13} />
//                                 {isGeneratingPdf
//                                     ? "جاري الإنشاء..."
//                                     : `PDF (${selectedIds.size})`}
//                             </button>

//                             <button
//                                 type="button"
//                                 onClick={() => setShowDeleteConfirm(true)}
//                                 disabled={selectedIds.size === 0 || deleting}
//                                 className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-[#b91c1c] text-white text-xs sm:text-sm font-extrabold hover:bg-[#991b1b] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
//                                 title={
//                                     selectedIds.size === 0
//                                         ? "اختر صفوفاً أولاً"
//                                         : "حذف الصفوف المحددة"
//                                 }
//                             >
//                                 <FaTrash size={12} />
//                                 حذف ({selectedIds.size})
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* ================= TABLE ================= */}
//             <div className="max-w-7xl mx-auto mb-6">
//                 <div className="bg-white rounded-xl shadow-lg border border-gray-100 border-r-4 border-r-[#a47d52] overflow-hidden">
//                     {loading ? (
//                         <div className="flex justify-center items-center py-20">
//                             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
//                         </div>
//                     ) : filteredRows.length === 0 ? (
//                         <div className="text-center py-16 sm:py-20 px-4">
//                             <FaFilePdf className="mx-auto text-gray-300 mb-3" size={50} />
//                             <p className="text-gray-500 text-base sm:text-lg font-bold">
//                                 لا توجد طلبات
//                             </p>
//                             <p className="text-gray-400 text-xs sm:text-sm mt-2">
//                                 {searchTerm
//                                     ? "لا توجد نتائج مطابقة للبحث"
//                                     : "اضغط على «إضافة طلبات (Bulk)» لإنشاء طلبات جديدة"}
//                             </p>
//                         </div>
//                     ) : (
//                         <div className="overflow-x-auto">
//                             <table className="w-full min-w-[1050px]">
//                                 <thead className="bg-[#1e3a8a] text-white sticky top-0 z-10">
//                                     <tr>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-center text-xs sm:text-sm font-bold w-10">
//                                             <button
//                                                 type="button"
//                                                 onClick={toggleSelectAll}
//                                                 className="inline-flex items-center justify-center cursor-pointer"
//                                                 title={allFilteredSelected ? "مسح الكل" : "تحديد الكل"}
//                                             >
//                                                 {allFilteredSelected ? (
//                                                     <FaCheckSquare size={16} />
//                                                 ) : (
//                                                     <FaSquare size={16} />
//                                                 )}
//                                             </button>
//                                         </th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">#</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Reference</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Title</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Type</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Bedrooms</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Size (sqft)</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Price</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Handover</th>
//                                         <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">Status</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-100">
//                                     {filteredRows.map((r, idx) => {
//                                         const isSel = selectedIds.has(r.id);
//                                         return (
//                                             <tr
//                                                 key={r.id}
//                                                 className={`transition-colors ${
//                                                     isSel
//                                                         ? "bg-[#1e3a8a]/10"
//                                                         : idx % 2 === 0
//                                                         ? "bg-white"
//                                                         : "bg-gray-50"
//                                                 } hover:bg-[#1e3a8a]/5`}
//                                                 onClick={() => toggleRow(r.id)}
//                                             >
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-center">
//                                                     <button
//                                                         type="button"
//                                                         onClick={(e) => {
//                                                             e.stopPropagation();
//                                                             toggleRow(r.id);
//                                                         }}
//                                                         className="inline-flex items-center justify-center text-[#1e3a8a] cursor-pointer"
//                                                         aria-label={
//                                                             isSel
//                                                                 ? "إلغاء تحديد الصف"
//                                                                 : "تحديد الصف"
//                                                         }
//                                                     >
//                                                         {isSel ? (
//                                                             <FaCheckSquare size={16} />
//                                                         ) : (
//                                                             <FaSquare size={16} />
//                                                         )}
//                                                     </button>
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
//                                                     {idx + 1}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-mono font-bold text-[#1e3a8a]">
//                                                     {r.Reference || "—"}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold text-gray-800 max-w-[240px] truncate" title={r.Title || ""}>
//                                                     {r.Title || "—"}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
//                                                     {r.Type || "—"}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
//                                                     {r.Bedrooms || "—"}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
//                                                     {r.Size_sqft || "—"}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-[#1e3a8a]" dir="ltr">
//                                                     {formatAmount(r.Price)}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">
//                                                     {r.Handover || "—"}
//                                                 </td>
//                                                 <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">
//                                                     {r.Property_status ? (
//                                                         <span className="inline-flex px-2.5 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-bold whitespace-nowrap">
//                                                             {r.Property_status}
//                                                         </span>
//                                                     ) : (
//                                                         "—"
//                                                     )}
//                                                 </td>
//                                             </tr>
//                                         );
//                                     })}
//                                 </tbody>
//                             </table>
//                         </div>
//                     )}

//                     {!loading && filteredRows.length > 0 && (
//                         <div className="px-3 sm:px-5 py-3 sm:py-4 border-t border-gray-200 flex flex-wrap justify-between items-center gap-2 text-xs sm:text-sm text-gray-600">
//                             <span>
//                                 عرض <b className="text-[#1e3a8a]">{filteredRows.length}</b> من إجمالي{" "}
//                                 <b className="text-[#1e3a8a]">{rows.length}</b> طلب
//                             </span>
//                             <span>
//                                 محدد <b className="text-[#1e3a8a]">{selectedIds.size}</b>
//                             </span>
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* ================= ADD MODAL ================= */}
//             {showAddModal && (
//                 <AddListingRequest
//                     onClose={() => setShowAddModal(false)}
//                     onSuccess={() => {
//                         setShowAddModal(false);
//                         fetchRows();
//                     }}
//                 />
//             )}

//             {/* ================= DELETE CONFIRMATION ================= */}
//             {showDeleteConfirm && (
//                 <div
//                     className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm"
//                     onClick={(e) => {
//                         if (e.target === e.currentTarget && !deleting) {
//                             setShowDeleteConfirm(false);
//                         }
//                     }}
//                 >
//                     <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
//                         <div className="flex items-center gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-100 bg-red-50">
//                             <div className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-red-100 shrink-0">
//                                 <FaExclamationTriangle className="text-red-600" size={20} />
//                             </div>
//                             <div className="min-w-0">
//                                 <h3 className="text-base sm:text-lg font-bold text-gray-800">
//                                     تأكيد الحذف الجماعي
//                                 </h3>
//                                 <p className="text-[11px] sm:text-xs text-gray-500">
//                                     سيتم حذف الطلبات المحددة نهائياً
//                                 </p>
//                             </div>
//                         </div>
//                         <div className="px-4 sm:px-5 py-4 sm:py-5">
//                             <p className="text-sm text-gray-700 leading-7">
//                                 هل أنت متأكد من حذف{" "}
//                                 <span className="font-extrabold text-red-600">
//                                     {selectedIds.size}
//                                 </span>{" "}
//                                 طلب؟ لا يمكن التراجع عن هذا الإجراء.
//                             </p>
//                         </div>
//                         <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 px-4 sm:px-5 py-3 sm:py-4 bg-gray-50 border-t border-gray-100">
//                             <button
//                                 type="button"
//                                 disabled={deleting}
//                                 onClick={() => setShowDeleteConfirm(false)}
//                                 className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-bold hover:bg-gray-100 transition-colors disabled:opacity-50"
//                             >
//                                 إلغاء
//                             </button>
//                             <button
//                                 type="button"
//                                 disabled={deleting}
//                                 onClick={handleBulkDelete}
//                                 className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#b91c1c] text-white text-sm font-extrabold hover:bg-[#991b1b] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
//                             >
//                                 <FaTrash size={12} />
//                                 {deleting ? "جاري الحذف..." : "تأكيد الحذف"}
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* ================= HIDDEN PDF TARGET ================= */}
//             {pdfRows && (
//                 <PdfRenderTarget
//                     rows={pdfRows}
//                     generatedAt={new Date().toLocaleString("en-GB")}
//                     refCallback={(el) => (pdfRef.current = el)}
//                 />
//             )}
//         </div>
//     );
// };

// export default ListingRequest;

