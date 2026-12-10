import React, { useState, useEffect, useRef } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { MdDeleteForever, MdModeEdit, MdVisibility, MdClose } from 'react-icons/md';
import {
    FiUser, FiPhone, FiLock, FiGrid, FiList, FiAlertTriangle, FiCheckSquare,
    FiCalendar, FiHome, FiSearch, FiX, FiChevronLeft, FiChevronRight,
    FiLink, FiMapPin,
} from 'react-icons/fi';
import {
    FaPlus, FaUserShield, FaTrash, FaMapMarkerAlt, FaTag, FaBed, FaBath,
    FaFilePdf,
} from 'react-icons/fa';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

import AddAgentListingSummary from "../../components/en/listing/AddAgentListingSummary";
import { usePermissions } from "../context/PermissionsContext";

import logo from '../../assets/images/logogo-removebg-old.png';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Helpers
============================================================ */
const INPUT_CLASS =
    "w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]";
const SELECT_CLASS =
    "px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4285F4]";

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

const OFFER_LABELS = {
    sale: 'Sale',
    rent: 'Rent',
    rent_and_sale: 'Rent and Sale',
};

/* ============================================================
   Pagination bar
============================================================ */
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
                <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)}>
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
                <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)}>
                    <FiChevronRight />
                </button>
            </div>
        </div>
    );
};

/* ============================================================
   PDF template — selected rows only (now with Baths)
============================================================ */
const PDF_PAGE_W = 1123;
const PDF_PAD = 30;
const PDF_FONT =
    '"Segoe UI", Tahoma, "Noto Sans Arabic", "Arial Unicode MS", Arial, sans-serif';

