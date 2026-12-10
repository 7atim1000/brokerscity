import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { MdClose } from "react-icons/md";
import {
    FiMapPin, FiCheckCircle, FiXCircle, FiSave, FiList,
    FiLayers,
} from "react-icons/fi";
import { FaThLarge } from "react-icons/fa";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const INPUT_CLASS =
    "w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent transition-all disabled:bg-gray-50 disabled:text-gray-400";
const LABEL_CLASS = "block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide";
const CHECKBOX_CLASS = "w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer";

const AddEditSector = ({ sector = null, onClose, onSuccess, defaultZone = "" }) => {
    const isEdit = !!sector;

    const [form, setForm] = useState({
        zone: defaultZone || "",
        name: "",
        is_active: true,
    });

    const [zones, setZones] = useState([]);
    const [loadingZones, setLoadingZones] = useState(true);

    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    /* --------------------------------------------------------
       Fetch parent Zones
    -------------------------------------------------------- */
    useEffect(() => {
        const fetchZones = async () => {
            const token = localStorage.getItem("access_token");
            if (!token) { setLoadingZones(false); return; }
            try {
                const res = await fetch(`${BASE}/api/zone/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                    const data = await res.json();
                    setZones(Array.isArray(data) ? data : data.results || []);
                }
            } catch (err) {
                console.error("Failed to load Zones:", err);
            } finally {
                setLoadingZones(false);
            }
        };
        fetchZones();
    }, []);

    /* --------------------------------------------------------
       Pre-fill in edit mode
    -------------------------------------------------------- */
    useEffect(() => {
        if (sector) {
            setForm({
                zone: sector.zone || "",
                name: sector.name || "",
                is_active: sector.is_active !== false,
            });
        }
    }, [sector]);

    const setField = (key, value) => {
        setForm((f) => ({ ...f, [key]: value }));
        setErrors((e) => ({ ...e, [key]: "" }));
    };

    /* --------------------------------------------------------
       Submit
    -------------------------------------------------------- */
    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        if (submitting) return;

        setErrors({});

        if (!form.zone) {
            setErrors({ zone: "Please select the parent Zone." });
            return;
        }
        if (!form.name.trim()) {
            setErrors({ name: "Sector name is required." });
            return;
        }

        setSubmitting(true);

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("Session expired. Please login again.");
                window.location.href = "/login";
                return;
            }

            const payload = {
                zone: parseInt(form.zone, 10),
                name: form.name.trim(),
                is_active: form.is_active,
            };

            const url = isEdit
                ? `${BASE}/api/sector/${sector.id}/`
                : `${BASE}/api/sector/`;

            const method = isEdit ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            if (res.status === 401) {
                toast.error("Session expired. Please login again.");
                localStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (res.status === 404) {
                toast.error("Sector not found. It may have been deleted.");
                return;
            }

            if (!res.ok) {
                let data = null;
                try { data = await res.json(); } catch { /* non-JSON */ }
                if (data && typeof data === "object") setErrors(data);
                toast.error(
                    isEdit
                        ? "Failed to update Sector. Please check the fields."
                        : "Failed to create Sector. Please check the fields."
                );
                return;
            }

            toast.success(
                isEdit
                    ? "✅ Sector updated successfully!"
                    : "✅ Sector created successfully!"
            );

            onSuccess?.();
            onClose?.();
        } catch (err) {
            console.error("Save Sector error:", err);
            toast.error("Server connection error");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-6 animate-fadeIn"
            dir="rtl"
        >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
                {/* HEADER */}
                <div className="flex justify-between items-center px-5 sm:px-6 py-4 sm:py-5 border-b border-gray-100 bg-white">
                    <h3 className="text-base sm:text-lg font-extrabold text-gray-800 flex items-center gap-2">
                        <FaThLarge className="text-[#1e3a8a]" size={18} />
                        {isEdit ? "تعديل القطاع" : "إضافة قطاع جديد"}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50 cursor-pointer"
                        aria-label="إغلاق"
                    >
                        <MdClose size={22} />
                    </button>
                </div>

                {/* BODY */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                    <div className="p-5 sm:p-6 space-y-5">
                        {/* PARENT ZONE */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiLayers className="inline mr-1 -mt-0.5" />{" "}
                                الحي (Zone) <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    value={form.zone}
                                    onChange={(e) => setField("zone", e.target.value)}
                                    disabled={submitting || loadingZones}
                                    className={INPUT_CLASS + " appearance-none pl-10 cursor-pointer"}
                                >
                                    <option value="">
                                        {loadingZones
                                            ? "جاري تحميل الأحياء..."
                                            : zones.length === 0
                                            ? "لا توجد أحياء متاحة"
                                            : "اختر الحي..."}
                                    </option>
                                    {zones.map((z) => (
                                        <option key={z.id} value={z.id}>
                                            {z.name} {z.area_name ? `— ${z.area_name}` : ""}
                                        </option>
                                    ))}
                                </select>
                                <FiLayers
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                    size={16}
                                />
                            </div>
                            {errors.zone && (
                                <p className="text-xs text-red-500 mt-1">
                                    {Array.isArray(errors.zone) ? errors.zone[0] : errors.zone}
                                </p>
                            )}
                        </div>

                        {/* NAME */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiMapPin className="inline mr-1 -mt-0.5" /> اسم القطاع{" "}
                                <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.name}
                                onChange={(e) => setField("name", e.target.value)}
                                placeholder="مثال: أوشن سكوير، بلوك A..."
                                maxLength={255}
                                disabled={submitting}
                                className={INPUT_CLASS}
                                autoFocus
                            />
                            {errors.name && (
                                <p className="text-xs text-red-500 mt-1">
                                    {Array.isArray(errors.name) ? errors.name[0] : errors.name}
                                </p>
                            )}
                        </div>

                        {/* ACTIVE TOGGLE */}
                        <div>
                            <label className={LABEL_CLASS}>حالة القطاع</label>
                            <div className="grid grid-cols-2 gap-3">
                                <label
                                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                                        form.is_active
                                            ? "border-emerald-500 bg-emerald-50"
                                            : "border-gray-200 bg-white hover:border-gray-300"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="is_active"
                                        checked={form.is_active}
                                        onChange={() => setField("is_active", true)}
                                        className={CHECKBOX_CLASS}
                                    />
                                    <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                        <FiCheckCircle className="text-emerald-600" size={14} /> نشط
                                    </div>
                                </label>

                                <label
                                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                                        !form.is_active
                                            ? "border-red-500 bg-red-50"
                                            : "border-gray-200 bg-white hover:border-gray-300"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="is_active"
                                        checked={!form.is_active}
                                        onChange={() => setField("is_active", false)}
                                        className={CHECKBOX_CLASS}
                                    />
                                    <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                        <FiXCircle className="text-red-500" size={14} /> معطل
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* HELPER */}
                        <div className="bg-[#1e3a8a]/5 border border-[#1e3a8a]/20 rounded-lg p-3">
                            <p className="text-[11px] text-gray-600 leading-relaxed flex items-start gap-2">
                                <FiList className="text-[#1e3a8a] mt-0.5 shrink-0" size={12} />
                                <span>
                                    القطاع (Sector) هو المستوى الرابع والأخير في التسلسل:
                                    Ad Zone ← Area ← Zone ← <b>Sector</b>. اختياري لكن يوفر تفاصيل أدق.
                                </span>
                            </p>
                        </div>

                        {errors.non_field_errors && (
                            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-lg">
                                {Array.isArray(errors.non_field_errors)
                                    ? errors.non_field_errors.join(" • ")
                                    : errors.non_field_errors}
                            </div>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="sticky bottom-0 px-5 sm:px-6 py-4 border-t border-gray-100 bg-gray-50 flex flex-col-reverse sm:flex-row justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-white transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            إلغاء
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#1e3a8a] text-white font-bold hover:bg-[#172554] transition-colors disabled:opacity-70 disabled:cursor-not-allowed shadow-sm cursor-pointer"
                        >
                            {submitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    جاري الحفظ...
                                </>
                            ) : (
                                <>
                                    <FiSave size={16} /> {isEdit ? "حفظ التعديلات" : "إنشاء القطاع"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddEditSector;