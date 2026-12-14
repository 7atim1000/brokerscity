import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Toaster } from "react-hot-toast";

import { FaBed, FaBath, FaCouch } from "react-icons/fa";
import apartmentImg from '../../assets/images/apartment.jpg';
import officeImg from '../../assets/images/office.jpg';

import {
    FiSearch,
    FiRefreshCw,
    FiHome,
    FiBriefcase,
    FiGrid,
    FiList,
    FiArrowLeft,
} from "react-icons/fi";
import { FaBuilding } from "react-icons/fa";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const UnitOwner = () => {
    const navigate = useNavigate();

    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("commercial"); // default commercial so Shops show
    const [viewMode, setViewMode] = useState("cards");

    // ✅ Logged-in owner username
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

    const fetchUnits = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("يرجى تسجيل الدخول");
                return;
            }

            const response = await fetch(`${BASE}/api/units/`, {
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
                    toast.error("فشل تحميل الوحدات");
                }
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            let unitsData = [];
            if (Array.isArray(data)) unitsData = data;
            else if (Array.isArray(data.results)) unitsData = data.results;
            else if (Array.isArray(data.units)) unitsData = data.units;
            else if (Array.isArray(data.unit)) unitsData = data.unit;

            unitsData.sort((a, b) => Number(b.id) - Number(a.id));
            setUnits(unitsData);
        } catch (error) {
            console.error("Error fetching units:", error);
            if (!error.message?.includes("401") && error.message !== "Failed to fetch") {
                toast.error("❌ حدث خطأ أثناء جلب الوحدات");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUnits();
    }, []);

    /* =========================================================
       HELPERS
    ========================================================= */
    const getCategory = (unit) => unit?.category_details || unit?.category || null;

    const getCategoryName = (unit) => {
        const category = getCategory(unit);
        if (!category) return "-";
        if (typeof category === "string") return category;
        return category?.name || category?.title || category?.category_name || "-";
    };

    const getOwnerName = (unit) => {
        const category = getCategory(unit);
        if (!category || typeof category === "string") return "-";
        const owner = category?.owner_details || category?.owner || null;
        if (!owner) return "-";
        if (typeof owner === "string") return owner;
        return owner?.name || owner?.full_name || "-";
    };

    const getLocation = (unit) => {
        const category = getCategory(unit);
        if (!category || typeof category === "string") return "-";
        return category?.location || category?.location_name || "-";
    };

    // ✅ SINGLE SOURCE OF TRUTH
    const getUnitKindStatus = (unit) => {
        const kind = String(unit?.kind || "").trim().toLowerCase();
        if (kind === "shop") return "commercial";

        const category = getCategory(unit);
        if (category && typeof category === "object" && category.status) {
            const s = String(category.status).trim().toLowerCase();
            if (s === "residential" || s === "commercial") return s;
        }

        if (unit?.category_status) {
            const s = String(unit.category_status).trim().toLowerCase();
            if (s === "residential" || s === "commercial") return s;
        }

        return "residential";
    };

    // ✅ 1. Owner filter
    const myUnits = units.filter((unit) => {
        if (!loggedUser) return false;
        const ownerName = String(getOwnerName(unit)).trim().toLowerCase();
        return ownerName === loggedUser.trim().toLowerCase();
    });

    // ✅ Search-aware base for counts
    const searchFilteredUnits = myUnits.filter((unit) => {
        const search = searchTerm.trim().toLowerCase();
        if (!search) return true;
        return (
            String(unit.name || "").toLowerCase().includes(search) ||
            String(getCategoryName(unit)).toLowerCase().includes(search) ||
            String(getLocation(unit)).toLowerCase().includes(search)
        );
    });

    const residentialCount = searchFilteredUnits.filter(
        (u) => getUnitKindStatus(u) === "residential"
    ).length;

    const commercialCount = searchFilteredUnits.filter(
        (u) => getUnitKindStatus(u) === "commercial"
    ).length;

    // ✅ List for the active tab
    const filteredUnits = myUnits.filter((unit) => {
        if (getUnitKindStatus(unit) !== selectedStatus) return false;

        const search = searchTerm.trim().toLowerCase();
        if (!search) return true;

        return (
            String(unit.name || "").toLowerCase().includes(search) ||
            String(getCategoryName(unit)).toLowerCase().includes(search) ||
            String(getLocation(unit)).toLowerCase().includes(search)
        );
    });

    const formatAmount = (amount) => {
        const number = Number(amount || 0);
        return number.toLocaleString("en-US", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        });
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            available: { label: "متاحة", className: "bg-green-100 text-green-700" },
            occupied: { label: "مشغولة", className: "bg-red-100 text-red-700" },
            rented: { label: "مؤجرة", className: "bg-green-100 text-green-700" },
            sold: { label: "مباعة", className: "bg-purple-100 text-purple-700" },
            reserved: { label: "محجوزة", className: "bg-yellow-100 text-yellow-700" },
        };
        const config = statusConfig[status];
        if (!config) {
            return <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">{status || "-"}</span>;
        }
        return <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${config.className}`}>{config.label}</span>;
    };

    const getFurnishedLabel = (unit) => {
        if (unit.furnished === true || unit.furnished === "furnished") {
            return <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-100 text-green-700">مفروشة</span>;
        }
        if (unit.unfurnished === true || unit.furnished === "unfurnished") {
            return <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-gray-100 text-gray-700">غير مفروشة</span>;
        }
        return <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-gray-100 text-gray-500">-</span>;
    };

    const getFallbackImage = (unit) => {
        return getUnitKindStatus(unit) === "commercial" ? officeImg : apartmentImg;
    };

    /* =========================================================
       CARD VIEW (✅ only النوع now — no الفئة)
    ========================================================= */
    const renderCardsView = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 max-w-full mx-auto px-2 md:px-2">
            {filteredUnits.map((unit) => {
                const categoryName = getCategoryName(unit);
                const location = getLocation(unit);

                return (
                    <div key={unit.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 relative flex flex-col overflow-hidden group hover:-translate-y-1">
                        <div className="w-full h-44 sm:h-48 overflow-hidden">
                            <img
                                src={unit.image_1 || getFallbackImage(unit)}
                                alt={unit.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                loading="lazy"
                            />
                        </div>

                        <div className="p-4 flex-1 flex flex-col">
                            <div className="mb-3">
                                <h3 className="text-base sm:text-lg font-extrabold text-gray-800 line-clamp-1">
                                    {unit.name || "بدون اسم"}
                                </h3>
                                {categoryName && categoryName !== "-" && (
                                    <p className="text-xs text-gray-500 mt-1 truncate">{categoryName}</p>
                                )}
                            </div>

                            <div className="flex justify-between items-center w-full gap-2 mb-3 bg-[#f8f7f5] p-2 rounded-lg">
                                <div className="flex flex-col w-full min-w-0">
                                    <span className="text-gray-500 font-bold text-[10px]">الموقع:</span>
                                    <span className="truncate text-gray-800 text-xs font-semibold">{location || "-"}</span>
                                </div>
                            </div>

                            {/* ✅ النوع فقط (removed الفئة) */}
                            <div className="mb-3">
                                <div className="bg-[#f8f7f5] rounded-lg py-2 px-3 flex flex-row items-center justify-between gap-2">
                                    <p className="text-[10px] font-bold text-gray-500">النوع:</p>
                                    <p className="font-extrabold text-gray-800 text-[12px] truncate">{unit.kind || "-"}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <div className="bg-blue-50 rounded-lg py-2 px-2 flex flex-col items-center justify-center border border-blue-100">
                                    <p className="text-[10px] font-bold text-blue-600 mb-1">الحالة</p>
                                    {getStatusBadge(unit.status)}
                                </div>
                                <div className="bg-emerald-50 rounded-lg py-2 px-2 flex flex-col items-center justify-center border border-emerald-100">
                                    <p className="text-[10px] font-bold text-emerald-600 mb-1">السعر</p>
                                    <p className="text-sm font-extrabold text-emerald-700" dir="ltr">
                                        {unit.price !== null && unit.price !== undefined ? formatAmount(unit.price) : "-"}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1 mt-auto">
                                <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1">
                                    <FaBed className="text-blue-400" size={18} />
                                    <p className="font-extrabold text-gray-800 text-[10px]">{unit.bedrooms ?? "-"}</p>
                                </div>
                                <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1">
                                    <FaBath className="text-emerald-500" size={18} />
                                    <p className="font-extrabold text-gray-800 text-[10px]">{unit.bathrooms ?? "-"}</p>
                                </div>
                                <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1">
                                    <FaCouch className="text-amber-500" size={18} />
                                    {getFurnishedLabel(unit)}
                                </div>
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
            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                    <table className="w-full text-right whitespace-nowrap">
                        <thead className="bg-[#f8f7f5] border-b border-gray-200">
                            <tr>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">الصورة</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">اسم الوحدة</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">التصنيف</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">الموقع</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">النوع (Kind)</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">الحالة</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">السعر</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">غرف</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">حمامات</th>
                                <th className="px-3 sm:px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">مفروشة</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredUnits.map((unit, index) => (
                                <tr key={unit.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-700">{index + 1}</td>
                                    <td className="px-3 sm:px-4 py-3">
                                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-gray-200 shadow-sm mx-auto">
                                            <img
                                                src={unit.image_1 || getFallbackImage(unit)}
                                                alt={unit.name}
                                                className="w-full h-full object-cover"
                                                loading="lazy"
                                            />
                                        </div>
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-sm font-bold text-gray-800">{unit.name || "-"}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-700">{getCategoryName(unit)}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-700">{getLocation(unit)}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-700 font-bold">{unit.kind || "-"}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm">{getStatusBadge(unit.status)}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-800 font-bold">
                                        {unit.price !== null && unit.price !== undefined ? formatAmount(unit.price) : "-"}
                                    </td>
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-700">{unit.bedrooms ?? "-"}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-700">{unit.bathrooms ?? "-"}</td>
                                    <td className="px-3 sm:px-4 py-3 text-sm">{getFurnishedLabel(unit)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#f8f7f5] py-4 sm:py-6 md:py-8 px-2 sm:px-3 lg:px-2 rtl" dir="rtl">
            <Toaster position="top-center" reverseOrder={false} />

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row justify-between items-center max-w-full mx-auto px-2 md:px-2 mb-5 sm:mb-6 md:mb-8 gap-3 sm:gap-4 lg:shadow-sm rounded-xl bg-white p-3 sm:p-4">
                <div className="text-center sm:text-right flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
                    <button
                        onClick={() => navigate(-1)}
                        className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100 shrink-0"
                        title="رجوع"
                    >
                        <FiArrowLeft size={20} />
                    </button>

                    <div className="flex items-center gap-3 mx-auto sm:mx-0">
                        <div className="hidden sm:flex w-12 h-12 rounded-xl bg-[#1e3a8a]/10 items-center justify-center shrink-0">
                            <FaBuilding className="text-[#1e3a8a]" size={24} />
                        </div>
                        <div className="text-center sm:text-right">
                            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-800 tracking-wide">وحداتي</h2>
                            <p className="text-xs sm:text-sm md:text-base text-gray-500 mt-1">إدارة الوحدات العقارية الخاصة بك</p>
                        </div>
                    </div>
                </div>

                <div className="flex gap-2 w-full sm:w-auto justify-end">
                    <button
                        type="button"
                        onClick={fetchUnits}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full sm:w-auto"
                    >
                        <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
                        <span className="sm:hidden">تحديث</span>
                    </button>
                </div>
            </div>

            {/* FILTERS */}
            <div className="max-w-full mx-auto px-2 md:px-2 mb-4 sm:mb-5">
                <div className="flex flex-col md:flex-row gap-3 sm:gap-4 items-center">
                    <div className="relative w-full md:flex-1">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="بحث باسم الوحدة أو التصنيف أو الموقع..."
                            className="w-full px-4 py-3 pl-12 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent bg-white text-right text-sm sm:text-base"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="w-full md:w-auto flex gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setViewMode("cards")}
                            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "cards" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}
                        >
                            <FiGrid size={18} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("table")}
                            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "table" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}
                        >
                            <FiList size={18} />
                        </button>
                    </div>
                </div>

                {/* ✅ Status tabs — fixed for laptop/large screens
                    - Mobile: stacked full-width (unchanged)
                    - Tablet: inline (unchanged)
                    - Laptop/Large: equal flex-1 for both, both visible with counts */}
                <div className="w-full flex flex-col sm:flex-row gap-2 sm:gap-3 justify-start mt-3 sm:mt-4">
                    <button
                        type="button"
                        onClick={() => setSelectedStatus("residential")}
                        className={`w-full sm:flex-1 flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl border-2 cursor-pointer font-extrabold text-sm sm:text-base transition-all duration-300 ${selectedStatus === "residential" ? "bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-lg sm:scale-[1.02]" : "bg-[#1e3a8a]/5 text-[#1e3a8a] border-[#1e3a8a]/20 hover:bg-[#1e3a8a]/10"}`}
                    >
                        <FiHome size={19} className="sm:w-[21px] sm:h-[21px]" /> <span>سكني</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${selectedStatus === "residential" ? "bg-white/20 text-white" : "bg-white text-[#1e3a8a]"}`}>{residentialCount}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setSelectedStatus("commercial")}
                        className={`w-full sm:flex-1 flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl border-2 cursor-pointer font-extrabold text-sm sm:text-base transition-all duration-300 ${selectedStatus === "commercial" ? "bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-lg sm:scale-[1.02]" : "bg-[#1e3a8a]/5 text-[#1e3a8a] border-[#1e3a8a]/20 hover:bg-[#1e3a8a]/10"}`}
                    >
                        <FiBriefcase size={19} className="sm:w-[21px] sm:h-[21px]" /> <span>تجاري</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${selectedStatus === "commercial" ? "bg-white/20 text-white" : "bg-white text-[#1e3a8a]"}`}>{commercialCount}</span>
                    </button>
                </div>
            </div>

            {/* CONTENT */}
            {loading ? (
                <div className="flex justify-center items-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" />
                </div>
            ) : filteredUnits.length === 0 ? (
                <div className="max-w-full mx-auto px-2 md:px-2">
                    <div className="bg-white rounded-xl shadow-sm text-center py-16 sm:py-20 px-4 border border-gray-100">
                        <FaBuilding className="mx-auto text-gray-300 mb-4" size={50} />
                        <p className="text-gray-500 text-base sm:text-lg font-bold">لا توجد وحدات في هذا التصنيف</p>
                        <p className="text-gray-400 text-xs sm:text-sm mt-2">
                            {selectedStatus === "commercial"
                                ? "لا توجد وحدات تجارية (Shop) خاصة بك"
                                : "لم يتم تعيينك كمالك لأي وحدة سكنية حتى الآن"}
                        </p>
                    </div>
                </div>
            ) : viewMode === "cards" ? (
                renderCardsView()
            ) : (
                renderTableView()
            )}
        </div>
    );
};

export default UnitOwner;
// import React, { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import toast from "react-hot-toast"; 
// import { Toaster } from "react-hot-toast";

// import EditUnit from "../../components/ar/propertymanagement/EditUnit";
// import DetailUnit from "../../components/ar/propertymanagement/DetailUnit";

// import { GiVillage } from "react-icons/gi";
// import { CiEdit } from "react-icons/ci";
// import { MdDeleteForever } from "react-icons/md";
// import { FaBed, FaBath, FaCouch, FaExclamationTriangle, FaTrash } from "react-icons/fa";

// import apartmentImg from '../../assets/images/apartment.jpg';
// import officeImg from '../../assets/images/office.jpg'; 

// import {
//     FiEye,
//     FiSearch,
//     FiRefreshCw,
//     FiHome,
//     FiBriefcase,
//     FiGrid,
//     FiList,
//     FiArrowLeft, 
// } from "react-icons/fi";

// import { FaBuilding } from "react-icons/fa";

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const UnitOwner = () => {
//     const navigate = useNavigate(); 

//     const [units, setUnits] = useState([]);
//     const [loading, setLoading] = useState(false);

//     const [showEditModal, setShowEditModal] = useState(false);
//     const [showDetailModal, setShowDetailModal] = useState(false);

//     const [selectedUnit, setSelectedUnit] = useState(null);
//     const [searchTerm, setSearchTerm] = useState("");

//     const [confirmDelete, setConfirmDelete] = useState(null);
//     const [deleting, setDeleting] = useState(false);

//     const [selectedStatus, setSelectedStatus] = useState("residential");
//     const [viewMode, setViewMode] = useState("cards");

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

//     const fetchUnits = async () => {
//         setLoading(true);
//         try {
//             const token = localStorage.getItem("access_token");
//             if (!token) {
//                 toast.error("يرجى تسجيل الدخول");
//                 return;
//             }

//             const response = await fetch(`${BASE}/api/units/`, {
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
//                     toast.error("فشل تحميل الوحدات");
//                 }
//                 throw new Error(`HTTP error! status: ${response.status}`);
//             }

//             const data = await response.json();
//             let unitsData = [];
//             if (Array.isArray(data)) unitsData = data;
//             else if (Array.isArray(data.results)) unitsData = data.results;
//             else if (Array.isArray(data.units)) unitsData = data.units;
//             else if (Array.isArray(data.unit)) unitsData = data.unit;

//             unitsData.sort((a, b) => Number(b.id) - Number(a.id));

//             setUnits(unitsData);
//         } catch (error) {
//             console.error("Error fetching units:", error);
//             if (!error.message?.includes("401") && error.message !== "Failed to fetch") {
//                 toast.error("❌ حدث خطأ أثناء جلب الوحدات");
//             }
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchUnits();
//     }, []);

//     const handleConfirmDelete = async () => {
//         if (!confirmDelete) return;
//         setDeleting(true);

//         try {
//             const token = localStorage.getItem("access_token");
//             const response = await fetch(`${BASE}/api/units/${confirmDelete.id}/delete/`, {
//                 method: "DELETE",
//                 headers: {
//                     "Content-Type": "application/json",
//                     Authorization: `Bearer ${token}`,
//                 },
//             });

//             if (!response.ok) {
//                 let message = "فشل حذف الوحدة";
//                 const data = await response.json().catch(() => null);
//                 if (data?.detail || data?.message) message = data.detail || data.message;
//                 throw new Error(message);
//             }

//             toast.success("✅ تم حذف الوحدة بنجاح");
//             setConfirmDelete(null);
//             fetchUnits();
//         } catch (error) {
//             console.error("Error deleting unit:", error);
//             toast.error(`❌ ${error.message || "حدث خطأ أثناء حذف الوحدة"}`);
//         } finally {
//             setDeleting(false);
//         }
//     };

//     const handleEdit = (unit) => { setSelectedUnit(unit); setShowEditModal(true); };
//     const handleDetails = (unit) => { setSelectedUnit(unit); setShowDetailModal(true); };
    
//     const handleModalClose = () => {
//         setShowEditModal(false);
//         setShowDetailModal(false);
//         setSelectedUnit(null);
//     };

//     /* =========================================================
//        HELPERS & DATA EXTRACTION
//     ========================================================= */
//     const getCategory = (unit) => unit?.category_details || unit?.category || null;
    
//     const getCategoryName = (unit) => {
//         const category = getCategory(unit);
//         if (!category) return "-";
//         if (typeof category === "string") return category;
//         return category?.name || category?.title || category?.category_name || "-";
//     };

//     const getOwnerName = (unit) => {
//         const category = getCategory(unit);
//         if (!category || typeof category === "string") return "-";
//         const owner = category?.owner_details || category?.owner || null;
//         if (!owner) return "-";
//         if (typeof owner === "string") return owner;
//         return owner?.name || owner?.full_name || "-";
//     };

//     const getLocation = (unit) => {
//         const category = getCategory(unit);
//         if (!category || typeof category === "string") return "-";
//         return category?.location || category?.location_name || "-";
//     };

//     // ✅ 1. Filter by Logged-in Owner
//     const myUnits = units.filter((unit) => {
//         if (!loggedUser) return false;
//         const ownerName = String(getOwnerName(unit)).trim().toLowerCase();
//         return ownerName === loggedUser.trim().toLowerCase();
//     });

//     const residentialCount = myUnits.filter((u) => 
//         u?.category_details?.status === "residential" || u?.category?.status === "residential"
//     ).length;
    
//     const commercialCount = myUnits.filter((u) => 
//         u?.category_details?.status === "commercial" || u?.category?.status === "commercial"
//     ).length;

//     // ✅ 2. Filter by Status & Search Term
//     const filteredUnits = myUnits.filter((unit) => {
//         const category = getCategory(unit);
//         const categoryStatus = category && typeof category === "object" 
//             ? category?.status 
//             : unit?.category_status || "";

//         if (categoryStatus !== selectedStatus) return false;

//         const search = searchTerm.trim().toLowerCase();
//         if (!search) return true;

//         return (
//             String(unit.name || "").toLowerCase().includes(search) ||
//             String(getCategoryName(unit)).toLowerCase().includes(search) ||
//             String(getLocation(unit)).toLowerCase().includes(search)
//         );
//     });

//     const formatAmount = (amount) => {
//         const number = Number(amount || 0);
//         return number.toLocaleString("en-US", {
//             minimumFractionDigits: 0,
//             maximumFractionDigits: 2,
//         });
//     };

//     const getTypeLabel = (type) => {
//         const types = { apartment: "شقة", vila: "فيلا", villa: "فيلا", room: "غرفة" };
//         return types[type] || type || "-";
//     };

//     const getStatusBadge = (status) => {
//         const statusConfig = {
//             available: { label: "متاحة", className: "bg-green-100 text-green-700" },
//             occupied: { label: "مشغولة", className: "bg-red-100 text-red-700" },
//             rented: { label: "مؤجرة", className: "bg-green-100 text-green-700" },
//             sold: { label: "مباعة", className: "bg-purple-100 text-purple-700" },
//             reserved: { label: "محجوزة", className: "bg-yellow-100 text-yellow-700" },
//         };

//         const config = statusConfig[status];

//         if (!config) {
//             return <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">{status || "-"}</span>;
//         }
//         return <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${config.className}`}>{config.label}</span>;
//     };

