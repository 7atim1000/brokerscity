import React, { useState, useEffect } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
    FaTimes, FaSave, FaSpinner, FaUser, FaMoneyBillWave,
    FaFile, FaCheck, FaStickyNote, FaUserCheck,
    FaFilePdf, FaSignature, FaImage, FaExclamationCircle,
} from 'react-icons/fa';

// Base URL from environment variables
const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// Transaction type choices
const TRANSACTION_TYPES = [
    { value: 'deposit', label: 'إيداع' },
    { value: 'withdraw', label: 'سحب' },
];

// Payment method choices
const PAYMENT_METHODS = [
    { value: 'cash', label: 'نقدي' },
    { value: 'banks', label: 'بنوك' },
];

// Currency choices
const CURRENCIES = [
    { value: 'USD', label: 'دولار أمريكي' },
    { value: 'EUR', label: 'يورو' },
    { value: 'GBP', label: 'جنيه إسترليني' },
    { value: 'AED', label: 'درهم إماراتي' },
    { value: 'SAR', label: 'ريال سعودي' },
    { value: 'JOD', label: 'دينار أردني' },
    { value: 'KWD', label: 'دينار كويتي' },
    { value: 'QAR', label: 'ريال قطري' },
];

// ✅ Human-readable Arabic field labels — used to build "X is required" messages
const FIELD_LABELS = {
    transaction_no: 'رقم المعاملة',
    transaction_date: 'التاريخ',
    type: 'نوع المعاملة',
    transaction_type: 'نوع المعاملة',
    amount: 'المبلغ',
    currency: 'العملة',
    payment_method: 'طريقة الدفع',
    account_from: 'الحساب المصدر',
    account_to: 'الحساب الوجهة',
    bank: 'البنك',
    bank_name: 'البنك',
    cashbox: 'الصندوق',
    cashbox_name: 'الصندوق',
    statement: 'البيان',
    check_no: 'رقم الشيك',
    check_bank: 'بنك الشيك',
    check_date: 'تاريخ الشيك',
    person_deliver: 'الشخص المسلم',
    person_receipt: 'الشخص المستلم',
    document_no: 'رقم المستند',
    document: 'المستند',
    notes: 'الملاحظات',
    user_signature: 'توقيع المحاسب',
    manager_signature: 'توقيع المدير',
    second_person_signature: 'توقيع الطرف الثاني',
};

// ✅ Normalize the type from whatever key the backend sends (transaction_type OR type)
const normalizeType = (raw) => {
    if (!raw) return '';
    const t = String(raw).trim().toLowerCase();
    return t === 'deposit' || t === 'withdraw' ? t : '';
};

// ✅ Extract the initial form state from either `initialData` (prop) or fetched `data`
const buildFormFromData = (data) => {
    if (!data) return null;
    const rawType = data.type || data.transaction_type || data.transactionType || '';
    return {
        transaction_no: data.transaction_no || '',
        transaction_date: data.transaction_date ? String(data.transaction_date).split('T')[0] : '',
        type: normalizeType(rawType), // ✅ FIX: reads transaction_type as fallback
        amount: data.amount ?? '',
        currency: data.currency || 'USD',
        payment_method: data.payment_method || '',
        account_from: data.account_from || '',
        account_to: data.account_to || '',
        bank: data.bank || '',
        bank_name: data.bank_name || '',
        cashbox: data.cashbox || '',
        cashbox_name: data.cashbox_name || '',
        statement: data.statement || '',
        has_check: !!data.has_check,
        check_no: data.check_no || '',
        check_bank: data.check_bank || '',
        check_date: data.check_date ? String(data.check_date).split('T')[0] : '',
        person_deliver: data.person_deliver || '',
        person_receipt: data.person_receipt || '',
        notes: data.notes || '',
        has_document: !!data.has_document,
        document: null,
        document_no: data.document_no || '',
        user_signature: data.user_signature || '',
        manager_signature: data.manager_signature || '',
        second_person_signature: data.second_person_signature || '',
    };
};

