// TransactionDetails.jsx — updated for backend transaction_type + PAYMENT_METHOD_CHOICES
import React, { useState, useEffect, useRef } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
    FaFileInvoice, FaUser, FaStickyNote, FaFilePdf, FaCheckCircle,
    FaSignature, FaExchangeAlt, FaClock, FaPrint, FaDownload, FaSpinner,
} from 'react-icons/fa';
import { CiEdit } from "react-icons/ci";
import logo from '../../../assets/images/logo.png';
import AddDeposit from './AddDeposit';
import AddWithdraw from './AddWithdraw';
import UpdateTransaction from './UpdateTransaction';
import VoucherWithdraw from './VoucherWithdraw';
import Voucher from './Voucher';
import { formatAmountInWords } from '../../../utils/numberToArabic';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// ============================================
// MAPS (aligned with backend)
// ============================================
const transactionTypeMap = {
    deposit: 'إيداع',
    withdraw: 'سحب',
};

const paymentMethodMap = {
    bank_transfer: 'تحويل بنكي',
    cash: 'نقدي',
    card: 'بطاقة',
    wallet: 'محفظة',
    cheque: 'شيك',
    // legacy values
    banks: 'بنكي',
    bank: 'بنكي',
    credit_card: 'بطاقة ائتمان',
    debit_card: 'بطاقة خصم',
};

const currencyMap = {
    USD: 'دولار أمريكي',
    EUR: 'يورو',
    GBP: 'جنيه إسترليني',
    AED: 'درهم إماراتي',
    SAR: 'ريال سعودي',
    JOD: 'دينار أردني',
    KWD: 'دينار كويتي',
    QAR: 'ريال قطري',
    BHD: 'دينار بحريني',
    OMR: 'ريال عماني',
};

const currencySymbols = {
    USD: '$', EUR: '€', GBP: '£', JOD: 'د.أ', SAR: 'ر.س',
    AED: 'د.إ', KWD: 'د.ك', QAR: 'ر.ق', BHD: 'د.ب', OMR: 'ر.ع',
};

// ============================================
// HELPERS
// ============================================
const getArabicTransactionType = (type) => {
    if (!type) return '-';
    return transactionTypeMap[String(type).toLowerCase()] || type;
};

const getArabicPaymentMethod = (method) => {
    if (!method) return '-';
    return paymentMethodMap[String(method).toLowerCase()] || method;
};

const getArabicCurrency = (currency) => {
    if (!currency) return '-';
    return currencyMap[currency] || currency;
};

const getCurrencySymbol = (currency) => {
    if (!currency) return '';
    return currencySymbols[currency] || currency;
};

const isWithdrawOrExpense = (type) => {
    if (!type) return false;
    const t = String(type).toLowerCase();
    return t === 'withdraw' || t === 'expense' || t === 'withdrawal';
};

// ✅ Always resolve the transaction type from either key + normalize case
const getEffectiveTransactionType = (data) => {
    if (!data) return null;
    const raw = data.transaction_type || data.type || '';
    const t = String(raw).trim().toLowerCase();
    if (t === 'deposit' || t === 'withdraw') return t;
    return t || null;
};

// ✅ Normalize the API response so BOTH `type` and `transaction_type` exist
const normalizeTransaction = (data) => {
    const effective = getEffectiveTransactionType(data);
    return {
        ...data,
        type: effective || data.type || '',
        transaction_type: effective || data.transaction_type || '',
    };
};