//     const getFurnishedLabel = (unit) => {
//         if (unit.furnished === true || unit.furnished === "furnished") {
//             return <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-100 text-green-700">مفروشة</span>;
//         }
//         if (unit.unfurnished === true || unit.furnished === "unfurnished") {
//             return <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-gray-100 text-gray-700">غير مفروشة</span>;
//         }
//         return <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-gray-100 text-gray-500">-</span>;
//     };

//     const getFallbackImage = (unit) => {
//         const category = getCategory(unit);
//         const status = category?.status || "";
//         const isShop = String(unit.kind || "").toLowerCase() === "shop";
        
//         return (status === "commercial" || isShop) ? officeImg : apartmentImg;
//     };

//     /* =========================================================
//        CARD VIEW
//     ========================================================= */
//     const renderCardsView = () => (
//         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5 max-w-full mx-auto px-2 md:px-2">
//             {filteredUnits.map((unit) => {
//                 const categoryName = getCategoryName(unit);
//                 const location = getLocation(unit);

//                 return (
//                     <div key={unit.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 relative group flex flex-col hover:-translate-y-1">
                        
//                         {/* Top Buttons */}
//                         <button
//                             onClick={() => setConfirmDelete(unit)}
//                             className="absolute cursor-pointer top-3 left-3 p-2 rounded-full transition-all duration-300 z-10 bg-white/80 backdrop-blur-sm hover:bg-red-50 hover:scale-110 active:scale-95 shadow-sm"
//                             title="حذف الوحدة"
//                         >
//                             <MdDeleteForever className="text-red-500" size={22} />
//                         </button>

