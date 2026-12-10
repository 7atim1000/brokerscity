import React, { useState, useEffect, useRef } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { MdDeleteForever, MdModeEdit, MdVisibility, MdClose } from 'react-icons/md';
import {
    FiUser, FiList, FiGrid, FiAlertTriangle, FiCalendar,
    FiSearch, FiX, FiChevronLeft, FiChevronRight,
    FiPhone, FiRefreshCw,
} from 'react-icons/fi';
import {
    FaPlus, FaTrash, FaFilePdf, FaClipboardList, FaUserTie,
} from 'react-icons/fa';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

import AddInterviews from '../../components/ar/interview/AddInterviews';

import logo from '../../assets/images/logogo-removebg-old.png';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// ---------- Helpers ----------
const INPUT_CLASS = "w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]";
const SELECT_CLASS = "px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4285F4]";

const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];
const DEFAULT_PAGE_SIZE = 50;

const getPageNumbers = (current, total) => {
    const pages = [];
    const delta = 2;
    for (let i = 1; i <= total; i++) {
        if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
            pages.push(i);
        } else if (pages[pages.length - 1] !== '...') {
            pages.push('...');
        }
    }
    return pages;
};

// ---------- Pagination bar ----------
const Pagination = ({ page, pageSize, totalCount, loading, onPageChange, onPageSizeChange }) => {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, totalCount);

    const btn = "min-w-[36px] px-3 py-1.5 text-sm font-bold border rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

    return (
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 border-t border-gray-100 bg-gray-50">
            <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="font-bold">{from}–{to} of {totalCount}</span>
                <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none"
                    disabled={loading}
                >
                    {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n} / page</option>)}
                </select>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)} title="Previous page">
                    <FiChevronLeft />
                </button>

                {getPageNumbers(page, totalPages).map((p, idx) =>
                    p === '...' ? (
                        <span key={`dots-${idx}`} className="px-2 text-gray-400">…</span>
                    ) : (
                        <button
                            key={p}
                            disabled={loading}
                            onClick={() => onPageChange(p)}
                            className={`${btn} ${p === page ? "bg-[#4285F4] border-[#4285F4] text-white" : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"}`}
                        >
                            {p}
                        </button>
                    )
                )}

                <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)} title="Next page">
                    <FiChevronRight />
                </button>
            </div>
        </div>
    );
};

// ---------- PDF helpers ----------
const PDF_PAGE_W = 1123;
const PDF_PAGE_H = Math.round((PDF_PAGE_W * 210) / 297);
const PDF_PAD = 30;
const PDF_FONT = '"Segoe UI", Tahoma, "Noto Sans Arabic", "Arial Unicode MS", Arial, sans-serif';

// Row background rule (per your request):
//   exclude === false  ->  #fee2e2  (red-100)
//   exclude === true   ->  #ffffff  (no highlight)
const getRowBg = (v) => (v.exclude === true ? "#fee2e2" : "#ffffff");

