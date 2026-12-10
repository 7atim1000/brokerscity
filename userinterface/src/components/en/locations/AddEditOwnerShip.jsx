import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { MdClose } from "react-icons/md";
import {
    FiTag, FiCheckCircle, FiXCircle, FiSave, FiList,
    FiFileText,
} from "react-icons/fi";
import { FaHandshake } from "react-icons/fa";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const INPUT_CLASS =
    "w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-transparent transition-all disabled:bg-gray-50 disabled:text-gray-400";
const LABEL_CLASS = "block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide";
const CHECKBOX_CLASS = "w-4 h-4 text-[#1e3a8a] rounded focus:ring-[#1e3a8a] cursor-pointer";

const AddEditOwnership = ({ ownership = null, onClose, onSuccess }) => {
    const isEdit = !!ownership;

    const [form, setForm] = useState({
        name: "",
        description: "",
        is_active: true,
    });

    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    /* --------------------------------------------------------
       Pre-fill in edit mode
    -------------------------------------------------------- */
    useEffect(() => {
        if (ownership) {
            setForm({
                name: ownership.name || "",
                description: ownership.description || "",
                is_active: ownership.is_active !== false,
            });
        }
    }, [ownership]);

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

        if (!form.name.trim()) {
            setErrors({ name: "Ownership name is required." });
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
                name: form.name.trim(),
                description: form.description.trim() || null,
                is_active: form.is_active,
            };

            const url = isEdit
                ? `${BASE}/api/ownership/${ownership.id}/`
                : `${BASE}/api/ownership/`;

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
                toast.error("Ownership not found. It may have been deleted.");
                return;
            }

            if (!res.ok) {
                let data = null;
                try { data = await res.json(); } catch { /* non-JSON */ }
                if (data && typeof data === "object") setErrors(data);
                toast.error(
                    isEdit
                        ? "Failed to update Ownership. Please check the fields."
                        : "Failed to create Ownership. Please check the fields."
                );
                return;
            }

            toast.success(
                isEdit
                    ? "✅ Ownership updated successfully!"
                    : "✅ Ownership created successfully!"
            );

            onSuccess?.();
            onClose?.();
        } catch (err) {
            console.error("Save Ownership error:", err);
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
                        <FaHandshake className="text-[#1e3a8a]" size={18} />
                        {isEdit ? "تعديل نوع الملكية" : "إضافة نوع ملكية جديد"}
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
                        {/* NAME */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiTag className="inline mr-1 -mt-0.5" /> اسم نوع الملكية{" "}
                                <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.name}
                                onChange={(e) => setField("name", e.target.value)}
                                placeholder="مثال: Freehold، Leasehold، Off-plan..."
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

                        {/* DESCRIPTION */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiFileText className="inline mr-1 -mt-0.5" /> الوصف
                                <span className="text-[10px] font-normal text-gray-400 mr-1">
                                    (اختياري)
                                </span>
                            </label>
                            <textarea
                                value={form.description}
                                onChange={(e) => setField("description", e.target.value)}
                                placeholder="اكتب وصفاً مختصراً لنوع الملكية..."
                                rows={3}
                                disabled={submitting}
                                className={INPUT_CLASS + " resize-none"}
                            />
                            {errors.description && (
                                <p className="text-xs text-red-500 mt-1">
                                    {Array.isArray(errors.description)
                                        ? errors.description[0]
                                        : errors.description}
                                </p>
                            )}
                        </div>

                        {/* ACTIVE TOGGLE */}
                        <div>
                            <label className={LABEL_CLASS}>حالة نوع الملكية</label>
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
                                    نوع الملكية (Ownership) هو حقل مرجعي مستقل يُستخدم لتصنيف
                                    العقارات حسب نوع الملكية (Freehold، Off-plan، Private...).
                                    يظهر عند إضافة العقارات كخيار منفصل.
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
                                    <FiSave size={16} /> {isEdit ? "حفظ التعديلات" : "إنشاء نوع الملكية"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};



export default AddEditOwnership;