//                         <button
//                             onClick={() => handleEdit(unit)}
//                             className="absolute cursor-pointer top-3 right-3 p-2 rounded-full bg-white/80 backdrop-blur-sm hover:bg-gray-100 hover:scale-110 active:scale-95 transition-all duration-300 z-10 shadow-sm"
//                             title="تعديل الوحدة"
//                         >
//                             <CiEdit className="text-[#1e3a8a]" size={22} />
//                         </button>

//                         {/* Image */}
//                         <div className="w-full h-48 overflow-hidden rounded-t-2xl">
//                             <img 
//                                 src={unit.image_1 || getFallbackImage(unit)} 
//                                 alt={unit.name} 
//                                 className="w-full h-full object-cover"
//                             />
//                         </div>

//                         <div className="p-4 flex-1 flex flex-col">
//                             {/* Name & Category */}
//                             <div className="mb-3">
//                                 <h3 className="text-lg font-extrabold text-gray-800 line-clamp-1">
//                                     {unit.name || "بدون اسم"}
//                                 </h3>
//                                 {categoryName && categoryName !== "-" && (
//                                     <p className="text-xs text-gray-500 mt-1 truncate">{categoryName}</p>
//                                 )}
//                             </div>

//                             {/* Location */}
//                             <div className="flex justify-between items-center w-full gap-2 mb-4 bg-[#f8f7f5] p-2 rounded-lg">
//                                 <div className="flex flex-col w-full">
//                                     <span className="text-gray-500 font-bold text-[10px]">الموقع:</span>
//                                     <span className="truncate text-gray-800 text-xs font-semibold">{location || "-"}</span>
//                                 </div>
//                             </div>

