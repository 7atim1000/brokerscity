import React, { useEffect, useState, useRef, forwardRef } from "react";
import { useNavigate } from "react-router-dom"; // ✅ Added for Back button
import toast from "react-hot-toast";
import { Toaster } from "react-hot-toast";

import { CiEdit } from "react-icons/ci";
import { MdDeleteForever, MdPictureAsPdf } from "react-icons/md";
import {
    FiEye,
    FiPlus,
    FiSearch,
    FiRefreshCw,
    FiGrid,
    FiList,
    FiUser,
    FiHome,
    FiDollarSign,
    FiCreditCard,
    FiTag,
    FiBriefcase,
    FiCheckCircle,
    FiClock,
    FiXCircle,
    FiArrowLeft, // ✅ Added for Back button
} from "react-icons/fi";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logo from "../../assets/images/logogo-removebg-old.png";

import AddMonthlyPayment from "../../components/ar/rent/AddMonthlyPayment";
import DetailRent from "../../components/ar/rent/DetailRent";
import RentAddEdit from "../../components/ar/rent/RentAddEdit";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* =============================================================
   HIDDEN PDF RENDER TARGET FOR RENTS LIST (ADCP Style)
============================================================= */
const PdfRenderTarget = forwardRef(({ rents, generatedAt }, ref) => {
    const formatDate = (d) => d ? d : "—";
    const formatAmount = (a) => Number(a || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const totalUnitPrice = rents.reduce((sum, r) => sum + Number(r.unit_price || 0), 0);
    
    const uniqueCategories = [...new Set(rents.map(r => r.unit_category).filter(Boolean))].join(", ");

    return (
        <div
            ref={ref}
            dir="ltr" 
            lang="en"
            data-pdf-root="true"
            style={{
                width: "1123px", // A4 Landscape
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
            {/* ✅ TOP LOGO & TITLE */}
            <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", marginBottom: "5px" }}>
                <img className='scale-150' src={logo} alt="Logo" crossOrigin="anonymous" style={{ marginTop: "-45px", height: "160px", objectFit: "contain" }} />
            </div>

            {/* ✅ TITLE */}
            <div style={{ textAlign: "center", marginBottom: "20px", marginTop: "-85px" }}>
                <h1 style={{ fontSize: "23px", fontWeight: "bold", margin: 0, color: "#000" }}>
                    Property List Report (LandLord)
                </h1>
            </div>

            {/* ✅ PROPERTY SUMMARY DETAILS */}
            <div style={{ marginBottom: "25px", fontSize: "14px", lineHeight: "1.8" }}>
                <div style={{ display: "flex" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Category</span>
                    <span>{uniqueCategories || "—"}</span>
                </div>
                <div style={{ display: "flex" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Generated On</span>
                    <span>{generatedAt}</span>
                </div>
                <div style={{ display: "flex" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Total Contracts</span>
                    <span>{rents.length}</span>
                </div>
                
                <div style={{ display: "flex", marginTop: "8px", alignItems: "center" }}>
                    <span style={{ fontWeight: "bold", width: "150px" }}>Total Projected Rent</span>
                    <span style={{ fontWeight: "bold", fontSize: "15px" }}>
                        AED <span style={{ textDecoration: "underline" }}>{formatAmount(totalUnitPrice)}</span>
                    </span>
                </div>
            </div>

            {/* ✅ TABLE DESIGN */}
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", fontFamily: "Arial, sans-serif", direction: "ltr" }}>
                <colgroup>
                    <col style={{ width: "70px" }} />  {/* Unit # Column */}
                    <col style={{ width: "220px" }} /> {/* Tenant Name Column */}
                    <col style={{ width: "120px" }} /> {/* Unit Type Column */}
                    <col style={{ width: "100px" }} /> {/* Start Date Column */}
                    <col style={{ width: "100px" }} /> {/* End Date Column */}
                    <col style={{ width: "120px" }} /> {/* Projected Rent Column */}
                    <col style={{ width: "120px" }} /> {/* Installment Amt Column */}
                </colgroup>
                <thead>
                    <tr style={{ backgroundColor: "#1e3a8a" }}>
                         
                        <th style={thPdf}>
                          <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                            Unit #
                          </div>
                        </th>
                        
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              Tenant Name
                          </div>
                        </th>
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              Unit Type
                          </div>
                        </th>
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              Rooms No
                          </div>
                        </th>
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              Start Date
                            </div>
                        </th>
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              End Date
                            </div>
                        </th>
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              Rent Amount
                            </div>
                        </th>
                        <th style={thPdf}>
                            <div className="flex items-center justify-center pb-3 w-full text-center text-white">
                              Installment Amt
                            </div>
                        </th>
                    </tr>
                </thead>
                
                <tbody>
                    {rents.map((r, index) => (
                        <tr key={r.id} style={{ backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F9FAFB" }}>
                            
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {r.unit_display || "—"}
                                </div>
                            </td>
                            
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {r.tenant_name || "—"}
                                </div>
                            </td>
                            
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {r.unit_type || "—"}
                                </div>
                            </td>
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {r.unit_kind || "—"}
                                </div>
                            </td>
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {formatDate(r.start_date)}
                                </div>
                            </td>
                            
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {formatDate(r.end_date)}
                                </div>
                            </td>
                            
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {formatAmount(r.unit_price)}
                                </div>
                            </td>
                            
                            <td style={tdPdf}>
                                <div className="flex items-center justify-center pb-4 w-full text-center">
                                    {formatAmount(r.installment_amount)}
                                </div>
                            </td>
                            
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* ✅ FOOTER */}
            <div style={{ marginTop: "30px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#4b5563", borderTop: "1px solid #e5e7eb", paddingTop: "10px" }}>
                <div>
                    Generated On: {generatedAt}
                </div>
                <div style={{ textAlign: "right", fontWeight: "bold" }}>
                    TOTAL: AED {formatAmount(totalUnitPrice)}
                </div>
            </div>
        </div>
    );
});
PdfRenderTarget.displayName = "PdfRenderTarget";

// ✅ STYLES: Gray-500 borders (#6b7280), middle aligned, centered text
const thPdf = { 
    border: "1px solid #000",
    margin: "1px 1px", 
    fontSize: 12, 
    fontWeight: "bold", 
    color: "#fff", 
    textAlign: "center",         
    verticalAlign: "middle",     
    whiteSpace: "nowrap",
    height: "30px"  
};

const tdPdf = { 
    border: "1px solid #000",
    margin: "1px 1px", 
    fontSize: 14,
    color: "#000", 
    textAlign: "center",         
    verticalAlign: "top",     
    wordBreak: "break-word",
    height: "30px"               
};


/* =============================================================
   MAIN COMPONENT
============================================================= */
const RentList = () => {
    const navigate = useNavigate(); // ✅ Added hook for back button

    const [rents, setRents] = useState([]);
    const [loading, setLoading] = useState(false);

    const [showAddModal, setShowAddModal] = useState(false);
    const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const [selectedRent, setSelectedRent] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"

    // PDF State
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const renderRef = useRef(null);
    const isGeneratingRef = useRef(false);

    const scrollContainerRef = useRef(null);

    // ✅ NEW: Horizontal scroll arrow visibility state
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    /* =========================================================
       FETCH RENTS
    ========================================================= */
    const fetchRents = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("access_token");
            if (!token) return toast.error("يرجى تسجيل الدخول");

            const response = await fetch(`${BASE}/api/rents/`, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) throw new Error("فشل تحميل العقود");

            const data = await response.json();
            let rentsData = Array.isArray(data) ? data : (data.results || data.rents || []);
            
            // ✅ CHANGED TO DESCENDING ORDER (Newest first)
            rentsData.sort((a, b) => b.id - a.id); 

            setRents(rentsData);
        } catch (error) {
            toast.error("❌ حدث خطأ أثناء جلب العقود");
        } finally {
            setLoading(false);
        }
    };

    // ✅ Performance Fix: Removed the font loading block from initial useEffect.
    // The page will now render instantly. Fonts load on-demand when generating the PDF.
    useEffect(() => {
        fetchRents();
    }, []);

    /* =========================================================
       DELETE
    ========================================================= */
    const handleDelete = async (id) => {
        if (!window.confirm("هل أنت متأكد من حذف هذا العقد؟")) return;
        try {
            const token = localStorage.getItem("access_token");
            const response = await fetch(`${BASE}/api/rents/${id}/delete/`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!response.ok) throw new Error("فشل الحذف");
            toast.success("✅ تم حذف العقد");
            fetchRents();
        } catch (error) {
            toast.error("❌ حدث خطأ أثناء الحذف");
        }
    };

    /* =========================================================
       MODAL HANDLERS
    ========================================================= */
    const handleAdd = () => { setSelectedRent(null); setShowAddModal(true); };
    const handleEdit = (rent) => { setSelectedRent(rent); setShowAddModal(true); };
    const handleDetails = (rent) => { setSelectedRent(rent); setShowDetailModal(true); };
    const handleAddPayment = (rent) => { setSelectedRent(rent); setShowAddPaymentModal(true); };
    const handleModalClose = () => {
        setShowAddModal(false);
        setShowAddPaymentModal(false);
        setShowDetailModal(false);
        setSelectedRent(null);
    };
    const handleSuccess = () => fetchRents();

    /* =========================================================
       HELPERS
    ========================================================= */
    const getTenantName = (r) => r?.tenant_name || r?.rental_name?.name || "-";
    const getUnitDisplay = (r) => r?.unit_display || r?.unit_name?.name || "-";
    const getUnitCategory = (r) => r?.unit_category || "-";
    const getUnitOwner = (r) => r?.unit_owner || "-";
    const getUnitType = (r) => r?.unit_type || "-"; 

    const formatAmount = (a) => Number(a || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatInteger = (a) => Number(a || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

    const getDaysRemaining = (endDate) => {
        if (!endDate) return 9999;
        const today = new Date();
        const end = new Date(endDate);
        return Math.ceil((end - today) / (1000 * 60 * 60 * 24));
    };

    const getStatusLabel = (rent) => {
        const today = new Date();
        const start = rent.start_date ? new Date(rent.start_date) : null;
        const end = rent.end_date ? new Date(rent.end_date) : null;

        if (start && end) {
            if (today < start) return "لم يبدأ";
            else if (today > end) return "منتهي";
            else if (getDaysRemaining(rent.end_date) <= 90) return "قارب على الانتهاء";
            else return "نشط";
        }
        return "غير معروف";
    };

    const getStatusBadge = (rent) => {
        const label = getStatusLabel(rent);
        let className = "bg-gray-100 text-gray-700";
        if (label === "لم يبدأ") className = "bg-yellow-100 text-yellow-700";
        else if (label === "منتهي") className = "bg-red-100 text-red-700";
        else if (label === "نشط") className = "bg-green-100 text-green-700";
        else if (label === "قارب على الانتهاء") className = "bg-yellow-100 text-yellow-700"; 
        return <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${className}`}>{label}</span>;
    };

    // ✅ UPDATED: Active (نشط) rows now get bg-green-100 / hover:bg-green-200
    const getRowBgColor = (rent) => {
        const label = getStatusLabel(rent);
        if (label === "منتهي") return "bg-red-100 hover:bg-red-200";
        if (label === "قارب على الانتهاء") return "bg-yellow-50 hover:bg-yellow-100";
        if (label === "نشط") return "bg-green-100 hover:bg-green-200";
        return "bg-white hover:bg-gray-50";
    };

    // ✅ UPDATED: Active (نشط) cards now get bg-green-100 / border-green-200
    const getCardBgColor = (rent) => {
        const label = getStatusLabel(rent);
        if (label === "منتهي") return "bg-red-50 border-red-200";
        if (label === "قارب على الانتهاء") return "bg-yellow-50 border-yellow-200";
        if (label === "نشط") return "bg-green-100 border-green-200";
        return "bg-white border-gray-100";
    };

    /* =========================================================
       SCROLL HANDLERS (✅ Updated with visibility tracking like Visits.jsx)
    ========================================================= */
    const updateScrollButtons = () => {
        const el = scrollContainerRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };

    const scrollLeft = () => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollBy({ left: -500, behavior: "smooth" });
        }
    };

    const scrollRight = () => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollBy({ left: 500, behavior: "smooth" });
        }
    };

    // ✅ Recompute scroll buttons on data / view / loading changes
    useEffect(() => {
        updateScrollButtons();
        window.addEventListener("resize", updateScrollButtons);
        return () => window.removeEventListener("resize", updateScrollButtons);
    }, [rents, viewMode, loading]);

    /* =========================================================
       FILTER
    ========================================================= */
    const filteredRents = rents.filter((rent) => {
        const search = searchTerm.trim().toLowerCase();
        if (!search) return true;
        const tenant = String(getTenantName(rent)).toLowerCase();
        const unit = String(getUnitDisplay(rent)).toLowerCase();
        const category = String(getUnitCategory(rent)).toLowerCase();
        const owner = String(getUnitOwner(rent)).toLowerCase();
        const type = String(getUnitType(rent)).toLowerCase(); 
        const start = String(rent.start_date || "").toLowerCase();
        const end = String(rent.end_date || "").toLowerCase();
        const status = String(getStatusLabel(rent)).toLowerCase();

        return (
            tenant.includes(search) || unit.includes(search) ||
            category.includes(search) || owner.includes(search) ||
            type.includes(search) ||
            start.includes(search) || end.includes(search) ||
            status.includes(search)
        );
    });

    /* =========================================================
       TOTALS FOR DASHBOARD
    ========================================================= */
    const totalRentValue = filteredRents.reduce((sum, rent) => sum + Number(rent.unit_price || 0), 0);
    let activeCount = 0, expiringCount = 0, expiredCount = 0;
    filteredRents.forEach(rent => {
        const status = getStatusLabel(rent);
        if (status === "منتهي") expiredCount++;
        else if (status === "قارب على الانتهاء") expiringCount++;
        else if (status === "نشط") activeCount++;
    });

    const handleDownloadPDF = async () => {
        if (!filteredRents || filteredRents.length === 0) return toast.warning("لا توجد بيانات لتصديرها");
        if (isGeneratingRef.current || !renderRef.current) return;

        isGeneratingRef.current = true;
        setIsGeneratingPdf(true);

        try {
            // ✅ Ensure fonts are loaded right before taking the screenshot
            if (document.fonts?.ready) {
                try {
                    await document.fonts.load("700 16px Cairo");
                    await document.fonts.load("400 16px Cairo");
                } catch {}
                await document.fonts.ready;
            }

            const node = renderRef.current;
            const scale = 3.0; 
            
            const canvas = await html2canvas(node, {
                scale,
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false,
                windowWidth: node.scrollWidth,
                windowHeight: node.scrollHeight,
            });

            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4",
                compress: true,
            });

            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            const imgData = canvas.toDataURL("image/jpeg", 0.95);
            
            // Calculate total pages
            const imgHeightInMm = (canvas.height * pageW) / canvas.width;
            let heightLeft = imgHeightInMm;
            let position = 0;

            // Add first page
            doc.addImage(imgData, "JPEG", 0, position, pageW, imgHeightInMm, undefined, "FAST");
            
            // ✅ Add Footer on Page 1
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(30, 58, 138); // ✅ Navy Blue
            doc.text("BROKER CITY PROPERTIES", pageW / 2, pageH - 5, { align: "center" });

            heightLeft -= pageH;

            // Add subsequent pages
            while (heightLeft > 0) {
                position = heightLeft - imgHeightInMm; 
                doc.addPage();
                doc.addImage(imgData, "JPEG", 0, position, pageW, imgHeightInMm, undefined, "FAST");
                
                // ✅ Add Footer on every new page
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.5);
                doc.setTextColor(30, 58, 138); // ✅ Navy Blue
                doc.text("BROKER CITY PROPERTIES", pageW / 2, pageH - 5, { align: "center" });

                heightLeft -= pageH;
            }

            doc.save(`Rents_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
            toast.success("✅ تم تحميل تقرير العقود");
        } catch (err) {
            console.error("PDF generation error:", err);
            toast.error("❌ تعذر إنشاء ملف PDF");
        } finally {
            isGeneratingRef.current = false;
            setIsGeneratingPdf(false);
        }
    };


    /* =========================================================
       CARD VIEW
    ========================================================= */
    const renderCardsView = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 max-w-full sm:max-w-[1550px] mx-auto px-2 md:px-2">
            {filteredRents.map((rent) => {
                const tenant = getTenantName(rent);
                const unit = getUnitDisplay(rent);
                const category = getUnitCategory(rent);
                const owner = getUnitOwner(rent);
                const type = getUnitType(rent); 

                return (
                    <div key={rent.id} className={`border rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1 relative group ${getCardBgColor(rent)}`}>
                        <button onClick={() => handleDelete(rent.id)} className="absolute top-3 left-3 p-2 rounded-full bg-white/80 hover:bg-red-100 hover:scale-110 z-10 shadow-sm" title="حذف">
                            <MdDeleteForever className="text-red-500 text-2xl" />
                        </button>
                        <button onClick={() => handleEdit(rent)} className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-gray-100 hover:scale-110 z-10 shadow-sm" title="تعديل">
                            <CiEdit className="text-[#1e3a8a] text-2xl" />
                        </button>

                        <div className="p-4 pt-14 flex flex-col items-center text-center">
                            <div className="w-full flex gap-3 items-center mb-4">
                                <div className="w-14 h-14 rounded-full bg-[#f8f7f5] border border-gray-100 flex items-center justify-center shrink-0">
                                    <FiUser className="text-[#1e3a8a]" size={26} />
                                </div>
                                <div className="flex-1 min-w-0 text-right ">
                                    <h3 className="text-base font-extrabold text-gray-800 truncate">{tenant}</h3>
                                    <p className="text-xs text-gray-600 mt-1 truncate">{unit}</p>
                                    <p className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1 bg-[#f8f7f5]">
                                        <FiTag /> {category}
                                    </p>
                                    <p className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1 bg-[#f8f7f5]">
                                        <FiBriefcase /> {owner}
                                    </p>
                                    <p className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1 bg-[#f8f7f5]">
                                        <FiHome /> {type}
                                    </p>
                                </div>
                            </div>

                            <div className="w-full grid grid-cols-2 gap-2 mb-3">
                                <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
                                    <p className="text-[10px] font-bold text-blue-600 mb-1">من</p>
                                    <p className="text-xs font-extrabold text-blue-800" dir="ltr">{rent.start_date}</p>
                                </div>
                                <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
                                    <p className="text-[10px] font-bold text-indigo-600 mb-1">إلى</p>
                                    <p className="text-xs font-extrabold text-indigo-800" dir="ltr">{rent.end_date}</p>
                                </div>
                            </div>

                            <div className="w-full grid grid-cols-2 gap-2 mb-3">
                                <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
                                    <p className="text-[10px] font-bold text-green-600 mb-1">قيمة القسط</p>
                                    <p className="text-sm font-extrabold text-green-700" dir="ltr">{formatAmount(rent.installment_amount)}</p>
                                </div>
                                <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center justify-center">
                                    <p className="text-[10px] font-bold text-gray-500 mb-1">الحالة</p>
                                    {getStatusBadge(rent)}
                                </div>
                            </div>

                            <div className="w-full grid grid-cols-2 gap-2 mb-3">
                                <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
                                    <p className="text-[10px] font-bold text-gray-500 mb-1">سعر الوحدة</p>
                                    <p className="text-sm font-extrabold text-[#1e3a8a]" dir="ltr">{formatAmount(rent.unit_price)}</p>
                                </div>
                                <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
                                    <p className="text-[10px] font-bold text-gray-500 mb-1">عدد الأقساط</p>
                                    <p className="text-sm font-extrabold text-gray-800" dir="ltr">{formatInteger(rent.installment_no)}</p>
                                </div>
                            </div>

                            <div className="w-full border-t border-gray-100 pt-3 mt-auto flex flex-col gap-2">
                                <div className="flex gap-2">
                                    <button onClick={() => handleDetails(rent)} className="flex-1 bg-white border border-gray-200 text-[#1e3a8a] py-2 px-2 rounded-sm font-extrabold text-xs hover:bg-gray-50 transition flex items-center justify-center gap-1 shadow-sm">
                                        <FiEye size={14} /> التفاصيل
                                    </button>
                                    <button onClick={() => handleEdit(rent)} className="flex-1 bg-[#1e3a8a] text-white py-2 px-2 rounded-sm font-extrabold text-xs hover:bg-[#172554] transition flex items-center justify-center gap-1 shadow-sm">
                                        <CiEdit size={14} /> تعديل
                                    </button>
                                </div>
                                <button onClick={() => handleAddPayment(rent)} className="w-full bg-[#1e3a8a] text-white py-2 px-2 rounded-sm font-extrabold text-xs hover:bg-[#172554] transition flex items-center justify-center gap-1 shadow-sm">
                                    <FiCreditCard size={14} /> إضافة دفعة شهرية
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );

    /* =========================================================
       TABLE VIEW
    ========================================================= */
    const renderTableView = () => (
        <div className="max-w-full mx-auto px-2 md:px-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-right whitespace-nowrap">
                        <thead className="bg-[#f8f7f5] border-b border-gray-200">
                            <tr>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">المستأجر</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الوحدة</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">التصنيف</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">المالك</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">النوع</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">من تاريخ</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">إلى تاريخ</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">سعر الوحدة</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">عدد الاقساط</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">قيمة القسط</th>
                                <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الحالة</th>
                                <th className="px-4 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredRents.map((rent, index) => (
                                <tr key={rent.id} className={`transition-colors duration-200 ${getRowBgColor(rent)}`}>
                                    <td className="px-4 py-4 text-sm text-gray-700">{index + 1}</td>
                                    <td className="px-4 py-4 text-sm font-bold text-gray-800">{getTenantName(rent)}</td>
                                    <td className="px-4 py-4 text-sm text-gray-700">{getUnitDisplay(rent)}</td>
                                    <td className="px-4 py-4 text-sm text-gray-700">{getUnitCategory(rent)}</td>
                                    <td className="px-4 py-4 text-sm text-gray-700">{getUnitOwner(rent)}</td>
                                    <td className="px-4 py-4 text-sm text-gray-700">{getUnitType(rent)}</td>
                                    <td className="px-4 py-4 text-sm text-gray-700" dir="ltr">{rent.start_date}</td>
                                    <td className="px-4 py-4 text-sm text-gray-700" dir="ltr">{rent.end_date}</td>
                                    <td className="px-4 py-4 text-sm font-bold text-[#1e3a8a]" dir="ltr">{formatAmount(rent.unit_price)}</td>
                                    <td className="px-4 py-4 text-sm font-bold text-gray-800" dir="ltr">{formatInteger(rent.installment_no)}</td>
                                    <td className="px-4 py-4 text-sm font-bold text-green-700" dir="ltr">{formatAmount(rent.installment_amount)}</td>
                                    <td className="px-4 py-4 text-sm">{getStatusBadge(rent)}</td>
                                    <td className="px-4 py-4 text-center">
                                        <div className="flex justify-center gap-1">
                                            <button onClick={() => handleDetails(rent)} className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="التفاصيل">
                                                <FiEye size={18} />
                                            </button>
                                            <button onClick={() => handleAddPayment(rent)} className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="إضافة دفعة">
                                                <FiCreditCard size={18} />
                                            </button>
                                            <button onClick={() => handleEdit(rent)} className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="تعديل">
                                                <CiEdit size={18} />
                                            </button>
                                            <button onClick={() => handleDelete(rent.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="حذف">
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
        </div>
    );

    return (
        <div className="min-h-screen bg-[#f8f7f5] py-6 px-2 md:py-8 md:px-3 lg:py-5 lg:px-2 rtl relative" dir="rtl">
            <Toaster position="top-center" reverseOrder={false} />

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row justify-between items-center max-w-full mx-auto px-2 md:px-2 mb-6 md:mb-8 lg:mb-10 gap-4 lg:shadow-sm rounded-xl bg-white p-4">
                <div className="text-center sm:text-right flex items-center gap-4">
                    {/* ✅ Added Back Button with distinct color */}
                    <button
                        // onClick={() => navigate("/ar-dashboard")}
                        onClick={() => navigate(-1)}
                        className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100"
                        title="رجوع"
                    >
                        <FiArrowLeft size={20} />
                    </button>

                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex w-12 h-12 rounded-xl bg-[#1e3a8a]/10 items-center justify-center">
                            <FiHome className="text-[#1e3a8a]" size={24} />
                        </div>
                        <div>
                            <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-800 tracking-wide">إدارة العقود</h2>
                            <p className="text-sm md:text-base text-gray-500 mt-1">إدارة عقود الإيجار والدفعات الشهرية</p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    <button onClick={handleDownloadPDF} disabled={isGeneratingPdf || filteredRents.length === 0} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 px-5 md:px-6 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 hover:bg-gray-50 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
                        <MdPictureAsPdf size={20} className="text-red-500" /> {/* ✅ Changed to red */}
                        {isGeneratingPdf ? "جاري التحميل..." : "تحميل PDF"}
                    </button>

                    <button onClick={handleAdd} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#1e3a8a] text-white px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 hover:bg-[#172554] hover:scale-105 shadow-sm">
                        <FiPlus size={20} /> إضافة عقد
                    </button>
                    <button onClick={fetchRents} disabled={loading} className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-5 py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full sm:w-auto">
                        <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            {/* SEARCH + VIEW TOGGLE */}
            <div className="max-w-full mx-auto px-2 md:px-2 mb-5">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative w-full md:flex-1">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="بحث بالمستأجر أو الوحدة أو التصنيف أو المالك..."
                            className="w-full px-4 py-3 pl-12 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent bg-white text-right"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="w-full md:w-auto flex gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
                        <button onClick={() => setViewMode("cards")} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "cards" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
                            <FiGrid size={18} /> 
                        </button>
                        <button onClick={() => setViewMode("table")} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "table" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
                            <FiList size={18} /> 
                        </button>
                    </div>
                </div>
            </div>

            {/* DASHBOARD SUMMARY CARDS */}
            {!loading && rents.length > 0 && (
                <div className="max-w-full mx-auto px-2 md:px-2 mb-6">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
                        
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">عدد عقود الايجار</p>
                                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                                    <FiHome size={16} />
                                </div>
                            </div>
                            <p className="text-2xl font-extrabold text-gray-800">{filteredRents.length}</p>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">ساري (نشط)</p>
                                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                                    <FiCheckCircle size={16} />
                                </div>
                            </div>
                            <p className="text-2xl font-extrabold text-emerald-600">{activeCount}</p>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">قارب على الانتهاء</p>
                                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                                    <FiClock size={16} />
                                </div>
                            </div>
                            <p className="text-2xl font-extrabold text-amber-600">{expiringCount}</p>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">منتهي</p>
                                <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-600">
                                    <FiXCircle size={16} />
                                </div>
                            </div>
                            <p className="text-2xl font-extrabold text-red-600">{expiredCount}</p>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all col-span-2 md:col-span-1">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">إجمالي قيمة العقود</p>
                                <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                                    <span className="text-[10px] font-bold">AED</span>
                                </div>
                            </div>
                            <p className="text-xl font-extrabold text-purple-700 truncate" dir="ltr">
                                {formatInteger(totalRentValue)}
                            </p>
                        </div>

                    </div>
                </div>
            )}

            {/* SCROLL ARROWS & CONTENT (✅ Updated to match Visits.jsx — arrows only visible when needed, navy theme) */}
            <div className="relative">
                {/* LEFT ARROW */}
                <div className="absolute inset-y-0 left-0 w-14 z-20 pointer-events-none">
                    {canScrollLeft && (
                        <button
                            type="button"
                            onClick={scrollLeft}
                            className="pointer-events-auto sticky top-[45vh] ml-2 flex items-center justify-center w-11 h-11 rounded-full bg-[#1e3a8a]/90 hover:bg-[#172554] shadow-lg backdrop-blur-sm transition-all"
                            title="Scroll Left"
                        >
                            <FaChevronLeft className="text-white text-lg" />
                        </button>
                    )}
                </div>

                {/* RIGHT ARROW */}
                <div className="absolute inset-y-0 right-0 w-14 z-20 pointer-events-none">
                    {canScrollRight && (
                        <button
                            type="button"
                            onClick={scrollRight}
                            className="pointer-events-auto sticky top-[45vh] ml-auto mr-2 flex items-center justify-center w-11 h-11 rounded-full bg-[#1e3a8a]/90 hover:bg-[#172554] shadow-lg backdrop-blur-sm transition-all"
                            title="Scroll Right"
                        >
                            <FaChevronRight className="text-white text-lg" />
                        </button>
                    )}
                </div>

                <div
                    ref={scrollContainerRef}
                    onScroll={updateScrollButtons}
                    className="overflow-x-auto pb-4 no-scrollbar"
                >
                    {loading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
                        </div>
                    ) : filteredRents.length === 0 ? (
                        <div className="max-w-full mx-auto px-2 md:px-2">
                            <div className="bg-white rounded-xl shadow-sm text-center py-20 border border-gray-100">
                                <FiHome className="mx-auto text-gray-300 mb-4" size={50} />
                                <p className="text-gray-500 text-lg">لا توجد عقود</p>
                                <button onClick={handleAdd} className="mt-5 bg-[#1e3a8a] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#172554] transition-colors">
                                    + إضافة عقد
                                </button>
                            </div>
                        </div>
                    ) : viewMode === "cards" ? (
                        renderCardsView()
                    ) : (
                        renderTableView()
                    )}
                </div>
            </div>

            {/* MODALS */}
            {showAddModal && <RentAddEdit rent={selectedRent} onClose={handleModalClose} onSuccess={handleSuccess} />}
            {showAddPaymentModal && selectedRent && <AddMonthlyPayment rent={selectedRent} onClose={handleModalClose} onSuccess={handleSuccess} />}
            {showDetailModal && selectedRent && <DetailRent rentId={selectedRent.id} onClose={handleModalClose} />}

            {/* HIDDEN PDF RENDER TARGET */}
            {filteredRents.length > 0 && (
                <PdfRenderTarget
                    ref={renderRef}
                    rents={filteredRents}
                    generatedAt={new Date().toLocaleString("en-GB")}
                />
            )}

            <style>{`
                /* ✅ Hide scrollbar for the horizontal scroll area (like Visits.jsx) */
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    );
};



export default RentList;


// import React, { useEffect, useState, useRef, forwardRef } from "react";
// import { useNavigate } from "react-router-dom"; // ✅ Added for Back button
// import toast from "react-hot-toast";
// import { Toaster } from "react-hot-toast";

// import { CiEdit } from "react-icons/ci";
// import { MdDeleteForever, MdPictureAsPdf } from "react-icons/md";
// import {
//     FiEye,
//     FiPlus,
//     FiSearch,
//     FiRefreshCw,
//     FiGrid,
//     FiList,
//     FiUser,
//     FiHome,
//     FiDollarSign,
//     FiCreditCard,
//     FiTag,
//     FiBriefcase,
//     FiCheckCircle,
//     FiClock,
//     FiXCircle,
//     FiArrowLeft, // ✅ Added for Back button
// } from "react-icons/fi";
// import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

// import html2canvas from "html2canvas";
// import jsPDF from "jspdf";
// import logo from "../../assets/images/logogo-removebg-old.png";

// import AddMonthlyPayment from "../../components/ar/rent/AddMonthlyPayment";
// import DetailRent from "../../components/ar/rent/DetailRent";
// import RentAddEdit from "../../components/ar/rent/RentAddEdit";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// /* =============================================================
//    HIDDEN PDF RENDER TARGET FOR RENTS LIST (ADCP Style)
// ============================================================= */
// const PdfRenderTarget = forwardRef(({ rents, generatedAt }, ref) => {
//     const formatDate = (d) => d ? d : "—";
//     const formatAmount = (a) => Number(a || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

//     const totalUnitPrice = rents.reduce((sum, r) => sum + Number(r.unit_price || 0), 0);
    
//     const uniqueCategories = [...new Set(rents.map(r => r.unit_category).filter(Boolean))].join(", ");

//     return (
//         <div
//             ref={ref}
//             dir="ltr" 
//             lang="en"
//             data-pdf-root="true"
//             style={{
//                 width: "1123px", // A4 Landscape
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
//             {/* ✅ TOP LOGO & TITLE */}
//             <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", marginBottom: "5px" }}>
//                 <img className='scale-150' src={logo} alt="Logo" crossOrigin="anonymous" style={{ marginTop: "-45px", height: "160px", objectFit: "contain" }} />
//             </div>

//             {/* ✅ TITLE */}
//             <div style={{ textAlign: "center", marginBottom: "20px", marginTop: "-85px" }}>
//                 <h1 style={{ fontSize: "23px", fontWeight: "bold", margin: 0, color: "#000" }}>
//                     Property List Report (LandLord)
//                 </h1>
//             </div>

//             {/* ✅ PROPERTY SUMMARY DETAILS */}
//             <div style={{ marginBottom: "25px", fontSize: "14px", lineHeight: "1.8" }}>
//                 <div style={{ display: "flex" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Category</span>
//                     <span>{uniqueCategories || "—"}</span>
//                 </div>
//                 <div style={{ display: "flex" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Generated On</span>
//                     <span>{generatedAt}</span>
//                 </div>
//                 <div style={{ display: "flex" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Total Contracts</span>
//                     <span>{rents.length}</span>
//                 </div>
                
//                 <div style={{ display: "flex", marginTop: "8px", alignItems: "center" }}>
//                     <span style={{ fontWeight: "bold", width: "150px" }}>Total Projected Rent</span>
//                     <span style={{ fontWeight: "bold", fontSize: "15px" }}>
//                         AED <span style={{ textDecoration: "underline" }}>{formatAmount(totalUnitPrice)}</span>
//                     </span>
//                 </div>
//             </div>

//             {/* ✅ TABLE DESIGN */}
//             <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", fontFamily: "Arial, sans-serif", direction: "ltr" }}>
//                 <colgroup>
//                     <col style={{ width: "70px" }} />  {/* Unit # Column */}
//                     <col style={{ width: "220px" }} /> {/* Tenant Name Column */}
//                     <col style={{ width: "120px" }} /> {/* Unit Type Column */}
//                     <col style={{ width: "100px" }} /> {/* Start Date Column */}
//                     <col style={{ width: "100px" }} /> {/* End Date Column */}
//                     <col style={{ width: "120px" }} /> {/* Projected Rent Column */}
//                     <col style={{ width: "120px" }} /> {/* Installment Amt Column */}
//                 </colgroup>
//                 <thead>
//                     <tr style={{ backgroundColor: "#1e3a8a" }}>
                         
//                         <th style={thPdf}>
//                           <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                             Unit #
//                           </div>
//                         </th>
                        
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               Tenant Name
//                           </div>
//                         </th>
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               Unit Type
//                           </div>
//                         </th>
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               Rooms No
//                           </div>
//                         </th>
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               Start Date
//                             </div>
//                         </th>
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               End Date
//                             </div>
//                         </th>
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               Rent Amount
//                             </div>
//                         </th>
//                         <th style={thPdf}>
//                             <div className="flex items-center justify-center pb-3 w-full text-center text-white">
//                               Installment Amt
//                             </div>
//                         </th>
//                     </tr>
//                 </thead>
                
//                 <tbody>
//                     {rents.map((r, index) => (
//                         <tr key={r.id} style={{ backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F9FAFB" }}>
                            
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {r.unit_display || "—"}
//                                 </div>
//                             </td>
                            
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {r.tenant_name || "—"}
//                                 </div>
//                             </td>
                            
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {r.unit_type || "—"}
//                                 </div>
//                             </td>
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {r.unit_kind || "—"}
//                                 </div>
//                             </td>
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {formatDate(r.start_date)}
//                                 </div>
//                             </td>
                            
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {formatDate(r.end_date)}
//                                 </div>
//                             </td>
                            
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {formatAmount(r.unit_price)}
//                                 </div>
//                             </td>
                            
//                             <td style={tdPdf}>
//                                 <div className="flex items-center justify-center pb-4 w-full text-center">
//                                     {formatAmount(r.installment_amount)}
//                                 </div>
//                             </td>
                            
//                         </tr>
//                     ))}
//                 </tbody>
//             </table>

//             {/* ✅ FOOTER */}
//             <div style={{ marginTop: "30px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#4b5563", borderTop: "1px solid #e5e7eb", paddingTop: "10px" }}>
//                 <div>
//                     Generated On: {generatedAt}
//                 </div>
//                 <div style={{ textAlign: "right", fontWeight: "bold" }}>
//                     TOTAL: AED {formatAmount(totalUnitPrice)}
//                 </div>
//             </div>
//         </div>
//     );
// });
// PdfRenderTarget.displayName = "PdfRenderTarget";

// // ✅ STYLES: Gray-500 borders (#6b7280), middle aligned, centered text
// const thPdf = { 
//     border: "1px solid #000",
//     margin: "1px 1px", 
//     fontSize: 12, 
//     fontWeight: "bold", 
//     color: "#fff", 
//     textAlign: "center",         
//     verticalAlign: "middle",     
//     whiteSpace: "nowrap",
//     height: "30px"  
// };

// const tdPdf = { 
//     border: "1px solid #000",
//     margin: "1px 1px", 
//     fontSize: 14,
//     color: "#000", 
//     textAlign: "center",         
//     verticalAlign: "top",     
//     wordBreak: "break-word",
//     height: "30px"               
// };


// /* =============================================================
//    MAIN COMPONENT
// ============================================================= */
// const RentList = () => {
//     const navigate = useNavigate(); // ✅ Added hook for back button

//     const [rents, setRents] = useState([]);
//     const [loading, setLoading] = useState(false);

//     const [showAddModal, setShowAddModal] = useState(false);
//     const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
//     const [showDetailModal, setShowDetailModal] = useState(false);

//     const [selectedRent, setSelectedRent] = useState(null);

//     const [searchTerm, setSearchTerm] = useState("");
//     const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"

//     // PDF State
//     const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
//     const renderRef = useRef(null);
//     const isGeneratingRef = useRef(false);

//     const scrollContainerRef = useRef(null);

//     /* =========================================================
//        FETCH RENTS
//     ========================================================= */
//     const fetchRents = async () => {
//         setLoading(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             if (!token) return toast.error("يرجى تسجيل الدخول");

//             const response = await fetch(`${BASE}/api/rents/`, {
//                 headers: {
//                     "Content-Type": "application/json",
//                     Authorization: `Bearer ${token}`,
//                 },
//             });

//             if (!response.ok) throw new Error("فشل تحميل العقود");

//             const data = await response.json();
//             let rentsData = Array.isArray(data) ? data : (data.results || data.rents || []);
            
//             // ✅ CHANGED TO DESCENDING ORDER (Newest first)
//             rentsData.sort((a, b) => b.id - a.id); 

//             setRents(rentsData);
//         } catch (error) {
//             toast.error("❌ حدث خطأ أثناء جلب العقود");
//         } finally {
//             setLoading(false);
//         }
//     };

//     // ✅ Performance Fix: Removed the font loading block from initial useEffect.
//     // The page will now render instantly. Fonts load on-demand when generating the PDF.
//     useEffect(() => {
//         fetchRents();
//     }, []);

//     /* =========================================================
//        DELETE
//     ========================================================= */
//     const handleDelete = async (id) => {
//         if (!window.confirm("هل أنت متأكد من حذف هذا العقد؟")) return;
//         try {
//             const token = localStorage.getItem("access_token");
//             const response = await fetch(`${BASE}/api/rents/${id}/delete/`, {
//                 method: "DELETE",
//                 headers: { Authorization: `Bearer ${token}` },
//             });
//             if (!response.ok) throw new Error("فشل الحذف");
//             toast.success("✅ تم حذف العقد");
//             fetchRents();
//         } catch (error) {
//             toast.error("❌ حدث خطأ أثناء الحذف");
//         }
//     };

//     /* =========================================================
//        MODAL HANDLERS
//     ========================================================= */
//     const handleAdd = () => { setSelectedRent(null); setShowAddModal(true); };
//     const handleEdit = (rent) => { setSelectedRent(rent); setShowAddModal(true); };
//     const handleDetails = (rent) => { setSelectedRent(rent); setShowDetailModal(true); };
//     const handleAddPayment = (rent) => { setSelectedRent(rent); setShowAddPaymentModal(true); };
//     const handleModalClose = () => {
//         setShowAddModal(false);
//         setShowAddPaymentModal(false);
//         setShowDetailModal(false);
//         setSelectedRent(null);
//     };
//     const handleSuccess = () => fetchRents();

//     /* =========================================================
//        HELPERS
//     ========================================================= */
//     const getTenantName = (r) => r?.tenant_name || r?.rental_name?.name || "-";
//     const getUnitDisplay = (r) => r?.unit_display || r?.unit_name?.name || "-";
//     const getUnitCategory = (r) => r?.unit_category || "-";
//     const getUnitOwner = (r) => r?.unit_owner || "-";
//     const getUnitType = (r) => r?.unit_type || "-"; 

//     const formatAmount = (a) => Number(a || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
//     const formatInteger = (a) => Number(a || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

//     const getDaysRemaining = (endDate) => {
//         if (!endDate) return 9999;
//         const today = new Date();
//         const end = new Date(endDate);
//         return Math.ceil((end - today) / (1000 * 60 * 60 * 24));
//     };

//     const getStatusLabel = (rent) => {
//         const today = new Date();
//         const start = rent.start_date ? new Date(rent.start_date) : null;
//         const end = rent.end_date ? new Date(rent.end_date) : null;

//         if (start && end) {
//             if (today < start) return "لم يبدأ";
//             else if (today > end) return "منتهي";
//             else if (getDaysRemaining(rent.end_date) <= 90) return "قارب على الانتهاء";
//             else return "نشط";
//         }
//         return "غير معروف";
//     };

//     const getStatusBadge = (rent) => {
//         const label = getStatusLabel(rent);
//         let className = "bg-gray-100 text-gray-700";
//         if (label === "لم يبدأ") className = "bg-yellow-100 text-yellow-700";
//         else if (label === "منتهي") className = "bg-red-100 text-red-700";
//         else if (label === "نشط") className = "bg-green-100 text-green-700";
//         else if (label === "قارب على الانتهاء") className = "bg-yellow-100 text-yellow-700"; 
//         return <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${className}`}>{label}</span>;
//     };

//     const getRowBgColor = (rent) => {
//         const today = new Date();
//         const end = rent.end_date ? new Date(rent.end_date) : null;
//         if (!end) return "bg-white";
//         if (today > end) return "bg-red-100 hover:bg-red-200";
//         if (getDaysRemaining(rent.end_date) <= 90) return "bg-yellow-50 hover:bg-yellow-100";
//         return "bg-white hover:bg-gray-50";
//     };

//     const getCardBgColor = (rent) => {
//         const today = new Date();
//         const end = rent.end_date ? new Date(rent.end_date) : null;
//         if (!end) return "bg-white border-gray-100";
//         if (today > end) return "bg-red-50 border-red-200";
//         if (getDaysRemaining(rent.end_date) <= 90) return "bg-yellow-50 border-yellow-200";
//         return "bg-white border-gray-100";
//     };

//     /* =========================================================
//        SCROLL HANDLERS
//     ========================================================= */
//     const scrollLeft = () => {
//         if (scrollContainerRef.current) {
//             scrollContainerRef.current.scrollBy({ left: -400, behavior: "smooth" });
//         }
//     };

//     const scrollRight = () => {
//         if (scrollContainerRef.current) {
//             scrollContainerRef.current.scrollBy({ left: 400, behavior: "smooth" });
//         }
//     };

//     /* =========================================================
//        FILTER
//     ========================================================= */
//     const filteredRents = rents.filter((rent) => {
//         const search = searchTerm.trim().toLowerCase();
//         if (!search) return true;
//         const tenant = String(getTenantName(rent)).toLowerCase();
//         const unit = String(getUnitDisplay(rent)).toLowerCase();
//         const category = String(getUnitCategory(rent)).toLowerCase();
//         const owner = String(getUnitOwner(rent)).toLowerCase();
//         const type = String(getUnitType(rent)).toLowerCase(); 
//         const start = String(rent.start_date || "").toLowerCase();
//         const end = String(rent.end_date || "").toLowerCase();
//         const status = String(getStatusLabel(rent)).toLowerCase();

//         return (
//             tenant.includes(search) || unit.includes(search) ||
//             category.includes(search) || owner.includes(search) ||
//             type.includes(search) ||
//             start.includes(search) || end.includes(search) ||
//             status.includes(search)
//         );
//     });

//     /* =========================================================
//        TOTALS FOR DASHBOARD
//     ========================================================= */
//     const totalRentValue = filteredRents.reduce((sum, rent) => sum + Number(rent.unit_price || 0), 0);
//     let activeCount = 0, expiringCount = 0, expiredCount = 0;
//     filteredRents.forEach(rent => {
//         const status = getStatusLabel(rent);
//         if (status === "منتهي") expiredCount++;
//         else if (status === "قارب على الانتهاء") expiringCount++;
//         else if (status === "نشط") activeCount++;
//     });

//     const handleDownloadPDF = async () => {
//         if (!filteredRents || filteredRents.length === 0) return toast.warning("لا توجد بيانات لتصديرها");
//         if (isGeneratingRef.current || !renderRef.current) return;

//         isGeneratingRef.current = true;
//         setIsGeneratingPdf(true);

//         try {
//             // ✅ Ensure fonts are loaded right before taking the screenshot
//             if (document.fonts?.ready) {
//                 try {
//                     await document.fonts.load("700 16px Cairo");
//                     await document.fonts.load("400 16px Cairo");
//                 } catch {}
//                 await document.fonts.ready;
//             }

//             const node = renderRef.current;
//             const scale = 3.0; 
            
//             const canvas = await html2canvas(node, {
//                 scale,
//                 useCORS: true,
//                 backgroundColor: "#ffffff",
//                 logging: false,
//                 windowWidth: node.scrollWidth,
//                 windowHeight: node.scrollHeight,
//             });

//             const doc = new jsPDF({
//                 orientation: "landscape",
//                 unit: "mm",
//                 format: "a4",
//                 compress: true,
//             });

//             const pageW = doc.internal.pageSize.getWidth();
//             const pageH = doc.internal.pageSize.getHeight();
//             const imgData = canvas.toDataURL("image/jpeg", 0.95);
            
//             // Calculate total pages
//             const imgHeightInMm = (canvas.height * pageW) / canvas.width;
//             let heightLeft = imgHeightInMm;
//             let position = 0;

//             // Add first page
//             doc.addImage(imgData, "JPEG", 0, position, pageW, imgHeightInMm, undefined, "FAST");
            
//             // ✅ Add Footer on Page 1
//             doc.setFont("helvetica", "bold");
//             doc.setFontSize(7.5);
//             doc.setTextColor(30, 58, 138); // ✅ Navy Blue
//             doc.text("BROKER CITY PROPERTIES", pageW / 2, pageH - 5, { align: "center" });

//             heightLeft -= pageH;

//             // Add subsequent pages
//             while (heightLeft > 0) {
//                 position = heightLeft - imgHeightInMm; 
//                 doc.addPage();
//                 doc.addImage(imgData, "JPEG", 0, position, pageW, imgHeightInMm, undefined, "FAST");
                
//                 // ✅ Add Footer on every new page
//                 doc.setFont("helvetica", "bold");
//                 doc.setFontSize(7.5);
//                 doc.setTextColor(30, 58, 138); // ✅ Navy Blue
//                 doc.text("BROKER CITY PROPERTIES", pageW / 2, pageH - 5, { align: "center" });

//                 heightLeft -= pageH;
//             }

//             doc.save(`Rents_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
//             toast.success("✅ تم تحميل تقرير العقود");
//         } catch (err) {
//             console.error("PDF generation error:", err);
//             toast.error("❌ تعذر إنشاء ملف PDF");
//         } finally {
//             isGeneratingRef.current = false;
//             setIsGeneratingPdf(false);
//         }
//     };


//     /* =========================================================
//        CARD VIEW
//     ========================================================= */
//     const renderCardsView = () => (
//         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 max-w-full sm:max-w-[1550px] mx-auto px-2 md:px-2">
//             {filteredRents.map((rent) => {
//                 const tenant = getTenantName(rent);
//                 const unit = getUnitDisplay(rent);
//                 const category = getUnitCategory(rent);
//                 const owner = getUnitOwner(rent);
//                 const type = getUnitType(rent); 

//                 return (
//                     <div key={rent.id} className={`border rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1 relative group ${getCardBgColor(rent)}`}>
//                         <button onClick={() => handleDelete(rent.id)} className="absolute top-3 left-3 p-2 rounded-full bg-white/80 hover:bg-red-100 hover:scale-110 z-10 shadow-sm" title="حذف">
//                             <MdDeleteForever className="text-red-500 text-2xl" />
//                         </button>
//                         <button onClick={() => handleEdit(rent)} className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-gray-100 hover:scale-110 z-10 shadow-sm" title="تعديل">
//                             <CiEdit className="text-[#1e3a8a] text-2xl" />
//                         </button>

//                         <div className="p-4 pt-14 flex flex-col items-center text-center">
//                             <div className="w-full flex gap-3 items-center mb-4">
//                                 <div className="w-14 h-14 rounded-full bg-[#f8f7f5] border border-gray-100 flex items-center justify-center shrink-0">
//                                     <FiUser className="text-[#1e3a8a]" size={26} />
//                                 </div>
//                                 <div className="flex-1 min-w-0 text-right ">
//                                     <h3 className="text-base font-extrabold text-gray-800 truncate">{tenant}</h3>
//                                     <p className="text-xs text-gray-600 mt-1 truncate">{unit}</p>
//                                     <p className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1 bg-[#f8f7f5]">
//                                         <FiTag /> {category}
//                                     </p>
//                                     <p className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1 bg-[#f8f7f5]">
//                                         <FiBriefcase /> {owner}
//                                     </p>
//                                     <p className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1 bg-[#f8f7f5]">
//                                         <FiHome /> {type}
//                                     </p>
//                                 </div>
//                             </div>

//                             <div className="w-full grid grid-cols-2 gap-2 mb-3">
//                                 <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
//                                     <p className="text-[10px] font-bold text-blue-600 mb-1">من</p>
//                                     <p className="text-xs font-extrabold text-blue-800" dir="ltr">{rent.start_date}</p>
//                                 </div>
//                                 <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
//                                     <p className="text-[10px] font-bold text-indigo-600 mb-1">إلى</p>
//                                     <p className="text-xs font-extrabold text-indigo-800" dir="ltr">{rent.end_date}</p>
//                                 </div>
//                             </div>

//                             <div className="w-full grid grid-cols-2 gap-2 mb-3">
//                                 <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
//                                     <p className="text-[10px] font-bold text-green-600 mb-1">قيمة القسط</p>
//                                     <p className="text-sm font-extrabold text-green-700" dir="ltr">{formatAmount(rent.installment_amount)}</p>
//                                 </div>
//                                 <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center justify-center">
//                                     <p className="text-[10px] font-bold text-gray-500 mb-1">الحالة</p>
//                                     {getStatusBadge(rent)}
//                                 </div>
//                             </div>

//                             <div className="w-full grid grid-cols-2 gap-2 mb-3">
//                                 <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
//                                     <p className="text-[10px] font-bold text-gray-500 mb-1">سعر الوحدة</p>
//                                     <p className="text-sm font-extrabold text-[#1e3a8a]" dir="ltr">{formatAmount(rent.unit_price)}</p>
//                                 </div>
//                                 <div className="bg-white/60 rounded-lg py-2 px-2 flex flex-col items-center">
//                                     <p className="text-[10px] font-bold text-gray-500 mb-1">عدد الأقساط</p>
//                                     <p className="text-sm font-extrabold text-gray-800" dir="ltr">{formatInteger(rent.installment_no)}</p>
//                                 </div>
//                             </div>

//                             <div className="w-full border-t border-gray-100 pt-3 mt-auto flex flex-col gap-2">
//                                 <div className="flex gap-2">
//                                     <button onClick={() => handleDetails(rent)} className="flex-1 bg-white border border-gray-200 text-[#1e3a8a] py-2 px-2 rounded-sm font-extrabold text-xs hover:bg-gray-50 transition flex items-center justify-center gap-1 shadow-sm">
//                                         <FiEye size={14} /> التفاصيل
//                                     </button>
//                                     <button onClick={() => handleEdit(rent)} className="flex-1 bg-[#1e3a8a] text-white py-2 px-2 rounded-sm font-extrabold text-xs hover:bg-[#172554] transition flex items-center justify-center gap-1 shadow-sm">
//                                         <CiEdit size={14} /> تعديل
//                                     </button>
//                                 </div>
//                                 <button onClick={() => handleAddPayment(rent)} className="w-full bg-[#1e3a8a] text-white py-2 px-2 rounded-sm font-extrabold text-xs hover:bg-[#172554] transition flex items-center justify-center gap-1 shadow-sm">
//                                     <FiCreditCard size={14} /> إضافة دفعة شهرية
//                                 </button>
//                             </div>
//                         </div>
//                     </div>
//                 );
//             })}
//         </div>
//     );

//     /* =========================================================
//        TABLE VIEW
//     ========================================================= */
//     const renderTableView = () => (
//         <div className="max-w-full mx-auto px-2 md:px-2">
//             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
//                 <div className="overflow-x-auto">
//                     <table className="w-full text-right whitespace-nowrap">
//                         <thead className="bg-[#f8f7f5] border-b border-gray-200">
//                             <tr>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">المستأجر</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الوحدة</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">التصنيف</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">المالك</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">النوع</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">من تاريخ</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">إلى تاريخ</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">سعر الوحدة</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">عدد الاقساط</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">قيمة القسط</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الحالة</th>
//                                 <th className="px-4 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">الإجراءات</th>
//                             </tr>
//                         </thead>
//                         <tbody className="divide-y divide-gray-100">
//                             {filteredRents.map((rent, index) => (
//                                 <tr key={rent.id} className={`transition-colors duration-200 ${getRowBgColor(rent)}`}>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{index + 1}</td>
//                                     <td className="px-4 py-4 text-sm font-bold text-gray-800">{getTenantName(rent)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{getUnitDisplay(rent)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{getUnitCategory(rent)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{getUnitOwner(rent)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{getUnitType(rent)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700" dir="ltr">{rent.start_date}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700" dir="ltr">{rent.end_date}</td>
//                                     <td className="px-4 py-4 text-sm font-bold text-[#1e3a8a]" dir="ltr">{formatAmount(rent.unit_price)}</td>
//                                     <td className="px-4 py-4 text-sm font-bold text-gray-800" dir="ltr">{formatInteger(rent.installment_no)}</td>
//                                     <td className="px-4 py-4 text-sm font-bold text-green-700" dir="ltr">{formatAmount(rent.installment_amount)}</td>
//                                     <td className="px-4 py-4 text-sm">{getStatusBadge(rent)}</td>
//                                     <td className="px-4 py-4 text-center">
//                                         <div className="flex justify-center gap-1">
//                                             <button onClick={() => handleDetails(rent)} className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="التفاصيل">
//                                                 <FiEye size={18} />
//                                             </button>
//                                             <button onClick={() => handleAddPayment(rent)} className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="إضافة دفعة">
//                                                 <FiCreditCard size={18} />
//                                             </button>
//                                             <button onClick={() => handleEdit(rent)} className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="تعديل">
//                                                 <CiEdit size={18} />
//                                             </button>
//                                             <button onClick={() => handleDelete(rent.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="حذف">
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

//     return (
//         <div className="min-h-screen bg-[#f8f7f5] py-6 px-2 md:py-8 md:px-3 lg:py-5 lg:px-2 rtl relative" dir="rtl">
//             <Toaster position="top-center" reverseOrder={false} />

//             {/* HEADER */}
//             <div className="flex flex-col sm:flex-row justify-between items-center max-w-full mx-auto px-2 md:px-2 mb-6 md:mb-8 lg:mb-10 gap-4 lg:shadow-sm rounded-xl bg-white p-4">
//                 <div className="text-center sm:text-right flex items-center gap-4">
//                     {/* ✅ Added Back Button with distinct color */}
//                     <button
//                         // onClick={() => navigate("/ar-dashboard")}
//                         onClick={() => navigate(-1)}
//                         className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100"
//                         title="رجوع"
//                     >
//                         <FiArrowLeft size={20} />
//                     </button>

//                     <div className="flex items-center gap-3">
//                         <div className="hidden sm:flex w-12 h-12 rounded-xl bg-[#1e3a8a]/10 items-center justify-center">
//                             <FiHome className="text-[#1e3a8a]" size={24} />
//                         </div>
//                         <div>
//                             <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-800 tracking-wide">إدارة العقود</h2>
//                             <p className="text-sm md:text-base text-gray-500 mt-1">إدارة عقود الإيجار والدفعات الشهرية</p>
//                         </div>
//                     </div>
//                 </div>

//                 <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
//                     <button onClick={handleDownloadPDF} disabled={isGeneratingPdf || filteredRents.length === 0} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 px-5 md:px-6 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 hover:bg-gray-50 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
//                         <MdPictureAsPdf size={20} className="text-red-500" /> {/* ✅ Changed to red */}
//                         {isGeneratingPdf ? "جاري التحميل..." : "تحميل PDF"}
//                     </button>

//                     <button onClick={handleAdd} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#1e3a8a] text-white px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 hover:bg-[#172554] hover:scale-105 shadow-sm">
//                         <FiPlus size={20} /> إضافة عقد
//                     </button>
//                     <button onClick={fetchRents} disabled={loading} className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-5 py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full sm:w-auto">
//                         <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
//                     </button>
//                 </div>
//             </div>

//             {/* SEARCH + VIEW TOGGLE */}
//             <div className="max-w-full mx-auto px-2 md:px-2 mb-5">
//                 <div className="flex flex-col md:flex-row gap-4 items-center">
//                     <div className="relative w-full md:flex-1">
//                         <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
//                         <input
//                             type="text"
//                             placeholder="بحث بالمستأجر أو الوحدة أو التصنيف أو المالك..."
//                             className="w-full px-4 py-3 pl-12 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent bg-white text-right"
//                             value={searchTerm}
//                             onChange={(e) => setSearchTerm(e.target.value)}
//                         />
//                     </div>
//                     <div className="w-full md:w-auto flex gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
//                         <button onClick={() => setViewMode("cards")} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "cards" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
//                             <FiGrid size={18} /> 
//                         </button>
//                         <button onClick={() => setViewMode("table")} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "table" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
//                             <FiList size={18} /> 
//                         </button>
//                     </div>
//                 </div>
//             </div>

//             {/* DASHBOARD SUMMARY CARDS */}
//             {!loading && rents.length > 0 && (
//                 <div className="max-w-full mx-auto px-2 md:px-2 mb-6">
//                     <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
                        
//                         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
//                             <div className="flex justify-between items-start mb-2">
//                                 <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">عدد عقود الايجار</p>
//                                 <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
//                                     <FiHome size={16} />
//                                 </div>
//                             </div>
//                             <p className="text-2xl font-extrabold text-gray-800">{filteredRents.length}</p>
//                         </div>

//                         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
//                             <div className="flex justify-between items-start mb-2">
//                                 <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">ساري (نشط)</p>
//                                 <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
//                                     <FiCheckCircle size={16} />
//                                 </div>
//                             </div>
//                             <p className="text-2xl font-extrabold text-emerald-600">{activeCount}</p>
//                         </div>

//                         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
//                             <div className="flex justify-between items-start mb-2">
//                                 <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">قارب على الانتهاء</p>
//                                 <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
//                                     <FiClock size={16} />
//                                 </div>
//                             </div>
//                             <p className="text-2xl font-extrabold text-amber-600">{expiringCount}</p>
//                         </div>

//                         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all">
//                             <div className="flex justify-between items-start mb-2">
//                                 <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">منتهي</p>
//                                 <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-600">
//                                     <FiXCircle size={16} />
//                                 </div>
//                             </div>
//                             <p className="text-2xl font-extrabold text-red-600">{expiredCount}</p>
//                         </div>

//                         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col justify-between hover:shadow-md transition-all col-span-2 md:col-span-1">
//                             <div className="flex justify-between items-start mb-2">
//                                 <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">إجمالي قيمة العقود</p>
//                                 <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
//                                     <span className="text-[10px] font-bold">AED</span>
//                                 </div>
//                             </div>
//                             <p className="text-xl font-extrabold text-purple-700 truncate" dir="ltr">
//                                 {formatInteger(totalRentValue)}
//                             </p>
//                         </div>

//                     </div>
//                 </div>
//             )}

//             {/* SCROLL ARROWS & CONTENT */}
//             <div className="relative group/scroll">
//                 <button
//                     onClick={scrollLeft}
//                     className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white shadow-md border border-gray-200 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover/scroll:opacity-100 transition-all duration-300 hover:scale-110"
//                     title="Scroll Left"
//                 >
//                     <FaChevronLeft className="text-gray-600 text-lg" />
//                 </button>

//                 <button
//                     onClick={scrollRight}
//                     className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white shadow-md border border-gray-200 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover/scroll:opacity-100 transition-all duration-300 hover:scale-110"
//                     title="Scroll Right"
//                 >
//                     <FaChevronRight className="text-gray-600 text-lg" />
//                 </button>

//                 <div ref={scrollContainerRef} className="overflow-x-auto pb-4 no-scrollbar">
//                     {loading ? (
//                         <div className="flex justify-center items-center py-20">
//                             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
//                         </div>
//                     ) : filteredRents.length === 0 ? (
//                         <div className="max-w-full mx-auto px-2 md:px-2">
//                             <div className="bg-white rounded-xl shadow-sm text-center py-20 border border-gray-100">
//                                 <FiHome className="mx-auto text-gray-300 mb-4" size={50} />
//                                 <p className="text-gray-500 text-lg">لا توجد عقود</p>
//                                 <button onClick={handleAdd} className="mt-5 bg-[#1e3a8a] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#172554] transition-colors">
//                                     + إضافة عقد
//                                 </button>
//                             </div>
//                         </div>
//                     ) : viewMode === "cards" ? (
//                         renderCardsView()
//                     ) : (
//                         renderTableView()
//                     )}
//                 </div>
//             </div>

//             {/* MODALS */}
//             {showAddModal && <RentAddEdit rent={selectedRent} onClose={handleModalClose} onSuccess={handleSuccess} />}
//             {showAddPaymentModal && selectedRent && <AddMonthlyPayment rent={selectedRent} onClose={handleModalClose} onSuccess={handleSuccess} />}
//             {showDetailModal && selectedRent && <DetailRent rentId={selectedRent.id} onClose={handleModalClose} />}

//             {/* HIDDEN PDF RENDER TARGET */}
//             {filteredRents.length > 0 && (
//                 <PdfRenderTarget
//                     ref={renderRef}
//                     rents={filteredRents}
//                     generatedAt={new Date().toLocaleString("en-GB")}
//                 />
//             )}

//             <style>{`
//                 /* ✅ Hide scrollbar for the horizontal scroll area */
//                 .no-scrollbar::-webkit-scrollbar {
//                     display: none;
//                 }
//                 .no-scrollbar {
//                     -ms-overflow-style: none;
//                     scrollbar-width: none;
//                 }
//             `}</style>
//         </div>
//     );
// };

// export default RentList;