const PdfExportTemplate = React.forwardRef(({ listings }, ref) => {
    const th = {
        padding: "12px 8px",
        border: "1px solid #d1d5db",
        fontSize: "13px",
        fontWeight: "bold",
        textAlign: "center",
        backgroundColor: "#f8f7f5",
        color: "#374151",
    };
    const td = {
        padding: "10px 8px",
        border: "1px solid #e5e7eb",
        fontSize: "12px",
        lineHeight: 1.4,
        verticalAlign: "middle",
        wordBreak: "break-word",
        textAlign: "center",
    };

    return (
        <div
            ref={ref}
            data-pdf-root
            dir="ltr"
            lang="en"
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
            {/* HEADER */}
            <div
                data-pdf-header
                style={{
                    display: "flex",
                    alignItems: "center",
                    borderBottom: "2px solid #4285F4",
                    paddingBottom: "18px",
                    marginBottom: "22px",
                }}
            >
                <img
                    src={logo}
                    alt="Logo"
                    crossOrigin="anonymous"
                    style={{ height: "65px", objectFit: "contain" }}
                />
                <div style={{ marginLeft: "20px" }}>
                    <h1
                        style={{
                            fontSize: "26px",
                            fontWeight: "bold",
                            color: "#1e3a8a",
                            margin: 0,
                        }}
                    >
                        Agent Listings Summary
                    </h1>
                    <p
                        style={{
                            fontSize: "14px",
                            color: "#6b7280",
                            margin: "6px 0 0 0",
                        }}
                    >
                        Generated: {new Date().toLocaleString("en-GB")} —{" "}
                        <span data-pdf-count>{listings.length} records</span>
                    </p>
                </div>
            </div>

            {/* TABLE — 9 columns (Beds + Baths) */}
            <table
                style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    tableLayout: "fixed",
                }}
            >
                <colgroup>
                    <col style={{ width: "15%" }} />
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "7%" }} />
                    <col style={{ width: "7%" }} />
                    <col style={{ width: "11%" }} />
                    <col style={{ width: "17%" }} />
                    <col style={{ width: "11%" }} />
                    <col style={{ width: "11%" }} />
                    <col style={{ width: "12%" }} />
                </colgroup>
                <thead>
                    <tr>
                        <th style={th}>Title</th>
                        <th style={th}>Offer</th>
                        <th style={th}>Beds</th>
                        <th style={th}>Baths</th>
                        <th style={th}>Zone</th>
                        <th style={th}>Area</th>
                        <th style={th}>Owner Phone</th>
                        <th style={th}>Source</th>
                        <th style={th}>Location URL</th>
                    </tr>
                </thead>
                <tbody>
                    {listings.map((item) => (
                        <tr key={item.id}>
                            <td style={{ ...td, textAlign: "left", fontWeight: "bold" }}>
                                {item.title || "—"}
                            </td>
                            <td style={td}>
                                {OFFER_LABELS[item.property_offer] || item.property_offer || "—"}
                            </td>
                            <td style={td}>{item.bedrooms ?? "—"}</td>
                            <td style={td}>{item.bathrooms ?? "—"}</td>
                            <td style={td}>{item.zone || "—"}</td>
                            <td style={td}>{item.location_text || "—"}</td>
                            <td style={td}>{item.owner_phone || "—"}</td>
                            <td style={td}>{item.listing_source_name || "Unassigned"}</td>
                            <td
                                style={{
                                    ...td,
                                    fontSize: "10px",
                                    color: "#1e3a8a",
                                    textAlign: "left",
                                }}
                            >
                                {item.location_url ? (
                                    <span style={{ wordBreak: "break-all" }}>
                                        {item.location_url}
                                    </span>
                                ) : (
                                    "—"
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
});

/* ============================================================
   Main component
============================================================ */
const AgentListingSummary = () => {
    const { permissions } = usePermissions();

    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState("table");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [totalCount, setTotalCount] = useState(0);

    const tableScrollRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const [selectedIds, setSelectedIds] = useState([]);

    const [showAddEditModal, setShowAddEditModal] = useState(false);
    const [selectedListing, setSelectedListing] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [searchOffer, setSearchOffer] = useState("");

    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [exportListings, setExportListings] = useState(null);
    const pdfRef = useRef(null);

    const requestId = useRef(0);
    const controllerRef = useRef(null);

    /* --------------------------------------------------------
       Permission gates
    -------------------------------------------------------- */
    const canViewAll = permissions?.view_all_agent_listing === true;
    const canCreate = permissions?.create_new_listing_agent === true;
    const canUpdate = permissions?.update_listing_agent === true;
    const canDelete = permissions?.delete_listing_agent === true;

    const activeFilterCount = [searchTerm, searchOffer].filter(Boolean).length;

    const allPageSelected =
        listings.length > 0 && listings.every((l) => selectedIds.includes(l.id));

    /* --------------------------------------------------------
       Scroll helpers
    -------------------------------------------------------- */
    const updateScrollButtons = () => {
        const el = tableScrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };
    const scrollTableBy = (direction) => {
        tableScrollRef.current?.scrollBy({ left: direction * 500, behavior: 'smooth' });
    };

    useEffect(() => {
        updateScrollButtons();
        window.addEventListener('resize', updateScrollButtons);
        return () => window.removeEventListener('resize', updateScrollButtons);
    }, [listings, viewMode, loading, initialLoading]);

    /* --------------------------------------------------------
       Selection helpers
    -------------------------------------------------------- */
    const handleSmartSelectAll = () => {
        if (allPageSelected && listings.length > 0) {
            const ids = listings.map((l) => l.id);
            setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
            return;
        }
        setSelectedIds(listings.map((l) => l.id));
    };

    const toggleSelectRow = (id) =>
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );

    /* --------------------------------------------------------
       Build params
    -------------------------------------------------------- */
    const buildParams = (p = page, size = pageSize) => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.append('search', searchTerm.trim());
        if (searchOffer) params.append('property_offer', searchOffer);
        params.append('page', p);
        params.append('page_size', size);
        return params;
    };
    const buildQueryString = () => `?${buildParams().toString()}`;

    /* --------------------------------------------------------
       Fetch
    -------------------------------------------------------- */
    const fetchListings = async (queryString = "") => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;
        const myRequest = ++requestId.current;

        setLoading(true);
        setError(null);

        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('Please login to view Agent Listings');
                setLoading(false);
                window.location.href = '/login';
                return;
            }

            const response = await fetch(`${BASE}/api/crm-agent-listings/${queryString}`, {
                method: "GET",
                signal: controller.signal,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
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
                    toast.error('Failed to load Agent Listings');
                }
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (myRequest !== requestId.current) return;

            if (Array.isArray(data)) {
                setListings(data);
                setTotalCount(data.length);
            } else {
                setListings(Array.isArray(data.listings) ? data.listings : []);
                setTotalCount(data.count ?? 0);
            }
        } catch (err) {
            if (err.name === 'AbortError') return;
            if (myRequest !== requestId.current) return;
            setError('Failed to load Agent Listings');
            console.error('Error fetching agent listings:', err);
        } finally {
            if (myRequest === requestId.current) {
                setLoading(false);
                setInitialLoading(false);
            }
        }
    };

    const refreshListings = () => fetchListings(buildQueryString());

    /* --------------------------------------------------------
       Effects
    -------------------------------------------------------- */
    useEffect(() => {
        const t = setTimeout(() => fetchListings(buildQueryString()), 400);
        return () => clearTimeout(t);
    }, [page, pageSize, searchTerm, searchOffer]);

    useEffect(() => {
        setSelectedIds([]);
    }, [searchTerm, searchOffer, page, pageSize]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    const handlePageChange = (p) => {
        setPage(p);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handlePageSizeChange = (s) => {
        setPageSize(s);
        setPage(1);
    };

    const refreshAfterRemoval = (removedCount) => {
        if (removedCount >= listings.length && page > 1) setPage((p) => p - 1);
        else refreshListings();
    };

    /* --------------------------------------------------------
       Delete
    -------------------------------------------------------- */
    const confirmDelete = (listing) => {
        if (!canDelete) return toast.error("You don't have permission to delete listings.");
        setDeleteConfirm(listing);
    };

    const handleDeleteListing = async () => {
        if (!deleteConfirm) return;
        const id = deleteConfirm.id;
        setDeletingId(id);
        try {
            const token = localStorage.getItem('access_token');
            const response = await fetch(`${BASE}/api/crm-agent-listings/${id}/delete/`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` },
            });

            if (!response.ok) {
                toast.error('Failed to delete Agent Listing');
                return;
            }

            toast.success('✅ Listing deleted successfully!');
            setSelectedIds((prev) => prev.filter((x) => x !== id));
            setDeleteConfirm(null);
            refreshAfterRemoval(1);
        } catch (err) {
            console.error(err);
            toast.error('Server connection error');
        } finally {
            setDeletingId(null);
        }
    };

    /* --------------------------------------------------------
       Modal handlers
    -------------------------------------------------------- */
    const handleOpenCreate = () => {
        if (!canCreate) return toast.error("You don't have permission to create listings.");
        setSelectedListing(null);
        setShowAddEditModal(true);
    };

    const handleOpenEdit = (listing) => {
        if (!canUpdate) return toast.error("You don't have permission to edit listings.");
        setSelectedListing(listing);
        setShowAddEditModal(true);
    };

    const handleCloseModals = () => {
        setShowAddEditModal(false);
        setSelectedListing(null);
        setDeleteConfirm(null);
    };

    const clearFilters = () => {
        setSearchTerm("");
        setSearchOffer("");
        setPage(1);
    };

    /* --------------------------------------------------------
       PDF Export — selected records only
    -------------------------------------------------------- */
    const getSelectedListings = () =>
        listings.filter((l) => selectedIds.includes(l.id));

    const handleExportPDF = async () => {
        if (selectedIds.length === 0) {
            return toast.error("Please select at least one row to export.");
        }

        setIsGeneratingPdf(true);
        const toastId = toast.loading("Generating PDF...");

        try {
            const records = getSelectedListings();
            if (records.length === 0) throw new Error("No records");

            setExportListings(records);
            await new Promise((r) =>
                requestAnimationFrame(() => requestAnimationFrame(r))
            );
            toast.update(toastId, { render: "Generating PDF..." });

            const node = pdfRef.current;
            if (!node) throw new Error("PDF template not mounted");
            if (document.fonts?.ready) await document.fonts.ready;

            const canvas = await html2canvas(node, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff",
                windowWidth: PDF_PAGE_W,
            });

            const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();

            let w = pageW;
            let h = (canvas.height * w) / canvas.width;

            if (h <= pageH) {
                pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w, h);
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

            pdf.setFontSize(9);
            pdf.setTextColor(120);
            pdf.text(
                `Generated: ${new Date().toLocaleString("en-GB")}`,
                pageW / 2,
                pageH - 4,
                { align: "center" }
            );

            pdf.save(`Agent_Listings_${new Date().toISOString().slice(0, 10)}.pdf`);
            toast.update(toastId, {
                render: `✅ PDF downloaded! (${records.length} records)`,
                type: "success",
                isLoading: false,
                autoClose: 3000,
            });
        } catch (err) {
            console.error("PDF error:", err);
            toast.update(toastId, {
                render: "❌ Failed to generate PDF",
                type: "error",
                isLoading: false,
                autoClose: 4000,
            });
        } finally {
            setExportListings(null);
            setIsGeneratingPdf(false);
        }
    };

    /* --------------------------------------------------------
       Loading / Error screens
    -------------------------------------------------------- */
    if (initialLoading) {
        return (
            <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-5">
                <div className="w-12 h-12 border-4 border-[#f8f7f5] border-t-[#4285F4] rounded-full animate-spin"></div>
                <p className="text-[#4285F4] text-lg font-extrabold">Loading Agent Listings...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-4 p-5 text-center">
                <span className="text-5xl">⚠️</span>
                <p className="text-red-500 text-lg font-extrabold">{error}</p>
                <button
                    className="bg-[#4285F4] text-white px-8 py-3 rounded-lg font-extrabold transition-colors hover:bg-blue-600"
                    onClick={refreshListings}
                >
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

    /* --------------------------------------------------------
       Render
    -------------------------------------------------------- */
    return (
        <div dir="ltr" className="min-h-screen bg-white py-10 px-5 md:py-12 md:px-8 lg:py-8 lg:px-6 font-sans relative pb-24">
            <ToastContainer position="top-right" theme="light" />

            {/* HEADER */}
            <div className="flex flex-col xl:flex-row justify-between items-center max-w-full mx-auto mb-6 md:mb-8 gap-4">
                <div className="text-center xl:text-left">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 tracking-wide flex items-center justify-center xl:justify-start gap-3">
                        <FaUserShield className="text-[#4285F4]" /> Agent Listings Summary
                    </h2>
                    <div className="flex items-center justify-center xl:justify-start gap-2 mt-2">
                        {canViewAll ? (
                            <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2 py-1 rounded-md border border-blue-100">
                                Viewing: All
                            </span>
                        ) : (
                            <span className="bg-orange-50 text-orange-600 text-xs font-bold px-2 py-1 rounded-md border border-orange-100 flex items-center gap-1">
                                <FiLock size={10} /> Viewing: Only My
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-center xl:justify-end gap-3 w-full xl:w-auto">
                    <div className="flex bg-[#f8f7f5] p-1.5 rounded-lg border border-gray-200 shadow-sm">
                        <button
                            onClick={() => setViewMode("cards")}
                            className={`p-2 rounded-md transition-all ${viewMode === "cards" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                        >
                            <FiGrid size={18} />
                        </button>
                        <button
                            onClick={() => setViewMode("table")}
                            className={`p-2 rounded-md transition-all ${viewMode === "table" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                        >
                            <FiList size={18} />
                        </button>
                    </div>

                    <button
                        onClick={handleExportPDF}
                        disabled={isGeneratingPdf || selectedIds.length === 0}
                        title={
                            selectedIds.length === 0
                                ? "Select rows first to export"
                                : "Export selected rows to PDF"
                        }
                        className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-bold text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <FaFilePdf className="text-red-600" />
                        {isGeneratingPdf
                            ? "Generating..."
                            : `Export PDF${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`}
                    </button>

                    <button
                        className={`flex items-center justify-center gap-2 px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 whitespace-nowrap ${
                            canCreate
                                ? "bg-[#a47d52] text-white hover:bg-blue-600 hover:shadow-lg hover:-translate-y-0.5"
                                : "bg-gray-300 text-gray-500 cursor-not-allowed"
                        }`}
                        onClick={handleOpenCreate}
                    >
                        <FaPlus /> Add Listing
                    </button>
                </div>
            </div>

            {/* SEARCH BAR */}
            <div className="max-w-full mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search title, zone, owner phone, location..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setPage(1);
                            }}
                            className={INPUT_CLASS}
                        />
                    </div>

                    <select
                        value={searchOffer}
                        onChange={(e) => {
                            setSearchOffer(e.target.value);
                            setPage(1);
                        }}
                        className={SELECT_CLASS}
                    >
                        <option value="">Offer (All)</option>
                        <option value="sale">Sale</option>
                        <option value="rent">Rent</option>
                        <option value="rent_and_sale">Rent and Sale</option>
                    </select>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                        onClick={clearFilters}
                        disabled={activeFilterCount === 0}
                        className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        <FiX /> Clear{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                    </button>

                    <span className="ml-auto flex items-center gap-2 text-xs font-bold text-gray-500">
                        {loading && <span className="w-4 h-4 border-2 border-[#4285F4] border-t-transparent rounded-full animate-spin"></span>}
                        {totalCount} {totalCount === 1 ? "record" : "records"}
                    </span>
                </div>
            </div>

            <hr className="border-t-2 border-gray-100 max-w-full mx-auto mb-8" />

            {/* CONTENT */}
            {listings.length === 0 ? (
                <div className="flex flex-col justify-center items-center gap-4 p-10 text-center bg-[#f8f7f5] rounded-2xl border border-gray-100 max-w-3xl mx-auto shadow-sm">
                    <span className="text-6xl">🏢</span>
                    <h3 className="text-2xl font-extrabold text-gray-800">No Agent Listings Found</h3>
                    <p className="text-gray-500">Try adjusting your search filters or add a new listing.</p>
                </div>
            ) : viewMode === "cards" ? (
                /* ---------------- CARD VIEW ---------------- */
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
                        {listings.map((item) => (
                            <div
                                key={item.id}
                                className={`bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border relative group ${
                                    selectedIds.includes(item.id)
                                        ? "border-[#4285F4] ring-1 ring-[#4285F4]"
                                        : "border-gray-100"
                                }`}
                            >
                                <div className="absolute top-4 left-4 z-20">
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(item.id)}
                                        onChange={() => toggleSelectRow(item.id)}
                                        className="w-5 h-5 text-[#4285F4] rounded border-gray-300 focus:ring-[#4285F4] cursor-pointer shadow-sm bg-white"
                                    />
                                </div>
                                <div className="absolute top-4 right-4 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => handleOpenEdit(item)}
                                        className={`p-2 rounded-full shadow transition-colors ${
                                            canUpdate ? "bg-white/90 text-gray-600 hover:bg-[#4285F4] hover:text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                        }`}
                                    >
                                        <MdModeEdit size={18} />
                                    </button>
                                    <button
                                        onClick={() => confirmDelete(item)}
                                        className={`p-2 rounded-full shadow transition-colors ${
                                            canDelete ? "bg-white/90 text-red-500 hover:bg-red-500 hover:text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                        }`}
                                    >
                                        <MdDeleteForever size={18} />
                                    </button>
                                </div>

                                <div className="p-6 pt-10 flex flex-col h-full">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="w-14 h-14 rounded-full bg-[#f8f7f5] flex items-center justify-center border border-[#4285F4]/20 group-hover:bg-[#4285F4]/10 transition-colors">
                                            <FiHome className="text-[#4285F4]" size={28} />
                                        </div>
                                    </div>

                                    <h3 className="text-xl font-bold text-gray-800 mb-1 truncate" title={item.title || 'Untitled'}>
                                        {item.title || 'Untitled Listing'}
                                    </h3>

                                    <div className="mb-4 flex flex-wrap gap-2">
                                        {item.property_offer && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                                                <FaTag className="text-emerald-600" /> {OFFER_LABELS[item.property_offer] || item.property_offer}
                                            </span>
                                        )}
                                        {item.bedrooms != null && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-md">
                                                <FaBed className="text-blue-600" /> {item.bedrooms} BR
                                            </span>
                                        )}
                                        {item.bathrooms != null && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded-md">
                                                <FaBath className="text-purple-600" /> {item.bathrooms} BA
                                            </span>
                                        )}
                                        {item.zone && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded-md">
                                                <FaMapMarkerAlt className="text-gray-400" /> {item.zone}
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-3 mt-auto pt-4 border-t border-gray-50">
                                        {item.owner_phone && (
                                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                                <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
                                                    <FiPhone className="text-[#4285F4]" size={12} />
                                                </div>
                                                <span className="truncate font-medium">{item.owner_phone}</span>
                                            </div>
                                        )}

                                        {item.listing_source_name && (
                                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                                <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
                                                    <FiUser className="text-[#4285F4]" size={12} />
                                                </div>
                                                <span className="truncate font-medium">{item.listing_source_name}</span>
                                            </div>
                                        )}

                                        {item.location_text && (
                                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                                <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
                                                    <FiMapPin className="text-[#4285F4]" size={12} />
                                                </div>
                                                <span className="truncate font-medium" title={item.location_text}>
                                                    {item.location_text}
                                                </span>
                                            </div>
                                        )}

                                        {item.location_url && (
                                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                                <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
                                                    <FiLink className="text-[#4285F4]" size={12} />
                                                </div>
                                                <a
                                                    href={item.location_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="truncate font-medium text-[#4285F4] hover:underline"
                                                >
                                                    View on map
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 rounded-xl border border-gray-100 overflow-hidden">
                        {paginationBar}
                    </div>
                </div>
            ) : (
                /* ---------------- TABLE VIEW ---------------- */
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
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Title</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Offer</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Bedrooms</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Bathrooms</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Zone</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Area</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Owner Phone</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Source</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Location URL</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {listings.map((item) => (
                                        <tr key={item.id} className={`transition-colors ${selectedIds.includes(item.id) ? 'bg-blue-50/50' : 'hover:bg-gray-50'}`}>
                                            <td className="px-4 py-4 text-center">
                                                <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelectRow(item.id)} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-[#4285F4]/20 shrink-0">
                                                        <FiHome className="text-[#4285F4]" size={18} />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-gray-800">{item.title || '—'}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {item.property_offer ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700">
                                                        <FaTag size={10} />
                                                        {OFFER_LABELS[item.property_offer] || item.property_offer}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {item.bedrooms != null ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-700">
                                                        <FaBed size={10} /> {item.bedrooms}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>

                                            {/* ✅ BATHROOMS COLUMN */}
                                            <td className="px-6 py-4">
                                                {item.bathrooms != null ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-purple-50 text-purple-700">
                                                        <FaBath size={10} /> {item.bathrooms}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600">
                                                {item.zone || '—'}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 max-w-[200px] truncate" title={item.location_text || ''}>
                                                {item.location_text || '—'}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600">
                                                {item.owner_phone || '—'}
                                            </td>

                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 bg-white px-2.5 py-1 rounded-md shadow-sm border border-gray-200">
                                                    <FaUserShield className="text-gray-400" />
                                                    {item.listing_source_name || 'Unassigned'}
                                                </span>
                                            </td>

                                            <td className="px-6 py-4 max-w-[200px]">
                                                {item.location_url ? (
                                                    <a
                                                        href={item.location_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-[#4285F4] hover:underline text-xs font-medium"
                                                        title={item.location_url}
                                                    >
                                                        <FiLink size={11} />
                                                        <span className="truncate max-w-[140px]">
                                                            {item.location_url.replace(/^https?:\/\//, '').slice(0, 30)}
                                                            {item.location_url.length > 30 ? "…" : ""}
                                                        </span>
                                                    </a>
                                                ) : (
                                                    <span className="text-gray-400 text-xs">—</span>
                                                )}
                                            </td>

                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => handleOpenEdit(item)}
                                                        className={`p-2 rounded-lg transition-colors ${
                                                            canUpdate ? "text-gray-400 hover:text-[#4285F4] hover:bg-[#4285F4]/10" : "text-gray-300 cursor-not-allowed"
                                                        }`}
                                                        title="Edit"
                                                    >
                                                        <MdModeEdit size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => confirmDelete(item)}
                                                        className={`p-2 rounded-lg transition-colors ${
                                                            canDelete ? "text-gray-400 hover:text-red-500 hover:bg-red-50" : "text-gray-300 cursor-not-allowed"
                                                        }`}
                                                        title="Delete"
                                                    >
                                                        <MdDeleteForever size={18} />
                                                    </button>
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

            {/* FLOATING BULK ACTIONS BAR */}
            {selectedIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e3a8a] text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-6 animate-slideUp">
                    <div className="flex items-center gap-2 border-r border-white/20 pr-6">
                        <FiCheckSquare size={20} className="text-blue-300" />
                        <span className="font-bold whitespace-nowrap">{selectedIds.length} Selected</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleExportPDF}
                            disabled={isGeneratingPdf}
                            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg font-bold text-sm transition-colors disabled:opacity-50"
                        >
                            {isGeneratingPdf ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <FaFilePdf size={16} />
                            )}
                            Export PDF
                        </button>
                    </div>
                    <button
                        onClick={() => setSelectedIds([])}
                        className="ml-2 p-1 hover:bg-white/10 rounded-full transition-colors text-gray-300 hover:text-white"
                    >
                        <MdClose size={20} />
                    </button>
                </div>
            )}

            {/* MODALS */}
            {showAddEditModal && (
                <AddAgentListingSummary
                    listing={selectedListing}
                    onClose={handleCloseModals}
                    onSuccess={() => {
                        handleCloseModals();
                        refreshListings();
                    }}
                />
            )}

            {deleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
                        <div className="flex justify-center pt-6 pb-4">
                            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100">
                                <FiAlertTriangle className="text-red-500" size={32} />
                            </div>
                        </div>
                        <div className="px-6 pb-6">
                            <h3 className="text-xl font-extrabold text-gray-800 mb-2">Confirm Delete</h3>
                            <p className="text-sm text-gray-500 mb-6">
                                Are you sure you want to delete{" "}
                                <span className="font-bold text-gray-800">
                                    "{deleteConfirm.title || `Listing #${deleteConfirm.id}`}"
                                </span>
                                ? This action cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirm(null)}
                                    disabled={deletingId === deleteConfirm.id}
                                    className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDeleteListing}
                                    disabled={deletingId === deleteConfirm.id}
                                    className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
                                >
                                    {deletingId === deleteConfirm.id ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                        <MdDeleteForever size={18} />
                                    )}
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* PDF TEMPLATE — only rendered when exporting */}
            {exportListings && <PdfExportTemplate ref={pdfRef} listings={exportListings} />}
        </div>
    );
};

export default AgentListingSummary;


// import React, { useState, useEffect, useRef } from 'react';
// import { toast, ToastContainer } from 'react-toastify';
// import 'react-toastify/dist/ReactToastify.css';
// import { MdDeleteForever, MdModeEdit, MdVisibility, MdClose } from 'react-icons/md';
// import {
//     FiUser, FiPhone, FiLock, FiGrid, FiList, FiAlertTriangle, FiCheckSquare,
//     FiCalendar, FiHome, FiSearch, FiX, FiChevronLeft, FiChevronRight,
//     FiLink, FiMapPin,
// } from 'react-icons/fi';
// import {
//     FaPlus, FaUserShield, FaTrash, FaMapMarkerAlt, FaTag, FaBed,
//     FaFilePdf,
// } from 'react-icons/fa';
// import html2canvas from 'html2canvas';
// import jsPDF from 'jspdf';

// import AddAgentListingSummary from "../../components/en/listing/AddAgentListingSummary";
// import { usePermissions } from "../context/PermissionsContext";

// import logo from '../../assets/images/logogo-removebg-old.png';

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// /* ============================================================
//    Helpers
// ============================================================ */
// const INPUT_CLASS =
//     "w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]";
// const SELECT_CLASS =
//     "px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4285F4]";

// const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];
// const DEFAULT_PAGE_SIZE = 50;

// const getPageNumbers = (current, total) => {
//     const pages = [];
//     const delta = 2;
//     for (let i = 1; i <= total; i++) {
//         if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
//             pages.push(i);
//         } else if (pages[pages.length - 1] !== '...') {
//             pages.push('...');
//         }
//     }
//     return pages;
// };

// const OFFER_LABELS = {
//     sale: 'Sale',
//     rent: 'Rent',
//     rent_and_sale: 'Rent and Sale',
// };

// /* ============================================================
//    Pagination bar
// ============================================================ */
// const Pagination = ({ page, pageSize, totalCount, loading, onPageChange, onPageSizeChange }) => {
//     const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
//     const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
//     const to = Math.min(page * pageSize, totalCount);
//     const btn = "min-w-[36px] px-3 py-1.5 text-sm font-bold border rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

//     return (
//         <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 border-t border-gray-100 bg-gray-50">
//             <div className="flex items-center gap-3 text-sm text-gray-600">
//                 <span className="font-bold">{from}–{to} of {totalCount}</span>
//                 <select
//                     value={pageSize}
//                     onChange={(e) => onPageSizeChange(Number(e.target.value))}
//                     className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none"
//                     disabled={loading}
//                 >
//                     {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n} / page</option>)}
//                 </select>
//             </div>

//             <div className="flex items-center gap-1.5 flex-wrap justify-center">
//                 <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)}>
//                     <FiChevronLeft />
//                 </button>
//                 {getPageNumbers(page, totalPages).map((p, idx) =>
//                     p === '...' ? (
//                         <span key={`dots-${idx}`} className="px-2 text-gray-400">…</span>
//                     ) : (
//                         <button
//                             key={p}
//                             disabled={loading}
//                             onClick={() => onPageChange(p)}
//                             className={`${btn} ${p === page ? "bg-[#4285F4] border-[#4285F4] text-white" : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"}`}
//                         >
//                             {p}
//                         </button>
//                     )
//                 )}
//                 <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)}>
//                     <FiChevronRight />
//                 </button>
//             </div>
//         </div>
//     );
// };

// /* ============================================================
//    PDF template — selected rows only
// ============================================================ */
// const PDF_PAGE_W = 1123;
// const PDF_PAD = 30;
// const PDF_FONT =
//     '"Segoe UI", Tahoma, "Noto Sans Arabic", "Arial Unicode MS", Arial, sans-serif';

// const PdfExportTemplate = React.forwardRef(({ listings }, ref) => {
//     const th = {
//         padding: "12px 10px",
//         border: "1px solid #d1d5db",
//         fontSize: "14px",
//         fontWeight: "bold",
//         textAlign: "center",
//         backgroundColor: "#f8f7f5",
//         color: "#374151",
//     };
//     const td = {
//         padding: "10px",
//         border: "1px solid #e5e7eb",
//         fontSize: "13px",
//         lineHeight: 1.4,
//         verticalAlign: "middle",
//         wordBreak: "break-word",
//         textAlign: "center",
//     };

//     return (
//         <div
//             ref={ref}
//             data-pdf-root
//             dir="ltr"
//             lang="en"
//             style={{
//                 width: `${PDF_PAGE_W}px`,
//                 boxSizing: "border-box",
//                 padding: `${PDF_PAD}px`,
//                 backgroundColor: "#ffffff",
//                 fontFamily: PDF_FONT,
//                 position: "fixed",
//                 left: "-9999px",
//                 top: 0,
//                 zIndex: -1,
//             }}
//         >
//             {/* HEADER */}
//             <div
//                 data-pdf-header
//                 style={{
//                     display: "flex",
//                     alignItems: "center",
//                     borderBottom: "2px solid #4285F4",
//                     paddingBottom: "18px",
//                     marginBottom: "22px",
//                 }}
//             >
//                 <img
//                     src={logo}
//                     alt="Logo"
//                     crossOrigin="anonymous"
//                     style={{ height: "65px", objectFit: "contain" }}
//                 />
//                 <div style={{ marginLeft: "20px" }}>
//                     <h1
//                         style={{
//                             fontSize: "26px",
//                             fontWeight: "bold",
//                             color: "#1e3a8a",
//                             margin: 0,
//                         }}
//                     >
//                         Agent Listings Summary
//                     </h1>
//                     <p
//                         style={{
//                             fontSize: "14px",
//                             color: "#6b7280",
//                             margin: "6px 0 0 0",
//                         }}
//                     >
//                         Generated: {new Date().toLocaleString("en-GB")} —{" "}
//                         <span data-pdf-count>{listings.length} records</span>
//                     </p>
//                 </div>
//             </div>

//             {/* TABLE */}
//             <table
//                 style={{
//                     width: "100%",
//                     borderCollapse: "collapse",
//                     tableLayout: "fixed",
//                 }}
//             >
//                 <colgroup>
//                     <col style={{ width: "16%" }} />
//                     <col style={{ width: "10%" }} />
//                     <col style={{ width: "8%" }} />
//                     <col style={{ width: "12%" }} />
//                     <col style={{ width: "18%" }} />
//                     <col style={{ width: "12%" }} />
//                     <col style={{ width: "12%" }} />
//                     <col style={{ width: "12%" }} />
//                 </colgroup>
//                 <thead>
//                     <tr>
//                         <th style={th}>Title</th>
//                         <th style={th}>Offer</th>
//                         <th style={th}>Beds</th>
//                         <th style={th}>Zone</th>
//                         <th style={th}>Area</th>
//                         <th style={th}>Owner Phone</th>
//                         <th style={th}>Source</th>
//                         <th style={th}>Location URL</th>
//                     </tr>
//                 </thead>
//                 <tbody>
//                     {listings.map((item) => (
//                         <tr key={item.id}>
//                             <td style={{ ...td, textAlign: "left", fontWeight: "bold" }}>
//                                 {item.title || "—"}
//                             </td>
//                             <td style={td}>
//                                 {OFFER_LABELS[item.property_offer] || item.property_offer || "—"}
//                             </td>
//                             <td style={td}>{item.bedrooms ?? "—"}</td>
//                             <td style={td}>{item.zone || "—"}</td>
//                             <td style={td}>{item.location_text || "—"}</td>
//                             <td style={td}>{item.owner_phone || "—"}</td>
//                             <td style={td}>{item.listing_source_name || "Unassigned"}</td>
//                             <td
//                                 style={{
//                                     ...td,
//                                     fontSize: "10px",
//                                     color: "#1e3a8a",
//                                     textAlign: "left",
//                                 }}
//                             >
//                                 {item.location_url ? (
//                                     <span style={{ wordBreak: "break-all" }}>
//                                         {item.location_url}
//                                     </span>
//                                 ) : (
//                                     "—"
//                                 )}
//                             </td>
//                         </tr>
//                     ))}
//                 </tbody>
//             </table>
//         </div>
//     );
// });

// /* ============================================================
//    Main component
// ============================================================ */
// const AgentListingSummary = () => {
//     const { permissions } = usePermissions();

//     const [listings, setListings] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [initialLoading, setInitialLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [viewMode, setViewMode] = useState("table");

//     const [page, setPage] = useState(1);
//     const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
//     const [totalCount, setTotalCount] = useState(0);

//     const tableScrollRef = useRef(null);
//     const [canScrollLeft, setCanScrollLeft] = useState(false);
//     const [canScrollRight, setCanScrollRight] = useState(false);

//     const [selectedIds, setSelectedIds] = useState([]);

//     const [showAddEditModal, setShowAddEditModal] = useState(false);
//     const [selectedListing, setSelectedListing] = useState(null);
//     const [deletingId, setDeletingId] = useState(null);
//     const [deleteConfirm, setDeleteConfirm] = useState(null);

//     const [searchTerm, setSearchTerm] = useState("");
//     const [searchOffer, setSearchOffer] = useState("");

//     const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
//     const [exportListings, setExportListings] = useState(null);
//     const pdfRef = useRef(null);

//     const requestId = useRef(0);
//     const controllerRef = useRef(null);

//     /* --------------------------------------------------------
//        Permission gates
//     -------------------------------------------------------- */
//     const canViewAll = permissions?.view_all_agent_listing === true;
//     const canCreate = permissions?.create_new_listing_agent === true;
//     const canUpdate = permissions?.update_listing_agent === true;
//     const canDelete = permissions?.delete_listing_agent === true;

//     const activeFilterCount = [searchTerm, searchOffer].filter(Boolean).length;

//     const allPageSelected =
//         listings.length > 0 && listings.every((l) => selectedIds.includes(l.id));

//     /* --------------------------------------------------------
//        Scroll helpers
//     -------------------------------------------------------- */
//     const updateScrollButtons = () => {
//         const el = tableScrollRef.current;
//         if (!el) return;
//         setCanScrollLeft(el.scrollLeft > 2);
//         setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
//     };
//     const scrollTableBy = (direction) => {
//         tableScrollRef.current?.scrollBy({ left: direction * 500, behavior: 'smooth' });
//     };

//     useEffect(() => {
//         updateScrollButtons();
//         window.addEventListener('resize', updateScrollButtons);
//         return () => window.removeEventListener('resize', updateScrollButtons);
//     }, [listings, viewMode, loading, initialLoading]);

//     /* --------------------------------------------------------
//        Selection helpers
//     -------------------------------------------------------- */
//     const handleSmartSelectAll = () => {
//         if (allPageSelected && listings.length > 0) {
//             const ids = listings.map((l) => l.id);
//             setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
//             return;
//         }
//         setSelectedIds(listings.map((l) => l.id));
//     };

//     const toggleSelectRow = (id) =>
//         setSelectedIds((prev) =>
//             prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
//         );

//     /* --------------------------------------------------------
//        Build params
//     -------------------------------------------------------- */
//     const buildParams = (p = page, size = pageSize) => {
//         const params = new URLSearchParams();
//         if (searchTerm.trim()) params.append('search', searchTerm.trim());
//         if (searchOffer) params.append('property_offer', searchOffer);
//         params.append('page', p);
//         params.append('page_size', size);
//         return params;
//     };
//     const buildQueryString = () => `?${buildParams().toString()}`;

//     /* --------------------------------------------------------
//        Fetch
//     -------------------------------------------------------- */
//     const fetchListings = async (queryString = "") => {
//         controllerRef.current?.abort();
//         const controller = new AbortController();
//         controllerRef.current = controller;
//         const myRequest = ++requestId.current;

//         setLoading(true);
//         setError(null);

//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) {
//                 toast.error('Please login to view Agent Listings');
//                 setLoading(false);
//                 window.location.href = '/login';
//                 return;
//             }

//             const response = await fetch(`${BASE}/api/crm-agent-listings/${queryString}`, {
//                 method: "GET",
//                 signal: controller.signal,
//                 headers: {
//                     "Content-Type": "application/json",
//                     "Authorization": `Bearer ${token}`,
//                 },
//             });

//             if (!response.ok) {
//                 if (response.status === 401) {
//                     toast.error('Session expired. Please login again.');
//                     localStorage.removeItem('access_token');
//                     window.location.href = '/login';
//                 } else if (response.status === 404) {
//                     setPage((p) => Math.max(1, p - 1));
//                     return;
//                 } else {
//                     toast.error('Failed to load Agent Listings');
//                 }
//                 throw new Error(`HTTP error! status: ${response.status}`);
//             }

//             const data = await response.json();
//             if (myRequest !== requestId.current) return;

//             if (Array.isArray(data)) {
//                 setListings(data);
//                 setTotalCount(data.length);
//             } else {
//                 setListings(Array.isArray(data.listings) ? data.listings : []);
//                 setTotalCount(data.count ?? 0);
//             }
//         } catch (err) {
//             if (err.name === 'AbortError') return;
//             if (myRequest !== requestId.current) return;
//             setError('Failed to load Agent Listings');
//             console.error('Error fetching agent listings:', err);
//         } finally {
//             if (myRequest === requestId.current) {
//                 setLoading(false);
//                 setInitialLoading(false);
//             }
//         }
//     };

//     const refreshListings = () => fetchListings(buildQueryString());

//     /* --------------------------------------------------------
//        Effects
//     -------------------------------------------------------- */
//     useEffect(() => {
//         const t = setTimeout(() => fetchListings(buildQueryString()), 400);
//         return () => clearTimeout(t);
//     }, [page, pageSize, searchTerm, searchOffer]);

//     useEffect(() => {
//         setSelectedIds([]);
//     }, [searchTerm, searchOffer, page, pageSize]);

//     useEffect(() => () => controllerRef.current?.abort(), []);

//     const handlePageChange = (p) => {
//         setPage(p);
//         window.scrollTo({ top: 0, behavior: 'smooth' });
//     };
//     const handlePageSizeChange = (s) => {
//         setPageSize(s);
//         setPage(1);
//     };

//     const refreshAfterRemoval = (removedCount) => {
//         if (removedCount >= listings.length && page > 1) setPage((p) => p - 1);
//         else refreshListings();
//     };

//     /* --------------------------------------------------------
//        Delete
//     -------------------------------------------------------- */
//     const confirmDelete = (listing) => {
//         if (!canDelete) return toast.error("You don't have permission to delete listings.");
//         setDeleteConfirm(listing);
//     };

//     const handleDeleteListing = async () => {
//         if (!deleteConfirm) return;
//         const id = deleteConfirm.id;
//         setDeletingId(id);
//         try {
//             const token = localStorage.getItem('access_token');
//             const response = await fetch(`${BASE}/api/crm-agent-listings/${id}/delete/`, {
//                 method: "DELETE",
//                 headers: { "Authorization": `Bearer ${token}` },
//             });

//             if (!response.ok) {
//                 toast.error('Failed to delete Agent Listing');
//                 return;
//             }

//             toast.success('✅ Listing deleted successfully!');
//             setSelectedIds((prev) => prev.filter((x) => x !== id));
//             setDeleteConfirm(null);
//             refreshAfterRemoval(1);
//         } catch (err) {
//             console.error(err);
//             toast.error('Server connection error');
//         } finally {
//             setDeletingId(null);
//         }
//     };

//     /* --------------------------------------------------------
//        Modal handlers
//     -------------------------------------------------------- */
//     const handleOpenCreate = () => {
//         if (!canCreate) return toast.error("You don't have permission to create listings.");
//         setSelectedListing(null);
//         setShowAddEditModal(true);
//     };

//     const handleOpenEdit = (listing) => {
//         if (!canUpdate) return toast.error("You don't have permission to edit listings.");
//         setSelectedListing(listing);
//         setShowAddEditModal(true);
//     };

//     const handleCloseModals = () => {
//         setShowAddEditModal(false);
//         setSelectedListing(null);
//         setDeleteConfirm(null);
//     };

//     const clearFilters = () => {
//         setSearchTerm("");
//         setSearchOffer("");
//         setPage(1);
//     };

//     /* --------------------------------------------------------
//        PDF Export — selected records only
//     -------------------------------------------------------- */
//     const getSelectedListings = () =>
//         listings.filter((l) => selectedIds.includes(l.id));

//     const handleExportPDF = async () => {
//         if (selectedIds.length === 0) {
//             return toast.error("Please select at least one row to export.");
//         }

//         setIsGeneratingPdf(true);
//         const toastId = toast.loading("Generating PDF...");

//         try {
//             const records = getSelectedListings();
//             if (records.length === 0) throw new Error("No records");

//             setExportListings(records);
//             await new Promise((r) =>
//                 requestAnimationFrame(() => requestAnimationFrame(r))
//             );
//             toast.update(toastId, { render: "Generating PDF..." });

//             const node = pdfRef.current;
//             if (!node) throw new Error("PDF template not mounted");
//             if (document.fonts?.ready) await document.fonts.ready;

//             const canvas = await html2canvas(node, {
//                 scale: 2,
//                 useCORS: true,
//                 backgroundColor: "#ffffff",
//                 windowWidth: PDF_PAGE_W,
//             });

//             const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
//             const pageW = pdf.internal.pageSize.getWidth();
//             const pageH = pdf.internal.pageSize.getHeight();

//             let w = pageW;
//             let h = (canvas.height * w) / canvas.width;

//             if (h <= pageH) {
//                 pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w, h);
//             } else {
//                 const imgData = canvas.toDataURL("image/jpeg", 0.92);
//                 let y = 0;
//                 let remaining = h;
//                 while (remaining > 0) {
//                     const sliceH = Math.min(pageH, remaining);
//                     pdf.addImage(imgData, "JPEG", 0, -y, w, h);
//                     remaining -= sliceH;
//                     y += sliceH;
//                     if (remaining > 0) pdf.addPage();
//                 }
//             }

//             pdf.setFontSize(9);
//             pdf.setTextColor(120);
//             pdf.text(
//                 `Generated: ${new Date().toLocaleString("en-GB")}`,
//                 pageW / 2,
//                 pageH - 4,
//                 { align: "center" }
//             );

//             pdf.save(`Agent_Listings_${new Date().toISOString().slice(0, 10)}.pdf`);
//             toast.update(toastId, {
//                 render: `✅ PDF downloaded! (${records.length} records)`,
//                 type: "success",
//                 isLoading: false,
//                 autoClose: 3000,
//             });
//         } catch (err) {
//             console.error("PDF error:", err);
//             toast.update(toastId, {
//                 render: "❌ Failed to generate PDF",
//                 type: "error",
//                 isLoading: false,
//                 autoClose: 4000,
//             });
//         } finally {
//             setExportListings(null);
//             setIsGeneratingPdf(false);
//         }
//     };

//     /* --------------------------------------------------------
//        Loading / Error screens
//     -------------------------------------------------------- */
//     if (initialLoading) {
//         return (
//             <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-5">
//                 <div className="w-12 h-12 border-4 border-[#f8f7f5] border-t-[#4285F4] rounded-full animate-spin"></div>
//                 <p className="text-[#4285F4] text-lg font-extrabold">Loading Agent Listings...</p>
//             </div>
//         );
//     }

//     if (error) {
//         return (
//             <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-4 p-5 text-center">
//                 <span className="text-5xl">⚠️</span>
//                 <p className="text-red-500 text-lg font-extrabold">{error}</p>
//                 <button
//                     className="bg-[#4285F4] text-white px-8 py-3 rounded-lg font-extrabold transition-colors hover:bg-blue-600"
//                     onClick={refreshListings}
//                 >
//                     Retry
//                 </button>
//             </div>
//         );
//     }

//     const paginationBar = (
//         <Pagination
//             page={page}
//             pageSize={pageSize}
//             totalCount={totalCount}
//             loading={loading}
//             onPageChange={handlePageChange}
//             onPageSizeChange={handlePageSizeChange}
//         />
//     );

//     /* --------------------------------------------------------
//        Render
//     -------------------------------------------------------- */
//     return (
//         <div dir="ltr" className="min-h-screen bg-white py-10 px-5 md:py-12 md:px-8 lg:py-8 lg:px-6 font-sans relative pb-24">
//             <ToastContainer position="top-right" theme="light" />

//             {/* HEADER */}
//             <div className="flex flex-col xl:flex-row justify-between items-center max-w-full mx-auto mb-6 md:mb-8 gap-4">
//                 <div className="text-center xl:text-left">
//                     <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 tracking-wide flex items-center justify-center xl:justify-start gap-3">
//                         <FaUserShield className="text-[#4285F4]" /> Agent Listings Summary
//                     </h2>
//                     <div className="flex items-center justify-center xl:justify-start gap-2 mt-2">
//                         {canViewAll ? (
//                             <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2 py-1 rounded-md border border-blue-100">
//                                 Viewing: All
//                             </span>
//                         ) : (
//                             <span className="bg-orange-50 text-orange-600 text-xs font-bold px-2 py-1 rounded-md border border-orange-100 flex items-center gap-1">
//                                 <FiLock size={10} /> Viewing: Only My
//                             </span>
//                         )}
//                     </div>
//                 </div>

//                 <div className="flex flex-wrap items-center justify-center xl:justify-end gap-3 w-full xl:w-auto">
//                     <div className="flex bg-[#f8f7f5] p-1.5 rounded-lg border border-gray-200 shadow-sm">
//                         <button
//                             onClick={() => setViewMode("cards")}
//                             className={`p-2 rounded-md transition-all ${viewMode === "cards" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
//                         >
//                             <FiGrid size={18} />
//                         </button>
//                         <button
//                             onClick={() => setViewMode("table")}
//                             className={`p-2 rounded-md transition-all ${viewMode === "table" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
//                         >
//                             <FiList size={18} />
//                         </button>
//                     </div>

//                     {/* ✅ PDF EXPORT BUTTON */}
//                     <button
//                         onClick={handleExportPDF}
//                         disabled={isGeneratingPdf || selectedIds.length === 0}
//                         title={
//                             selectedIds.length === 0
//                                 ? "Select rows first to export"
//                                 : "Export selected rows to PDF"
//                         }
//                         className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-bold text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
//                     >
//                         <FaFilePdf className="text-red-600" />
//                         {isGeneratingPdf
//                             ? "Generating..."
//                             : `Export PDF${selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}`}
//                     </button>

//                     <button
//                         className={`flex items-center justify-center gap-2 px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 whitespace-nowrap ${
//                             canCreate
//                                 ? "bg-[#a47d52] text-white hover:bg-blue-600 hover:shadow-lg hover:-translate-y-0.5"
//                                 : "bg-gray-300 text-gray-500 cursor-not-allowed"
//                         }`}
//                         onClick={handleOpenCreate}
//                     >
//                         <FaPlus /> Add Listing
//                     </button>
//                 </div>
//             </div>

//             {/* SEARCH BAR */}
//             <div className="max-w-full mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
//                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                     <div className="relative">
//                         <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
//                         <input
//                             type="text"
//                             placeholder="Search title, zone, owner phone, location..."
//                             value={searchTerm}
//                             onChange={(e) => {
//                                 setSearchTerm(e.target.value);
//                                 setPage(1);
//                             }}
//                             className={INPUT_CLASS}
//                         />
//                     </div>

//                     <select
//                         value={searchOffer}
//                         onChange={(e) => {
//                             setSearchOffer(e.target.value);
//                             setPage(1);
//                         }}
//                         className={SELECT_CLASS}
//                     >
//                         <option value="">Offer (All)</option>
//                         <option value="sale">Sale</option>
//                         <option value="rent">Rent</option>
//                         <option value="rent_and_sale">Rent and Sale</option>
//                     </select>
//                 </div>

//                 <div className="mt-3 flex flex-wrap items-center gap-3">
//                     <button
//                         onClick={clearFilters}
//                         disabled={activeFilterCount === 0}
//                         className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
//                     >
//                         <FiX /> Clear{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
//                     </button>

//                     <span className="ml-auto flex items-center gap-2 text-xs font-bold text-gray-500">
//                         {loading && <span className="w-4 h-4 border-2 border-[#4285F4] border-t-transparent rounded-full animate-spin"></span>}
//                         {totalCount} {totalCount === 1 ? "record" : "records"}
//                     </span>
//                 </div>
//             </div>

//             <hr className="border-t-2 border-gray-100 max-w-full mx-auto mb-8" />

//             {/* CONTENT */}
//             {listings.length === 0 ? (
//                 <div className="flex flex-col justify-center items-center gap-4 p-10 text-center bg-[#f8f7f5] rounded-2xl border border-gray-100 max-w-3xl mx-auto shadow-sm">
//                     <span className="text-6xl">🏢</span>
//                     <h3 className="text-2xl font-extrabold text-gray-800">No Agent Listings Found</h3>
//                     <p className="text-gray-500">Try adjusting your search filters or add a new listing.</p>
//                 </div>
//             ) : viewMode === "cards" ? (
//                 /* ---------------- CARD VIEW ---------------- */
//                 <div className={`max-w-full mx-auto animate-fadeIn transition-opacity ${loading ? "opacity-60" : ""}`}>
//                     <div className="mb-4 flex flex-wrap items-center gap-4 bg-gray-50 w-fit px-4 py-2 rounded-lg border border-gray-200">
//                         <div className="flex items-center gap-2">
//                             <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
//                             <span className="text-sm font-bold text-gray-700 cursor-pointer" onClick={handleSmartSelectAll}>Select Page</span>
//                         </div>
//                         <span className="text-sm font-bold text-[#4285F4]">({selectedIds.length} Selected)</span>
//                         {selectedIds.length > 0 && (
//                             <button onClick={() => setSelectedIds([])} className="text-xs font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors">Clear selection</button>
//                         )}
//                     </div>

//                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
//                         {listings.map((item) => (
//                             <div
//                                 key={item.id}
//                                 className={`bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border relative group ${
//                                     selectedIds.includes(item.id)
//                                         ? "border-[#4285F4] ring-1 ring-[#4285F4]"
//                                         : "border-gray-100"
//                                 }`}
//                             >
//                                 <div className="absolute top-4 left-4 z-20">
//                                     <input
//                                         type="checkbox"
//                                         checked={selectedIds.includes(item.id)}
//                                         onChange={() => toggleSelectRow(item.id)}
//                                         className="w-5 h-5 text-[#4285F4] rounded border-gray-300 focus:ring-[#4285F4] cursor-pointer shadow-sm bg-white"
//                                     />
//                                 </div>
//                                 <div className="absolute top-4 right-4 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
//                                     <button
//                                         onClick={() => handleOpenEdit(item)}
//                                         className={`p-2 rounded-full shadow transition-colors ${
//                                             canUpdate ? "bg-white/90 text-gray-600 hover:bg-[#4285F4] hover:text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"
//                                         }`}
//                                     >
//                                         <MdModeEdit size={18} />
//                                     </button>
//                                     <button
//                                         onClick={() => confirmDelete(item)}
//                                         className={`p-2 rounded-full shadow transition-colors ${
//                                             canDelete ? "bg-white/90 text-red-500 hover:bg-red-500 hover:text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"
//                                         }`}
//                                     >
//                                         <MdDeleteForever size={18} />
//                                     </button>
//                                 </div>

//                                 <div className="p-6 pt-10 flex flex-col h-full">
//                                     <div className="flex justify-between items-start mb-4">
//                                         <div className="w-14 h-14 rounded-full bg-[#f8f7f5] flex items-center justify-center border border-[#4285F4]/20 group-hover:bg-[#4285F4]/10 transition-colors">
//                                             <FiHome className="text-[#4285F4]" size={28} />
//                                         </div>
//                                     </div>

//                                     <h3 className="text-xl font-bold text-gray-800 mb-1 truncate" title={item.title || 'Untitled'}>
//                                         {item.title || 'Untitled Listing'}
//                                     </h3>

//                                     <div className="mb-4 flex flex-wrap gap-2">
//                                         {item.property_offer && (
//                                             <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
//                                                 <FaTag className="text-emerald-600" /> {OFFER_LABELS[item.property_offer] || item.property_offer}
//                                             </span>
//                                         )}
//                                         {item.bedrooms != null && (
//                                             <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-md">
//                                                 <FaBed className="text-blue-600" /> {item.bedrooms} BR
//                                             </span>
//                                         )}
//                                         {item.zone && (
//                                             <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded-md">
//                                                 <FaMapMarkerAlt className="text-gray-400" /> {item.zone}
//                                             </span>
//                                         )}
//                                     </div>

//                                     <div className="space-y-3 mt-auto pt-4 border-t border-gray-50">
//                                         {item.owner_phone && (
//                                             <div className="flex items-center gap-3 text-sm text-gray-600">
//                                                 <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
//                                                     <FiPhone className="text-[#4285F4]" size={12} />
//                                                 </div>
//                                                 <span className="truncate font-medium">{item.owner_phone}</span>
//                                             </div>
//                                         )}

//                                         {item.listing_source_name && (
//                                             <div className="flex items-center gap-3 text-sm text-gray-600">
//                                                 <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
//                                                     <FiUser className="text-[#4285F4]" size={12} />
//                                                 </div>
//                                                 <span className="truncate font-medium">{item.listing_source_name}</span>
//                                             </div>
//                                         )}

//                                         {item.location_text && (
//                                             <div className="flex items-center gap-3 text-sm text-gray-600">
//                                                 <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
//                                                     <FiMapPin className="text-[#4285F4]" size={12} />
//                                                 </div>
//                                                 <span className="truncate font-medium" title={item.location_text}>
//                                                     {item.location_text}
//                                                 </span>
//                                             </div>
//                                         )}

//                                         {item.location_url && (
//                                             <div className="flex items-center gap-3 text-sm text-gray-600">
//                                                 <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0">
//                                                     <FiLink className="text-[#4285F4]" size={12} />
//                                                 </div>
//                                                 <a
//                                                     href={item.location_url}
//                                                     target="_blank"
//                                                     rel="noopener noreferrer"
//                                                     className="truncate font-medium text-[#4285F4] hover:underline"
//                                                 >
//                                                     View on map
//                                                 </a>
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>
//                             </div>
//                         ))}
//                     </div>

//                     <div className="mt-6 rounded-xl border border-gray-100 overflow-hidden">
//                         {paginationBar}
//                     </div>
//                 </div>
//             ) : (
//                 /* ---------------- TABLE VIEW ---------------- */
//                 <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden max-w-full mx-auto animate-fadeIn transition-opacity ${loading ? "opacity-60" : ""}`}>
//                     <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-wrap items-center gap-4">
//                         <div className="flex items-center gap-2">
//                             <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
//                             <span className="text-sm font-bold text-gray-700 cursor-pointer" onClick={handleSmartSelectAll}>Select Page</span>
//                         </div>
//                         {selectedIds.length > 0 && <span className="text-sm font-bold text-[#4285F4] bg-blue-50 px-2 py-1 rounded">{selectedIds.length} Selected</span>}
//                         {selectedIds.length > 0 && (
//                             <button onClick={() => setSelectedIds([])} className="text-xs font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors">Clear selection</button>
//                         )}
//                     </div>

//                     <div className="relative">
//                         <div className="absolute inset-y-0 left-0 w-14 z-20 pointer-events-none">
//                             {canScrollLeft && (
//                                 <button type="button" onClick={() => scrollTableBy(-1)} className="pointer-events-auto sticky top-[45vh] ml-2 flex items-center justify-center w-11 h-11 rounded-full bg-gray-500/70 hover:bg-gray-600/80 shadow-lg backdrop-blur-sm transition-all">
//                                     <FiChevronLeft size={26} color="#f8f7f5" />
//                                 </button>
//                             )}
//                         </div>
//                         <div className="absolute inset-y-0 right-0 w-14 z-20 pointer-events-none">
//                             {canScrollRight && (
//                                 <button type="button" onClick={() => scrollTableBy(1)} className="pointer-events-auto sticky top-[45vh] ml-auto mr-2 flex items-center justify-center w-11 h-11 rounded-full bg-gray-500/70 hover:bg-gray-600/80 shadow-lg backdrop-blur-sm transition-all">
//                                     <FiChevronRight size={26} color="#f8f7f5" />
//                                 </button>
//                             )}
//                         </div>

//                         <div ref={tableScrollRef} onScroll={updateScrollButtons} className="overflow-x-auto custom-scrollbar pb-2">
//                             <table className="w-full text-left border-collapse min-w-max">
//                                 <thead className="bg-[#f8f7f5] border-b border-gray-200">
//                                     <tr>
//                                         <th className="px-4 py-4 w-12 text-center">
//                                             <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
//                                         </th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Title</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Offer</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Bedrooms</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Zone</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Area</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Owner Phone</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Source</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Location URL</th>
//                                         <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
//                                     </tr>
//                                 </thead>
//                                 <tbody className="divide-y divide-gray-100">
//                                     {listings.map((item) => (
//                                         <tr key={item.id} className={`transition-colors ${selectedIds.includes(item.id) ? 'bg-blue-50/50' : 'hover:bg-gray-50'}`}>
//                                             <td className="px-4 py-4 text-center">
//                                                 <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelectRow(item.id)} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
//                                             </td>
//                                             <td className="px-6 py-4">
//                                                 <div className="flex items-center gap-3">
//                                                     <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-[#4285F4]/20 shrink-0">
//                                                         <FiHome className="text-[#4285F4]" size={18} />
//                                                     </div>
//                                                     <div className="flex flex-col">
//                                                         <span className="font-bold text-gray-800">{item.title || '—'}</span>
//                                                     </div>
//                                                 </div>
//                                             </td>
//                                             <td className="px-6 py-4">
//                                                 {item.property_offer ? (
//                                                     <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700">
//                                                         <FaTag size={10} />
//                                                         {OFFER_LABELS[item.property_offer] || item.property_offer}
//                                                     </span>
//                                                 ) : (
//                                                     <span className="text-gray-400">—</span>
//                                                 )}
//                                             </td>
//                                             <td className="px-6 py-4">
//                                                 {item.bedrooms != null ? (
//                                                     <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-700">
//                                                         <FaBed size={10} /> {item.bedrooms}
//                                                     </span>
//                                                 ) : (
//                                                     <span className="text-gray-400">—</span>
//                                                 )}
//                                             </td>
//                                             <td className="px-6 py-4 text-sm text-gray-600">
//                                                 {item.zone || '—'}
//                                             </td>

//                                             {/* ✅ AREA (was Created) */}
//                                             <td className="px-6 py-4 text-sm text-gray-600 max-w-[200px] truncate" title={item.location_text || ''}>
//                                                 {item.location_text || '—'}
//                                             </td>

//                                             <td className="px-6 py-4 text-sm text-gray-600">
//                                                 {item.owner_phone || '—'}
//                                             </td>

//                                             <td className="px-6 py-4">
//                                                 <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 bg-white px-2.5 py-1 rounded-md shadow-sm border border-gray-200">
//                                                     <FaUserShield className="text-gray-400" />
//                                                     {item.listing_source_name || 'Unassigned'}
//                                                 </span>
//                                             </td>

//                                             {/* ✅ LOCATION URL preview */}
//                                             <td className="px-6 py-4 max-w-[200px]">
//                                                 {item.location_url ? (
//                                                     <a
//                                                         href={item.location_url}
//                                                         target="_blank"
//                                                         rel="noopener noreferrer"
//                                                         className="inline-flex items-center gap-1 text-[#4285F4] hover:underline text-xs font-medium"
//                                                         title={item.location_url}
//                                                     >
//                                                         <FiLink size={11} />
//                                                         <span className="truncate max-w-[140px]">
//                                                             {item.location_url.replace(/^https?:\/\//, '').slice(0, 30)}
//                                                             {item.location_url.length > 30 ? "…" : ""}
//                                                         </span>
//                                                     </a>
//                                                 ) : (
//                                                     <span className="text-gray-400 text-xs">—</span>
//                                                 )}
//                                             </td>

//                                             <td className="px-6 py-4 text-right">
//                                                 <div className="flex items-center justify-end gap-2">
//                                                     <button
//                                                         onClick={() => handleOpenEdit(item)}
//                                                         className={`p-2 rounded-lg transition-colors ${
//                                                             canUpdate ? "text-gray-400 hover:text-[#4285F4] hover:bg-[#4285F4]/10" : "text-gray-300 cursor-not-allowed"
//                                                         }`}
//                                                         title="Edit"
//                                                     >
//                                                         <MdModeEdit size={18} />
//                                                     </button>
//                                                     <button
//                                                         onClick={() => confirmDelete(item)}
//                                                         className={`p-2 rounded-lg transition-colors ${
//                                                             canDelete ? "text-gray-400 hover:text-red-500 hover:bg-red-50" : "text-gray-300 cursor-not-allowed"
//                                                         }`}
//                                                         title="Delete"
//                                                     >
//                                                         <MdDeleteForever size={18} />
//                                                     </button>
//                                                 </div>
//                                             </td>
//                                         </tr>
//                                     ))}
//                                 </tbody>
//                             </table>
//                         </div>
//                     </div>

//                     {paginationBar}
//                 </div>
//             )}

//             {/* FLOATING BULK ACTIONS BAR */}
//             {selectedIds.length > 0 && (
//                 <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e3a8a] text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-6 animate-slideUp">
//                     <div className="flex items-center gap-2 border-r border-white/20 pr-6">
//                         <FiCheckSquare size={20} className="text-blue-300" />
//                         <span className="font-bold whitespace-nowrap">{selectedIds.length} Selected</span>
//                     </div>
//                     <div className="flex items-center gap-3">
//                         <button
//                             onClick={handleExportPDF}
//                             disabled={isGeneratingPdf}
//                             className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg font-bold text-sm transition-colors disabled:opacity-50"
//                         >
//                             {isGeneratingPdf ? (
//                                 <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
//                             ) : (
//                                 <FaFilePdf size={16} />
//                             )}
//                             Export PDF
//                         </button>
//                     </div>
//                     <button
//                         onClick={() => setSelectedIds([])}
//                         className="ml-2 p-1 hover:bg-white/10 rounded-full transition-colors text-gray-300 hover:text-white"
//                     >
//                         <MdClose size={20} />
//                     </button>
//                 </div>
//             )}

//             {/* MODALS */}
//             {showAddEditModal && (
//                 <AddAgentListingSummary
//                     listing={selectedListing}
//                     onClose={handleCloseModals}
//                     onSuccess={() => {
//                         handleCloseModals();
//                         refreshListings();
//                     }}
//                 />
//             )}

//             {deleteConfirm && (
//                 <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
//                     <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
//                         <div className="flex justify-center pt-6 pb-4">
//                             <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100">
//                                 <FiAlertTriangle className="text-red-500" size={32} />
//                             </div>
//                         </div>
//                         <div className="px-6 pb-6">
//                             <h3 className="text-xl font-extrabold text-gray-800 mb-2">Confirm Delete</h3>
//                             <p className="text-sm text-gray-500 mb-6">
//                                 Are you sure you want to delete{" "}
//                                 <span className="font-bold text-gray-800">
//                                     "{deleteConfirm.title || `Listing #${deleteConfirm.id}`}"
//                                 </span>
//                                 ? This action cannot be undone.
//                             </p>
//                             <div className="flex gap-3">
//                                 <button
//                                     onClick={() => setDeleteConfirm(null)}
//                                     disabled={deletingId === deleteConfirm.id}
//                                     className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50"
//                                 >
//                                     Cancel
//                                 </button>
//                                 <button
//                                     onClick={handleDeleteListing}
//                                     disabled={deletingId === deleteConfirm.id}
//                                     className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
//                                 >
//                                     {deletingId === deleteConfirm.id ? (
//                                         <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
//                                     ) : (
//                                         <MdDeleteForever size={18} />
//                                     )}
//                                     Delete
//                                 </button>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* PDF TEMPLATE — only rendered when exporting */}
//             {exportListings && <PdfExportTemplate ref={pdfRef} listings={exportListings} />}
//         </div>
//     );
// };



// export default AgentListingSummary;