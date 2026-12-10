import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { MdClose } from 'react-icons/md';
import {
    FiCalendar, FiUser, FiPhone, FiAlertTriangle,
    FiRefreshCw, FiXCircle, FiSave,
} from 'react-icons/fi';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const INPUT_CLASS =
    "w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4] disabled:bg-gray-50 disabled:text-gray-400";
const LABEL_CLASS = "block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide";
const CHECKBOX_CLASS = "w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer";

const AddInterviews = ({ interview = null, onClose, onSuccess }) => {
    const isEdit = !!interview;

    // Form state — matches Interviews model exactly
    const [form, setForm] = useState({
        interview_date: "",
        candidate: "",
        candidate_contact: "",
        exclude: false,
        followup: false,
        followup_date: "",
    });

    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    // Pre-fill in edit mode
    useEffect(() => {
        if (interview) {
            setForm({
                interview_date: interview.interview_date || "",
                candidate: interview.candidate || "",
                candidate_contact: interview.candidate_contact || "",
                exclude: !!interview.exclude,
                followup: !!interview.followup,
                followup_date: interview.followup_date || "",
            });
        }
    }, [interview]);

    const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

    // ------------------------------------------------------------
    // Submit — PATCH for updates, POST for creates
    // ------------------------------------------------------------
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});

        // Client-side check: followup=True requires followup_date
        // (mirrors the server-side rule in Interviews.clean())
        if (form.followup && !form.followup_date) {
            setErrors({ followup_date: "Follow-up date is required when followup is enabled." });
            return;
        }

        setSubmitting(true);
        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('Session expired. Please login again.');
                window.location.href = '/login';
                return;
            }

            if (!BASE) {
                toast.error('Backend URL is not configured');
                return;
            }

            // Strip empty strings -> send null so DB gets NULL, not ""
            const payload = {
                interview_date: form.interview_date || null,
                candidate: form.candidate.trim() || null,
                candidate_contact: form.candidate_contact.trim() || null,
                exclude: form.exclude,
                followup: form.followup,
                followup_date: form.followup_date || null,
            };

            const url = isEdit
                ? `${BASE}/api/interviews/${interview.id}/update/`
                : `${BASE}/api/interviews/create/`;

            // PATCH for updates so partial payloads work reliably
            const method = isEdit ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            if (res.status === 401) {
                toast.error('Session expired. Please login again.');
                localStorage.removeItem('access_token');
                window.location.href = '/login';
                return;
            }

            if (res.status === 404) {
                toast.error("Interview not found. It may have been deleted.");
                return;
            }

            if (!res.ok) {
                let data = null;
                try { data = await res.json(); } catch { /* non-JSON error */ }

                if (data && typeof data === 'object' && !Array.isArray(data)) {
                    setErrors(data);
                }
                toast.error(
                    isEdit
                        ? "Failed to update interview. Please check the fields."
                        : "Failed to create interview. Please check the fields."
                );
                return;
            }

            toast.success(
                isEdit
                    ? "✅ Interview updated successfully!"
                    : "✅ Interview created successfully!"
            );
            onSuccess?.();
        } catch (err) {
            console.error("Save interview error:", err);
            toast.error("Server connection error");
        } finally {
            setSubmitting(false);
        }
    };

    // ------------------------------------------------------------
    // Render
    // ------------------------------------------------------------
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn"
            dir="ltr"
        >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">

                {/* HEADER */}
                <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100 bg-white">
                    <h3 className="text-lg font-extrabold text-gray-800 flex items-center gap-2">
                        <FiCalendar className="text-[#4285F4]" />
                        {isEdit ? "Edit Interview" : "Add New Interview"}
                    </h3>
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        className="text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                    >
                        <MdClose size={22} />
                    </button>
                </div>

                {/* BODY */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                    <div className="p-6 space-y-5">

                        {/* INTERVIEW DATE + CANDIDATE */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={LABEL_CLASS}>
                                    <FiCalendar className="inline mr-1 -mt-0.5" /> Interview Date
                                </label>
                                <input
                                    type="date"
                                    value={form.interview_date}
                                    onChange={(e) => setField("interview_date", e.target.value)}
                                    className={INPUT_CLASS}
                                />
                                {errors.interview_date && (
                                    <p className="text-xs text-red-500 mt-1">{errors.interview_date}</p>
                                )}
                            </div>

                            <div>
                                <label className={LABEL_CLASS}>
                                    <FiUser className="inline mr-1 -mt-0.5" /> Candidate
                                </label>
                                <input
                                    type="text"
                                    value={form.candidate}
                                    onChange={(e) => setField("candidate", e.target.value)}
                                    placeholder="e.g. Sara Mohammed"
                                    maxLength={100}
                                    className={INPUT_CLASS}
                                />
                                {errors.candidate && (
                                    <p className="text-xs text-red-500 mt-1">{errors.candidate}</p>
                                )}
                            </div>
                        </div>

                        {/* CANDIDATE CONTACT */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiPhone className="inline mr-1 -mt-0.5" /> Candidate Contact
                            </label>
                            <input
                                type="text"
                                value={form.candidate_contact}
                                onChange={(e) => setField("candidate_contact", e.target.value)}
                                placeholder="Phone or email"
                                maxLength={100}
                                className={INPUT_CLASS}
                            />
                            {errors.candidate_contact && (
                                <p className="text-xs text-red-500 mt-1">{errors.candidate_contact}</p>
                            )}
                        </div>

                        {/* FLAGS — exclude / followup */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={form.exclude}
                                    onChange={(e) => setField("exclude", e.target.checked)}
                                    className={CHECKBOX_CLASS}
                                />
                                <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                    <FiXCircle className="text-red-500" size={14} /> Excluded
                                </div>
                            </label>

                            <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={form.followup}
                                    onChange={(e) => setField("followup", e.target.checked)}
                                    className={CHECKBOX_CLASS}
                                />
                                <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                    <FiRefreshCw className="text-amber-600" size={14} /> Needs Followup
                                </div>
                            </label>
                        </div>

                        {/* FOLLOW-UP DATE — only relevant when followup is on */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiCalendar className="inline mr-1 -mt-0.5" /> Follow-up Date
                            </label>
                            <input
                                type="date"
                                value={form.followup_date}
                                onChange={(e) => setField("followup_date", e.target.value)}
                                disabled={!form.followup}
                                className={INPUT_CLASS}
                            />
                            {errors.followup_date && (
                                <p className="text-xs text-red-500 mt-1">{errors.followup_date}</p>
                            )}
                            {!form.followup && (
                                <p className="text-[11px] text-gray-400 mt-1">
                                    Enable “Needs Followup” to set a follow-up date.
                                </p>
                            )}
                        </div>

                        {/* Non-field errors */}
                        {errors.non_field_errors && (
                            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-lg">
                                {Array.isArray(errors.non_field_errors)
                                    ? errors.non_field_errors.join(" • ")
                                    : errors.non_field_errors}
                            </div>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="sticky bottom-0 px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-white transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#4285F4] text-white font-bold hover:bg-blue-600 transition-colors disabled:opacity-70 disabled:cursor-not-allowed shadow-sm"
                        >
                            {submitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <FiSave size={16} /> {isEdit ? "Save Changes" : "Create Interview"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddInterviews;