import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { MdDeleteForever, MdModeEdit, MdVisibility, MdClose } from "react-icons/md";
import {
    FiTag, FiCheckCircle, FiXCircle, FiGrid, FiList, FiSearch,
    FiX, FiAlertTriangle, FiPlus, FiFileText,
} from "react-icons/fi";
import { FaHandshake } from "react-icons/fa";

import AddEditOwnership from "../../components/en/locations/AddEditOwnerShip"; // Adjust path if needed

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const INPUT_CLASS =
    "w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]";

const Ownership = () => {
    const [ownerships, setOwnerships] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"
    const [searchTerm, setSearchTerm] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [selectedOwnership, setSelectedOwnership] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    /* =========================================================
       FETCH DATA
    ========================================================= */
    const fetchOwnerships = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                window.location.href = "/login";
                return;
            }

            const res = await fetch(`${BASE}/api/ownership/`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.status === 401) {
                localStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (!res.ok) throw new Error("Failed to load ownerships");

            const data = await res.json();
            setOwnerships(Array.isArray(data) ? data : data.results || []);
        } catch (err) {
            console.error("Fetch error:", err);
            setError("تعذر تحميل بيانات الملكية");
            toast.error("تعذر تحميل بيانات الملكية");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOwnerships();
    }, []);

    /* =========================================================
       DELETE
    ========================================================= */
    const handleDelete = async () => {
        if (!deleteConfirm) return;
        setDeletingId(deleteConfirm.id);
        try {
            const token = localStorage.getItem("access_token");
            const res = await fetch(`${BASE}/api/ownership/${deleteConfirm.id}/`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) throw new Error("Delete failed");

            toast.success("✅ تم حذف نوع الملكية بنجاح");
            setDeleteConfirm(null);
            fetchOwnerships();
        } catch (err) {
            console.error("Delete error:", err);
            toast.error("❌ فشل حذف نوع الملكية");
        } finally {
            setDeletingId(null);
        }
    };

    /* =========================================================
       FILTER
    ========================================================= */
    const filtered = ownerships.filter((o) => {
        const term = searchTerm.toLowerCase();
        return (
            (o.name || "").toLowerCase().includes(term) ||
            (o.description || "").toLowerCase().includes(term)
        );
    });

    /* =========================================================
       RENDER: LOADING / ERROR
    ========================================================= */
    if (loading && ownerships.length === 0) {
        return (
            <div dir="rtl" className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-4">
                <div className="w-12 h-12 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin"></div>
                <p className="text-[#1e3a8a] text-lg font-extrabold">جاري تحميل أنواع الملكية...</p>
            </div>
        );
    }

    if (error && ownerships.length === 0) {
        return (
            <div dir="rtl" className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-4 p-5 text-center">
                <FiAlertTriangle className="text-red-500" size={48} />
                <p className="text-red-500 text-lg font-extrabold">{error}</p>
                <button
                    onClick={fetchOwnerships}
                    className="bg-[#1e3a8a] text-white px-8 py-3 rounded-lg font-extrabold hover:bg-[#172554] transition-colors cursor-pointer"
                >
                    إعادة المحاولة
                </button>
            </div>
        );
    }

    /* =========================================================
       MAIN RENDER
    ========================================================= */
    return (
        <div dir="rtl" className="min-h-screen bg-[#f8f7f5] py-8 px-4 md:py-10 md:px-6 lg:py-8 lg:px-8 font-sans relative pb-24">
            <ToastContainer position="top-left" theme="light" />

            {/* HEADER */}
            <div className="flex flex-col sm:flex-row justify-between items-center max-w-7xl mx-auto mb-8 gap-4">
                <div className="text-center sm:text-right w-full sm:w-auto">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 flex items-center justify-center sm:justify-start gap-3">
                        <FaHandshake className="text-[#1e3a8a]" /> أنواع الملكية
                    </h2>
                    <p className="text-sm md:text-base text-gray-500 mt-2">
                        إدارة أنواع الملكية المتاحة (Freehold، Leasehold، Off-plan...)
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {/* View Toggle */}
                    <div className="flex bg-white p-1.5 rounded-lg border border-gray-200 shadow-sm shrink-0">
                        <button
                            onClick={() => setViewMode("cards")}
                            className={`p-2 rounded-md transition-all cursor-pointer ${
                                viewMode === "cards"
                                    ? "bg-[#1e3a8a] text-white shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            }`}
                            title="عرض كروت"
                        >
                            <FiGrid size={18} />
                        </button>
                        <button
                            onClick={() => setViewMode("table")}
                            className={`p-2 rounded-md transition-all cursor-pointer ${
                                viewMode === "table"
                                    ? "bg-[#1e3a8a] text-white shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            }`}
                            title="عرض جدول"
                        >
                            <FiList size={18} />
                        </button>
                    </div>

                    <button
                        onClick={() => {
                            setSelectedOwnership(null);
                            setShowModal(true);
                        }}
                        className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-extrabold text-sm transition-all duration-300 bg-[#1e3a8a] text-white hover:bg-[#172554] shadow-md hover:shadow-lg hover:-translate-y-0.5 whitespace-nowrap cursor-pointer w-full sm:w-auto"
                    >
                        <FiPlus size={18} /> إضافة نوع ملكية
                    </button>
                </div>
            </div>

            {/* SEARCH BAR */}
            <div className="max-w-7xl mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="relative">
                    <FiSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="ابحث بالاسم أو الوصف..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pr-11 pl-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent bg-white text-sm"
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm("")}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                        >
                            <FiX size={16} />
                        </button>
                    )}
                </div>
            </div>

            {/* CONTENT */}
            <div className="max-w-7xl mx-auto">
                {filtered.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
                        <FiTag className="mx-auto text-gray-300 mb-4" size={48} />
                        <h3 className="text-xl font-extrabold text-gray-800 mb-2">
                            {searchTerm ? "لا توجد نتائج مطابقة" : "لا توجد أنواع ملكية"}
                        </h3>
                        <p className="text-gray-500 mb-6">
                            {searchTerm ? "جرب البحث بكلمة أخرى" : "ابدأ بإضافة نوع ملكية جديد"}
                        </p>
                        {!searchTerm && (
                            <button
                                onClick={() => { setSelectedOwnership(null); setShowModal(true); }}
                                className="bg-[#1e3a8a] text-white px-6 py-2.5 rounded-lg font-bold hover:bg-[#172554] transition-colors cursor-pointer"
                            >
                                + إضافة نوع ملكية
                            </button>
                        )}
                    </div>
                ) : viewMode === "cards" ? (
                    /* ---------------- CARDS VIEW ---------------- */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {filtered.map((item) => (
                            <div
                                key={item.id}
                                className="group relative bg-white rounded-xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col"
                            >
                                <div className={`h-1.5 w-full ${item.is_active ? "bg-emerald-500" : "bg-red-500"}`} />

                                <div className="p-5 flex-1 flex flex-col">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.is_active ? "bg-[#1e3a8a]/10 text-[#1e3a8a]" : "bg-red-50 text-red-500"}`}>
                                            <FaHandshake size={24} />
                                        </div>
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${item.is_active ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-red-50 text-red-700 border border-red-100"}`}>
                                            {item.is_active ? <FiCheckCircle size={12} /> : <FiXCircle size={12} />}
                                            {item.is_active ? "نشط" : "معطل"}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-extrabold text-gray-800 mb-2 truncate" title={item.name}>
                                        {item.name}
                                    </h3>
                                    
                                    <p className="text-sm text-gray-500 line-clamp-2 min-h-[40px] mb-4">
                                        {item.description || "لا يوجد وصف"}
                                    </p>

                                    <div className="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center">
                                        <button
                                            onClick={() => { setSelectedOwnership(item); setShowModal(true); }}
                                            className="text-[#1e3a8a] hover:bg-[#1e3a8a]/10 p-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                                        >
                                            <MdModeEdit size={16} /> تعديل
                                        </button>
                                        <button
                                            onClick={() => setDeleteConfirm(item)}
                                            className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                                        >
                                            <MdDeleteForever size={16} /> حذف
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    /* ---------------- TABLE VIEW ---------------- */
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-right border-collapse min-w-max">
                                <thead className="bg-[#f8f7f5] border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-16">#</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">اسم نوع الملكية</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/2">الوصف</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">الحالة</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filtered.map((item, idx) => (
                                        <tr key={item.id} className="hover:bg-gray-50 transition-colors group">
                                            <td className="px-6 py-4 text-sm text-gray-500">{idx + 1}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.is_active ? "bg-[#1e3a8a]/10 text-[#1e3a8a]" : "bg-gray-100 text-gray-400"}`}>
                                                        <FaHandshake size={14} />
                                                    </div>
                                                    <span className="font-bold text-gray-800">{item.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 max-w-[300px] truncate" title={item.description}>
                                                {item.description || "—"}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                                                    {item.is_active ? "نشط" : "معطل"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex justify-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => { setSelectedOwnership(item); setShowModal(true); }}
                                                        className="p-2 text-gray-400 hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/10 rounded-lg transition-colors cursor-pointer"
                                                        title="تعديل"
                                                    >
                                                        <MdModeEdit size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => setDeleteConfirm(item)}
                                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                                        title="حذف"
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
                )}
            </div>

            {/* MODAL: ADD / EDIT */}
            {showModal && (
                <AddEditOwnership
                    ownership={selectedOwnership}
                    onClose={() => setShowModal(false)}
                    onSuccess={() => {
                        setShowModal(false);
                        fetchOwnerships();
                    }}
                />
            )}

            {/* MODAL: DELETE CONFIRM */}
            {deleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="rtl">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
                        <div className="flex justify-center pt-6 pb-4">
                            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100">
                                <FiAlertTriangle className="text-red-500" size={32} />
                            </div>
                        </div>
                        <div className="px-6 pb-6">
                            <h3 className="text-xl font-extrabold text-gray-800 mb-2">تأكيد الحذف</h3>
                            <p className="text-sm text-gray-500 mb-6">
                                هل أنت متأكد من حذف نوع الملكية <span className="font-bold text-gray-800">"{deleteConfirm.name}"</span>؟
                                لا يمكن التراجع عن هذا الإجراء.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirm(null)}
                                    disabled={deletingId === deleteConfirm.id}
                                    className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    onClick={handleDelete}
                                    disabled={deletingId === deleteConfirm.id}
                                    className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {deletingId === deleteConfirm.id ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                        <MdDeleteForever size={18} />
                                    )}
                                    حذف
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Ownership;