//                             {/* Kind & Type */}
//                             <div className="grid grid-cols-2 gap-2 mb-4">
//                                 <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1.5">
//                                     <p className="text-[10px] font-bold text-gray-500">النوع:</p>
//                                     <p className="font-extrabold text-gray-800 text-[11px]">{unit.kind || "-"}</p>
//                                 </div>
                                
//                             </div>

//                             {/* Status & Price */}
//                             <div className="grid grid-cols-2 gap-2 mb-4">
//                                 <div className="bg-blue-50 rounded-lg py-2 px-2 flex flex-col items-center justify-center border border-blue-100">
//                                     <p className="text-[10px] font-bold text-blue-600 mb-1">الحالة</p>
//                                     {getStatusBadge(unit.status)}
//                                 </div>
//                                 <div className="bg-emerald-50 rounded-lg py-2 px-2 flex flex-col items-center justify-center border border-emerald-100">
//                                     <p className="text-[10px] font-bold text-emerald-600 mb-1">السعر</p>
//                                     <p className="text-sm font-extrabold text-emerald-700" dir="ltr">
//                                         {unit.price !== null && unit.price !== undefined ? formatAmount(unit.price) : "-"}
//                                     </p>
//                                 </div>
//                             </div>

//                             {/* Extras */}
//                             <div className="grid grid-cols-3 gap-1 mb-4">
//                                 <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1">
//                                     <FaBed className="text-blue-400" size={20} />
//                                     <p className="font-extrabold text-gray-800 text-[10px]">{unit.bedrooms ?? "-"}</p>
//                                 </div>
//                                 <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1">
//                                     <FaBath className="text-emerald-500" size={20} />
//                                     <p className="font-extrabold text-gray-800 text-[10px]">{unit.bathrooms ?? "-"}</p>
//                                 </div>
//                                 <div className="bg-[#f8f7f5] rounded-lg py-1.5 flex flex-row items-center justify-center gap-1">
//                                     <FaCouch className="text-amber-500" size={20} />
//                                     {getFurnishedLabel(unit)}
//                                 </div>
//                             </div>