const UpdateTransaction = ({ transactionId, initialData, onClose, onSuccess }) => {
    // ✅ If initialData is supplied (from TransactionDetails), we can pre-fill instantly
    const prefilled = initialData ? buildFormFromData(initialData) : null;

    const [loading, setLoading] = useState(!prefilled);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(prefilled || {
        transaction_no: '',
        transaction_date: '',
        type: '',
        amount: '',
        currency: '',
        payment_method: '',
        account_from: '',
        account_to: '',
        bank: '',
        bank_name: '',
        cashbox: '',
        cashbox_name: '',
        statement: '',
        has_check: false,
        check_no: '',
        check_bank: '',
        check_date: '',
        person_deliver: '',
        person_receipt: '',
        notes: '',
        has_document: false,
        document: null,
        document_no: '',
        user_signature: '',
        manager_signature: '',
        second_person_signature: '',
    });

    const [errors, setErrors] = useState({});
    const [existingDocument, setExistingDocument] = useState(
        prefilled ? (initialData?.document || null) : null
    );
    const [banks, setBanks] = useState([]);
    const [cashboxes, setCashboxes] = useState([]);
    const [accounts, setAccounts] = useState([]);

    // Fetch transaction data (skipped if already prefilled, but still refreshes
    // so `existingDocument` and latest fields are in sync)
    useEffect(() => {
        const fetchTransactionData = async () => {
            if (!transactionId) {
                setLoading(false);
                return;
            }

            // If prefilled, don't show the full-screen loader — refresh silently
            if (!prefilled) setLoading(true);
            try {
                const token = localStorage.getItem('access_token');
                if (!token) {
                    toast.error('يرجى تسجيل الدخول');
                    setLoading(false);
                    return;
                }

                const response = await fetch(`${BASE}/api/transactions/${transactionId}/`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (!response.ok) throw new Error('Failed to fetch transaction');

                const data = await response.json();
                const built = buildFormFromData(data);
                if (built) setFormData(built);
                if (data.document) setExistingDocument(data.document);

                setLoading(false);
            } catch (error) {
                console.error('Error fetching transaction:', error);
                // If we already had prefilled data, we can keep going
                if (!prefilled) {
                    toast.error('❌ حدث خطأ أثناء تحميل بيانات المعاملة');
                }
                setLoading(false);
            }
        };

        fetchTransactionData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transactionId]);

    // Fetch banks, cashboxes, accounts
    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const token = localStorage.getItem('access_token');
                if (!token) return;

                const banksRes = await fetch(`${BASE}/api/banks/`, { headers: { 'Authorization': `Bearer ${token}` } });
                if (banksRes.ok) {
                    const data = await banksRes.json();
                    setBanks(data.results || data);
                }

                const cashboxesRes = await fetch(`${BASE}/api/cashboxes/`, { headers: { 'Authorization': `Bearer ${token}` } });
                if (cashboxesRes.ok) {
                    const data = await cashboxesRes.json();
                    setCashboxes(data.results || data);
                }

                const accountsRes = await fetch(`${BASE}/api/accounts/`, { headers: { 'Authorization': `Bearer ${token}` } });
                if (accountsRes.ok) {
                    const data = await accountsRes.json();
                    setAccounts(data.results || data);
                }
            } catch (error) {
                console.error('Error fetching options:', error);
            }
        };

        fetchOptions();
    }, []);

    // Handle input change
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    // Handle file change
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData(prev => ({ ...prev, document: file }));
            if (errors.document) setErrors(prev => ({ ...prev, document: '' }));
        }
    };

    // Helper to build a friendly message from a backend error value
    const humanizeBackendError = (field, value) => {
        const label = FIELD_LABELS[field] || field;
        let raw = Array.isArray(value) ? value[0] : value;
        if (typeof raw === 'object' && raw !== null) {
            raw = raw.detail || raw.message || JSON.stringify(raw);
        }
        raw = String(raw || '').trim();

        const lower = raw.toLowerCase();

        if (lower.includes('required') || lower.includes('may not be blank') || lower.includes('cannot be blank')) {
            return `${label} مطلوب`;
        }
        if (lower.includes('null')) {
            return `${label} مطلوب (لا يمكن أن يكون فارغاً)`;
        }
        if (lower.includes('valid') || lower.includes('invalid')) {
            return `${label}: قيمة غير صحيحة`;
        }
        if (lower.includes('greater than') || lower.includes('positive')) {
            return `${label} يجب أن يكون أكبر من 0`;
        }
        if (lower.includes('unique')) {
            return `${label} مستخدم من قبل`;
        }
        if (lower.includes('date')) {
            return `${label}: تاريخ غير صحيح`;
        }
        if (lower.includes('number')) {
            return `${label}: يجب أن يكون رقماً`;
        }
        return `${label}: ${raw}`;
    };

    // Validate form
    const validateForm = () => {
        const newErrors = {};

        if (!formData.transaction_date) newErrors.transaction_date = 'التاريخ مطلوب';
        if (!formData.type) newErrors.type = 'نوع المعاملة مطلوب';
        if (!formData.amount || parseFloat(formData.amount) <= 0) {
            newErrors.amount = 'المبلغ مطلوب وقيمته يجب أن تكون أكبر من 0';
        }
        if (!formData.currency) newErrors.currency = 'العملة مطلوبة';
        if (!formData.payment_method) newErrors.payment_method = 'طريقة الدفع مطلوبة';

        if (formData.type === 'deposit') {
            if (!formData.account_from) newErrors.account_from = 'الحساب المصدر مطلوب للإيداع';
            if (formData.payment_method === 'banks' && !formData.bank && !formData.bank_name) {
                newErrors.bank = 'البنك مطلوب للإيداع عبر البنوك';
            }
            if (formData.payment_method === 'cash' && !formData.cashbox && !formData.cashbox_name) {
                newErrors.cashbox = 'الصندوق مطلوب للإيداع نقداً';
            }
        } else if (formData.type === 'withdraw') {
            if (!formData.account_to) newErrors.account_to = 'الحساب الوجهة مطلوب للسحب';
            if (formData.payment_method === 'banks' && !formData.bank && !formData.bank_name) {
                newErrors.bank = 'البنك مطلوب للسحب عبر البنوك';
            }
            if (formData.payment_method === 'cash' && !formData.cashbox && !formData.cashbox_name) {
                newErrors.cashbox = 'الصندوق مطلوب للسحب نقداً';
            }
        }

        if (formData.has_check) {
            if (!formData.check_no) newErrors.check_no = 'رقم الشيك مطلوب';
            if (!formData.check_bank) newErrors.check_bank = 'بنك الشيك مطلوب';
            if (!formData.check_date) newErrors.check_date = 'تاريخ الشيك مطلوب';
        }

        if (formData.has_document && !formData.document_no) {
            newErrors.document_no = 'رقم المستند مطلوب';
        }

        setErrors(newErrors);
        return newErrors;
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        const validationErrors = validateForm();
        const errorKeys = Object.keys(validationErrors);

        if (errorKeys.length > 0) {
            const missingList = errorKeys.map(k => FIELD_LABELS[k] || k);
            toast.error(
                `❌ الحقول التالية مطلوبة: ${missingList.join(' - ')}`,
                { autoClose: 6000 }
            );

            const firstFieldEl = document.querySelector(`[name="${errorKeys[0]}"]`);
            if (firstFieldEl) {
                firstFieldEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                firstFieldEl.focus();
            }
            return;
        }

        setSaving(true);
        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('يرجى تسجيل الدخول');
                setSaving(false);
                return;
            }

            const submitData = {};

            Object.keys(formData).forEach(key => {
                if (key === 'document') return;

                if (key === 'has_check' || key === 'has_document') {
                    submitData[key] = formData[key];
                } else if (formData[key] !== null && formData[key] !== undefined && formData[key] !== '') {
                    submitData[key] = formData[key];
                }
            });

            // ✅ FIX: send `transaction_type` too, so backends using either
            //    `type` or `transaction_type` accept the update.
            if (submitData.type) {
                submitData.transaction_type = submitData.type;
            }

            const hasFile = formData.document instanceof File;

            let response;

            if (hasFile) {
                const formDataObj = new FormData();
                Object.keys(submitData).forEach(key => {
                    formDataObj.append(key, submitData[key]);
                });
                formDataObj.append('document', formData.document);

                response = await fetch(`${BASE}/api/transactions/${transactionId}/update/`, {
                    method: 'PUT',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formDataObj,
                });
            } else {
                response = await fetch(`${BASE}/api/transactions/${transactionId}/update/`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(submitData),
                });
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));

                if (errorData && typeof errorData === 'object') {
                    const formattedErrors = {};
                    const messages = [];

                    Object.entries(errorData).forEach(([field, value]) => {
                        if (field === 'non_field_errors' || field === 'detail' || field === 'message') {
                            const raw = Array.isArray(value) ? value[0] : value;
                            messages.push(String(raw));
                            return;
                        }
                        const msg = humanizeBackendError(field, value);
                        formattedErrors[field] = msg;
                        messages.push(msg);
                    });

                    setErrors(formattedErrors);

                    if (messages.length > 0) {
                        toast.error(`❌ ${messages.join(' - ')}`, { autoClose: 6000 });
                    } else {
                        toast.error('❌ فشل تحديث المعاملة');
                    }

                    const firstField = Object.keys(formattedErrors)[0];
                    if (firstField) {
                        const el = document.querySelector(`[name="${firstField}"]`);
                        if (el) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            el.focus();
                        }
                    }
                } else {
                    toast.error('❌ فشل تحديث المعاملة');
                }

                throw new Error('Failed to update transaction');
            }

            const data = await response.json();

            toast.success('✅ تم تحديث المعاملة بنجاح');

            if (onSuccess) onSuccess(data);

            setTimeout(() => {
                if (onClose) onClose();
            }, 1000);

        } catch (error) {
            console.error('Error updating transaction:', error);
            if (!error.message.includes('Failed to update transaction')) {
                toast.error('❌ حدث خطأ أثناء تحديث المعاملة');
            }
        } finally {
            setSaving(false);
        }
    };

    // Loading state
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a] mx-auto"></div>
                    <p className="mt-4 text-gray-600 font-bold">جاري تحميل بيانات المعاملة...</p>
                </div>
            </div>
        );
    }

    // Common input class
    const inputCls = (field) =>
        `w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] transition-colors ${
            errors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-white'
        }`;

    // Inline error helper
    const inlineError = (field) =>
        errors[field] ? (
            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationCircle size={11} />
                {errors[field]}
            </p>
        ) : null;

    return (
        <div className="min-h-screen bg-[#f8f7f5] p-3 sm:p-4 md:p-6 pb-24" dir="rtl">
            <ToastContainer
                position="top-center"
                autoClose={5000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={true}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
            />

            {/* Header */}
            <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 mb-4 sm:mb-6 border border-gray-100">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-gray-800 flex items-center gap-2">
                            <span className="w-1.5 h-6 rounded-full bg-[#1e3a8a] inline-block"></span>
                            تحديث المعاملة
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1 flex items-center gap-1">
                            <span className="font-mono font-bold text-[#1e3a8a]">#{formData.transaction_no}</span>
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 hover:rotate-90 transition-all duration-300 cursor-pointer shrink-0"
                        title="إغلاق"
                        type="button"
                    >
                        <FaTimes className="text-lg" />
                    </button>
                </div>
            </div>

            {/* Global errors summary banner */}
            {Object.keys(errors).length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
                    <div className="flex items-start gap-2">
                        <FaExclamationCircle className="text-red-500 mt-0.5 shrink-0" size={16} />
                        <div className="min-w-0">
                            <p className="font-bold text-red-700 text-sm mb-1">
                                يرجى تصحيح الحقول التالية:
                            </p>
                            <ul className="text-xs text-red-600 space-y-0.5 list-disc list-inside">
                                {Object.entries(errors).map(([field, msg]) =>
                                    msg ? (
                                        <li key={field}>
                                            <span className="font-bold">{FIELD_LABELS[field] || field}:</span> {msg}
                                        </li>
                                    ) : null
                                )}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

                    {/* Basic Information */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaFile className="text-[#1e3a8a]" />
                            معلومات أساسية
                        </h3>

                        <div className="space-y-3 sm:space-y-4">
                            {/* Transaction Date */}
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    التاريخ <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="transaction_date"
                                    value={formData.transaction_date}
                                    onChange={handleChange}
                                    className={inputCls('transaction_date')}
                                />
                                {inlineError('transaction_date')}
                            </div>

                            {/* Type */}
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    النوع <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleChange}
                                    className={inputCls('type')}
                                >
                                    <option value="">اختر النوع</option>
                                    {TRANSACTION_TYPES.map(type => (
                                        <option key={type.value} value={type.value}>
                                            {type.label}
                                        </option>
                                    ))}
                                </select>
                                {inlineError('type')}
                            </div>

                            {/* Amount */}
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    المبلغ <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    name="amount"
                                    value={formData.amount}
                                    onChange={handleChange}
                                    step="0.01"
                                    min="0.01"
                                    className={inputCls('amount')}
                                />
                                {inlineError('amount')}
                            </div>

                            {/* Currency */}
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    العملة <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    className={inputCls('currency')}
                                >
                                    {CURRENCIES.map(currency => (
                                        <option key={currency.value} value={currency.value}>
                                            {currency.label}
                                        </option>
                                    ))}
                                </select>
                                {inlineError('currency')}
                            </div>

                            {/* Payment Method */}
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    طريقة الدفع <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="payment_method"
                                    value={formData.payment_method}
                                    onChange={handleChange}
                                    className={inputCls('payment_method')}
                                >
                                    <option value="">اختر طريقة الدفع</option>
                                    {PAYMENT_METHODS.map(method => (
                                        <option key={method.value} value={method.value}>
                                            {method.label}
                                        </option>
                                    ))}
                                </select>
                                {inlineError('payment_method')}
                            </div>
                        </div>
                    </div>

                    {/* Account Information */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaUser className="text-[#1e3a8a]" />
                            معلومات الحساب
                        </h3>

                        <div className="space-y-3 sm:space-y-4">
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    {formData.type === 'deposit' ? 'من حساب' : 'من حساب'}
                                    {formData.type === 'deposit' && <span className="text-red-500"> *</span>}
                                </label>
                                <input
                                    type="text"
                                    name="account_from"
                                    value={formData.account_from}
                                    onChange={handleChange}
                                    placeholder={formData.type === 'deposit' ? 'اسم الحساب المصدر' : 'اسم المصدر'}
                                    className={inputCls('account_from')}
                                    readOnly={formData.type !== 'deposit'}
                                />
                                {inlineError('account_from')}
                            </div>

                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    {formData.type === 'withdraw' ? 'إلى حساب' : 'إلى حساب'}
                                    {formData.type === 'withdraw' && <span className="text-red-500"> *</span>}
                                </label>
                                <input
                                    type="text"
                                    name="account_to"
                                    value={formData.account_to}
                                    onChange={handleChange}
                                    placeholder={formData.type === 'withdraw' ? 'اسم الحساب الوجهة' : 'اسم الوجهة'}
                                    className={inputCls('account_to')}
                                    readOnly={formData.type !== 'withdraw'}
                                />
                                {inlineError('account_to')}
                            </div>

                            {formData.payment_method === 'banks' && (
                                <div>
                                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                        البنك <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="bank_name"
                                        value={formData.bank_name || formData.bank}
                                        onChange={handleChange}
                                        placeholder="اسم البنك"
                                        className={inputCls('bank')}
                                    />
                                    {inlineError('bank')}
                                </div>
                            )}

                            {formData.payment_method === 'cash' && (
                                <div>
                                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                        الصندوق <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="cashbox_name"
                                        value={formData.cashbox_name || formData.cashbox}
                                        onChange={handleChange}
                                        placeholder="اسم الصندوق"
                                        className={inputCls('cashbox')}
                                    />
                                    {inlineError('cashbox')}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* People Involved */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaUserCheck className="text-[#1e3a8a]" />
                            الأشخاص المعنيون
                        </h3>

                        <div className="space-y-3 sm:space-y-4">
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    {formData.type === 'deposit' ? 'الشخص المودع' : 'الشخص المسلم'}
                                </label>
                                <input
                                    type="text"
                                    name="person_deliver"
                                    value={formData.person_deliver}
                                    onChange={handleChange}
                                    placeholder="اسم الشخص"
                                    className={inputCls('person_deliver')}
                                />
                                {inlineError('person_deliver')}
                            </div>

                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    الشخص المستلم
                                </label>
                                <input
                                    type="text"
                                    name="person_receipt"
                                    value={formData.person_receipt}
                                    onChange={handleChange}
                                    placeholder="اسم الشخص المستلم"
                                    className={inputCls('person_receipt')}
                                />
                                {inlineError('person_receipt')}
                            </div>
                        </div>
                    </div>

                    {/* Check Information */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaCheck className="text-[#1e3a8a]" />
                            معلومات الشيك
                        </h3>

                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    name="has_check"
                                    checked={formData.has_check}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-[#1e3a8a] border-gray-300 rounded focus:ring-[#1e3a8a] cursor-pointer"
                                />
                                <label className="text-sm font-medium text-gray-700 cursor-pointer">
                                    يوجد شيك
                                </label>
                            </div>

                            {formData.has_check && (
                                <>
                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                            رقم الشيك <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="check_no"
                                            value={formData.check_no}
                                            onChange={handleChange}
                                            className={inputCls('check_no')}
                                        />
                                        {inlineError('check_no')}
                                    </div>

                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                            بنك الشيك <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="check_bank"
                                            value={formData.check_bank}
                                            onChange={handleChange}
                                            className={inputCls('check_bank')}
                                        />
                                        {inlineError('check_bank')}
                                    </div>

                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                            تاريخ الشيك <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="date"
                                            name="check_date"
                                            value={formData.check_date}
                                            onChange={handleChange}
                                            className={inputCls('check_date')}
                                        />
                                        {inlineError('check_date')}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Document Information */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaFilePdf className="text-[#1e3a8a]" />
                            معلومات المستند
                        </h3>

                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    name="has_document"
                                    checked={formData.has_document}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-[#1e3a8a] border-gray-300 rounded focus:ring-[#1e3a8a] cursor-pointer"
                                />
                                <label className="text-sm font-medium text-gray-700 cursor-pointer">
                                    يوجد مستند
                                </label>
                            </div>

                            {formData.has_document && (
                                <>
                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                            رقم المستند <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="document_no"
                                            value={formData.document_no}
                                            onChange={handleChange}
                                            className={inputCls('document_no')}
                                        />
                                        {inlineError('document_no')}
                                    </div>

                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                            تحميل المستند
                                        </label>
                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                            <input
                                                type="file"
                                                name="document"
                                                onChange={handleFileChange}
                                                className="flex-1 px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] file:mr-3 file:py-2 file:px-3 sm:file:px-4 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-[#1e3a8a] file:text-white hover:file:bg-[#172554] cursor-pointer"
                                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                            />
                                            {existingDocument && (
                                                <a
                                                    href={`${BASE}${existingDocument}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-[#1e3a8a] hover:text-[#172554] text-xs sm:text-sm font-bold flex items-center gap-1 whitespace-nowrap px-3 py-2 border border-[#1e3a8a]/30 rounded-lg hover:bg-[#1e3a8a]/5 transition-colors"
                                                >
                                                    <FaImage size={13} />
                                                    عرض المستند الحالي
                                                </a>
                                            )}
                                        </div>
                                        {existingDocument && (
                                            <p className="text-[11px] text-gray-500 mt-1">
                                                المستند الحالي: {existingDocument.split('/').pop()}
                                            </p>
                                        )}
                                        {formData.document instanceof File && (
                                            <p className="text-[11px] text-green-600 mt-1 font-medium">
                                                ✅ تم اختيار ملف جديد: {formData.document.name}
                                            </p>
                                        )}
                                        {inlineError('document')}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Statement & Notes */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100 lg:col-span-2">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaStickyNote className="text-[#1e3a8a]" />
                            البيان والملاحظات
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    البيان
                                </label>
                                <input
                                    type="text"
                                    name="statement"
                                    value={formData.statement}
                                    onChange={handleChange}
                                    placeholder="بيان المعاملة"
                                    className={inputCls('statement')}
                                />
                                {inlineError('statement')}
                            </div>

                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    ملاحظات
                                </label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    placeholder="ملاحظات إضافية"
                                    rows="2"
                                    className={`${inputCls('notes')} resize-none`}
                                />
                                {inlineError('notes')}
                            </div>
                        </div>
                    </div>

                    {/* Signatures */}
                    <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100 lg:col-span-2">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                            <FaSignature className="text-[#1e3a8a]" />
                            التوقيعات
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    توقيع المحاسب
                                </label>
                                <input
                                    type="text"
                                    name="user_signature"
                                    value={formData.user_signature}
                                    onChange={handleChange}
                                    placeholder="اسم المحاسب"
                                    className={inputCls('user_signature')}
                                />
                                {inlineError('user_signature')}
                            </div>

                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    توقيع المدير
                                </label>
                                <input
                                    type="text"
                                    name="manager_signature"
                                    value={formData.manager_signature}
                                    onChange={handleChange}
                                    placeholder="اسم المدير"
                                    className={inputCls('manager_signature')}
                                />
                                {inlineError('manager_signature')}
                            </div>

                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                                    توقيع الطرف الثاني
                                </label>
                                <input
                                    type="text"
                                    name="second_person_signature"
                                    value={formData.second_person_signature}
                                    onChange={handleChange}
                                    placeholder="اسم الطرف الثاني"
                                    className={inputCls('second_person_signature')}
                                />
                                {inlineError('second_person_signature')}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Buttons */}
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-4 border-t border-gray-200">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer font-extrabold px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors w-full sm:w-auto disabled:opacity-50"
                        disabled={saving}
                    >
                        إلغاء
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="cursor-pointer font-extrabold px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg hover:bg-[#172554] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 w-full sm:w-auto shadow-sm"
                    >
                        {saving ? (
                            <>
                                <FaSpinner className="animate-spin" />
                                جاري الحفظ...
                            </>
                        ) : (
                            <>
                                <FaSave />
                                حفظ التعديلات
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default UpdateTransaction;

// import React, { useState, useEffect } from 'react';
// import { toast, ToastContainer } from 'react-toastify';
// import 'react-toastify/dist/ReactToastify.css';
// import {
//     FaTimes, FaSave, FaSpinner, FaUser, FaMoneyBillWave,
//     FaFile, FaCheck, FaStickyNote, FaUserCheck,
//     FaFilePdf, FaSignature, FaImage, FaExclamationCircle,
// } from 'react-icons/fa';

// // Base URL from environment variables
// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// // Transaction type choices
// const TRANSACTION_TYPES = [
//     { value: 'deposit', label: 'إيداع' },
//     { value: 'withdraw', label: 'سحب' },
// ];

// // Payment method choices
// const PAYMENT_METHODS = [
//     { value: 'cash', label: 'نقدي' },
//     { value: 'banks', label: 'بنوك' },
// ];

// // Currency choices
// const CURRENCIES = [
//     { value: 'USD', label: 'دولار أمريكي' },
//     { value: 'EUR', label: 'يورو' },
//     { value: 'GBP', label: 'جنيه إسترليني' },
//     { value: 'AED', label: 'درهم إماراتي' },
//     { value: 'SAR', label: 'ريال سعودي' },
//     { value: 'JOD', label: 'دينار أردني' },
//     { value: 'KWD', label: 'دينار كويتي' },
//     { value: 'QAR', label: 'ريال قطري' },
// ];

// // ✅ Human-readable Arabic field labels — used to build "X is required" messages
// const FIELD_LABELS = {
//     transaction_no: 'رقم المعاملة',
//     transaction_date: 'التاريخ',
//     type: 'نوع المعاملة',
//     amount: 'المبلغ',
//     currency: 'العملة',
//     payment_method: 'طريقة الدفع',
//     account_from: 'الحساب المصدر',
//     account_to: 'الحساب الوجهة',
//     bank: 'البنك',
//     bank_name: 'البنك',
//     cashbox: 'الصندوق',
//     cashbox_name: 'الصندوق',
//     statement: 'البيان',
//     check_no: 'رقم الشيك',
//     check_bank: 'بنك الشيك',
//     check_date: 'تاريخ الشيك',
//     person_deliver: 'الشخص المسلم',
//     person_receipt: 'الشخص المستلم',
//     document_no: 'رقم المستند',
//     document: 'المستند',
//     notes: 'الملاحظات',
//     user_signature: 'توقيع المحاسب',
//     manager_signature: 'توقيع المدير',
//     second_person_signature: 'توقيع الطرف الثاني',
// };

// const UpdateTransaction = ({ transactionId, onClose, onSuccess }) => {
//     const [loading, setLoading] = useState(true);
//     const [saving, setSaving] = useState(false);
//     const [formData, setFormData] = useState({
//         transaction_no: '',
//         transaction_date: '',
//         type: '',
//         amount: '',
//         currency: '',
//         payment_method: '',
//         account_from: '',
//         account_to: '',
//         bank: '',
//         bank_name: '',
//         cashbox: '',
//         cashbox_name: '',
//         statement: '',
//         has_check: false,
//         check_no: '',
//         check_bank: '',
//         check_date: '',
//         person_deliver: '',
//         person_receipt: '',
//         notes: '',
//         has_document: false,
//         document: null,
//         document_no: '',
//         user_signature: '',
//         manager_signature: '',
//         second_person_signature: '',
//     });

//     const [errors, setErrors] = useState({});
//     const [existingDocument, setExistingDocument] = useState(null);
//     const [banks, setBanks] = useState([]);
//     const [cashboxes, setCashboxes] = useState([]);
//     const [accounts, setAccounts] = useState([]);

//     // Fetch transaction data
//     useEffect(() => {
//         const fetchTransactionData = async () => {
//             if (!transactionId) {
//                 setLoading(false);
//                 return;
//             }

//             setLoading(true);
//             try {
//                 const token = localStorage.getItem('access_token');
//                 if (!token) {
//                     toast.error('يرجى تسجيل الدخول');
//                     setLoading(false);
//                     return;
//                 }

//                 const response = await fetch(`${BASE}/api/transactions/${transactionId}/`, {
//                     headers: {
//                         'Authorization': `Bearer ${token}`,
//                         'Content-Type': 'application/json',
//                     },
//                 });

//                 if (!response.ok) throw new Error('Failed to fetch transaction');

//                 const data = await response.json();

//                 setFormData({
//                     transaction_no: data.transaction_no || '',
//                     transaction_date: data.transaction_date ? data.transaction_date.split('T')[0] : '',
//                     type: data.type || '',
//                     amount: data.amount || '',
//                     currency: data.currency || 'USD',
//                     payment_method: data.payment_method || '',
//                     account_from: data.account_from || '',
//                     account_to: data.account_to || '',
//                     bank: data.bank || '',
//                     bank_name: data.bank_name || '',
//                     cashbox: data.cashbox || '',
//                     cashbox_name: data.cashbox_name || '',
//                     statement: data.statement || '',
//                     has_check: data.has_check || false,
//                     check_no: data.check_no || '',
//                     check_bank: data.check_bank || '',
//                     check_date: data.check_date ? data.check_date.split('T')[0] : '',
//                     person_deliver: data.person_deliver || '',
//                     person_receipt: data.person_receipt || '',
//                     notes: data.notes || '',
//                     has_document: data.has_document || false,
//                     document: null,
//                     document_no: data.document_no || '',
//                     user_signature: data.user_signature || '',
//                     manager_signature: data.manager_signature || '',
//                     second_person_signature: data.second_person_signature || '',
//                 });

//                 if (data.document) setExistingDocument(data.document);

//                 setLoading(false);
//             } catch (error) {
//                 console.error('Error fetching transaction:', error);
//                 toast.error('❌ حدث خطأ أثناء تحميل بيانات المعاملة');
//                 setLoading(false);
//             }
//         };

//         fetchTransactionData();
//     }, [transactionId]);

//     // Fetch banks, cashboxes, accounts
//     useEffect(() => {
//         const fetchOptions = async () => {
//             try {
//                 const token = localStorage.getItem('access_token');
//                 if (!token) return;

//                 const banksRes = await fetch(`${BASE}/api/banks/`, { headers: { 'Authorization': `Bearer ${token}` } });
//                 if (banksRes.ok) {
//                     const data = await banksRes.json();
//                     setBanks(data.results || data);
//                 }

//                 const cashboxesRes = await fetch(`${BASE}/api/cashboxes/`, { headers: { 'Authorization': `Bearer ${token}` } });
//                 if (cashboxesRes.ok) {
//                     const data = await cashboxesRes.json();
//                     setCashboxes(data.results || data);
//                 }

//                 const accountsRes = await fetch(`${BASE}/api/accounts/`, { headers: { 'Authorization': `Bearer ${token}` } });
//                 if (accountsRes.ok) {
//                     const data = await accountsRes.json();
//                     setAccounts(data.results || data);
//                 }
//             } catch (error) {
//                 console.error('Error fetching options:', error);
//             }
//         };

//         fetchOptions();
//     }, []);

//     // Handle input change
//     const handleChange = (e) => {
//         const { name, value, type, checked } = e.target;
//         setFormData(prev => ({
//             ...prev,
//             [name]: type === 'checkbox' ? checked : value,
//         }));
//         if (errors[name]) {
//             setErrors(prev => ({ ...prev, [name]: '' }));
//         }
//     };

//     // Handle file change
//     const handleFileChange = (e) => {
//         const file = e.target.files[0];
//         if (file) {
//             setFormData(prev => ({ ...prev, document: file }));
//             if (errors.document) setErrors(prev => ({ ...prev, document: '' }));
//         }
//     };

//     // ✅ NEW: helper to build a friendly message from a backend error value
//     const humanizeBackendError = (field, value) => {
//         const label = FIELD_LABELS[field] || field;
//         let raw = Array.isArray(value) ? value[0] : value;
//         if (typeof raw === 'object' && raw !== null) {
//             raw = raw.detail || raw.message || JSON.stringify(raw);
//         }
//         raw = String(raw || '').trim();

//         const lower = raw.toLowerCase();

//         // Map common DRF error patterns to friendly Arabic messages
//         if (lower.includes('required') || lower.includes('may not be blank') || lower.includes('cannot be blank')) {
//             return `${label} مطلوب`;
//         }
//         if (lower.includes('null')) {
//             return `${label} مطلوب (لا يمكن أن يكون فارغاً)`;
//         }
//         if (lower.includes('valid') || lower.includes('invalid')) {
//             return `${label}: قيمة غير صحيحة`;
//         }
//         if (lower.includes('greater than') || lower.includes('positive')) {
//             return `${label} يجب أن يكون أكبر من 0`;
//         }
//         if (lower.includes('unique')) {
//             return `${label} مستخدم من قبل`;
//         }
//         if (lower.includes('date')) {
//             return `${label}: تاريخ غير صحيح`;
//         }
//         if (lower.includes('number')) {
//             return `${label}: يجب أن يكون رقماً`;
//         }
//         // Fallback: still include the field name so the user knows which field
//         return `${label}: ${raw}`;
//     };

//     // Validate form — ✅ now includes a summary message listing ALL missing fields
//     const validateForm = () => {
//         const newErrors = {};

//         if (!formData.transaction_date) newErrors.transaction_date = 'التاريخ مطلوب';
//         if (!formData.type) newErrors.type = 'نوع المعاملة مطلوب';
//         if (!formData.amount || parseFloat(formData.amount) <= 0) {
//             newErrors.amount = 'المبلغ مطلوب وقيمته يجب أن تكون أكبر من 0';
//         }
//         if (!formData.currency) newErrors.currency = 'العملة مطلوبة';
//         if (!formData.payment_method) newErrors.payment_method = 'طريقة الدفع مطلوبة';

//         if (formData.type === 'deposit') {
//             if (!formData.account_from) newErrors.account_from = 'الحساب المصدر مطلوب للإيداع';
//             if (formData.payment_method === 'banks' && !formData.bank && !formData.bank_name) {
//                 newErrors.bank = 'البنك مطلوب للإيداع عبر البنوك';
//             }
//             if (formData.payment_method === 'cash' && !formData.cashbox && !formData.cashbox_name) {
//                 newErrors.cashbox = 'الصندوق مطلوب للإيداع نقداً';
//             }
//         } else if (formData.type === 'withdraw') {
//             if (!formData.account_to) newErrors.account_to = 'الحساب الوجهة مطلوب للسحب';
//             if (formData.payment_method === 'banks' && !formData.bank && !formData.bank_name) {
//                 newErrors.bank = 'البنك مطلوب للسحب عبر البنوك';
//             }
//             if (formData.payment_method === 'cash' && !formData.cashbox && !formData.cashbox_name) {
//                 newErrors.cashbox = 'الصندوق مطلوب للسحب نقداً';
//             }
//         }

//         if (formData.has_check) {
//             if (!formData.check_no) newErrors.check_no = 'رقم الشيك مطلوب';
//             if (!formData.check_bank) newErrors.check_bank = 'بنك الشيك مطلوب';
//             if (!formData.check_date) newErrors.check_date = 'تاريخ الشيك مطلوب';
//         }

//         if (formData.has_document && !formData.document_no) {
//             newErrors.document_no = 'رقم المستند مطلوب';
//         }

//         setErrors(newErrors);
//         return newErrors;
//     };

//     // Handle form submission
//     const handleSubmit = async (e) => {
//         e.preventDefault();

//         const validationErrors = validateForm();
//         const errorKeys = Object.keys(validationErrors);

//         if (errorKeys.length > 0) {
//             // ✅ Show ALL missing fields as one summary toast, plus per-field inline errors
//             const missingList = errorKeys.map(k => FIELD_LABELS[k] || k);
//             toast.error(
//                 `❌ الحقول التالية مطلوبة: ${missingList.join(' - ')}`,
//                 { autoClose: 6000 }
//             );

//             // ✅ Scroll to the first invalid field
//             const firstFieldEl = document.querySelector(`[name="${errorKeys[0]}"]`);
//             if (firstFieldEl) {
//                 firstFieldEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
//                 firstFieldEl.focus();
//             }
//             return;
//         }

//         setSaving(true);
//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) {
//                 toast.error('يرجى تسجيل الدخول');
//                 setSaving(false);
//                 return;
//             }

//             const submitData = {};

//             Object.keys(formData).forEach(key => {
//                 if (key === 'document') return;

//                 if (key === 'has_check' || key === 'has_document') {
//                     submitData[key] = formData[key];
//                 } else if (formData[key] !== null && formData[key] !== undefined && formData[key] !== '') {
//                     submitData[key] = formData[key];
//                 }
//             });

//             const hasFile = formData.document instanceof File;

//             let response;

//             if (hasFile) {
//                 const formDataObj = new FormData();
//                 Object.keys(submitData).forEach(key => {
//                     formDataObj.append(key, submitData[key]);
//                 });
//                 formDataObj.append('document', formData.document);

//                 response = await fetch(`${BASE}/api/transactions/${transactionId}/update/`, {
//                     method: 'PUT',
//                     headers: { 'Authorization': `Bearer ${token}` },
//                     body: formDataObj,
//                 });
//             } else {
//                 response = await fetch(`${BASE}/api/transactions/${transactionId}/update/`, {
//                     method: 'PUT',
//                     headers: {
//                         'Authorization': `Bearer ${token}`,
//                         'Content-Type': 'application/json',
//                     },
//                     body: JSON.stringify(submitData),
//                 });
//             }

//             if (!response.ok) {
//                 const errorData = await response.json().catch(() => ({}));

//                 // ✅ Handle every error case with a friendly message
//                 if (errorData && typeof errorData === 'object') {
//                     const formattedErrors = {};
//                     const messages = [];

//                     Object.entries(errorData).forEach(([field, value]) => {
//                         if (field === 'non_field_errors' || field === 'detail' || field === 'message') {
//                             const raw = Array.isArray(value) ? value[0] : value;
//                             messages.push(String(raw));
//                             return;
//                         }
//                         const msg = humanizeBackendError(field, value);
//                         formattedErrors[field] = msg;
//                         messages.push(msg);
//                     });

//                     setErrors(formattedErrors);

//                     if (messages.length > 0) {
//                         // Combine all errors in one clear toast
//                         toast.error(
//                             `❌ ${messages.join(' - ')}`,
//                             { autoClose: 6000 }
//                         );
//                     } else {
//                         toast.error('❌ فشل تحديث المعاملة');
//                     }

//                     // ✅ Scroll to the first invalid field
//                     const firstField = Object.keys(formattedErrors)[0];
//                     if (firstField) {
//                         const el = document.querySelector(`[name="${firstField}"]`);
//                         if (el) {
//                             el.scrollIntoView({ behavior: 'smooth', block: 'center' });
//                             el.focus();
//                         }
//                     }
//                 } else {
//                     toast.error('❌ فشل تحديث المعاملة');
//                 }

//                 throw new Error('Failed to update transaction');
//             }

//             const data = await response.json();

//             toast.success('✅ تم تحديث المعاملة بنجاح');

//             if (onSuccess) onSuccess(data);

//             setTimeout(() => {
//                 if (onClose) onClose();
//             }, 1000);

//         } catch (error) {
//             console.error('Error updating transaction:', error);
//             if (!error.message.includes('Failed to update transaction')) {
//                 toast.error('❌ حدث خطأ أثناء تحديث المعاملة');
//             }
//         } finally {
//             setSaving(false);
//         }
//     };

//     // Loading state
//     if (loading) {
//         return (
//             <div className="flex items-center justify-center min-h-[400px] p-4" dir="rtl">
//                 <div className="text-center">
//                     <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a] mx-auto"></div>
//                     <p className="mt-4 text-gray-600 font-bold">جاري تحميل بيانات المعاملة...</p>
//                 </div>
//             </div>
//         );
//     }

//     // Common input class
//     const inputCls = (field) =>
//         `w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] transition-colors ${
//             errors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-white'
//         }`;

//     // Inline error helper
//     const inlineError = (field) =>
//         errors[field] ? (
//             <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
//                 <FaExclamationCircle size={11} />
//                 {errors[field]}
//             </p>
//         ) : null;

//     return (
//         <div className="min-h-screen bg-[#f8f7f5] p-3 sm:p-4 md:p-6 pb-24" dir="rtl">
//             <ToastContainer
//                 position="top-center"
//                 autoClose={5000}
//                 hideProgressBar={false}
//                 newestOnTop={false}
//                 closeOnClick
//                 rtl={true}
//                 pauseOnFocusLoss
//                 draggable
//                 pauseOnHover
//                 theme="light"
//             />

//             {/* Header */}
//             <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 mb-4 sm:mb-6 border border-gray-100">
//                 <div className="flex items-center justify-between gap-3">
//                     <div className="min-w-0">
//                         <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-gray-800 flex items-center gap-2">
//                             <span className="w-1.5 h-6 rounded-full bg-[#1e3a8a] inline-block"></span>
//                             تحديث المعاملة
//                         </h2>
//                         <p className="text-xs sm:text-sm text-gray-500 mt-1 flex items-center gap-1">
//                             <span className="font-mono font-bold text-[#1e3a8a]">#{formData.transaction_no}</span>
//                         </p>
//                     </div>
//                     <button
//                         onClick={onClose}
//                         className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 hover:rotate-90 transition-all duration-300 cursor-pointer shrink-0"
//                         title="إغلاق"
//                         type="button"
//                     >
//                         <FaTimes className="text-lg" />
//                     </button>
//                 </div>
//             </div>

//             {/* Global errors summary banner (visible, not just toast) */}
//             {Object.keys(errors).length > 0 && (
//                 <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
//                     <div className="flex items-start gap-2">
//                         <FaExclamationCircle className="text-red-500 mt-0.5 shrink-0" size={16} />
//                         <div className="min-w-0">
//                             <p className="font-bold text-red-700 text-sm mb-1">
//                                 يرجى تصحيح الحقول التالية:
//                             </p>
//                             <ul className="text-xs text-red-600 space-y-0.5 list-disc list-inside">
//                                 {Object.entries(errors).map(([field, msg]) =>
//                                     msg ? (
//                                         <li key={field}>
//                                             <span className="font-bold">{FIELD_LABELS[field] || field}:</span> {msg}
//                                         </li>
//                                     ) : null
//                                 )}
//                             </ul>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* Form */}
//             <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
//                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

//                     {/* Basic Information */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaFile className="text-[#1e3a8a]" />
//                             معلومات أساسية
//                         </h3>

//                         <div className="space-y-3 sm:space-y-4">
//                             {/* Transaction Date */}
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     التاريخ <span className="text-red-500">*</span>
//                                 </label>
//                                 <input
//                                     type="date"
//                                     name="transaction_date"
//                                     value={formData.transaction_date}
//                                     onChange={handleChange}
//                                     className={inputCls('transaction_date')}
//                                 />
//                                 {inlineError('transaction_date')}
//                             </div>

//                             {/* Type */}
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     النوع <span className="text-red-500">*</span>
//                                 </label>
//                                 <select
//                                     name="type"
//                                     value={formData.type}
//                                     onChange={handleChange}
//                                     className={inputCls('type')}
//                                 >
//                                     <option value="">اختر النوع</option>
//                                     {TRANSACTION_TYPES.map(type => (
//                                         <option key={type.value} value={type.value}>
//                                             {type.label}
//                                         </option>
//                                     ))}
//                                 </select>
//                                 {inlineError('type')}
//                             </div>

//                             {/* Amount */}
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     المبلغ <span className="text-red-500">*</span>
//                                 </label>
//                                 <input
//                                     type="number"
//                                     name="amount"
//                                     value={formData.amount}
//                                     onChange={handleChange}
//                                     step="0.01"
//                                     min="0.01"
//                                     className={inputCls('amount')}
//                                 />
//                                 {inlineError('amount')}
//                             </div>

//                             {/* Currency */}
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     العملة <span className="text-red-500">*</span>
//                                 </label>
//                                 <select
//                                     name="currency"
//                                     value={formData.currency}
//                                     onChange={handleChange}
//                                     className={inputCls('currency')}
//                                 >
//                                     {CURRENCIES.map(currency => (
//                                         <option key={currency.value} value={currency.value}>
//                                             {currency.label}
//                                         </option>
//                                     ))}
//                                 </select>
//                                 {inlineError('currency')}
//                             </div>

//                             {/* Payment Method */}
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     طريقة الدفع <span className="text-red-500">*</span>
//                                 </label>
//                                 <select
//                                     name="payment_method"
//                                     value={formData.payment_method}
//                                     onChange={handleChange}
//                                     className={inputCls('payment_method')}
//                                 >
//                                     <option value="">اختر طريقة الدفع</option>
//                                     {PAYMENT_METHODS.map(method => (
//                                         <option key={method.value} value={method.value}>
//                                             {method.label}
//                                         </option>
//                                     ))}
//                                 </select>
//                                 {inlineError('payment_method')}
//                             </div>
//                         </div>
//                     </div>

//                     {/* Account Information */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaUser className="text-[#1e3a8a]" />
//                             معلومات الحساب
//                         </h3>

//                         <div className="space-y-3 sm:space-y-4">
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     {formData.type === 'deposit' ? 'من حساب' : 'من حساب'}
//                                     {formData.type === 'deposit' && <span className="text-red-500"> *</span>}
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="account_from"
//                                     value={formData.account_from}
//                                     onChange={handleChange}
//                                     placeholder={formData.type === 'deposit' ? 'اسم الحساب المصدر' : 'اسم المصدر'}
//                                     className={inputCls('account_from')}
//                                     readOnly={formData.type !== 'deposit'}
//                                 />
//                                 {inlineError('account_from')}
//                             </div>

//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     {formData.type === 'withdraw' ? 'إلى حساب' : 'إلى حساب'}
//                                     {formData.type === 'withdraw' && <span className="text-red-500"> *</span>}
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="account_to"
//                                     value={formData.account_to}
//                                     onChange={handleChange}
//                                     placeholder={formData.type === 'withdraw' ? 'اسم الحساب الوجهة' : 'اسم الوجهة'}
//                                     className={inputCls('account_to')}
//                                     readOnly={formData.type !== 'withdraw'}
//                                 />
//                                 {inlineError('account_to')}
//                             </div>

//                             {formData.payment_method === 'banks' && (
//                                 <div>
//                                     <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                         البنك <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         type="text"
//                                         name="bank_name"
//                                         value={formData.bank_name || formData.bank}
//                                         onChange={handleChange}
//                                         placeholder="اسم البنك"
//                                         className={inputCls('bank')}
//                                     />
//                                     {inlineError('bank')}
//                                 </div>
//                             )}

//                             {formData.payment_method === 'cash' && (
//                                 <div>
//                                     <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                         الصندوق <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         type="text"
//                                         name="cashbox_name"
//                                         value={formData.cashbox_name || formData.cashbox}
//                                         onChange={handleChange}
//                                         placeholder="اسم الصندوق"
//                                         className={inputCls('cashbox')}
//                                     />
//                                     {inlineError('cashbox')}
//                                 </div>
//                             )}
//                         </div>
//                     </div>

//                     {/* People Involved */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaUserCheck className="text-[#1e3a8a]" />
//                             الأشخاص المعنيون
//                         </h3>

//                         <div className="space-y-3 sm:space-y-4">
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     {formData.type === 'deposit' ? 'الشخص المودع' : 'الشخص المسلم'}
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="person_deliver"
//                                     value={formData.person_deliver}
//                                     onChange={handleChange}
//                                     placeholder="اسم الشخص"
//                                     className={inputCls('person_deliver')}
//                                 />
//                                 {inlineError('person_deliver')}
//                             </div>

//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     الشخص المستلم
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="person_receipt"
//                                     value={formData.person_receipt}
//                                     onChange={handleChange}
//                                     placeholder="اسم الشخص المستلم"
//                                     className={inputCls('person_receipt')}
//                                 />
//                                 {inlineError('person_receipt')}
//                             </div>
//                         </div>
//                     </div>

//                     {/* Check Information */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaCheck className="text-[#1e3a8a]" />
//                             معلومات الشيك
//                         </h3>

//                         <div className="space-y-3 sm:space-y-4">
//                             <div className="flex items-center gap-2">
//                                 <input
//                                     type="checkbox"
//                                     name="has_check"
//                                     checked={formData.has_check}
//                                     onChange={handleChange}
//                                     className="w-4 h-4 text-[#1e3a8a] border-gray-300 rounded focus:ring-[#1e3a8a] cursor-pointer"
//                                 />
//                                 <label className="text-sm font-medium text-gray-700 cursor-pointer">
//                                     يوجد شيك
//                                 </label>
//                             </div>

//                             {formData.has_check && (
//                                 <>
//                                     <div>
//                                         <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                             رقم الشيك <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             type="text"
//                                             name="check_no"
//                                             value={formData.check_no}
//                                             onChange={handleChange}
//                                             className={inputCls('check_no')}
//                                         />
//                                         {inlineError('check_no')}
//                                     </div>

//                                     <div>
//                                         <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                             بنك الشيك <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             type="text"
//                                             name="check_bank"
//                                             value={formData.check_bank}
//                                             onChange={handleChange}
//                                             className={inputCls('check_bank')}
//                                         />
//                                         {inlineError('check_bank')}
//                                     </div>

//                                     <div>
//                                         <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                             تاريخ الشيك <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             type="date"
//                                             name="check_date"
//                                             value={formData.check_date}
//                                             onChange={handleChange}
//                                             className={inputCls('check_date')}
//                                         />
//                                         {inlineError('check_date')}
//                                     </div>
//                                 </>
//                             )}
//                         </div>
//                     </div>

//                     {/* Document Information */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaFilePdf className="text-[#1e3a8a]" />
//                             معلومات المستند
//                         </h3>

//                         <div className="space-y-3 sm:space-y-4">
//                             <div className="flex items-center gap-2">
//                                 <input
//                                     type="checkbox"
//                                     name="has_document"
//                                     checked={formData.has_document}
//                                     onChange={handleChange}
//                                     className="w-4 h-4 text-[#1e3a8a] border-gray-300 rounded focus:ring-[#1e3a8a] cursor-pointer"
//                                 />
//                                 <label className="text-sm font-medium text-gray-700 cursor-pointer">
//                                     يوجد مستند
//                                 </label>
//                             </div>

//                             {formData.has_document && (
//                                 <>
//                                     <div>
//                                         <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                             رقم المستند <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             type="text"
//                                             name="document_no"
//                                             value={formData.document_no}
//                                             onChange={handleChange}
//                                             className={inputCls('document_no')}
//                                         />
//                                         {inlineError('document_no')}
//                                     </div>

//                                     <div>
//                                         <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                             تحميل المستند
//                                         </label>
//                                         <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
//                                             <input
//                                                 type="file"
//                                                 name="document"
//                                                 onChange={handleFileChange}
//                                                 className="flex-1 px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] file:mr-3 file:py-2 file:px-3 sm:file:px-4 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-[#1e3a8a] file:text-white hover:file:bg-[#172554] cursor-pointer"
//                                                 accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
//                                             />
//                                             {existingDocument && (
//                                                 <a
//                                                     href={`${BASE}${existingDocument}`}
//                                                     target="_blank"
//                                                     rel="noopener noreferrer"
//                                                     className="text-[#1e3a8a] hover:text-[#172554] text-xs sm:text-sm font-bold flex items-center gap-1 whitespace-nowrap px-3 py-2 border border-[#1e3a8a]/30 rounded-lg hover:bg-[#1e3a8a]/5 transition-colors"
//                                                 >
//                                                     <FaImage size={13} />
//                                                     عرض المستند الحالي
//                                                 </a>
//                                             )}
//                                         </div>
//                                         {existingDocument && (
//                                             <p className="text-[11px] text-gray-500 mt-1">
//                                                 المستند الحالي: {existingDocument.split('/').pop()}
//                                             </p>
//                                         )}
//                                         {formData.document instanceof File && (
//                                             <p className="text-[11px] text-green-600 mt-1 font-medium">
//                                                 ✅ تم اختيار ملف جديد: {formData.document.name}
//                                             </p>
//                                         )}
//                                         {inlineError('document')}
//                                     </div>
//                                 </>
//                             )}
//                         </div>
//                     </div>

//                     {/* Statement & Notes */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100 lg:col-span-2">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaStickyNote className="text-[#1e3a8a]" />
//                             البيان والملاحظات
//                         </h3>

//                         <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     البيان
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="statement"
//                                     value={formData.statement}
//                                     onChange={handleChange}
//                                     placeholder="بيان المعاملة"
//                                     className={inputCls('statement')}
//                                 />
//                                 {inlineError('statement')}
//                             </div>

//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     ملاحظات
//                                 </label>
//                                 <textarea
//                                     name="notes"
//                                     value={formData.notes}
//                                     onChange={handleChange}
//                                     placeholder="ملاحظات إضافية"
//                                     rows="2"
//                                     className={`${inputCls('notes')} resize-none`}
//                                 />
//                                 {inlineError('notes')}
//                             </div>
//                         </div>
//                     </div>

//                     {/* Signatures */}
//                     <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 border border-gray-100 lg:col-span-2">
//                         <h3 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
//                             <FaSignature className="text-[#1e3a8a]" />
//                             التوقيعات
//                         </h3>

//                         <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     توقيع المحاسب
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="user_signature"
//                                     value={formData.user_signature}
//                                     onChange={handleChange}
//                                     placeholder="اسم المحاسب"
//                                     className={inputCls('user_signature')}
//                                 />
//                                 {inlineError('user_signature')}
//                             </div>

//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     توقيع المدير
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="manager_signature"
//                                     value={formData.manager_signature}
//                                     onChange={handleChange}
//                                     placeholder="اسم المدير"
//                                     className={inputCls('manager_signature')}
//                                 />
//                                 {inlineError('manager_signature')}
//                             </div>

//                             <div>
//                                 <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
//                                     توقيع الطرف الثاني
//                                 </label>
//                                 <input
//                                     type="text"
//                                     name="second_person_signature"
//                                     value={formData.second_person_signature}
//                                     onChange={handleChange}
//                                     placeholder="اسم الطرف الثاني"
//                                     className={inputCls('second_person_signature')}
//                                 />
//                                 {inlineError('second_person_signature')}
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Buttons — ✅ blue theme, responsive full-width on mobile */}
//                 <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-4 border-t border-gray-200">
//                     <button
//                         type="button"
//                         onClick={onClose}
//                         className="cursor-pointer font-extrabold px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors w-full sm:w-auto disabled:opacity-50"
//                         disabled={saving}
//                     >
//                         إلغاء
//                     </button>
//                     <button
//                         type="submit"
//                         disabled={saving}
//                         className="cursor-pointer font-extrabold px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg hover:bg-[#172554] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 w-full sm:w-auto shadow-sm"
//                     >
//                         {saving ? (
//                             <>
//                                 <FaSpinner className="animate-spin" />
//                                 جاري الحفظ...
//                             </>
//                         ) : (
//                             <>
//                                 <FaSave />
//                                 حفظ التعديلات
//                             </>
//                         )}
//                     </button>
//                 </div>
//             </form>
//         </div>
//     );
// };

// export default UpdateTransaction;

