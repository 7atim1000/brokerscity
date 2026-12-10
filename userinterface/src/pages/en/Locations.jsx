import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { MdDeleteForever, MdModeEdit } from "react-icons/md";
import {
    FiMapPin, FiPlus, FiChevronLeft, FiLayers, FiGlobe,
    FiAlertTriangle, FiGrid, FiSearch, FiHome
} from "react-icons/fi";
import { FaGlobeAsia, FaCity, FaThLarge } from "react-icons/fa";

// Import your pre-built modals
import AddEditAdZone from "../../components/en/locations/AddEditAdZone";
import AddEditArea from "../../components/en/locations/AddEditArea";
import AddEditZone from "../../components/en/locations/AddEditZone";
import AddEditSector from "../../components/en/locations/AddEditSector";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

/* ============================================================
   Reusable UI Components (Compact)
============================================================ */
const SectionCard = ({ title, icon: Icon, items, loading, activeId, onSelect, onAdd, onEdit, onDelete, emptyMsg }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
        <div className="bg-[#f8f7f5] px-4 py-3 border-b border-gray-100 flex justify-between items-center shrink-0">
            <h3 className="font-extrabold text-sm text-gray-800 flex items-center gap-2">
                <Icon className="text-[#1e3a8a]" /> {title}
            </h3>
            <button
                onClick={onAdd}
                className="w-7 h-7 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center hover:bg-[#172554] transition-colors shadow-sm cursor-pointer"
                title={`إضافة ${title}`}
            >
                <FiPlus size={14} />
            </button>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
            {loading ? (
                <div className="flex justify-center py-6"><div className="w-6 h-6 border-2 border-[#1e3a8a] border-t-transparent rounded-full animate-spin"></div></div>
            ) : items.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-6">{emptyMsg}</p>
            ) : (
                <ul className="space-y-1">
                    {items.map((item) => (
                        <li key={item.id}>
                            <div
                                onClick={() => onSelect(item)}
                                className={`group flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition-all ${
                                    activeId === item.id
                                        ? "bg-[#1e3a8a]/10 border border-[#1e3a8a]/30"
                                        : "hover:bg-gray-50 border border-transparent"
                                }`}
                            >
                                <span className={`text-sm font-bold truncate ${activeId === item.id ? "text-[#1e3a8a]" : "text-gray-700"}`}>
                                    {item.name}
                                </span>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => { e.stopPropagation(); onEdit(item); }} className="p-1 text-gray-400 hover:text-[#1e3a8a] rounded bg-white shadow-sm"><MdModeEdit size={14} /></button>
                                    <button onClick={(e) => { e.stopPropagation(); onDelete(item); }} className="p-1 text-gray-400 hover:text-red-500 rounded bg-white shadow-sm"><MdDeleteForever size={14} /></button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    </div>
);

/* ============================================================
   Main Component
============================================================ */
const Locations = () => {
    // State
    const [adZones, setAdZones] = useState([]);
    const [areas, setAreas] = useState([]);
    const [zones, setZones] = useState([]);
    const [sectors, setSectors] = useState([]);

    const [loading, setLoading] = useState({ az: true, ar: false, zn: false, sc: false });

    // Selections
    const [selAdZone, setSelAdZone] = useState(null);
    const [selArea, setSelArea] = useState(null);
    const [selZone, setSelZone] = useState(null);

    // Modals
    const [modalType, setModalType] = useState(null); // 'adzone' | 'area' | 'zone' | 'sector'
    const [editingItem, setEditingItem] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    /* --------------------------------------------------------
       Fetch Functions
    -------------------------------------------------------- */
    const fetchAdZones = async () => {
        setLoading(p => ({ ...p, az: true }));
        try {
            const res = await fetch(`${BASE}/api/adzone/`, { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } });
            const data = await res.json();
            setAdZones(Array.isArray(data) ? data : data.results || []);
        } catch { toast.error("تعذر تحميل مناطق الإعلان"); } 
        finally { setLoading(p => ({ ...p, az: false })); }
    };

    const fetchAreas = async (adZoneId) => {
        setLoading(p => ({ ...p, ar: true }));
        try {
            const res = await fetch(`${BASE}/api/area/?ad_zone=${adZoneId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } });
            const data = await res.json();
            setAreas(Array.isArray(data) ? data : data.results || []);
        } catch { toast.error("تعذر تحميل المناطق الفرعية"); } 
        finally { setLoading(p => ({ ...p, ar: false })); }
    };

    const fetchZones = async (areaId) => {
        setLoading(p => ({ ...p, zn: true }));
        try {
            const res = await fetch(`${BASE}/api/zone/?area=${areaId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } });
            const data = await res.json();
            setZones(Array.isArray(data) ? data : data.results || []);
        } catch { toast.error("تعذر تحميل الأحياء"); } 
        finally { setLoading(p => ({ ...p, zn: false })); }
    };

    const fetchSectors = async (zoneId) => {
        setLoading(p => ({ ...p, sc: true }));
        try {
            const res = await fetch(`${BASE}/api/sector/?zone=${zoneId}`, { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } });
            const data = await res.json();
            setSectors(Array.isArray(data) ? data : data.results || []);
        } catch { toast.error("تعذر تحميل القطاعات"); } 
        finally { setLoading(p => ({ ...p, sc: false })); }
    };

    // Initial load
    useEffect(() => { fetchAdZones(); }, []);

    /* --------------------------------------------------------
       Selection Handlers (Cascade)
    -------------------------------------------------------- */
    const handleSelectAdZone = (az) => {
        setSelAdZone(az); setSelArea(null); setSelZone(null);
        setAreas([]); setZones([]); setSectors([]);
        if (az) fetchAreas(az.id);
    };

    const handleSelectArea = (ar) => {
        setSelArea(ar); setSelZone(null);
        setZones([]); setSectors([]);
        if (ar) fetchZones(ar.id);
    };

    const handleSelectZone = (zn) => {
        setSelZone(zn);
        setSectors([]);
        if (zn) fetchSectors(zn.id);
    };

    /* --------------------------------------------------------
       Delete Logic
    -------------------------------------------------------- */
    const handleDelete = async () => {
        if (!deleteConfirm) return;
        setDeletingId(deleteConfirm.id);
        const { type, item } = deleteConfirm;
        
        try {
            const res = await fetch(`${BASE}/api/${type}/${item.id}/`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
            });
            if (!res.ok) throw new Error();

            toast.success("✅ تم الحذف بنجاح");
            setDeleteConfirm(null);

            // Refresh the correct list & clear dependents if necessary
            if (type === 'adzone') { fetchAdZones(); if(selAdZone?.id === item.id) handleSelectAdZone(null); }
            if (type === 'area') { fetchAreas(selAdZone.id); if(selArea?.id === item.id) handleSelectArea(null); }
            if (type === 'zone') { fetchZones(selArea.id); if(selZone?.id === item.id) handleSelectZone(null); }
            if (type === 'sector') { fetchSectors(selZone.id); }

        } catch {
            toast.error("❌ فشل الحذف. قد يكون العنصر مستخدماً في عقارات.");
        } finally {
            setDeletingId(null);
        }
    };

    /* --------------------------------------------------------
       Modal Handlers
    -------------------------------------------------------- */
    const openModal = (type, item = null) => {
        setModalType(type);
        setEditingItem(item);
    };

    const closeModal = () => {
        setModalType(null);
        setEditingItem(null);
    };

    const handleSuccess = () => {
        closeModal();
        // Refresh current active lists
        if (modalType === 'adzone') fetchAdZones();
        if (modalType === 'area') fetchAreas(selAdZone.id);
        if (modalType === 'zone') fetchZones(selArea.id);
        if (modalType === 'sector') fetchSectors(selZone.id);
    };

    /* =========================================================
       RENDER
    ========================================================= */
    return (
        <div dir="rtl" className="min-h-screen bg-[#f8f7f5] py-6 px-4 md:py-8 md:px-6 font-sans">
            <ToastContainer position="top-left" theme="light" />

            {/* HEADER */}
            <div className="max-w-7xl mx-auto mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 flex items-center gap-3">
                        <FiMapPin className="text-[#1e3a8a]" /> إدارة المواقع الجغرافية
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">تسلسل هرمي: منطقة إعلان ← منطقة فرعية ← حي ← قطاع</p>
                </div>
            </div>

            {/* BREADCRUMBS */}
            <div className="max-w-7xl mx-auto mb-4 bg-white px-4 py-3 rounded-xl shadow-sm border border-gray-100 flex items-center gap-2 overflow-x-auto whitespace-nowrap text-sm font-bold">
                <button onClick={() => handleSelectAdZone(null)} className={`flex items-center gap-1 ${!selAdZone ? 'text-[#1e3a8a]' : 'text-gray-500 hover:text-[#1e3a8a]'}`}>
                    <FiGlobe size={14} /> كل المناطق
                </button>
                
                {selAdZone && (
                    <>
                        <FiChevronLeft className="text-gray-300" size={14} />
                        <button onClick={() => handleSelectArea(null)} className={!selArea ? 'text-[#1e3a8a]' : 'text-gray-500 hover:text-[#1e3a8a]'}>
                            {selAdZone.name}
                        </button>
                    </>
                )}
                {selArea && (
                    <>
                        <FiChevronLeft className="text-gray-300" size={14} />
                        <button onClick={() => handleSelectZone(null)} className={!selZone ? 'text-[#1e3a8a]' : 'text-gray-500 hover:text-[#1e3a8a]'}>
                            {selArea.name}
                        </button>
                    </>
                )}
                {selZone && (
                    <>
                        <FiChevronLeft className="text-gray-300" size={14} />
                        <span className="text-gray-800">{selZone.name}</span>
                    </>
                )}
            </div>

            {/* 4-COLUMN GRID (Scrollable on mobile) */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 h-[calc(100vh-220px)] min-h-[500px]">
                
                {/* COLUMN 1: AD ZONES */}
                <SectionCard
                    title="مناطق الإعلان"
                    icon={FaGlobeAsia}
                    items={adZones}
                    loading={loading.az}
                    activeId={selAdZone?.id}
                    onSelect={handleSelectAdZone}
                    onAdd={() => openModal('adzone')}
                    onEdit={(item) => openModal('adzone', item)}
                    onDelete={(item) => setDeleteConfirm({ type: 'adzone', item, name: item.name })}
                    emptyMsg="لا توجد مناطق إعلان"
                />

                {/* COLUMN 2: AREAS */}
                <div className={`transition-opacity ${!selAdZone ? 'opacity-50 pointer-events-none' : ''}`}>
                    <SectionCard
                        title="المناطق الفرعية"
                        icon={FiLayers}
                        items={areas}
                        loading={loading.ar}
                        activeId={selArea?.id}
                        onSelect={handleSelectArea}
                        onAdd={() => openModal('area')}
                        onEdit={(item) => openModal('area', item)}
                        onDelete={(item) => setDeleteConfirm({ type: 'area', item, name: item.name })}
                        emptyMsg={!selAdZone ? "اختر منطقة إعلان أولاً" : "لا توجد مناطق فرعية"}
                    />
                </div>

                {/* COLUMN 3: ZONES */}
                <div className={`transition-opacity ${!selArea ? 'opacity-50 pointer-events-none' : ''}`}>
                    <SectionCard
                        title="الأحياء"
                        icon={FaCity}
                        items={zones}
                        loading={loading.zn}
                        activeId={selZone?.id}
                        onSelect={handleSelectZone}
                        onAdd={() => openModal('zone')}
                        onEdit={(item) => openModal('zone', item)}
                        onDelete={(item) => setDeleteConfirm({ type: 'zone', item, name: item.name })}
                        emptyMsg={!selArea ? "اختر منطقة فرعية أولاً" : "لا توجد أحياء"}
                    />
                </div>

                {/* COLUMN 4: SECTORS */}
                <div className={`transition-opacity ${!selZone ? 'opacity-50 pointer-events-none' : ''}`}>
                    <SectionCard
                        title="القطاعات"
                        icon={FaThLarge}
                        items={sectors}
                        loading={loading.sc}
                        activeId={null} // No children to select
                        onSelect={() => {}} // No children
                        onAdd={() => openModal('sector')}
                        onEdit={(item) => openModal('sector', item)}
                        onDelete={(item) => setDeleteConfirm({ type: 'sector', item, name: item.name })}
                        emptyMsg={!selZone ? "اختر حياً أولاً" : "لا توجد قطاعات"}
                    />
                </div>
            </div>

            {/* =========================================================
                MODALS
            ========================================================= */}
            {modalType === 'adzone' && (
                <AddEditAdZone
                    adzone={editingItem}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                />
            )}

            {modalType === 'area' && (
                <AddEditArea
                    area={editingItem}
                    defaultAdZone={selAdZone?.id}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                />
            )}

            {modalType === 'zone' && (
                <AddEditZone
                    zone={editingItem}
                    defaultArea={selArea?.id}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                />
            )}

            {modalType === 'sector' && (
                <AddEditSector
                    sector={editingItem}
                    defaultZone={selZone?.id}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                />
            )}

            {/* DELETE CONFIRM MODAL */}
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
                                هل أنت متأكد من حذف <span className="font-bold text-gray-800">"{deleteConfirm.name}"</span>؟
                                لا يمكن التراجع عن هذا الإجراء.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirm(null)}
                                    disabled={deletingId === deleteConfirm.item.id}
                                    className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    onClick={handleDelete}
                                    disabled={deletingId === deleteConfirm.item.id}
                                    className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {deletingId === deleteConfirm.item.id ? (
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

export default Locations;