//                             {/* Actions */}
//                             <div className="mt-auto border-t border-gray-100 pt-4 flex gap-2">
//                                 <button
//                                     onClick={() => handleDetails(unit)}
//                                     className="flex-1 cursor-pointer shadow-sm bg-white text-[#1e3a8a] py-2 px-2 rounded-lg font-extrabold text-xs transition-all duration-300 hover:bg-gray-50 hover:scale-105 active:scale-95 flex items-center justify-center gap-1 border border-gray-200"
//                                 >
//                                     <FiEye size={14} /> التفاصيل
//                                 </button>
//                                 <button
//                                     onClick={() => handleEdit(unit)}
//                                     className="flex-1 cursor-pointer bg-[#1e3a8a] shadow-sm text-white py-2 px-2 rounded-lg font-extrabold text-xs transition-all duration-300 hover:bg-[#172554] hover:scale-105 active:scale-95 flex items-center justify-center gap-1"
//                                 >
//                                     <CiEdit size={14} /> تعديل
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
//             <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
//                 <div className="overflow-x-auto">
//                     <table className="w-full text-right">
//                         <thead className="bg-[#f8f7f5] border-b border-gray-200">
//                             <tr>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الصورة</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">اسم الوحدة</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">التصنيف</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الموقع</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">النوع (Kind)</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">الحالة</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">السعر</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">غرف</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">حمامات</th>
//                                 <th className="px-4 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">مفروشة</th>
//                                 <th className="px-4 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">الإجراءات</th>
//                             </tr>
//                         </thead>
//                         <tbody className="divide-y divide-gray-100">
//                             {filteredUnits.map((unit, index) => (
//                                 <tr key={unit.id} className="hover:bg-gray-50 transition-colors">
//                                     <td className="px-4 py-4 text-sm text-gray-700">{index + 1}</td>
                                    