// ============================================
// COMPONENT
// ============================================
const TransactionDetails = ({ transactionId, onClose, onTransactionUpdate }) => {
    const [transactionData, setTransactionData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [printing, setPrinting] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const contentRef = useRef(null);

    const [showUpdateDepositModal, setShowUpdateDepositModal] = useState(false);
    const [showUpdateWithdrawModal, setShowUpdateWithdrawModal] = useState(false);
    const [showUpdateTransactionModal, setShowUpdateTransactionModal] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState(null);

    const [showVoucher, setShowVoucher] = useState(false);
    const [voucherInfo, setVoucherInfo] = useState(null);

    const getAmountInWords = () => {
        if (!transactionData?.amount || parseFloat(transactionData.amount) <= 0) return '';
        return formatAmountInWords(transactionData.amount);
    };

    // ============================================
    // FETCH
    // ============================================
    const fetchTransaction = async () => {
        if (!transactionId) { setLoading(false); return; }
        setLoading(true); setError(null);

        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('يرجى تسجيل الدخول لعرض تفاصيل المعاملة');
                setLoading(false);
                return;
            }
            const response = await fetch(`${BASE}/api/transactions/${transactionId}/`, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            });
            if (!response.ok) {
                if (response.status === 401) toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
                else if (response.status === 404) toast.error('المعاملة غير موجودة');
                else toast.error('فشل تحميل تفاصيل المعاملة');
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            setTransactionData(normalizeTransaction(data));
        } catch (err) {
            setError('فشل تحميل تفاصيل المعاملة');
            console.error(err);
            toast.error('❌ حدث خطأ أثناء جلب تفاصيل المعاملة');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransaction();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transactionId]);

    // ============================================
    // HANDLERS
    // ============================================
    const handleOpenUpdateForm = () => {
        if (!transactionData) return;
        setSelectedTransaction(transactionData);
        const effectiveType = getEffectiveTransactionType(transactionData);
        if (effectiveType === 'deposit') setShowUpdateDepositModal(true);
        else if (effectiveType === 'withdraw') setShowUpdateWithdrawModal(true);
        else toast.error('نوع المعاملة غير معروف للتحديث');
    };

    const handleOpenFullUpdate = () => {
        if (!transactionData) return;
        // ✅ Pass normalized data straight into UpdateTransaction so the
        //    dropdown shows the current type (إيداع/سحب) immediately.
        setSelectedTransaction(transactionData);
        setShowUpdateTransactionModal(true);
    };

    const handleUpdateModalClose = () => {
        setShowUpdateDepositModal(false);
        setShowUpdateWithdrawModal(false);
        setShowUpdateTransactionModal(false);
        setSelectedTransaction(null);

        if (transactionId) {
            (async () => {
                try {
                    const token = localStorage.getItem('access_token');
                    if (!token) return;
                    const r = await fetch(`${BASE}/api/transactions/${transactionId}/`, {
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    });
                    if (r.ok) {
                        const data = await r.json();
                        const normalized = normalizeTransaction(data);
                        setTransactionData(normalized);
                        onTransactionUpdate?.(normalized);
                    }
                } catch (e) { console.error(e); }
            })();
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            return new Date(dateString).toLocaleDateString('ar-EG', {
                year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit',
            });
        } catch { return dateString; }
    };

    const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return '-';
        try {
            const currency = transactionData?.currency || 'AED';
            const symbol = getCurrencySymbol(currency);
            const formatted = new Intl.NumberFormat('ar-EG', {
                minimumFractionDigits: 2, maximumFractionDigits: 2,
            }).format(amount);
            return `${formatted} ${symbol}`;
        } catch {
            return `${parseFloat(amount).toFixed(2)} ${transactionData?.currency || ''}`;
        }
    };

    // ============================================
    // PRINT
    // ============================================
    const handlePrint = () => {
        if (!transactionData) return;
        setPrinting(true);
        try {
            const t = getEffectiveTransactionType(transactionData);
            if (t !== 'deposit' && t !== 'withdraw') {
                toast.error('نوع المعاملة غير معروف للطباعة');
                return;
            }
            setVoucherInfo(transactionData);
            setShowVoucher(true);
        } catch (err) {
            console.error(err);
            toast.error('❌ حدث خطأ أثناء فتح صفحة الطباعة');
        } finally {
            setPrinting(false);
        }
    };

    const handleVoucherClose = () => {
        setShowVoucher(false);
        setVoucherInfo(null);
    };

    // ============================================
    // DOWNLOAD as HTML
    // ============================================
    const handleDownload = () => {
        setDownloading(true);
        try {
            const content = contentRef.current;
            if (!content) return;

            const clone = content.cloneNode(true);

            let styleText = '';
            document.querySelectorAll('style').forEach((s) => { styleText += s.innerHTML; });

            const htmlContent = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${getEffectiveTransactionType(transactionData) || ''} - ${transactionData?.transaction_no || ''}</title>
<style>
${styleText}
body { padding: 20px; background: white; font-family: Arial, sans-serif; margin: 0; }
.no-print { display: none !important; }
.report-header-wrapper {
  width: 100%; display: block; position: relative; z-index: 1;
  margin-bottom: 25px; padding-bottom: 10px;
  border-bottom: 2px solid #1e3a8a;
}
.report-header { display: flex; align-items: center; justify-content: space-between; }
.header-logo { max-height: 80px; max-width: 150px; object-fit: contain; }
.header-title { font-size: 24px; font-weight: bold; color: #1e3a8a; margin: 0; }
.header-subtitle { font-size: 14px; color: #777; margin: 5px 0 0 0; }
@media print { .no-print { display: none !important; } body { padding: 0; } }
</style>
</head>
<body>
<div class="report-header-wrapper">
  <div class="report-header">
    <div style="text-align: right;">
      <h1 class="header-title">Broker City Properties</h1>
      <p class="header-subtitle">Real Estate &amp; Brokerage Services</p>
    </div>
    <img src="${logo}" alt="Logo" class="header-logo">
  </div>
</div>
<div id="report-body">${clone.innerHTML}</div>
</body>
</html>`;

            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `transaction_${transactionData?.transaction_no || 'unknown'}.html`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast.success('✅ تم تحميل الملف بنجاح');
        } catch (err) {
            console.error(err);
            toast.error('❌ حدث خطأ أثناء التحميل');
        } finally {
            setDownloading(false);
        }
    };

    // ============================================
    // STATES
    // ============================================
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a] mx-auto"></div>
                    <p className="mt-4 text-gray-600 font-bold">جاري تحميل تفاصيل المعاملة...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
                <div className="text-center text-red-600">
                    <p className="text-lg font-semibold">خطأ</p>
                    <p>{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-4 py-2 bg-[#1e3a8a] text-white rounded-lg hover:bg-[#172554] transition-colors font-bold"
                    >
                        إعادة المحاولة
                    </button>
                </div>
            </div>
        );
    }

    if (!transactionData) {
        return (
            <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
                <p className="text-gray-600 font-bold">لا توجد بيانات للمعاملة</p>
            </div>
        );
    }

    const effectiveType = getEffectiveTransactionType(transactionData);
    const arabicType = getArabicTransactionType(effectiveType);
    const isWithdraw = isWithdrawOrExpense(effectiveType);

    // ============================================
    // SUB-COMPONENTS
    // ============================================
    const InfoCard = ({ icon: Icon, title, children, className = '' }) => (
        <div className={`bg-white rounded-xl shadow-sm p-4 sm:p-5 md:p-6 border border-gray-100 ${className}`}>
            <div className="flex items-center gap-2 mb-3 sm:mb-4 pb-2 sm:pb-3 border-b-2 border-[#1e3a8a]/20">
                <span className="w-1 h-5 rounded-full bg-[#1e3a8a]"></span>
                <Icon className="text-[#1e3a8a] text-base sm:text-lg" />
                <h3 className="font-extrabold text-gray-800 text-sm sm:text-base">{title}</h3>
            </div>
            {children}
        </div>
    );

    const InfoRow = ({ label, value, highlight = false }) => (
        <div className="flex justify-between items-center gap-2 py-2 border-b border-gray-50 last:border-0">
            <span className="text-xs sm:text-sm text-gray-600 shrink-0">{label}</span>
            <span className={`text-xs sm:text-sm font-bold text-left ${highlight ? 'text-[#1e3a8a]' : 'text-gray-800'}`}>
                {value || '-'}
            </span>
        </div>
    );

    const SignatureDisplay = ({ label, signatureData }) => {
        const [imageError, setImageError] = useState(false);
        const [isLoading, setIsLoading] = useState(true);
        const hasSignature = signatureData && signatureData !== '' && signatureData !== 'null';

        const getImageSrc = (data) => {
            if (!data) return null;
            if (data.startsWith('data:image/')) return data;
            if (data.includes('base64,')) return data;
            return `data:image/png;base64,${data}`;
        };
        const src = getImageSrc(signatureData);

        if (!hasSignature) {
            return (
                <div className="flex flex-col items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <span className="text-xs text-gray-500 font-bold">{label}</span>
                    <div className="h-16 w-full max-w-[160px] border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                        <FaSignature className="text-gray-400 text-xl" />
                    </div>
                    <span className="text-xs text-gray-400">لا يوجد توقيع</span>
                </div>
            );
        }

        return (
            <div className="flex flex-col items-center gap-2 p-3 bg-gray-50 rounded-lg">
                <span className="text-xs text-gray-500 font-bold">{label}</span>
                {isLoading && !imageError && (
                    <div className="h-16 w-full max-w-[160px] flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1e3a8a]"></div>
                    </div>
                )}
                <img
                    src={src} alt={label}
                    className="h-16 w-full max-w-[160px] object-contain"
                    style={{ display: isLoading ? 'none' : 'block' }}
                    onLoad={() => setIsLoading(false)}
                    onError={(e) => { setImageError(true); setIsLoading(false); e.target.style.display = 'none'; }}
                />
                {imageError && (
                    <div className="flex flex-col items-center gap-2">
                        <div className="h-16 w-full max-w-[160px] border-2 border-dashed border-red-300 rounded-lg flex items-center justify-center bg-red-50">
                            <FaSignature className="text-red-400 text-xl" />
                        </div>
                        <span className="text-xs text-red-400">خطأ في عرض التوقيع</span>
                    </div>
                )}
            </div>
        );
    };

    // ============================================
    // RENDER
    // ============================================
    return (
        <div className="min-h-screen bg-[#f8f7f5]" dir="rtl">
            <ToastContainer position="top-center" autoClose={3000} rtl theme="light" />

            {/* HEADER BAR — ✅ blue theme + responsive */}
            <div className="bg-white border-b-2 border-[#1e3a8a] shadow-sm sticky top-0 z-10 no-print">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                    <div className="py-3 sm:py-4 md:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                        {/* Title block */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                            <span className="w-1.5 h-7 sm:h-8 rounded-full bg-[#1e3a8a] shrink-0"></span>
                            <h1 className="text-base sm:text-xl md:text-2xl font-extrabold text-[#1e3a8a]">
                                تفاصيل المعاملة
                            </h1>
                            <p className="text-xs sm:text-sm text-gray-500 font-mono">
                                #{transactionData.transaction_no}
                            </p>
                            <span className={`px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs md:text-sm font-bold border ${
                                isWithdraw
                                    ? 'bg-red-100 text-red-800 border-red-200'
                                    : 'bg-green-100 text-green-800 border-green-200'
                            }`}>
                                {arabicType}
                            </span>
                        </div>

                        {/* Action buttons — responsive */}
                        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-wrap justify-end">
                            <button
                                onClick={handleOpenFullUpdate}
                                className="flex cursor-pointer shadow-sm items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-white border border-[#1e3a8a]/30 text-[#1e3a8a] rounded-lg transition-colors hover:bg-[#1e3a8a]/5 no-print text-xs sm:text-sm font-bold"
                                title="تعديل"
                            >
                                <CiEdit size="18" className="text-[#1e3a8a] sm:text-[20px]" />
                                <span>تعديل</span>
                            </button>

                            <button
                                onClick={handlePrint} disabled={printing}
                                className="flex cursor-pointer shadow-sm items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-white border border-[#1e3a8a]/30 text-[#1e3a8a] rounded-lg transition-colors hover:bg-[#1e3a8a]/5 disabled:opacity-50 no-print text-xs sm:text-sm font-bold"
                                title="طباعة"
                            >
                                {printing ? <FaSpinner className="animate-spin" /> : <FaPrint className="text-[#1e3a8a]" />}
                                <span>طباعة</span>
                            </button>

                            <button
                                onClick={handleDownload} disabled={downloading}
                                className="flex cursor-pointer shadow-sm items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-white border border-[#1e3a8a]/30 text-[#1e3a8a] rounded-lg transition-colors hover:bg-[#1e3a8a]/5 disabled:opacity-50 no-print text-xs sm:text-sm font-bold"
                                title="تحميل"
                            >
                                {downloading ? <FaSpinner className="animate-spin" /> : <FaDownload className="text-[#1e3a8a]" />}
                                <span>تحميل</span>
                            </button>

                            <button
                                onClick={onClose}
                                className="p-1.5 sm:p-2 cursor-pointer text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg text-xl sm:text-2xl font-light transition-all no-print"
                                title="إغلاق" type="button"
                            >
                                ✕
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* PRINT HEADER */}
            <div className="print-header hidden print:block px-6 pt-4 pb-3 border-b-2 border-[#1e3a8a]">
                <div className="flex justify-between items-center">
                    <div className="text-right">
                        <h1 className="text-2xl font-extrabold text-[#1e3a8a] m-0">Broker City Properties</h1>
                        <p className="text-sm text-gray-600 m-0 mt-1">Real Estate &amp; Brokerage Services</p>
                    </div>
                    <img src={logo} alt="Broker City Logo" className="h-20 w-auto object-contain" />
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div ref={contentRef} className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 md:py-8 bg-[#f8f7f5]">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">

                    {/* LEFT COLUMN */}
                    <div className="lg:col-span-2 space-y-4 sm:space-y-5 md:space-y-6">
                        <InfoCard icon={FaFileInvoice} title={`سند: ${arabicType}`}>
                            {/* Row 1: number / date / type */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 py-2 border-b border-gray-50 mb-4">
                                <div className="flex flex-col items-center text-center">
                                    <span className="text-xs sm:text-sm text-gray-600">رقم المعاملة</span>
                                    <span className="text-sm font-bold text-gray-800 mt-1">{transactionData.transaction_no || '-'}</span>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <span className="text-xs sm:text-sm text-gray-600">التاريخ</span>
                                    <span className="text-sm font-bold text-gray-800 mt-1">{formatDate(transactionData.transaction_date)}</span>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <span className="text-xs sm:text-sm text-gray-600">النوع</span>
                                    <span className="text-sm font-bold text-gray-800 mt-1">{arabicType}</span>
                                </div>
                            </div>

                            {/* Row 2: amount / words / currency */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 py-2 border-b border-gray-50">
                                <div className="flex flex-col items-center text-center">
                                    <span className="text-xs sm:text-sm text-gray-600">المبلغ</span>
                                    <span className="text-base sm:text-lg font-extrabold text-[#1e3a8a] mt-1">{formatCurrency(transactionData.amount)}</span>
                                </div>
                                {getAmountInWords() && (
                                    <div className="flex flex-col items-center text-center">
                                        <span className="text-xs sm:text-sm text-gray-600">المبلغ كتابةً</span>
                                        <div className="flex flex-wrap gap-1 justify-center items-center text-xs sm:text-sm mt-1">
                                            <span className="font-bold text-[#1e3a8a]">{getAmountInWords()}</span>
                                            <span className="text-gray-500">فقط لا غير</span>
                                        </div>
                                    </div>
                                )}
                                <div className="flex flex-col items-center text-center">
                                    <span className="text-xs sm:text-sm text-gray-600">العملة</span>
                                    <span className="text-sm font-bold text-gray-800 mt-1">{getArabicCurrency(transactionData.currency)}</span>
                                </div>
                            </div>

                            <InfoRow
                                label="طريقة الدفع"
                                value={getArabicPaymentMethod(transactionData.payment_method_display || transactionData.payment_method)}
                            />
                        </InfoCard>

                        <InfoCard icon={FaExchangeAlt} title="تفاصيل الحساب" className="no-print">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                                <InfoRow label="من حساب" value={transactionData.account_from} />
                                <InfoRow label="إلى حساب" value={transactionData.account_to} />
                                <InfoRow label="البنك" value={transactionData.bank_name || transactionData.bank} />
                                <InfoRow label="الصندوق" value={transactionData.cashbox_name || transactionData.cashbox} />
                            </div>
                        </InfoCard>

                        {transactionData.has_check && (
                            <InfoCard icon={FaCheckCircle} title="معلومات الشيك">
                                <InfoRow label="رقم الشيك" value={transactionData.check_no} />
                                <InfoRow label="بنك الشيك" value={transactionData.check_bank} />
                                <InfoRow label="تاريخ الشيك" value={transactionData.check_date ? formatDate(transactionData.check_date) : '-'} />
                            </InfoCard>
                        )}

                        {transactionData.has_document && (
                            <InfoCard icon={FaFilePdf} title="معلومات المستند" className="no-print">
                                <InfoRow label="رقم المستند" value={transactionData.document_no} />
                                {transactionData.document && (
                                    <div className="mt-3">
                                        <a
                                            href={`${BASE}${transactionData.document}`}
                                            target="_blank" rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 text-[#1e3a8a] hover:text-[#172554] text-xs sm:text-sm font-bold px-3 py-2 border border-[#1e3a8a]/30 rounded-lg hover:bg-[#1e3a8a]/5 transition-colors"
                                        >
                                            <FaFilePdf /> عرض المستند
                                        </a>
                                    </div>
                                )}
                            </InfoCard>
                        )}
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="space-y-4 sm:space-y-5 md:space-y-6">
                        <InfoCard icon={FaUser} title="الأشخاص المعنيون">
                            {isWithdraw
                                ? <InfoRow label="الشخص المستلم" value={transactionData.person_receipt} />
                                : <InfoRow label="الشخص المسلم" value={transactionData.person_deliver} />}
                        </InfoCard>

                        <InfoCard icon={FaStickyNote} title="البيان والملاحظات" className="no-print">
                            <div className="text-xs sm:text-sm text-gray-700 bg-[#f8f7f5] p-3 rounded-lg">
                                {transactionData.statement || 'لا يوجد بيان'}
                            </div>
                            {transactionData.notes && (
                                <div className="mt-3 text-xs sm:text-sm text-gray-700 bg-[#f8f7f5] p-3 rounded-lg">
                                    <span className="font-bold">ملاحظات:</span> {transactionData.notes}
                                </div>
                            )}
                        </InfoCard>

                        <InfoCard icon={FaSignature} title="بيانات التوقيع">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <SignatureDisplay label="توقيع المحاسب" signatureData={transactionData.user_signature} />
                                <SignatureDisplay label="توقيع المدير" signatureData={transactionData.manager_signature} />
                                <SignatureDisplay label="توقيع الطرف الثاني" signatureData={transactionData.second_person_signature} />
                            </div>
                        </InfoCard>

                        <InfoCard icon={FaClock} title="معلومات التدقيق" className="no-print">
                            <InfoRow label="تم الإنشاء بواسطة" value={transactionData.transaction_user_name} />
                            <InfoRow label="تاريخ الإنشاء" value={formatDate(transactionData.created_at)} />
                            <InfoRow label="آخر تحديث" value={formatDate(transactionData.updated_at)} />
                        </InfoCard>
                    </div>
                </div>
            </div>

            {/* ================= MODALS ================= */}
            {showUpdateTransactionModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleUpdateModalClose}></div>
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative w-full max-w-6xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto bg-[#f8f7f5] rounded-xl">
                            {/* ✅ Pass initialData so the UpdateTransaction form pre-fills instantly */}
                            <UpdateTransaction
                                transactionId={transactionId}
                                initialData={selectedTransaction || transactionData}
                                onClose={handleUpdateModalClose}
                                onSuccess={() => handleUpdateModalClose()}
                            />
                        </div>
                    </div>
                </div>
            )}

            {showUpdateDepositModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleUpdateModalClose}></div>
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative w-full max-w-4xl max-h-[95vh] overflow-y-auto">
                            <AddDeposit
                                onClose={handleUpdateModalClose}
                                initialData={selectedTransaction}
                                isEditMode={true}
                                onSuccess={() => handleUpdateModalClose()}
                            />
                        </div>
                    </div>
                </div>
            )}

            {showUpdateWithdrawModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleUpdateModalClose}></div>
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative w-full max-w-4xl max-h-[95vh] overflow-y-auto">
                            <AddWithdraw
                                onClose={handleUpdateModalClose}
                                initialData={selectedTransaction}
                                isEditMode={true}
                                onSuccess={() => handleUpdateModalClose()}
                            />
                        </div>
                    </div>
                </div>
            )}

            {showVoucher && voucherInfo && (
                isWithdrawOrExpense(getEffectiveTransactionType(voucherInfo)) ? (
                    <VoucherWithdraw transaction={voucherInfo} onClose={handleVoucherClose} />
                ) : (
                    <Voucher transaction={voucherInfo} onClose={handleVoucherClose} />
                )
            )}

            {/* PRINT STYLES */}
            <style>{`
                @media print {
                    .no-print { display: none !important; }
                    .sticky { position: static !important; }
                    .shadow-sm { box-shadow: none !important; }
                    .min-h-screen { min-height: auto !important; }
                    .bg-\\[\\#f8f7f5\\] { background: white !important; }
                    body { background: white !important; }
                    .print-header { display: block !important; }
                }
            `}</style>
        </div>
    );
};

export default TransactionDetails;

// // TransactionDetails.jsx — updated for backend transaction_type + PAYMENT_METHOD_CHOICES
// import React, { useState, useEffect, useRef } from 'react';
// import { toast, ToastContainer } from 'react-toastify';
// import 'react-toastify/dist/ReactToastify.css';
// import {
//     FaFileInvoice, FaUser, FaStickyNote, FaFilePdf, FaCheckCircle,
//     FaSignature, FaExchangeAlt, FaClock, FaPrint, FaDownload, FaSpinner,
// } from 'react-icons/fa';
// import { CiEdit } from "react-icons/ci";
// import logo from '../../../assets/images/logo.png';
// import AddDeposit from './AddDeposit';
// import AddWithdraw from './AddWithdraw';
// import UpdateTransaction from './UpdateTransaction';
// import VoucherWithdraw from './VoucherWithdraw';
// import Voucher from './Voucher';
// import { formatAmountInWords } from '../../../utils/numberToArabic';

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// // ============================================
// // MAPS (aligned with backend)
// // ============================================
// const transactionTypeMap = {
//     deposit: 'إيداع',
//     withdraw: 'سحب',
// };

// const paymentMethodMap = {
//     bank_transfer: 'تحويل بنكي',
//     cash: 'نقدي',
//     card: 'بطاقة',
//     wallet: 'محفظة',
//     cheque: 'شيك',
//     // legacy values
//     banks: 'بنكي',
//     bank: 'بنكي',
//     credit_card: 'بطاقة ائتمان',
//     debit_card: 'بطاقة خصم',
// };

// const currencyMap = {
//     USD: 'دولار أمريكي',
//     EUR: 'يورو',
//     GBP: 'جنيه إسترليني',
//     AED: 'درهم إماراتي',
//     SAR: 'ريال سعودي',
//     JOD: 'دينار أردني',
//     KWD: 'دينار كويتي',
//     QAR: 'ريال قطري',
//     BHD: 'دينار بحريني',
//     OMR: 'ريال عماني',
// };

// const currencySymbols = {
//     USD: '$', EUR: '€', GBP: '£', JOD: 'د.أ', SAR: 'ر.س',
//     AED: 'د.إ', KWD: 'د.ك', QAR: 'ر.ق', BHD: 'د.ب', OMR: 'ر.ع',
// };

// // ============================================
// // HELPERS
// // ============================================
// const getArabicTransactionType = (type) => {
//     if (!type) return '-';
//     return transactionTypeMap[String(type).toLowerCase()] || type;
// };

// const getArabicPaymentMethod = (method) => {
//     if (!method) return '-';
//     return paymentMethodMap[String(method).toLowerCase()] || method;
// };

// const getArabicCurrency = (currency) => {
//     if (!currency) return '-';
//     return currencyMap[currency] || currency;
// };

// const getCurrencySymbol = (currency) => {
//     if (!currency) return '';
//     return currencySymbols[currency] || currency;
// };

// const isWithdrawOrExpense = (type) => {
//     if (!type) return false;
//     const t = String(type).toLowerCase();
//     return t === 'withdraw' || t === 'expense' || t === 'withdrawal';
// };

// // ✅ FIX: read the transaction type from either field (new backend uses
// //         `transaction_type`, older data may only have `type`).
// const getEffectiveTransactionType = (data) => {
//     if (!data) return null;
//     return data.transaction_type || data.type || null;
// };

// // ============================================
// // COMPONENT
// // ============================================
// const TransactionDetails = ({ transactionId, onClose, onTransactionUpdate }) => {
//     const [transactionData, setTransactionData] = useState(null);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [printing, setPrinting] = useState(false);
//     const [downloading, setDownloading] = useState(false);
//     const contentRef = useRef(null);

//     const [showUpdateDepositModal, setShowUpdateDepositModal] = useState(false);
//     const [showUpdateWithdrawModal, setShowUpdateWithdrawModal] = useState(false);
//     const [showUpdateTransactionModal, setShowUpdateTransactionModal] = useState(false);
//     const [selectedTransaction, setSelectedTransaction] = useState(null);

//     const [showVoucher, setShowVoucher] = useState(false);
//     const [voucherInfo, setVoucherInfo] = useState(null);

//     const getAmountInWords = () => {
//         if (!transactionData?.amount || parseFloat(transactionData.amount) <= 0) return '';
//         return formatAmountInWords(transactionData.amount);
//     };

//     // ============================================
//     // FETCH
//     // ============================================
//     const fetchTransaction = async () => {
//         if (!transactionId) { setLoading(false); return; }
//         setLoading(true); setError(null);

//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) {
//                 toast.error('يرجى تسجيل الدخول لعرض تفاصيل المعاملة');
//                 setLoading(false);
//                 return;
//             }
//             const response = await fetch(`${BASE}/api/transactions/${transactionId}/`, {
//                 headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//             });
//             if (!response.ok) {
//                 if (response.status === 401) toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
//                 else if (response.status === 404) toast.error('المعاملة غير موجودة');
//                 else toast.error('فشل تحميل تفاصيل المعاملة');
//                 throw new Error(`HTTP ${response.status}`);
//             }
//             const data = await response.json();

//             // ✅ Normalize so both `type` and `transaction_type` are always present
//             //    This fixes the "transaction_type مطلوب" issue when passing to
//             //    UpdateTransaction which reads `type` in the form.
//             const normalized = {
//                 ...data,
//                 type: data.type || data.transaction_type || '',
//                 transaction_type: data.transaction_type || data.type || '',
//             };

//             setTransactionData(normalized);
//         } catch (err) {
//             setError('فشل تحميل تفاصيل المعاملة');
//             console.error(err);
//             toast.error('❌ حدث خطأ أثناء جلب تفاصيل المعاملة');
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchTransaction();
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [transactionId]);

//     // ============================================
//     // HANDLERS
//     // ============================================
//     // ✅ FIX: use the effective type (transaction_type || type) and always
//     //         open the full UpdateTransaction form which handles both fields.
//     const handleOpenUpdateForm = () => {
//         if (!transactionData) return;
//         setSelectedTransaction(transactionData);

//         const effectiveType = getEffectiveTransactionType(transactionData);
//         if (effectiveType === 'deposit') setShowUpdateDepositModal(true);
//         else if (effectiveType === 'withdraw') setShowUpdateWithdrawModal(true);
//         else toast.error('نوع المعاملة غير معروف للتحديث');
//     };

//     const handleOpenFullUpdate = () => {
//         if (!transactionData) return;
//         // ✅ Always open the full UpdateTransaction form — this is the
//         //    correct path when we want to edit *any* field of the record.
//         setSelectedTransaction(transactionData);
//         setShowUpdateTransactionModal(true);
//     };

//     const handleUpdateModalClose = () => {
//         setShowUpdateDepositModal(false);
//         setShowUpdateWithdrawModal(false);
//         setShowUpdateTransactionModal(false);
//         setSelectedTransaction(null);

//         if (transactionId) {
//             (async () => {
//                 try {
//                     const token = localStorage.getItem('access_token');
//                     if (!token) return;
//                     const r = await fetch(`${BASE}/api/transactions/${transactionId}/`, {
//                         headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//                     });
//                     if (r.ok) {
//                         const data = await r.json();
//                         const normalized = {
//                             ...data,
//                             type: data.type || data.transaction_type || '',
//                             transaction_type: data.transaction_type || data.type || '',
//                         };
//                         setTransactionData(normalized);
//                         onTransactionUpdate?.(normalized);
//                     }
//                 } catch (e) { console.error(e); }
//             })();
//         }
//     };

//     const formatDate = (dateString) => {
//         if (!dateString) return '-';
//         try {
//             return new Date(dateString).toLocaleDateString('ar-EG', {
//                 year: 'numeric', month: 'long', day: 'numeric',
//                 hour: '2-digit', minute: '2-digit',
//             });
//         } catch { return dateString; }
//     };

//     const formatCurrency = (amount) => {
//         if (!amount && amount !== 0) return '-';
//         try {
//             const currency = transactionData?.currency || 'AED';
//             const symbol = getCurrencySymbol(currency);
//             const formatted = new Intl.NumberFormat('ar-EG', {
//                 minimumFractionDigits: 2, maximumFractionDigits: 2,
//             }).format(amount);
//             return `${formatted} ${symbol}`;
//         } catch {
//             return `${parseFloat(amount).toFixed(2)} ${transactionData?.currency || ''}`;
//         }
//     };

//     // ============================================
//     // PRINT
//     // ============================================
//     const handlePrint = () => {
//         if (!transactionData) return;
//         setPrinting(true);
//         try {
//             const t = getEffectiveTransactionType(transactionData);
//             if (t !== 'deposit' && t !== 'withdraw') {
//                 toast.error('نوع المعاملة غير معروف للطباعة');
//                 return;
//             }
//             setVoucherInfo(transactionData);
//             setShowVoucher(true);
//         } catch (err) {
//             console.error(err);
//             toast.error('❌ حدث خطأ أثناء فتح صفحة الطباعة');
//         } finally {
//             setPrinting(false);
//         }
//     };

//     const handleVoucherClose = () => {
//         setShowVoucher(false);
//         setVoucherInfo(null);
//     };

//     // ============================================
//     // DOWNLOAD as HTML
//     // ============================================
//     const handleDownload = () => {
//         setDownloading(true);
//         try {
//             const content = contentRef.current;
//             if (!content) return;

//             const clone = content.cloneNode(true);

//             let styleText = '';
//             document.querySelectorAll('style').forEach((s) => { styleText += s.innerHTML; });

//             const htmlContent = `<!DOCTYPE html>
// <html dir="rtl" lang="ar">
// <head>
// <meta charset="UTF-8">
// <meta name="viewport" content="width=device-width, initial-scale=1.0">
// <title>${getEffectiveTransactionType(transactionData) || ''} - ${transactionData?.transaction_no || ''}</title>
// <style>
// ${styleText}
// body { padding: 20px; background: white; font-family: Arial, sans-serif; margin: 0; }
// .no-print { display: none !important; }
// .report-header-wrapper {
//   width: 100%; display: block; position: relative; z-index: 1;
//   margin-bottom: 25px; padding-bottom: 10px;
//   border-bottom: 2px solid #1e3a8a;
// }
// .report-header { display: flex; align-items: center; justify-content: space-between; }
// .header-logo { max-height: 80px; max-width: 150px; object-fit: contain; }
// .header-title { font-size: 24px; font-weight: bold; color: #1e3a8a; margin: 0; }
// .header-subtitle { font-size: 14px; color: #777; margin: 5px 0 0 0; }
// @media print { .no-print { display: none !important; } body { padding: 0; } }
// </style>
// </head>
// <body>
// <div class="report-header-wrapper">
//   <div class="report-header">
//     <div style="text-align: right;">
//       <h1 class="header-title">Broker City Properties</h1>
//       <p class="header-subtitle">Real Estate &amp; Brokerage Services</p>
//     </div>
//     <img src="${logo}" alt="Logo" class="header-logo">
//   </div>
// </div>
// <div id="report-body">${clone.innerHTML}</div>
// </body>
// </html>`;

//             const blob = new Blob([htmlContent], { type: 'text/html' });
//             const url = URL.createObjectURL(blob);
//             const link = document.createElement('a');
//             link.href = url;
//             link.download = `transaction_${transactionData?.transaction_no || 'unknown'}.html`;
//             document.body.appendChild(link);
//             link.click();
//             document.body.removeChild(link);
//             URL.revokeObjectURL(url);

//             toast.success('✅ تم تحميل الملف بنجاح');
//         } catch (err) {
//             console.error(err);
//             toast.error('❌ حدث خطأ أثناء التحميل');
//         } finally {
//             setDownloading(false);
//         }
//     };

//     // ============================================
//     // STATES
//     // ============================================
//     if (loading) {
//         return (
//             <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
//                 <div className="text-center">
//                     <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a] mx-auto"></div>
//                     <p className="mt-4 text-gray-600 font-bold">جاري تحميل تفاصيل المعاملة...</p>
//                 </div>
//             </div>
//         );
//     }

//     if (error) {
//         return (
//             <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
//                 <div className="text-center text-red-600">
//                     <p className="text-lg font-semibold">خطأ</p>
//                     <p>{error}</p>
//                     <button
//                         onClick={() => window.location.reload()}
//                         className="mt-4 px-4 py-2 bg-[#1e3a8a] text-white rounded-lg hover:bg-[#172554] transition-colors font-bold"
//                     >
//                         إعادة المحاولة
//                     </button>
//                 </div>
//             </div>
//         );
//     }

//     if (!transactionData) {
//         return (
//             <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
//                 <p className="text-gray-600 font-bold">لا توجد بيانات للمعاملة</p>
//             </div>
//         );
//     }

//     const effectiveType = getEffectiveTransactionType(transactionData);
//     const arabicType = getArabicTransactionType(effectiveType);
//     const isWithdraw = isWithdrawOrExpense(effectiveType);

//     // ============================================
//     // SUB-COMPONENTS
//     // ============================================
//     const InfoCard = ({ icon: Icon, title, children, className = '' }) => (
//         <div className={`bg-white rounded-xl shadow-sm p-4 sm:p-5 md:p-6 border border-gray-100 ${className}`}>
//             <div className="flex items-center gap-2 mb-3 sm:mb-4 pb-2 sm:pb-3 border-b-2 border-[#1e3a8a]/20">
//                 <span className="w-1 h-5 rounded-full bg-[#1e3a8a]"></span>
//                 <Icon className="text-[#1e3a8a] text-base sm:text-lg" />
//                 <h3 className="font-extrabold text-gray-800 text-sm sm:text-base">{title}</h3>
//             </div>
//             {children}
//         </div>
//     );

//     const InfoRow = ({ label, value, highlight = false }) => (
//         <div className="flex justify-between items-center gap-2 py-2 border-b border-gray-50 last:border-0">
//             <span className="text-xs sm:text-sm text-gray-600 shrink-0">{label}</span>
//             <span className={`text-xs sm:text-sm font-bold text-left ${highlight ? 'text-[#1e3a8a]' : 'text-gray-800'}`}>
//                 {value || '-'}
//             </span>
//         </div>
//     );

//     const SignatureDisplay = ({ label, signatureData }) => {
//         const [imageError, setImageError] = useState(false);
//         const [isLoading, setIsLoading] = useState(true);
//         const hasSignature = signatureData && signatureData !== '' && signatureData !== 'null';

//         const getImageSrc = (data) => {
//             if (!data) return null;
//             if (data.startsWith('data:image/')) return data;
//             if (data.includes('base64,')) return data;
//             return `data:image/png;base64,${data}`;
//         };
//         const src = getImageSrc(signatureData);

//         if (!hasSignature) {
//             return (
//                 <div className="flex flex-col items-center gap-2 p-3 bg-gray-50 rounded-lg">
//                     <span className="text-xs text-gray-500 font-bold">{label}</span>
//                     <div className="h-16 w-full max-w-[160px] border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
//                         <FaSignature className="text-gray-400 text-xl" />
//                     </div>
//                     <span className="text-xs text-gray-400">لا يوجد توقيع</span>
//                 </div>
//             );
//         }

//         return (
//             <div className="flex flex-col items-center gap-2 p-3 bg-gray-50 rounded-lg">
//                 <span className="text-xs text-gray-500 font-bold">{label}</span>
//                 {isLoading && !imageError && (
//                     <div className="h-16 w-full max-w-[160px] flex items-center justify-center">
//                         <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1e3a8a]"></div>
//                     </div>
//                 )}
//                 <img
//                     src={src} alt={label}
//                     className="h-16 w-full max-w-[160px] object-contain"
//                     style={{ display: isLoading ? 'none' : 'block' }}
//                     onLoad={() => setIsLoading(false)}
//                     onError={(e) => { setImageError(true); setIsLoading(false); e.target.style.display = 'none'; }}
//                 />
//                 {imageError && (
//                     <div className="flex flex-col items-center gap-2">
//                         <div className="h-16 w-full max-w-[160px] border-2 border-dashed border-red-300 rounded-lg flex items-center justify-center bg-red-50">
//                             <FaSignature className="text-red-400 text-xl" />
//                         </div>
//                         <span className="text-xs text-red-400">خطأ في عرض التوقيع</span>
//                     </div>
//                 )}
//             </div>
//         );
//     };

//     // ============================================
//     // RENDER
//     // ============================================
//     return (
//         <div className="min-h-screen bg-[#f8f7f5]" dir="rtl">
//             <ToastContainer position="top-center" autoClose={3000} rtl theme="light" />

//             {/* HEADER BAR — ✅ blue theme + responsive */}
//             <div className="bg-white border-b-2 border-[#1e3a8a] shadow-sm sticky top-0 z-10 no-print">
//                 <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
//                     <div className="py-3 sm:py-4 md:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
//                         {/* Title block */}
//                         <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
//                             <span className="w-1.5 h-7 sm:h-8 rounded-full bg-[#1e3a8a] shrink-0"></span>
//                             <h1 className="text-base sm:text-xl md:text-2xl font-extrabold text-[#1e3a8a]">
//                                 تفاصيل المعاملة
//                             </h1>
//                             <p className="text-xs sm:text-sm text-gray-500 font-mono">
//                                 #{transactionData.transaction_no}
//                             </p>
//                             <span className={`px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs md:text-sm font-bold border ${
//                                 isWithdraw
//                                     ? 'bg-red-100 text-red-800 border-red-200'
//                                     : 'bg-green-100 text-green-800 border-green-200'
//                             }`}>
//                                 {arabicType}
//                             </span>
//                         </div>

//                         {/* Action buttons — responsive */}
//                         <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-wrap justify-end">
//                             <button
//                                 onClick={handleOpenFullUpdate}
//                                 className="flex cursor-pointer shadow-sm items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-white border border-[#1e3a8a]/30 text-[#1e3a8a] rounded-lg transition-colors hover:bg-[#1e3a8a]/5 no-print text-xs sm:text-sm font-bold"
//                                 title="تعديل"
//                             >
//                                 <CiEdit size="18" className="text-[#1e3a8a] sm:text-[20px]" />
//                                 <span>تعديل</span>
//                             </button>

//                             <button
//                                 onClick={handlePrint} disabled={printing}
//                                 className="flex cursor-pointer shadow-sm items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-white border border-[#1e3a8a]/30 text-[#1e3a8a] rounded-lg transition-colors hover:bg-[#1e3a8a]/5 disabled:opacity-50 no-print text-xs sm:text-sm font-bold"
//                                 title="طباعة"
//                             >
//                                 {printing ? <FaSpinner className="animate-spin" /> : <FaPrint className="text-[#1e3a8a]" />}
//                                 <span>طباعة</span>
//                             </button>

//                             <button
//                                 onClick={handleDownload} disabled={downloading}
//                                 className="flex cursor-pointer shadow-sm items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 bg-white border border-[#1e3a8a]/30 text-[#1e3a8a] rounded-lg transition-colors hover:bg-[#1e3a8a]/5 disabled:opacity-50 no-print text-xs sm:text-sm font-bold"
//                                 title="تحميل"
//                             >
//                                 {downloading ? <FaSpinner className="animate-spin" /> : <FaDownload className="text-[#1e3a8a]" />}
//                                 <span>تحميل</span>
//                             </button>

//                             <button
//                                 onClick={onClose}
//                                 className="p-1.5 sm:p-2 cursor-pointer text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg text-xl sm:text-2xl font-light transition-all no-print"
//                                 title="إغلاق" type="button"
//                             >
//                                 ✕
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* PRINT HEADER */}
//             <div className="print-header hidden print:block px-6 pt-4 pb-3 border-b-2 border-[#1e3a8a]">
//                 <div className="flex justify-between items-center">
//                     <div className="text-right">
//                         <h1 className="text-2xl font-extrabold text-[#1e3a8a] m-0">Broker City Properties</h1>
//                         <p className="text-sm text-gray-600 m-0 mt-1">Real Estate &amp; Brokerage Services</p>
//                     </div>
//                     <img src={logo} alt="Broker City Logo" className="h-20 w-auto object-contain" />
//                 </div>
//             </div>

//             {/* MAIN CONTENT */}
//             <div ref={contentRef} className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 md:py-8 bg-[#f8f7f5]">
//                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">

//                     {/* LEFT COLUMN */}
//                     <div className="lg:col-span-2 space-y-4 sm:space-y-5 md:space-y-6">
//                         <InfoCard icon={FaFileInvoice} title={`سند: ${arabicType}`}>
//                             {/* Row 1: number / date / type */}
//                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 py-2 border-b border-gray-50 mb-4">
//                                 <div className="flex flex-col items-center text-center">
//                                     <span className="text-xs sm:text-sm text-gray-600">رقم المعاملة</span>
//                                     <span className="text-sm font-bold text-gray-800 mt-1">{transactionData.transaction_no || '-'}</span>
//                                 </div>
//                                 <div className="flex flex-col items-center text-center">
//                                     <span className="text-xs sm:text-sm text-gray-600">التاريخ</span>
//                                     <span className="text-sm font-bold text-gray-800 mt-1">{formatDate(transactionData.transaction_date)}</span>
//                                 </div>
//                                 <div className="flex flex-col items-center text-center">
//                                     <span className="text-xs sm:text-sm text-gray-600">النوع</span>
//                                     <span className="text-sm font-bold text-gray-800 mt-1">{arabicType}</span>
//                                 </div>
//                             </div>

//                             {/* Row 2: amount / words / currency */}
//                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 py-2 border-b border-gray-50">
//                                 <div className="flex flex-col items-center text-center">
//                                     <span className="text-xs sm:text-sm text-gray-600">المبلغ</span>
//                                     <span className="text-base sm:text-lg font-extrabold text-[#1e3a8a] mt-1">{formatCurrency(transactionData.amount)}</span>
//                                 </div>
//                                 {getAmountInWords() && (
//                                     <div className="flex flex-col items-center text-center">
//                                         <span className="text-xs sm:text-sm text-gray-600">المبلغ كتابةً</span>
//                                         <div className="flex flex-wrap gap-1 justify-center items-center text-xs sm:text-sm mt-1">
//                                             <span className="font-bold text-[#1e3a8a]">{getAmountInWords()}</span>
//                                             <span className="text-gray-500">فقط لا غير</span>
//                                         </div>
//                                     </div>
//                                 )}
//                                 <div className="flex flex-col items-center text-center">
//                                     <span className="text-xs sm:text-sm text-gray-600">العملة</span>
//                                     <span className="text-sm font-bold text-gray-800 mt-1">{getArabicCurrency(transactionData.currency)}</span>
//                                 </div>
//                             </div>

//                             <InfoRow
//                                 label="طريقة الدفع"
//                                 value={getArabicPaymentMethod(transactionData.payment_method_display || transactionData.payment_method)}
//                             />
//                         </InfoCard>

//                         <InfoCard icon={FaExchangeAlt} title="تفاصيل الحساب" className="no-print">
//                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
//                                 <InfoRow label="من حساب" value={transactionData.account_from} />
//                                 <InfoRow label="إلى حساب" value={transactionData.account_to} />
//                                 <InfoRow label="البنك" value={transactionData.bank_name || transactionData.bank} />
//                                 <InfoRow label="الصندوق" value={transactionData.cashbox_name || transactionData.cashbox} />
//                             </div>
//                         </InfoCard>

//                         {transactionData.has_check && (
//                             <InfoCard icon={FaCheckCircle} title="معلومات الشيك">
//                                 <InfoRow label="رقم الشيك" value={transactionData.check_no} />
//                                 <InfoRow label="بنك الشيك" value={transactionData.check_bank} />
//                                 <InfoRow label="تاريخ الشيك" value={transactionData.check_date ? formatDate(transactionData.check_date) : '-'} />
//                             </InfoCard>
//                         )}

//                         {transactionData.has_document && (
//                             <InfoCard icon={FaFilePdf} title="معلومات المستند" className="no-print">
//                                 <InfoRow label="رقم المستند" value={transactionData.document_no} />
//                                 {transactionData.document && (
//                                     <div className="mt-3">
//                                         <a
//                                             href={`${BASE}${transactionData.document}`}
//                                             target="_blank" rel="noopener noreferrer"
//                                             className="inline-flex items-center gap-2 text-[#1e3a8a] hover:text-[#172554] text-xs sm:text-sm font-bold px-3 py-2 border border-[#1e3a8a]/30 rounded-lg hover:bg-[#1e3a8a]/5 transition-colors"
//                                         >
//                                             <FaFilePdf /> عرض المستند
//                                         </a>
//                                     </div>
//                                 )}
//                             </InfoCard>
//                         )}
//                     </div>

//                     {/* RIGHT COLUMN */}
//                     <div className="space-y-4 sm:space-y-5 md:space-y-6">
//                         <InfoCard icon={FaUser} title="الأشخاص المعنيون">
//                             {isWithdraw
//                                 ? <InfoRow label="الشخص المستلم" value={transactionData.person_receipt} />
//                                 : <InfoRow label="الشخص المسلم" value={transactionData.person_deliver} />}
//                         </InfoCard>

//                         <InfoCard icon={FaStickyNote} title="البيان والملاحظات" className="no-print">
//                             <div className="text-xs sm:text-sm text-gray-700 bg-[#f8f7f5] p-3 rounded-lg">
//                                 {transactionData.statement || 'لا يوجد بيان'}
//                             </div>
//                             {transactionData.notes && (
//                                 <div className="mt-3 text-xs sm:text-sm text-gray-700 bg-[#f8f7f5] p-3 rounded-lg">
//                                     <span className="font-bold">ملاحظات:</span> {transactionData.notes}
//                                 </div>
//                             )}
//                         </InfoCard>

//                         <InfoCard icon={FaSignature} title="بيانات التوقيع">
//                             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
//                                 <SignatureDisplay label="توقيع المحاسب" signatureData={transactionData.user_signature} />
//                                 <SignatureDisplay label="توقيع المدير" signatureData={transactionData.manager_signature} />
//                                 <SignatureDisplay label="توقيع الطرف الثاني" signatureData={transactionData.second_person_signature} />
//                             </div>
//                         </InfoCard>

//                         <InfoCard icon={FaClock} title="معلومات التدقيق" className="no-print">
//                             <InfoRow label="تم الإنشاء بواسطة" value={transactionData.transaction_user_name} />
//                             <InfoRow label="تاريخ الإنشاء" value={formatDate(transactionData.created_at)} />
//                             <InfoRow label="آخر تحديث" value={formatDate(transactionData.updated_at)} />
//                         </InfoCard>
//                     </div>
//                 </div>
//             </div>

//             {/* ================= MODALS ================= */}
//             {showUpdateTransactionModal && (
//                 <div className="fixed inset-0 z-50 overflow-y-auto">
//                     <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleUpdateModalClose}></div>
//                     <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
//                         <div className="relative w-full max-w-6xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto bg-[#f8f7f5] rounded-xl">
//                             <UpdateTransaction
//                                 transactionId={transactionId}
//                                 onClose={handleUpdateModalClose}
//                                 onSuccess={() => handleUpdateModalClose()}
//                             />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {showUpdateDepositModal && (
//                 <div className="fixed inset-0 z-50 overflow-y-auto">
//                     <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleUpdateModalClose}></div>
//                     <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
//                         <div className="relative w-full max-w-4xl max-h-[95vh] overflow-y-auto">
//                             <AddDeposit
//                                 onClose={handleUpdateModalClose}
//                                 initialData={selectedTransaction}
//                                 isEditMode={true}
//                                 onSuccess={() => handleUpdateModalClose()}
//                             />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {showUpdateWithdrawModal && (
//                 <div className="fixed inset-0 z-50 overflow-y-auto">
//                     <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleUpdateModalClose}></div>
//                     <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
//                         <div className="relative w-full max-w-4xl max-h-[95vh] overflow-y-auto">
//                             <AddWithdraw
//                                 onClose={handleUpdateModalClose}
//                                 initialData={selectedTransaction}
//                                 isEditMode={true}
//                                 onSuccess={() => handleUpdateModalClose()}
//                             />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {showVoucher && voucherInfo && (
//                 isWithdrawOrExpense(getEffectiveTransactionType(voucherInfo)) ? (
//                     <VoucherWithdraw transaction={voucherInfo} onClose={handleVoucherClose} />
//                 ) : (
//                     <Voucher transaction={voucherInfo} onClose={handleVoucherClose} />
//                 )
//             )}

//             {/* PRINT STYLES */}
//             <style>{`
//                 @media print {
//                     .no-print { display: none !important; }
//                     .sticky { position: static !important; }
//                     .shadow-sm { box-shadow: none !important; }
//                     .min-h-screen { min-height: auto !important; }
//                     .bg-\\[\\#f8f7f5\\] { background: white !important; }
//                     body { background: white !important; }
//                     .print-header { display: block !important; }
//                 }
//             `}</style>
//         </div>
//     );
// };



// export default TransactionDetails;