// ============================================================
// PDF template
// ============================================================
const PdfExportTemplate = React.forwardRef(({ interviews }, ref) => {
    const th = {
        padding: "10px 8px",
        border: "1px solid #d1d5db",
        fontSize: "13px",
        fontWeight: "bold",
        textAlign: "right",
        backgroundColor: "#f8f7f5",
        color: "#374151",
    };
    const td = {
        padding: "8px",
        border: "1px solid #e5e7eb",
        fontSize: "13px",
        lineHeight: 1.4,
        verticalAlign: "top",
        wordBreak: "break-word",
        textAlign: "right",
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
                backgroundColor: "#ffffff",
                fontFamily: PDF_FONT,
                position: "fixed",
                left: "-9999px",
                top: 0,
                zIndex: -1,
            }}
        >
            <div
                data-pdf-header
                style={{
                    display: "flex",
                    alignItems: "center",
                    borderBottom: "2px solid #a47d52",
                    paddingBottom: "16px",
                    marginBottom: "20px",
                }}
            >
                <img
                    src={logo}
                    alt="الشعار"
                    crossOrigin="anonymous"
                    style={{ height: "60px", objectFit: "contain" }}
                />
                <div style={{ marginRight: "20px" }}>
                    <h1 style={{ fontSize: "28px", fontWeight: "bold", color: "#1e3a8a", margin: 0 }}>
                        تقرير المقابلات
                    </h1>
                    <p style={{ fontSize: "14px", color: "#6b7280", margin: "5px 0 0 0" }}>
                        تم الإنشاء: {new Date().toLocaleString('ar-AE')} — <span data-pdf-count>{interviews.length} سجلات</span>
                    </p>
                </div>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                <colgroup>
                    <col style={{ width: "14%" }} />
                    <col style={{ width: "20%" }} />
                    <col style={{ width: "20%" }} />
                    <col style={{ width: "14%" }} />
                    <col style={{ width: "16%" }} />
                    <col style={{ width: "16%" }} />
                </colgroup>
                <thead>
                    <tr>
                        <th style={th}>التاريخ</th>
                        <th style={th}>المرشح</th>
                        <th style={th}>الاتصال</th>
                        <th style={th}>مستبعد</th>
                        <th style={th}>متابعة</th>
                        <th style={th}>تاريخ المتابعة</th>
                    </tr>
                </thead>
                <tbody>
                    {interviews.map((v) => (
                        <tr key={v.id} style={{ backgroundColor: getRowBg(v) }}>
                            <td style={{ ...td, fontWeight: "bold" }}>{v.interview_date || '—'}</td>
                            <td style={td}>{v.candidate || '—'}</td>
                            <td style={td}>{v.candidate_contact || '—'}</td>
                            <td style={{ ...td, textAlign: "center", fontSize: "16px", fontWeight: "bold", color: v.exclude ? "#16a34a" : "#dc2626" }}>
                                {v.exclude ? "✓" : "✗"}
                            </td>
                            <td style={{ ...td, textAlign: "center", fontSize: "16px", fontWeight: "bold", color: v.followup ? "#16a34a" : "#dc2626" }}>
                                {v.followup ? "✓" : "✗"}
                            </td>
                            <td style={td}>{v.followup_date || '—'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
});

// ======================================================================
const Interviews = () => {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState("table");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [totalCount, setTotalCount] = useState(0);

    const [selectedIds, setSelectedIds] = useState([]);

    const [showAddEditModal, setShowAddEditModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedInterview, setSelectedInterview] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
    const [bulkActionLoading, setBulkActionLoading] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [searchDate, setSearchDate] = useState("");
    const [searchExclude, setSearchExclude] = useState("");
    const [searchFollowup, setSearchFollowup] = useState("");
    const [searchFilter, setSearchFilter] = useState("");

    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [exportInterviews, setExportInterviews] = useState(null);
    const pdfRef = useRef(null);

    const requestId = useRef(0);
    const controllerRef = useRef(null);

    const tableScrollRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollButtons = () => {
        const el = tableScrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };
    const scrollTableBy = (dir) => tableScrollRef.current?.scrollBy({ left: dir * 500, behavior: 'smooth' });

    useEffect(() => {
        updateScrollButtons();
        window.addEventListener('resize', updateScrollButtons);
        return () => window.removeEventListener('resize', updateScrollButtons);
    }, [interviews, viewMode, loading, initialLoading]);

    const activeFilterCount = [searchTerm, searchDate, searchExclude, searchFollowup, searchFilter].filter(Boolean).length;

    const withReset = (setter) => (value) => { setter(value); setPage(1); };

    const allPageSelected = interviews.length > 0 && interviews.every((v) => selectedIds.includes(v.id));

    const buildParams = (p = page, size = pageSize) => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.append('search', searchTerm.trim());
        if (searchDate) params.append('interview_date', searchDate);
        if (searchExclude) params.append('exclude', searchExclude);
        if (searchFollowup) params.append('followup', searchFollowup);
        if (searchFilter) params.append('filter', searchFilter);
        params.append('page', p);
        params.append('page_size', size);
        return params;
    };
    const buildQueryString = () => `?${buildParams().toString()}`;

    const fetchInterviews = async (queryString = "") => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;
        const myRequest = ++requestId.current;
        setLoading(true); setError(null);

        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('Please login to view Interviews');
                setLoading(false);
                window.location.href = '/login';
                return;
            }
            if (!BASE) {
                console.error('VITE_DJANGO_BASE_URL is not defined');
                toast.error('Backend URL is not configured');
                setError('Missing VITE_DJANGO_BASE_URL');
                return;
            }

            const response = await fetch(`${BASE}/api/interviews/${queryString}`, {
                method: "GET",
                signal: controller.signal,
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            });

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error('Session expired. Please login again.');
                    localStorage.removeItem('access_token');
                    window.location.href = '/login';
                } else if (response.status === 404) {
                    setPage((p) => Math.max(1, p - 1));
                    return;
                } else {
                    toast.error('Failed to load Interviews');
                }
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            if (myRequest !== requestId.current) return;

            if (Array.isArray(data)) {
                setInterviews(data);
                setTotalCount(data.length);
            } else {
                setInterviews(Array.isArray(data.results) ? data.results : []);
                setTotalCount(data.count ?? 0);
            }
        } catch (err) {
            if (err.name === 'AbortError') return;
            if (myRequest !== requestId.current) return;
            setError('Failed to load Interviews');
            console.error('fetch interviews:', err);
        } finally {
            if (myRequest === requestId.current) {
                setLoading(false);
                setInitialLoading(false);
            }
        }
    };

    const refreshInterviews = () => fetchInterviews(buildQueryString());

    useEffect(() => {
        const t = setTimeout(() => { fetchInterviews(buildQueryString()); }, 400);
        return () => clearTimeout(t);
    }, [page, pageSize, searchTerm, searchDate, searchExclude, searchFollowup, searchFilter]);

    useEffect(() => { setSelectedIds([]); }, [searchTerm, searchDate, searchExclude, searchFollowup, searchFilter]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    const handlePageChange = (p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    const handlePageSizeChange = (s) => { setPageSize(s); setPage(1); };

    const refreshAfterRemoval = (removed) => {
        if (removed >= interviews.length && page > 1) setPage((p) => p - 1);
        else refreshInterviews();
    };

    const handleSmartSelectAll = () => {
        if (allPageSelected && interviews.length > 0) {
            const ids = interviews.map(v => v.id);
            setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
            return;
        }
        setSelectedIds(interviews.map(v => v.id));
    };
    const toggleSelectRow = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    const confirmDelete = (interview) => setDeleteConfirm(interview);

    const handleDeleteInterview = async () => {
        if (!deleteConfirm) return;
        const id = deleteConfirm.id;
        setDeletingId(id);
        try {
            const token = localStorage.getItem('access_token');
            const res = await fetch(`${BASE}/api/interviews/${id}/delete/`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` },
            });
            if (!res.ok) { toast.error('Failed to delete interview'); return; }
            toast.success(`✅ Interview deleted successfully!`);
            setSelectedIds(prev => prev.filter(x => x !== id));
            setDeleteConfirm(null);
            refreshAfterRemoval(1);
        } catch (err) {
            toast.error('Server connection error');
        } finally {
            setDeletingId(null);
        }
    };

    const handleBulkDelete = async () => {
        setBulkActionLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            let okCount = 0;
            for (const id of selectedIds) {
                const res = await fetch(`${BASE}/api/interviews/${id}/delete/`, {
                    method: "DELETE",
                    headers: { "Authorization": `Bearer ${token}` },
                });
                if (res.ok) okCount++;
            }
            toast.success(`✅ Deleted ${okCount} of ${selectedIds.length} interviews.`);
            setBulkDeleteConfirm(false);
            setSelectedIds([]);
            refreshAfterRemoval(okCount);
        } catch (err) {
            toast.error('❌ Error deleting interviews.');
        } finally {
            setBulkActionLoading(false);
        }
    };

    const handleOpenCreate = () => { setSelectedInterview(null); setShowAddEditModal(true); };
    const handleOpenEdit = (v) => { setSelectedInterview(v); setShowAddEditModal(true); };
    const handleOpenDetails = (v) => { setSelectedInterview(v); setShowDetailsModal(true); };
    const handleCloseModals = () => {
        setShowAddEditModal(false);
        setShowDetailsModal(false);
        setSelectedInterview(null);
        setDeleteConfirm(null);
    };

    const clearFilters = () => {
        setSearchTerm(""); setSearchDate(""); setSearchExclude("");
        setSearchFollowup(""); setSearchFilter(""); setPage(1);
    };

    // Build export list from selected IDs WITHOUT per-ID detail endpoint.
    const fetchSelectedForExport = async () => {
        if (selectedIds.length === 0) return [];

        const pageMap = new Map(interviews.map((v) => [v.id, v]));
        const fromPage = selectedIds.map((id) => pageMap.get(id)).filter(Boolean);

        if (fromPage.length === selectedIds.length) return fromPage;

        const token = localStorage.getItem('access_token');
        const EXPORT_PAGE_SIZE = 500;
        const wanted = new Set(selectedIds);
        const found = [];
        let pageNo = 1;

        while (true) {
            const params = buildParams(pageNo, EXPORT_PAGE_SIZE);
            const res = await fetch(`${BASE}/api/interviews/?${params.toString()}`, {
                headers: { "Authorization": `Bearer ${token}` },
            });
            if (!res.ok) throw new Error(`Failed to fetch interviews for export (HTTP ${res.status})`);
            const data = await res.json();

            if (Array.isArray(data)) {
                data.forEach((v) => { if (wanted.has(v.id)) found.push(v); });
                break;
            }

            (data.results || []).forEach((v) => { if (wanted.has(v.id)) found.push(v); });
            if (!data.next || found.length === selectedIds.length) break;
            pageNo++;
        }

        return found;
    };

    // ---- Shared PDF pagination helper ----
    const buildPagesForPdf = (node) => {
        const rootTop = node.getBoundingClientRect().top;
        const theadH = node.querySelector('thead').getBoundingClientRect().height;
        const rows = Array.from(node.querySelectorAll('tbody tr')).map(r => {
            const b = r.getBoundingClientRect();
            return { top: b.top - rootTop, bottom: b.bottom - rootTop };
        });

        const pages = [];
        let i = 0;
        while (i < rows.length) {
            const isFirst = pages.length === 0;
            const startRow = i;
            const used = (r) => isFirst
                ? rows[r].bottom + PDF_PAD
                : PDF_PAD + theadH + (rows[r].bottom - rows[startRow].top) + PDF_PAD;
            let end = startRow;
            while (end < rows.length && (end === startRow || used(end) <= PDF_PAGE_H)) end++;
            pages.push({ from: startRow, to: end });
            i = end;
        }
        return pages;
    };

    // ---- PDF export ----
    const handleExportPDF = async () => {
        if (selectedIds.length === 0) {
            return toast.error("Please select at least one row to export.");
        }
        setIsGeneratingPdf(true);
        const toastId = toast.loading("Fetching selected records...");

        try {
            const all = await fetchSelectedForExport();
            if (all.length === 0) throw new Error("No records");

            setExportInterviews(all);
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            toast.update(toastId, { render: "Generating PDF..." });

            const node = pdfRef.current;
            if (!node) throw new Error("PDF template not mounted");
            if (document.fonts?.ready) await document.fonts.ready;

            const pages = buildPagesForPdf(node);

            const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();

            for (let p = 0; p < pages.length; p++) {
                const { from, to } = pages[p];
                toast.update(toastId, { render: `Generating PDF... (page ${p + 1} of ${pages.length})` });

                const canvas = await html2canvas(node, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                    windowWidth: PDF_PAGE_W,
                    onclone: (doc) => {
                        const root = doc.querySelector('[data-pdf-root]');
                        Array.from(root.querySelectorAll('tbody tr')).forEach((r, idx) => {
                            if (idx < from || idx >= to) r.remove();
                        });
                        if (p > 0) root.querySelector('[data-pdf-header]')?.remove();
                    },
                });

                if (p > 0) pdf.addPage();
                let w = pageW;
                let h = (canvas.height * w) / canvas.width;
                if (h > pageH) { w = (w * pageH) / h; h = pageH; }
                pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w, h);

                pdf.setFontSize(9);
                pdf.setTextColor(120);
                pdf.text(`صفحة ${p + 1} من ${pages.length}`, pageW / 2, pageH - 4, { align: "center" });
            }

            pdf.save(`Interviews_${new Date().toISOString().slice(0, 10)}.pdf`);
            toast.update(toastId, { render: `✅ PDF downloaded! (${all.length} records, ${pages.length} pages)`, type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            console.error("PDF error:", err);
            toast.update(toastId, { render: "❌ Failed to generate PDF", type: "error", isLoading: false, autoClose: 4000 });
        } finally {
            setExportInterviews(null);
            setIsGeneratingPdf(false);
        }
    };

    if (initialLoading) {
        return (
            <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-5">
                <div className="w-12 h-12 border-4 border-[#f8f7f5] border-t-[#4285F4] rounded-full animate-spin"></div>
                <p className="text-[#4285F4] text-lg font-extrabold">Loading Interviews...</p>
            </div>
        );
    }
    if (error) {
        return (
            <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-4 p-5 text-center">
                <span className="text-5xl">⚠️</span>
                <p className="text-red-500 text-lg font-extrabold">{error}</p>
                <button className="bg-[#4285F4] text-white px-8 py-3 rounded-lg font-extrabold transition-colors hover:bg-blue-600" onClick={refreshInterviews}>
                    Retry
                </button>
            </div>
        );
    }

    const paginationBar = (
        <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            loading={loading}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
        />
    );

    return (
        <div dir="ltr" className="min-h-screen bg-white py-10 px-5 md:py-12 md:px-8 lg:py-8 lg:px-6 font-sans relative pb-24">
            <ToastContainer position="top-right" theme="light" />

            <div className="flex flex-col xl:flex-row justify-between items-center max-w-full mx-auto mb-6 md:mb-8 gap-4">
                <div className="text-center xl:text-left">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 tracking-wide flex items-center justify-center xl:justify-start gap-3">
                        <FaClipboardList className="text-[#4285F4]" /> Interviews Sheet
                    </h2>
                    <div className="flex items-center justify-center xl:justify-start gap-2 mt-2">
                        <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2 py-1 rounded-md border border-blue-100">
                            <FiUser size={10} className="inline mr-1" /> Interviews Management
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-center xl:justify-end gap-3 w-full xl:w-auto">
                    <div className="flex bg-[#f8f7f5] p-1.5 rounded-lg border border-gray-200 shadow-sm">
                        <button onClick={() => setViewMode("cards")} className={`p-2 rounded-md transition-all ${viewMode === "cards" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}><FiGrid size={18} /></button>
                        <button onClick={() => setViewMode("table")} className={`p-2 rounded-md transition-all ${viewMode === "table" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}><FiList size={18} /></button>
                    </div>

                    <button
                        onClick={handleExportPDF}
                        disabled={isGeneratingPdf || selectedIds.length === 0}
                        title={selectedIds.length === 0 ? "Select rows first to export" : "Export selected rows to PDF"}
                        className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-bold text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <FaFilePdf className="text-red-600" /> {isGeneratingPdf ? "Generating..." : `Export PDF${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`}
                    </button>

                    <button className="flex items-center justify-center gap-2 px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 whitespace-nowrap bg-[#a47d52] text-white hover:bg-blue-600 hover:shadow-lg hover:-translate-y-0.5" onClick={handleOpenCreate}>
                        <FaPlus /> Add Interview
                    </button>
                </div>
            </div>

            <div className="max-w-full mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input type="text" placeholder="Search candidate, contact..." value={searchTerm} onChange={(e) => withReset(setSearchTerm)(e.target.value)} className={INPUT_CLASS} />
                    </div>
                    <div className="relative">
                        <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input type="date" value={searchDate} onChange={(e) => withReset(setSearchDate)(e.target.value)} title="Interview date" className="pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4]" />
                    </div>
                    <select value={searchExclude} onChange={(e) => withReset(setSearchExclude)(e.target.value)} className={SELECT_CLASS}>
                        <option value="">Exclude (All)</option>
                        <option value="true">Excluded</option>
                        <option value="false">Active</option>
                    </select>
                    <select value={searchFollowup} onChange={(e) => withReset(setSearchFollowup)(e.target.value)} className={SELECT_CLASS}>
                        <option value="">Followup (All)</option>
                        <option value="true">Need Followup</option>
                        <option value="false">No Followup</option>
                    </select>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <select value={searchFilter} onChange={(e) => withReset(setSearchFilter)(e.target.value)} className={SELECT_CLASS}>
                        <option value="">Quick filter (All)</option>
                        <option value="followup_due">Followup Due Today</option>
                        <option value="followup_overdue">Followup Overdue</option>
                        <option value="excluded">Excluded</option>
                        <option value="active">Active</option>
                    </select>

                    <button onClick={clearFilters} disabled={activeFilterCount === 0} className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                        <FiX /> Clear{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                    </button>

                    <span className="ml-auto flex items-center gap-2 text-xs font-bold text-gray-500">
                        {loading && <span className="w-4 h-4 border-2 border-[#4285F4] border-t-transparent rounded-full animate-spin"></span>}
                        {totalCount} {totalCount === 1 ? "record" : "records"}
                    </span>
                </div>
            </div>

            <hr className="border-t-2 border-gray-100 max-w-full mx-auto mb-8" />

            {interviews.length === 0 ? (
                <div className="flex flex-col justify-center items-center gap-4 p-10 text-center bg-[#f8f7f5] rounded-2xl border border-gray-100 max-w-3xl mx-auto shadow-sm">
                    <span className="text-6xl">🎤</span>
                    <h3 className="text-2xl font-extrabold text-gray-800">No Interviews Found</h3>
                    <p className="text-gray-500">Try adjusting your search filters or add a new interview.</p>
                </div>
            ) : viewMode === "cards" ? (
                <div className={`max-w-full mx-auto animate-fadeIn transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <div className="mb-4 flex flex-wrap items-center gap-4 bg-gray-50 w-fit px-4 py-2 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                            <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                            <span className="text-sm font-bold text-gray-700 cursor-pointer" onClick={handleSmartSelectAll}>Select Page</span>
                        </div>
                        <span className="text-sm font-bold text-[#4285F4]">({selectedIds.length} Selected)</span>
                        {selectedIds.length > 0 && (
                            <button onClick={() => setSelectedIds([])} className="text-xs font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors">Clear selection</button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {interviews.map((v) => (
                            <div key={v.id} className={`bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border relative group ${selectedIds.includes(v.id) ? 'border-[#4285F4] ring-1 ring-[#4285F4]' : 'border-gray-100'}`}>
                                <div className="absolute top-4 left-4 z-20">
                                    <input type="checkbox" checked={selectedIds.includes(v.id)} onChange={() => toggleSelectRow(v.id)} className="w-5 h-5 text-[#4285F4] rounded border-gray-300 focus:ring-[#4285F4] cursor-pointer shadow-sm bg-white" />
                                </div>
                                <div className="absolute top-4 right-4 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleOpenEdit(v)} className="p-2 rounded-full shadow bg-white/90 text-gray-600 hover:bg-[#4285F4] hover:text-white transition-colors"><MdModeEdit size={18} /></button>
                                    <button onClick={() => confirmDelete(v)} className="p-2 rounded-full shadow bg-white/90 text-red-500 hover:bg-red-500 hover:text-white transition-colors"><MdDeleteForever size={18} /></button>
                                </div>
                                <div className="p-6 pt-10 flex flex-col h-full">
                                    <h3 className="text-xl font-bold text-gray-800 mb-1 truncate hover:text-[#4285F4] cursor-pointer transition-colors" title={v.candidate || 'Unnamed'} onClick={() => handleOpenDetails(v)}>{v.candidate || 'Unnamed Candidate'}</h3>
                                    <p className="text-sm font-medium text-gray-500 mb-4 truncate">{v.candidate_contact || 'No contact'}</p>

                                    <div className="mb-4 flex flex-wrap gap-2">
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-md">
                                            <FiCalendar className="text-gray-400" /> {v.interview_date || 'No date'}
                                        </span>
                                        {v.exclude && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 px-2 py-1 rounded-md">
                                                Excluded
                                            </span>
                                        )}
                                        {v.followup && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-md">
                                                Followup
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-3 mt-auto pt-4 border-t border-gray-50">
                                        <div className="flex items-center gap-3 text-sm text-gray-600">
                                            <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0"><FiPhone className="text-[#4285F4]" size={12} /></div>
                                            <span className="truncate font-medium">{v.candidate_contact || '—'}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm text-gray-600">
                                            <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0"><FiRefreshCw className="text-[#4285F4]" size={12} /></div>
                                            <span className="truncate font-medium">Followup: {v.followup ? (v.followup_date || 'Yes') : 'No'}</span>
                                        </div>
                                    </div>

                                    <button onClick={() => handleOpenDetails(v)} className="mt-6 w-full flex items-center justify-center gap-2 bg-[#f8f7f5] text-[#4285F4] py-2.5 rounded-lg font-bold text-sm transition-all duration-300 hover:bg-[#4285F4] hover:text-white"><MdVisibility size={16} /> View Details</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 rounded-xl border border-gray-100 overflow-hidden">{paginationBar}</div>
                </div>
            ) : (
                <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden max-w-full mx-auto animate-fadeIn transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                            <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                            <span className="text-sm font-bold text-gray-700 cursor-pointer" onClick={handleSmartSelectAll}>Select Page</span>
                        </div>
                        {selectedIds.length > 0 && <span className="text-sm font-bold text-[#4285F4] bg-blue-50 px-2 py-1 rounded">{selectedIds.length} Selected</span>}
                        {selectedIds.length > 0 && (
                            <button onClick={() => setSelectedIds([])} className="text-xs font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors">Clear selection</button>
                        )}
                    </div>

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 w-14 z-20 pointer-events-none">
                            {canScrollLeft && (
                                <button type="button" onClick={() => scrollTableBy(-1)} className="pointer-events-auto sticky top-[45vh] ml-2 flex items-center justify-center w-11 h-11 rounded-full bg-gray-500/70 hover:bg-gray-600/80 shadow-lg backdrop-blur-sm transition-all">
                                    <FiChevronLeft size={26} color="#f8f7f5" />
                                </button>
                            )}
                        </div>
                        <div className="absolute inset-y-0 right-0 w-14 z-20 pointer-events-none">
                            {canScrollRight && (
                                <button type="button" onClick={() => scrollTableBy(1)} className="pointer-events-auto sticky top-[45vh] ml-auto mr-2 flex items-center justify-center w-11 h-11 rounded-full bg-gray-500/70 hover:bg-gray-600/80 shadow-lg backdrop-blur-sm transition-all">
                                    <FiChevronRight size={26} color="#f8f7f5" />
                                </button>
                            )}
                        </div>

                        <div ref={tableScrollRef} onScroll={updateScrollButtons} className="overflow-x-auto custom-scrollbar pb-2">
                            <table className="w-full text-left border-collapse min-w-max">
                                <thead className="bg-[#f8f7f5] border-b border-gray-200">
                                    <tr>
                                        <th className="px-4 py-4 w-12 text-center">
                                            <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                                        </th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Candidate</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Excluded</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Followup</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Followup Date</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {interviews.map((v) => (
                                        <tr key={v.id} className={`transition-colors ${selectedIds.includes(v.id) ? 'bg-blue-50/50' : 'hover:bg-gray-50'}`}>
                                            <td className="px-4 py-4 text-center">
                                                <input type="checkbox" checked={selectedIds.includes(v.id)} onChange={() => toggleSelectRow(v.id)} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700 font-bold">{v.interview_date || '—'}</td>
                                            <td className="px-6 py-4 text-sm text-gray-700">{v.candidate || '—'}</td>
                                            <td className="px-6 py-4 text-sm text-gray-600">{v.candidate_contact || '—'}</td>
                                            <td className="px-6 py-4">
                                                <span className={`text-xs font-bold ${v.exclude ? 'text-red-600' : 'text-gray-400'}`}>{v.exclude ? 'Yes' : 'No'}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`text-xs font-bold ${v.followup ? 'text-amber-600' : 'text-gray-400'}`}>{v.followup ? 'Yes' : 'No'}</span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600">{v.followup_date || '—'}</td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => handleOpenDetails(v)} className="p-2 text-gray-400 hover:text-[#4285F4] hover:bg-[#4285F4]/10 rounded-lg transition-colors"><MdVisibility size={18} /></button>
                                                    <button onClick={() => handleOpenEdit(v)} className="p-2 text-gray-400 hover:text-[#4285F4] hover:bg-[#4285F4]/10 rounded-lg transition-colors"><MdModeEdit size={18} /></button>
                                                    <button onClick={() => confirmDelete(v)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><MdDeleteForever size={18} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {paginationBar}
                </div>
            )}

            {selectedIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e3a8a] text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-6 animate-slideUp">
                    <div className="flex items-center gap-2 border-r border-white/20 pr-6">
                        <span className="font-bold whitespace-nowrap">{selectedIds.length} Selected</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setBulkDeleteConfirm(true)} disabled={bulkActionLoading} className="flex items-center gap-2 px-4 py-2 bg-red-500/80 hover:bg-red-500 rounded-lg font-bold text-sm transition-colors disabled:opacity-50">
                            {bulkActionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <FaTrash size={16} />} Delete Selected
                        </button>
                    </div>
                    <button onClick={() => setSelectedIds([])} className="ml-2 p-1 hover:bg-white/10 rounded-full transition-colors text-gray-300 hover:text-white"><MdClose size={20} /></button>
                </div>
            )}

            {showAddEditModal && (
                <AddInterviews
                    interview={selectedInterview}
                    onClose={handleCloseModals}
                    onSuccess={() => { handleCloseModals(); refreshInterviews(); }}
                />
            )}

            {/* Details modal can be added later; not required for PDF flow */}

            {bulkDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
                        <div className="flex justify-center pt-6 pb-4">
                            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100"><FiAlertTriangle className="text-red-500" size={32} /></div>
                        </div>
                        <div className="px-6 pb-6">
                            <h3 className="text-xl font-extrabold text-gray-800 mb-2">Confirm Bulk Delete</h3>
                            <p className="text-sm text-gray-500 mb-6">Delete <span className="font-bold text-red-600">{selectedIds.length}</span> selected interviews? This cannot be undone.</p>
                            <div className="flex gap-3">
                                <button onClick={() => setBulkDeleteConfirm(false)} disabled={bulkActionLoading} className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50">Cancel</button>
                                <button onClick={handleBulkDelete} disabled={bulkActionLoading} className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2">
                                    {bulkActionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <MdDeleteForever size={18} />} Yes, Delete {selectedIds.length}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {deleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
                        <div className="flex justify-center pt-6 pb-4"><div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100"><FiAlertTriangle className="text-red-500" size={32} /></div></div>
                        <div className="px-6 pb-6">
                            <h3 className="text-xl font-extrabold text-gray-800 mb-2">Confirm Delete</h3>
                            <p className="text-sm text-gray-500 mb-6">Delete this interview for <span className="font-bold text-gray-800">"{deleteConfirm.candidate || deleteConfirm.candidate_contact || 'this record'}"</span>? This cannot be undone.</p>
                            <div className="flex gap-3">
                                <button onClick={() => setDeleteConfirm(null)} disabled={deletingId === deleteConfirm.id} className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50">Cancel</button>
                                <button onClick={handleDeleteInterview} disabled={deletingId === deleteConfirm.id} className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2">
                                    {deletingId === deleteConfirm.id ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <MdDeleteForever size={18} />} Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {exportInterviews && <PdfExportTemplate ref={pdfRef} interviews={exportInterviews} />}
        </div>
    );
};


export default Interviews;