//                                     <td className="px-4 py-4">
//                                         <div className="w-12 h-12 rounded-lg overflow-hidden border border-gray-200 shadow-sm mx-auto">
//                                             <img 
//                                                 src={unit.image_1 || getFallbackImage(unit)} 
//                                                 alt={unit.name} 
//                                                 className="w-full h-full object-cover" 
//                                             />
//                                         </div>
//                                     </td>

//                                     <td className="px-4 py-4 text-sm font-bold text-gray-800">{unit.name || "-"}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{getCategoryName(unit)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{getLocation(unit)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700 font-bold">{unit.kind || "-"}</td>
//                                     <td className="px-4 py-4 text-sm">{getStatusBadge(unit.status)}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-800 font-bold">
//                                         {unit.price !== null && unit.price !== undefined ? formatAmount(unit.price) : "-"}
//                                     </td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{unit.bedrooms ?? "-"}</td>
//                                     <td className="px-4 py-4 text-sm text-gray-700">{unit.bathrooms ?? "-"}</td>
//                                     <td className="px-4 py-4 text-sm">{getFurnishedLabel(unit)}</td>
//                                     <td className="px-4 py-4 text-center">
//                                         <div className="flex justify-center gap-1">
//                                             <button onClick={() => handleDetails(unit)} className="p-2 cursor-pointer text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="التفاصيل">
//                                                 <FiEye size={18} />
//                                             </button>
//                                             <button onClick={() => handleEdit(unit)} className="p-2 cursor-pointer text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors" title="تعديل">
//                                                 <CiEdit size={18} />
//                                             </button>
//                                             <button onClick={() => setConfirmDelete(unit)} className="p-2 cursor-pointer text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="حذف">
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
//         <div className="min-h-screen bg-[#f8f7f5] py-6 px-2 md:py-8 md:px-3 lg:py-5 lg:px-2 rtl" dir="rtl">
//             <Toaster position="top-center" reverseOrder={false} />

