import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { MdClose } from 'react-icons/md';
import {
    FiCalendar, FiUser, FiMapPin, FiClock, FiAlertTriangle,
    FiCheckSquare, FiRefreshCw, FiFileText, FiSave,
} from 'react-icons/fi';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const INPUT_CLASS =
    "w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4] disabled:bg-gray-50 disabled:text-gray-400";
const LABEL_CLASS = "block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide";
const CHECKBOX_CLASS = "w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer";

const AddVisit = ({ visit = null, onClose, onSuccess }) => {
    const isEdit = !!visit;

    // Form state — every value optional, matching the model (null=True, blank=True)
    const [form, setForm] = useState({
        visit_date: "",
        employee: "",
        place: "",
        start_time: "",
        end_time: "",
        late: false,
        result: false,
        followup: false,
        notes: "",
    });

    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    // Pre-fill in edit mode
    useEffect(() => {
        if (visit) {
            setForm({
                visit_date: visit.visit_date || "",
                employee: visit.employee || "",
                place: visit.place || "",
                start_time: visit.start_time || "",
                end_time: visit.end_time || "",
                late: !!visit.late,
                result: !!visit.result,
                followup: !!visit.followup,
                notes: visit.notes || "",
            });
        }
    }, [visit]);

    const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

    // ------------------------------------------------------------
    // Submit  ✅ FIXED: PATCH for updates, PUT still accepted by backend
    // ------------------------------------------------------------
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});

        // The backend model allows everything to be blank, so no hard validation
        // except: end_time >= start_time if both are provided
        if (form.start_time && form.end_time && form.end_time < form.start_time) {
            setErrors({ end_time: "End time cannot be earlier than start time." });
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

            // Strip empty strings -> send null (so DB gets NULL, not "")
            const payload = {
                visit_date: form.visit_date || null,
                employee: form.employee.trim() || null,
                place: form.place.trim() || null,
                start_time: form.start_time || null,
                end_time: form.end_time || null,
                late: form.late,
                result: form.result,
                followup: form.followup,
                notes: form.notes.trim() || null,
            };

            const url = isEdit
                ? `${BASE}/api/visits/${visit.id}/update/`
                : `${BASE}/api/visits/create/`;

            // ✅ Use PATCH on update so partial payloads work reliably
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
                toast.error("Visit not found. It may have been deleted.");
                return;
            }

            if (!res.ok) {
                // Try to surface DRF field errors
                let data = null;
                try { data = await res.json(); } catch { /* non-JSON error */ }

                if (data && typeof data === 'object' && !Array.isArray(data)) {
                    setErrors(data);
                }
                toast.error(
                    isEdit
                        ? "Failed to update visit. Please check the fields."
                        : "Failed to create visit. Please check the fields."
                );
                return;
            }

            toast.success(isEdit ? "✅ Visit updated successfully!" : "✅ Visit created successfully!");
            onSuccess?.();
        } catch (err) {
            console.error("Save visit error:", err);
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
                        {isEdit ? "Edit Visit" : "Add New Visit"}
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

                        {/* DATE + EMPLOYEE */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={LABEL_CLASS}>
                                    <FiCalendar className="inline mr-1 -mt-0.5" /> Visit Date
                                </label>
                                <input
                                    type="date"
                                    value={form.visit_date}
                                    onChange={(e) => setField("visit_date", e.target.value)}
                                    className={INPUT_CLASS}
                                />
                                {errors.visit_date && <p className="text-xs text-red-500 mt-1">{errors.visit_date}</p>}
                            </div>

                            <div>
                                <label className={LABEL_CLASS}>
                                    <FiUser className="inline mr-1 -mt-0.5" /> Employee
                                </label>
                                <input
                                    type="text"
                                    value={form.employee}
                                    onChange={(e) => setField("employee", e.target.value)}
                                    placeholder="e.g. Ahmed Ali"
                                    maxLength={100}
                                    className={INPUT_CLASS}
                                />
                                {errors.employee && <p className="text-xs text-red-500 mt-1">{errors.employee}</p>}
                            </div>
                        </div>

                        {/* PLACE */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiMapPin className="inline mr-1 -mt-0.5" /> Place
                            </label>
                            <input
                                type="text"
                                value={form.place}
                                onChange={(e) => setField("place", e.target.value)}
                                placeholder="e.g. Mamsha - Azure 1 - Unit A1-01-01"
                                maxLength={100}
                                className={INPUT_CLASS}
                            />
                            {errors.place && <p className="text-xs text-red-500 mt-1">{errors.place}</p>}
                        </div>

                        {/* TIME RANGE */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={LABEL_CLASS}>
                                    <FiClock className="inline mr-1 -mt-0.5" /> Start Time
                                </label>
                                <input
                                    type="time"
                                    value={form.start_time}
                                    onChange={(e) => setField("start_time", e.target.value)}
                                    className={INPUT_CLASS}
                                />
                                {errors.start_time && <p className="text-xs text-red-500 mt-1">{errors.start_time}</p>}
                            </div>

                            <div>
                                <label className={LABEL_CLASS}>
                                    <FiClock className="inline mr-1 -mt-0.5" /> End Time
                                </label>
                                <input
                                    type="time"
                                    value={form.end_time}
                                    onChange={(e) => setField("end_time", e.target.value)}
                                    className={INPUT_CLASS}
                                />
                                {errors.end_time && <p className="text-xs text-red-500 mt-1">{errors.end_time}</p>}
                            </div>
                        </div>

                        {/* FLAGS — late / result / followup */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={form.late}
                                    onChange={(e) => setField("late", e.target.checked)}
                                    className={CHECKBOX_CLASS}
                                />
                                <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                    <FiAlertTriangle className="text-red-500" size={14} /> Late
                                </div>
                            </label>

                            <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={form.result}
                                    onChange={(e) => setField("result", e.target.checked)}
                                    className={CHECKBOX_CLASS}
                                />
                                <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                    <FiCheckSquare className="text-emerald-600" size={14} /> Has Result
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
                                    <FiRefreshCw className="text-amber-600" size={14} /> Need Followup
                                </div>
                            </label>
                        </div>

                        {/* NOTES */}
                        <div>
                            <label className={LABEL_CLASS}>
                                <FiFileText className="inline mr-1 -mt-0.5" /> Notes / Comments
                            </label>
                            <input
                                type="text"
                                value={form.notes}
                                onChange={(e) => setField("notes", e.target.value)}
                                placeholder="Short note about the visit (max 100 characters)"
                                maxLength={100}
                                className={INPUT_CLASS}
                            />
                            <div className="flex justify-between mt-1">
                                {errors.notes ? (
                                    <p className="text-xs text-red-500">{errors.notes}</p>
                                ) : <span />}
                                <p className="text-[11px] text-gray-400">{form.notes.length}/100</p>
                            </div>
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
                                    <FiSave size={16} /> {isEdit ? "Save Changes" : "Create Visit"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddVisit;


// import React, { useState, useEffect } from 'react';
// import { toast } from 'react-toastify';
// import { MdClose } from 'react-icons/md';
// import {
//     FiCalendar, FiUser, FiMapPin, FiClock, FiAlertTriangle,
//     FiCheckSquare, FiRefreshCw, FiFileText, FiSave,
// } from 'react-icons/fi';

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const INPUT_CLASS =
//     "w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4] disabled:bg-gray-50 disabled:text-gray-400";
// const LABEL_CLASS = "block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide";
// const CHECKBOX_CLASS = "w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer";

// const AddVisit = ({ visit = null, onClose, onSuccess }) => {
//     const isEdit = !!visit;

//     // Form state — every value optional, matching the model (null=True, blank=True)
//     const [form, setForm] = useState({
//         visit_date: "",
//         employee: "",
//         place: "",
//         start_time: "",
//         end_time: "",
//         late: false,
//         result: false,
//         followup: false,
//         notes: "",
//     });

//     const [submitting, setSubmitting] = useState(false);
//     const [errors, setErrors] = useState({});

//     // Pre-fill in edit mode
//     useEffect(() => {
//         if (visit) {
//             setForm({
//                 visit_date: visit.visit_date || "",
//                 employee: visit.employee || "",
//                 place: visit.place || "",
//                 start_time: visit.start_time || "",
//                 end_time: visit.end_time || "",
//                 late: !!visit.late,
//                 result: !!visit.result,
//                 followup: !!visit.followup,
//                 notes: visit.notes || "",
//             });
//         }
//     }, [visit]);

//     const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

//     // ------------------------------------------------------------
//     // Submit
//     // ------------------------------------------------------------
//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         setErrors({});

//         // The backend model allows everything to be blank, so no hard validation
//         // except: end_time >= start_time if both are provided
//         if (form.start_time && form.end_time && form.end_time < form.start_time) {
//             setErrors({ end_time: "End time cannot be earlier than start time." });
//             return;
//         }

//         setSubmitting(true);
//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) {
//                 toast.error('Session expired. Please login again.');
//                 window.location.href = '/login';
//                 return;
//             }

//             // Strip empty strings -> send null (so DB gets NULL, not "")
//             const payload = {
//                 visit_date: form.visit_date || null,
//                 employee: form.employee.trim() || null,
//                 place: form.place.trim() || null,
//                 start_time: form.start_time || null,
//                 end_time: form.end_time || null,
//                 late: form.late,
//                 result: form.result,
//                 followup: form.followup,
//                 notes: form.notes.trim() || null,
//             };

//             const url = isEdit
//                 ? `${BASE}/api/visits/${visit.id}/update/`
//                 : `${BASE}/api/visits/create/`;
//             const method = isEdit ? "PUT" : "POST";

//             const res = await fetch(url, {
//                 method,
//                 headers: {
//                     "Content-Type": "application/json",
//                     "Authorization": `Bearer ${token}`,
//                 },
//                 body: JSON.stringify(payload),
//             });

//             if (res.status === 401) {
//                 toast.error('Session expired. Please login again.');
//                 localStorage.removeItem('access_token');
//                 window.location.href = '/login';
//                 return;
//             }

//             if (!res.ok) {
//                 // Try to surface DRF field errors
//                 let data = null;
//                 try { data = await res.json(); } catch { /* non-JSON error */ }

//                 if (data && typeof data === 'object' && !Array.isArray(data)) {
//                     setErrors(data);
//                 }
//                 toast.error(
//                     isEdit
//                         ? "Failed to update visit. Please check the fields."
//                         : "Failed to create visit. Please check the fields."
//                 );
//                 return;
//             }

//             toast.success(isEdit ? "✅ Visit updated successfully!" : "✅ Visit created successfully!");
//             onSuccess?.();
//         } catch (err) {
//             console.error("Save visit error:", err);
//             toast.error("Server connection error");
//         } finally {
//             setSubmitting(false);
//         }
//     };

//     // ------------------------------------------------------------
//     // Render
//     // ------------------------------------------------------------
//     return (
//         <div
//             className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn"
//             dir="ltr"
//         >
//             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">

//                 {/* HEADER */}
//                 <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100 bg-white">
//                     <h3 className="text-lg font-extrabold text-gray-800 flex items-center gap-2">
//                         <FiCalendar className="text-[#4285F4]" />
//                         {isEdit ? "Edit Visit" : "Add New Visit"}
//                     </h3>
//                     <button
//                         onClick={onClose}
//                         disabled={submitting}
//                         className="text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
//                     >
//                         <MdClose size={22} />
//                     </button>
//                 </div>

//                 {/* BODY */}
//                 <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
//                     <div className="p-6 space-y-5">

//                         {/* DATE + EMPLOYEE */}
//                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                             <div>
//                                 <label className={LABEL_CLASS}>
//                                     <FiCalendar className="inline mr-1 -mt-0.5" /> Visit Date
//                                 </label>
//                                 <input
//                                     type="date"
//                                     value={form.visit_date}
//                                     onChange={(e) => setField("visit_date", e.target.value)}
//                                     className={INPUT_CLASS}
//                                 />
//                                 {errors.visit_date && <p className="text-xs text-red-500 mt-1">{errors.visit_date}</p>}
//                             </div>

//                             <div>
//                                 <label className={LABEL_CLASS}>
//                                     <FiUser className="inline mr-1 -mt-0.5" /> Employee
//                                 </label>
//                                 <input
//                                     type="text"
//                                     value={form.employee}
//                                     onChange={(e) => setField("employee", e.target.value)}
//                                     placeholder="e.g. Ahmed Ali"
//                                     maxLength={100}
//                                     className={INPUT_CLASS}
//                                 />
//                                 {errors.employee && <p className="text-xs text-red-500 mt-1">{errors.employee}</p>}
//                             </div>
//                         </div>

//                         {/* PLACE */}
//                         <div>
//                             <label className={LABEL_CLASS}>
//                                 <FiMapPin className="inline mr-1 -mt-0.5" /> Place
//                             </label>
//                             <input
//                                 type="text"
//                                 value={form.place}
//                                 onChange={(e) => setField("place", e.target.value)}
//                                 placeholder="e.g. Mamsha - Azure 1 - Unit A1-01-01"
//                                 maxLength={100}
//                                 className={INPUT_CLASS}
//                             />
//                             {errors.place && <p className="text-xs text-red-500 mt-1">{errors.place}</p>}
//                         </div>

//                         {/* TIME RANGE */}
//                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                             <div>
//                                 <label className={LABEL_CLASS}>
//                                     <FiClock className="inline mr-1 -mt-0.5" /> Start Time
//                                 </label>
//                                 <input
//                                     type="time"
//                                     value={form.start_time}
//                                     onChange={(e) => setField("start_time", e.target.value)}
//                                     className={INPUT_CLASS}
//                                 />
//                                 {errors.start_time && <p className="text-xs text-red-500 mt-1">{errors.start_time}</p>}
//                             </div>

//                             <div>
//                                 <label className={LABEL_CLASS}>
//                                     <FiClock className="inline mr-1 -mt-0.5" /> End Time
//                                 </label>
//                                 <input
//                                     type="time"
//                                     value={form.end_time}
//                                     onChange={(e) => setField("end_time", e.target.value)}
//                                     className={INPUT_CLASS}
//                                 />
//                                 {errors.end_time && <p className="text-xs text-red-500 mt-1">{errors.end_time}</p>}
//                             </div>
//                         </div>

//                         {/* FLAGS — late / result / followup */}
//                         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
//                             <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
//                                 <input
//                                     type="checkbox"
//                                     checked={form.late}
//                                     onChange={(e) => setField("late", e.target.checked)}
//                                     className={CHECKBOX_CLASS}
//                                 />
//                                 <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
//                                     <FiAlertTriangle className="text-red-500" size={14} /> Late
//                                 </div>
//                             </label>

//                             <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
//                                 <input
//                                     type="checkbox"
//                                     checked={form.result}
//                                     onChange={(e) => setField("result", e.target.checked)}
//                                     className={CHECKBOX_CLASS}
//                                 />
//                                 <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
//                                     <FiCheckSquare className="text-emerald-600" size={14} /> Has Result
//                                 </div>
//                             </label>

//                             <label className="flex items-center gap-3 p-3 bg-[#f8f7f5] border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
//                                 <input
//                                     type="checkbox"
//                                     checked={form.followup}
//                                     onChange={(e) => setField("followup", e.target.checked)}
//                                     className={CHECKBOX_CLASS}
//                                 />
//                                 <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
//                                     <FiRefreshCw className="text-amber-600" size={14} /> Need Followup
//                                 </div>
//                             </label>
//                         </div>

//                         {/* NOTES */}
//                         <div>
//                             <label className={LABEL_CLASS}>
//                                 <FiFileText className="inline mr-1 -mt-0.5" /> Notes / Comments
//                             </label>
//                             <input
//                                 type="text"
//                                 value={form.notes}
//                                 onChange={(e) => setField("notes", e.target.value)}
//                                 placeholder="Short note about the visit (max 100 characters)"
//                                 maxLength={100}
//                                 className={INPUT_CLASS}
//                             />
//                             <div className="flex justify-between mt-1">
//                                 {errors.notes ? (
//                                     <p className="text-xs text-red-500">{errors.notes}</p>
//                                 ) : <span />}
//                                 <p className="text-[11px] text-gray-400">{form.notes.length}/100</p>
//                             </div>
//                         </div>

//                         {/* Non-field errors */}
//                         {errors.non_field_errors && (
//                             <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-lg">
//                                 {Array.isArray(errors.non_field_errors)
//                                     ? errors.non_field_errors.join(" • ")
//                                     : errors.non_field_errors}
//                             </div>
//                         )}
//                     </div>

//                     {/* FOOTER */}
//                     <div className="sticky bottom-0 px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
//                         <button
//                             type="button"
//                             onClick={onClose}
//                             disabled={submitting}
//                             className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-white transition-colors disabled:opacity-50"
//                         >
//                             Cancel
//                         </button>
//                         <button
//                             type="submit"
//                             disabled={submitting}
//                             className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#4285F4] text-white font-bold hover:bg-blue-600 transition-colors disabled:opacity-70 disabled:cursor-not-allowed shadow-sm"
//                         >
//                             {submitting ? (
//                                 <>
//                                     <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
//                                     Saving...
//                                 </>
//                             ) : (
//                                 <>
//                                     <FiSave size={16} /> {isEdit ? "Save Changes" : "Create Visit"}
//                                 </>
//                             )}
//                         </button>
//                     </div>
//                 </form>
//             </div>
//         </div>
//     );
// };

// export default AddVisit;