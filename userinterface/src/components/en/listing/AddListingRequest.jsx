import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { Toaster } from "react-hot-toast";
import {
    FaFileExcel,
    FaCloudUploadAlt,
    FaDownload,
    FaTimes,
    FaTrash,
    FaCheckCircle,
    FaExclamationTriangle,
} from "react-icons/fa";
import * as XLSX from "xlsx";

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// ✅ Theme: navy blue matching the app
const THEME_COLOR = "#1e3a8a";
const THEME_HOVER = "#172554";

// Safety net for very large files
const REQUEST_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

/* ============================================================
   CSV template headers — match the ListingRequest model fields
============================================================ */
const TEMPLATE_HEADERS = [
    "Reference",
    "Title",
    "Type",
    "Bedrooms",
    "Size_sqft",
    "Price",
    "Handover",
    "Property_status",
];

// Model fields allowed in each row
const ALLOWED_FIELDS = new Set(TEMPLATE_HEADERS);

const AddListingRequest = ({ onClose, onSuccess }) => {
    // =========================================================
    // STATE
    // =========================================================
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [result, setResult] = useState(null);

    const fileInputRef = useRef(null);

    // =========================================================
    // FILE HANDLERS
    // =========================================================
    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        validateAndSetFile(selectedFile);
    };

    const validateAndSetFile = (selectedFile) => {
        if (!selectedFile) return;

        const validTypes = [".xlsx", ".xls", ".csv"];
        const fileExtension = selectedFile.name
            .substring(selectedFile.name.lastIndexOf("."))
            .toLowerCase();

        if (!validTypes.includes(fileExtension)) {
            toast.error("صيغة الملف غير مدعومة. الرجاء رفع .xlsx أو .xls أو .csv");
            return;
        }

        setFile(selectedFile);
        setResult(null);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        validateAndSetFile(droppedFile);
    };

    const removeFile = () => {
        setFile(null);
        setResult(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    /* =========================================================
       DOWNLOAD TEMPLATE
    ========================================================= */
    const downloadTemplate = () => {
        const headers = TEMPLATE_HEADERS.join(",");
        const sampleRow = [
            "BC-S-V-01",
            "5BR Villa - Saadiyat",
            "Villa",
            "5",
            "5489",
            "4300000",
            "Q4 2026",
            "live",
        ].join(",");

        const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + sampleRow;
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "Listing_Requests_Template.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    /* =========================================================
       PARSE EXCEL / CSV → JSON array
    ========================================================= */
    const parseFileToRows = async (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: "array" });

                    // Read the first sheet
                    const firstSheetName = workbook.SheetNames[0];
                    const sheet = workbook.Sheets[firstSheetName];

                    // Convert to array of objects keyed by header row
                    const rawRows = XLSX.utils.sheet_to_json(sheet, {
                        defval: "",
                        raw: false,
                    });

                    resolve(rawRows);
                } catch (err) {
                    reject(new Error("Unable to parse the file. Please check the format."));
                }
            };

            reader.onerror = () => reject(new Error("Failed to read the file."));
            reader.readAsArrayBuffer(file);
        });
    };

    /* =========================================================
       NORMALIZE A ROW
       - Keep only known fields
       - Convert empty strings → omit
       - Coerce Price → number
       - Coerce empty rows → skip
    ========================================================= */
    const normalizeRow = (row) => {
        const cleaned = {};

        Object.entries(row || {}).forEach(([key, value]) => {
            // Trim header keys — Excel sometimes adds spaces
            const cleanKey = String(key).trim();

            if (!ALLOWED_FIELDS.has(cleanKey)) return;

            if (value === null || value === undefined) return;

            const stringVal = String(value).trim();
            if (stringVal === "") return;

            if (cleanKey === "Price") {
                const num = Number(stringVal.replace(/,/g, ""));
                if (!Number.isNaN(num)) {
                    cleaned[cleanKey] = num;
                }
            } else {
                cleaned[cleanKey] = stringVal;
            }
        });

        return cleaned;
    };

    /* =========================================================
       SUBMIT
    ========================================================= */
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;
        if (!file) {
            toast.error("الرجاء اختيار ملف للرفع");
            return;
        }

        setLoading(true);
        setResult(null);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                toast.error("يرجى تسجيل الدخول أولاً");
                return;
            }

            // 1) Parse file → JSON array
            const rawRows = await parseFileToRows(file);

            if (!rawRows || rawRows.length === 0) {
                toast.error("الملف لا يحتوي على بيانات");
                setLoading(false);
                return;
            }

            // 2) Normalize + drop empty rows
            const totalRows = rawRows.length;
            const normalized = rawRows
                .map(normalizeRow)
                .filter((row) => Object.keys(row).length > 0);
            const skippedCount = totalRows - normalized.length;

            if (normalized.length === 0) {
                setResult({
                    total_rows: totalRows,
                    success_count: 0,
                    error_count: 0,
                    skipped_count: skippedCount,
                    errors: [],
                    error_summary: [],
                });
                toast.error("لا توجد صفوف قابلة للاستيراد");
                return;
            }

            // 3) Send JSON array to bulk-create endpoint
            const response = await fetch(`${BASE}/api/listingrequests/bulk-create/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(normalized),
                signal: controller.signal,
            });

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                // Map server errors to the report
                const perRowErrors = data?.errors;
                let errorsList = [];

                if (Array.isArray(perRowErrors)) {
                    errorsList = perRowErrors
                        .map((rowErr, idx) => {
                            if (!rowErr || Object.keys(rowErr).length === 0) return null;
                            // Flatten each row error object into a string
                            const messages = Object.entries(rowErr)
                                .map(([f, v]) => {
                                    const msg = Array.isArray(v) ? v[0] : String(v);
                                    return `${f}: ${msg}`;
                                })
                                .join(" — ");
                            return {
                                row: idx + 1,
                                title: normalized[idx]?.Title || normalized[idx]?.Reference || "—",
                                error: messages,
                            };
                        })
                        .filter(Boolean);
                }

                setResult({
                    total_rows: totalRows,
                    success_count: 0,
                    error_count: errorsList.length || normalized.length,
                    skipped_count: skippedCount,
                    errors: errorsList,
                    error_summary: [],
                });

                throw new Error(
                    data?.error ||
                        data?.detail ||
                        `فشل الاستيراد (HTTP ${response.status})`
                );
            }

            // 4) Success
            const created = data?.count ?? normalized.length;

            setResult({
                total_rows: totalRows,
                success_count: created,
                error_count: 0,
                skipped_count: skippedCount,
                errors: [],
                error_summary: [],
            });

            toast.success(
                data?.message || `✅ تم استيراد ${created} طلب بنجاح`
            );

            if (created > 0 && onSuccess) onSuccess(data);
        } catch (error) {
            if (error.name === "AbortError") {
                toast.error(
                    "الخادم يستغرق وقتاً أطول من المتوقع. قد يستمر الاستيراد في الخلفية.",
                    { duration: 8000 }
                );
            } else {
                console.error("Upload error:", error);
                toast.error(error.message || "حدث خطأ أثناء الرفع");
            }
        } finally {
            clearTimeout(timeoutId);
            setLoading(false);
        }
    };

    /* =========================================================
       REPORT HELPERS
    ========================================================= */
    const reportErrors = result?.errors || [];

    /* =========================================================
       RENDER
    ========================================================= */
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-2 sm:p-4 md:p-6"
            dir="rtl"
        >
            <Toaster position="top-center" reverseOrder={false} />

            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] flex flex-col overflow-hidden">
                {/* HEADER */}
                <div className="relative flex justify-between items-center px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-100 bg-white sticky top-0 z-10 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border shrink-0"
                            style={{
                                backgroundColor: `${THEME_COLOR}10`,
                                borderColor: `${THEME_COLOR}30`,
                            }}
                        >
                            <FaFileExcel size={16} style={{ color: THEME_COLOR }} />
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-gray-800 truncate">
                            استيراد طلبات عقارية (Bulk)
                        </h3>
                    </div>

                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                        title="إغلاق"
                    >
                        <FaTimes size={18} />
                    </button>
                </div>

                {/* FORM */}
                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col flex-1 overflow-hidden"
                >
                    {/* BODY */}
                    <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-[#f8f7f5]/30">

                        {/* INSTRUCTIONS */}
                        <div className="mb-5 sm:mb-6 bg-white p-3 sm:p-4 rounded-xl border border-gray-200 shadow-sm">
                            <h4 className="text-xs sm:text-sm font-bold text-gray-800 mb-2">
                                التعليمات
                            </h4>
                            <ul className="text-[11px] sm:text-xs text-gray-600 list-disc pr-4 sm:pr-5 mb-3 space-y-1">
                                <li>قم برفع ملف Excel (.xlsx, .xls) أو CSV (.csv).</li>
                                <li>
                                    الأعمدة المدعومة:{" "}
                                    <em>
                                        {TEMPLATE_HEADERS.join(", ")}
                                    </em>
                                    .
                                </li>
                                <li>الصفوف الفارغة تماماً يتم تجاهلها تلقائياً.</li>
                                <li>
                                    إذا لم تكن جميع الأعمدة موجودة، يجب أن يحتوي كل صف
                                    على الأقل على <strong>Title</strong> أو{" "}
                                    <strong>Reference</strong>.
                                </li>
                                <li>
                                    حقل <strong>Price</strong> يجب أن يكون رقماً (يمكن
                                    أن يحتوي على فواصل).
                                </li>
                            </ul>
                            <button
                                type="button"
                                onClick={downloadTemplate}
                                className="text-xs font-bold flex items-center gap-1 hover:underline cursor-pointer"
                                style={{ color: THEME_COLOR }}
                            >
                                <FaDownload /> تحميل نموذج CSV
                            </button>
                        </div>

                        {/* UPLOAD ZONE */}
                        <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`relative flex flex-col items-center justify-center w-full h-48 sm:h-56 border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer ${
                                isDragging ? "bg-blue-50/50 scale-[1.02]" : "bg-white hover:bg-gray-50"
                            } ${loading ? "opacity-60 pointer-events-none" : ""}`}
                            style={{
                                borderColor: isDragging ? THEME_COLOR : "#d1d5db",
                                boxShadow: isDragging ? `0 0 0 4px ${THEME_COLOR}20` : "none",
                            }}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept=".xlsx, .xls, .csv"
                                className="hidden"
                            />

                            {file ? (
                                <div className="flex flex-col items-center gap-2 sm:gap-3 px-3">
                                    <div
                                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center"
                                        style={{ backgroundColor: `${THEME_COLOR}15` }}
                                    >
                                        <FaFileExcel size={24} style={{ color: THEME_COLOR }} />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs sm:text-sm font-bold text-gray-800 max-w-[240px] truncate">
                                            {file.name}
                                        </p>
                                        <p className="text-[10px] sm:text-xs text-gray-500 mt-1">
                                            {(file.size / 1024).toFixed(1)} KB
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            removeFile();
                                        }}
                                        className="mt-1 sm:mt-2 text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                                    >
                                        <FaTrash size={10} /> إزالة الملف
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2 sm:gap-3 pointer-events-none px-3">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-100 flex items-center justify-center">
                                        <FaCloudUploadAlt size={26} className="text-gray-400" />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs sm:text-sm font-bold text-gray-700">
                                            اضغط للرفع أو اسحب الملف هنا
                                        </p>
                                        <p className="text-[10px] sm:text-xs text-gray-400 mt-1">
                                            XLSX, XLS, أو CSV (بحد أقصى 10 ميجابايت)
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* PROGRESS HINT */}
                        {loading && (
                            <div
                                className="mt-4 flex items-center gap-3 rounded-lg border px-3 sm:px-4 py-2.5 sm:py-3 text-[11px] sm:text-xs font-semibold"
                                style={{
                                    backgroundColor: `${THEME_COLOR}08`,
                                    borderColor: `${THEME_COLOR}30`,
                                    color: THEME_COLOR,
                                }}
                            >
                                <div
                                    className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin shrink-0"
                                    style={{
                                        borderColor: THEME_COLOR,
                                        borderTopColor: "transparent",
                                    }}
                                />
                                جاري الاستيراد... قد يستغرق الأمر بضع ثوانٍ. الرجاء إبقاء النافذة مفتوحة.
                            </div>
                        )}

                        {/* RESULT REPORT */}
                        {result && (
                            <div className="mt-5 sm:mt-6 border rounded-xl overflow-hidden">
                                {/* Report header */}
                                <div className="p-3 sm:p-4 bg-gray-50 border-b flex flex-wrap justify-between items-center gap-2">
                                    <h4 className="text-xs sm:text-sm font-bold text-gray-800">
                                        تقرير الاستيراد
                                        {typeof result.total_rows === "number" && (
                                            <span className="mr-2 text-[10px] sm:text-xs font-semibold text-gray-400">
                                                ({result.total_rows} صف في الملف)
                                            </span>
                                        )}
                                    </h4>
                                    <div className="flex flex-wrap gap-2 sm:gap-4 text-[11px] sm:text-xs font-bold">
                                        <span className="text-green-600 flex items-center gap-1">
                                            <FaCheckCircle /> {result.success_count} تم استيراده
                                        </span>
                                        <span className="text-red-500 flex items-center gap-1">
                                            <FaExclamationTriangle /> {result.error_count} فشل
                                        </span>
                                        {result.skipped_count > 0 && (
                                            <span className="text-gray-500">
                                                {result.skipped_count} صف فارغ تم تجاهله
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Errors table */}
                                {reportErrors.length > 0 && (
                                    <div className="max-h-52 overflow-y-auto bg-white">
                                        <table className="w-full text-right border-collapse">
                                            <thead className="bg-[#f8f7f5] sticky top-0 text-[11px] sm:text-xs text-gray-600 border-b">
                                                <tr>
                                                    <th className="px-3 sm:px-4 py-2 font-bold w-16">
                                                        الصف
                                                    </th>
                                                    <th className="px-3 sm:px-4 py-2 font-bold w-40">
                                                        العنوان
                                                    </th>
                                                    <th className="px-3 sm:px-4 py-2 font-bold">
                                                        سبب الفشل
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="text-[11px] sm:text-xs">
                                                {reportErrors.map((err, idx) => (
                                                    <tr
                                                        key={idx}
                                                        className="border-b last:border-0 hover:bg-red-50/30"
                                                    >
                                                        <td className="px-3 sm:px-4 py-2 text-red-600 font-bold">
                                                            #{err.row}
                                                        </td>
                                                        <td className="px-3 sm:px-4 py-2 text-gray-700 font-semibold break-words">
                                                            {err.title || "—"}
                                                        </td>
                                                        <td className="px-3 sm:px-4 py-2 text-gray-700 break-words">
                                                            {err.error}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {/* Success / empty states */}
                                {result.error_count === 0 && result.success_count > 0 && (
                                    <div className="p-5 sm:p-6 text-center text-xs sm:text-sm text-green-600 font-bold bg-green-50">
                                        <FaCheckCircle className="mx-auto text-2xl mb-2" />
                                        تم استيراد جميع السجلات بنجاح دون أخطاء.
                                    </div>
                                )}

                                {result.error_count === 0 && result.success_count === 0 && (
                                    <div className="p-5 sm:p-6 text-center text-xs sm:text-sm text-amber-700 font-bold bg-amber-50">
                                        <FaExclamationTriangle className="mx-auto text-2xl mb-2" />
                                        لا توجد صفوف قابلة للاستيراد. تحقق من وجود صف
                                        عناوين وبيانات.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-100 bg-white flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="w-full sm:w-auto px-5 sm:px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50 text-sm"
                        >
                            {result ? "إغلاق" : "إلغاء"}
                        </button>

                        <button
                            type="submit"
                            disabled={loading || !file}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 sm:px-8 py-2.5 rounded-lg text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                            style={{
                                backgroundColor: loading || !file ? `${THEME_COLOR}80` : THEME_COLOR,
                            }}
                            onMouseEnter={(e) => {
                                if (!loading && file) e.currentTarget.style.backgroundColor = THEME_HOVER;
                            }}
                            onMouseLeave={(e) => {
                                if (!loading && file) e.currentTarget.style.backgroundColor = THEME_COLOR;
                            }}
                        >
                            {loading ? (
                                <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <FaCloudUploadAlt />
                            )}
                            {loading ? "جاري المعالجة..." : "بدء الاستيراد"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};



export default AddListingRequest ;