//             {/* HEADER */}
//             <div className="flex flex-col sm:flex-row justify-between items-center max-w-full mx-auto px-2 md:px-2 mb-6 md:mb-8 lg:mb-10 gap-4 lg:shadow-sm rounded-xl bg-white p-4">
//                 <div className="text-center sm:text-right flex items-center gap-4">
//                     <button
//                         onClick={() => navigate(-1)}
//                         className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors shadow-sm border border-emerald-100"
//                         title="رجوع"
//                     >
//                         <FiArrowLeft size={20} />
//                     </button>

//                     <div className="flex items-center gap-3">
//                         <div className="hidden sm:flex w-12 h-12 rounded-xl bg-[#1e3a8a]/10 items-center justify-center">
//                             <FaBuilding className="text-[#1e3a8a]" size={24} />
//                         </div>
//                         <div>
//                             <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-800 tracking-wide">وحداتي</h2>
//                             <p className="text-sm md:text-base text-gray-500 mt-1">إدارة الوحدات العقارية الخاصة بك</p>
//                         </div>
//                     </div>
//                 </div>

//                 <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
//                     <button type="button" onClick={() => navigate("/ar/category")} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#0f766e] cursor-pointer text-white px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 hover:bg-[#115e59] hover:scale-105 shadow-sm">
//                         <GiVillage size={20} /> البنايات والفلل
//                     </button>
//                     <button type="button" onClick={fetchUnits} disabled={loading} className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-5 py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full sm:w-auto">
//                         <FiRefreshCw size={18} className={loading ? "animate-spin" : ""} />
//                     </button>
//                 </div>
//             </div>

//             {/* FILTERS */}
//             <div className="max-w-full mx-auto px-2 md:px-2 mb-5">
//                 <div className="flex flex-col md:flex-row gap-4 items-center">
//                     <div className="relative w-full md:flex-1">
//                         <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
//                         <input
//                             type="text"
//                             placeholder="بحث باسم الوحدة أو التصنيف أو الموقع..."
//                             className="w-full px-4 py-3 pl-12 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent bg-white text-right"
//                             value={searchTerm}
//                             onChange={(e) => setSearchTerm(e.target.value)}
//                         />
//                     </div>
//                     <div className="w-full md:w-auto flex gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
//                         <button type="button" onClick={() => setViewMode("cards")} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "cards" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
//                             <FiGrid size={18} />
//                         </button>
//                         <button type="button" onClick={() => setViewMode("table")} className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${viewMode === "table" ? "bg-[#1e3a8a] text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
//                             <FiList size={18} />
//                         </button>
//                     </div>
//                 </div>

//                 <div className="w-full flex flex-col sm:flex-row gap-3 justify-start mt-4">
//                     <button type="button" onClick={() => setSelectedStatus("residential")} className={`flex-1 sm:flex-none flex items-center justify-center gap-3 min-w-[220px] px-6 py-3 rounded-xl border-2 cursor-pointer font-extrabold transition-all duration-300 ${selectedStatus === "residential" ? "bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-lg scale-[1.02]" : "bg-[#1e3a8a]/5 text-[#1e3a8a] border-[#1e3a8a]/20 hover:bg-[#1e3a8a]/10"}`}>
//                         <FiHome size={21} /> <span>سكني</span>
//                         <span className={`px-2 py-0.5 rounded-full text-xs ${selectedStatus === "residential" ? "bg-white/20 text-white" : "bg-white text-[#1e3a8a]"}`}>{residentialCount}</span>
//                     </button>
//                     <button type="button" onClick={() => setSelectedStatus("commercial")} className={`flex-1 sm:flex-none flex items-center justify-center gap-3 min-w-[220px] px-6 py-3 rounded-xl border-2 cursor-pointer font-extrabold transition-all duration-300 ${selectedStatus === "commercial" ? "bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-lg scale-[1.02]" : "bg-[#1e3a8a]/5 text-[#1e3a8a] border-[#1e3a8a]/20 hover:bg-[#1e3a8a]/10"}`}>
//                         <FiBriefcase size={21} /> <span>تجاري</span>
//                         <span className={`px-2 py-0.5 rounded-full text-xs ${selectedStatus === "commercial" ? "bg-white/20 text-white" : "bg-white text-[#1e3a8a]"}`}>{commercialCount}</span>
//                     </button>
//                 </div>
//             </div>

//             {/* CONTENT */}
//             {loading ? (
//                 <div className="flex justify-center items-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]" /></div>
//             ) : filteredUnits.length === 0 ? (
//                 <div className="max-w-full mx-auto px-2 md:px-2">
//                     <div className="bg-white rounded-xl shadow-sm text-center py-20 border border-gray-100">
//                         <FaBuilding className="mx-auto text-gray-300 mb-4" size={50} />
//                         <p className="text-gray-500 text-lg">لا توجد وحدات خاصة بك</p>
//                         <p className="text-gray-400 text-sm mt-2">لم يتم تعيينك كمالك لأي وحدة حتى الآن</p>
//                     </div>
//                 </div>
//             ) : viewMode === "cards" ? renderCardsView() : renderTableView()}

//             {/* EDIT UNIT */}
//             {showEditModal && selectedUnit && <EditUnit unitId={selectedUnit.id} onClose={handleModalClose} onSuccess={fetchUnits} />}
            
//             {/* DETAILS */}
//             {showDetailModal && selectedUnit && <DetailUnit unitData={selectedUnit} onClose={handleModalClose} />}

//             {/* DELETE CONFIRMATION MODAL */}
//             {confirmDelete && (
//                 <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={(e) => { if (e.target === e.currentTarget && !deleting) setConfirmDelete(null); }}>
//                     <div className="w-full max-w-md bg-white rounded-2xl shadow-[0_25px_80px_rgba(0,0,0,0.3)] overflow-hidden" style={{ animation: "modalIn 0.25s ease-out" }}>
//                         <div className="h-1.5 bg-gradient-to-r from-red-400 via-red-500 to-red-400" />
//                         <div className="flex justify-center pt-6">
//                             <div className="relative">
//                                 <div className="absolute inset-0 rounded-full bg-red-500/20 blur-xl animate-pulse" />
//                                 <div className="relative w-16 h-16 rounded-full bg-red-50 border-2 border-red-200 flex items-center justify-center">
//                                     <FaExclamationTriangle className="text-red-500" size={28} />
//                                 </div>
//                             </div>
//                         </div>
//                         <div className="px-6 pt-4 pb-6 text-center">
//                             <h3 className="text-xl font-extrabold text-gray-800 mb-2">تأكيد الحذف</h3>
//                             <p className="text-sm text-gray-600 leading-relaxed mb-4">
//                                 هل أنت متأكد من حذف هذه الوحدة؟<br />
//                                 <span className="font-extrabold text-gray-800 mt-1 inline-block">{confirmDelete.name || "وحدة بدون اسم"}</span>
//                             </p>
//                             <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 mb-4">
//                                 <p className="text-xs text-red-700 font-bold">⚠️ لا يمكن التراجع عن هذا الإجراء</p>
//                             </div>
//                             <div className="flex flex-col md:flex-row gap-3">
//                                 <button onClick={handleConfirmDelete} disabled={deleting} className="flex-1 flex items-center justify-center gap-2 bg-red-500 text-white font-extrabold px-5 py-3 rounded-xl transition-all duration-300 hover:bg-red-600 hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">
//                                     {deleting ? (
//                                         <>
//                                             <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                             </svg>
//                                             جاري الحذف...
//                                         </>
//                                     ) : (
//                                         <><FaTrash size={14} /> نعم، احذف</>
//                                     )}
//                                 </button>
//                                 <button onClick={() => setConfirmDelete(null)} disabled={deleting} className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-700 font-extrabold px-5 py-3 rounded-xl transition-all duration-300 hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">إلغاء</button>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             <style>{`
//                 @keyframes modalIn {
//                     from { opacity: 0; transform: scale(0.95) translateY(15px); }
//                     to   { opacity: 1; transform: scale(1) translateY(0); }
//                 }
//             `}</style>
//         </div>
//     );
// };

// export default UnitOwner;