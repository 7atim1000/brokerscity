import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { FaSave, FaUniversity, FaMoneyBillWave, FaCheck, FaUpload, FaSignature, FaEraser, FaCalendarAlt, FaCreditCard, FaWallet, FaMoneyCheckAlt } from 'react-icons/fa';
import SignatureCanvas from 'react-signature-canvas';
import { formatAmountInWords } from '../../../utils/numberToArabic';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// =============================================================
// PAYMENT METHODS — mirrors backend PAYMENT_METHOD_CHOICES
// =============================================================
const PAYMENT_METHODS = [
    { value: 'bank_transfer', label: 'تحويل بنكي', icon: FaUniversity,     requires: 'bank' },
    { value: 'cash',          label: 'نقدي',       icon: FaMoneyBillWave,  requires: 'cashbox' },
    { value: 'card',          label: 'بطاقة',      icon: FaCreditCard,     requires: 'bank' },
    { value: 'wallet',        label: 'محفظة',      icon: FaWallet,         requires: 'bank' },
    { value: 'cheque',        label: 'شيك',        icon: FaMoneyCheckAlt,  requires: 'bank' },
];

const getPaymentMethodMeta = (v) =>
    PAYMENT_METHODS.find((m) => m.value === v) || null;

// =============================================================
// DATE HELPERS
// =============================================================
const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const toDisplayDate = (value) => {
    if (!value) return '';
    try {
        const d = value instanceof Date ? value : new Date(value);
        if (isNaN(d.getTime())) return '';
        const day = String(d.getDate()).padStart(2, '0');
        const mon = MONTH_ABBR[d.getMonth()];
        const year = d.getFullYear();
        return `${day}/${mon}/${year}`;
    } catch {
        return '';
    }
};

const toISODate = (display) => {
    if (!display) return '';
    const cleaned = String(display).trim();
    const match = cleaned.match(/^(\d{1,2})[\/\-\.\s]([A-Za-z]{3,})[\/\-\.\s](\d{2,4})$/);
    if (!match) {
        const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (isoMatch) return cleaned;
        return '';
    }
    const day = match[1].padStart(2, '0');
    const monName = match[2].slice(0, 3).toLowerCase();
    const year = match[3].length === 2 ? `20${match[3]}` : match[3];
    const monIndex = MONTH_ABBR.findIndex((m) => m.toLowerCase() === monName);
    if (monIndex === -1) return '';
    const month = String(monIndex + 1).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// ✅ Derive 'YYYY-MM' from a display date ('DD/Mon/YYYY' or ISO)
const getMonthFromDisplayDate = (display) => {
    const iso = toISODate(display);
    if (!iso) return '';
    return iso.slice(0, 7);
};

// =============================================================
// ERROR TRANSLATOR
// =============================================================
const translateBackendError = (key, value) => {
    if (value === undefined || value === null || value === '') return '';
    const v = String(value);

    if (v.includes('Ensure this value is greater than or equal to')) {
        const min = v.match(/[\d.]+/)?.[0] || '';
        return `يجب أن تكون القيمة أكبر من أو تساوي ${min}`;
    }
    if (v.includes('Ensure this value is less than or equal to')) {
        const max = v.match(/[\d.]+/)?.[0] || '';
        return `يجب أن تكون القيمة أقل من أو تساوي ${max}`;
    }
    if (
        v.includes('This field may not be null') ||
        v.includes('This field may not be blank') ||
        v.includes('This field is required')
    ) return 'هذا الحقل مطلوب';
    if (
        v.includes('A valid number is required') ||
        v.includes('A valid integer is required')
    ) return 'يرجى إدخال رقم صحيح';
    if (
        v.includes('Invalid date') ||
        v.includes('Date has wrong format') ||
        v.includes('Expected a date but got')
    ) return 'صيغة التاريخ غير صحيحة';
    if (
        v.includes('Enter a valid') ||
        v.includes('is not a valid') ||
        v.includes('Invalid pk')
    ) return 'القيمة المدخلة غير صحيحة';

    const keyLabels = {
        vat: 'الضريبة (VAT)',
        subtotal: 'المبلغ قبل الضريبة',
        amount: 'الإجمالي',
        account_from: 'الحساب المصدر',
        account_to: 'الحساب الوجهة',
        bank: 'البنك',
        cashbox: 'الخزينة النقدية',
        statement: 'البيان',
        transaction_no: 'رقم المعاملة',
        transaction_date: 'تاريخ المعاملة',
        transaction_month: 'الشهر',
        transaction_type: 'نوع المعاملة',
        currency: 'العملة',
        check_no: 'رقم الشيك',
        check_bank: 'بنك الشيك',
        check_date: 'تاريخ الشيك',
        person_deliver: 'الشخص المسلم',
        person_receipt: 'الشخص المستلم',
        notes: 'الملاحظات',
        document_no: 'رقم المستند',
        document: 'المستند',
        payment_method: 'طريقة الدفع',
    };
    return `${keyLabels[key] || key}: ${v}`;
};

const isDuplicateTransactionNoError = (errorData) => {
    if (!errorData || typeof errorData !== 'object') return false;
    for (const k of ['transaction_no', 'transaction_number', 'transactionNo']) {
        const val = errorData[k];
        if (!val) continue;
        const arr = Array.isArray(val) ? val : [val];
        for (const msg of arr) {
            const s = String(msg).toLowerCase();
            if (
                s.includes('already exists') ||
                s.includes('unique') ||
                s.includes('must be unique') ||
                s.includes('duplicate') ||
                s.includes('already been used')
            ) return true;
        }
    }
    return false;
};

const AddWithdraw = ({
    onClose,
    transactionData,
    onSuccess,
    initialData,
    isEditMode: initialEditMode,
}) => {
    const [isEditMode, setIsEditMode] = useState(initialEditMode || false);
    const [transactionId, setTransactionId] = useState(initialData?.id || null);

    const [loading, setLoading] = useState(false);
    const [accounts, setAccounts] = useState([]);
    const [banks, setBanks] = useState([]);
    const [cashboxes, setCashboxes] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState(null);
    const [errors, setErrors] = useState({});
    const [isDataLoaded, setIsDataLoaded] = useState(false);

    // =========================================================
    // REFS
    // =========================================================
    const accountToRef = useRef(null);
    const subtotalRef = useRef(null);
    const vatRef = useRef(null);
    const amountRef = useRef(null);
    const statementRef = useRef(null);
    const personReceiptRef = useRef(null);
    const notesRef = useRef(null);
    const documentNoRef = useRef(null);
    const documentFileRef = useRef(null);
    const checkNoRef = useRef(null);
    const checkBankRef = useRef(null);
    const checkDateRef = useRef(null);
    const currencyRef = useRef(null);
    const transactionNoRef = useRef(null);
    const transactionDateRef = useRef(null);
    const transactionDatePickerRef = useRef(null);
    const paymentMethodButtonRefs = useRef({});
    const bankRef = useRef(null);
    const cashboxRef = useRef(null);
    const checkToggleRef = useRef(null);
    const documentToggleRef = useRef(null);
    const submitButtonRef = useRef(null);

    const userSignatureRef = useRef(null);
    const managerSignatureRef = useRef(null);
    const secondPersonSignatureRef = useRef(null);

    const userSignatureWrapRef = useRef(null);
    const managerSignatureWrapRef = useRef(null);
    const secondPersonSignatureWrapRef = useRef(null);

    // =========================================================
    // DEFAULT FORM DATA
    // =========================================================
    const defaultFormData = {
        transaction_date: toDisplayDate(new Date()),
        transaction_month: getMonthFromDisplayDate(toDisplayDate(new Date())), // ✅ NEW
        transaction_type: 'withdraw',
        subtotal: '',
        vat: '0.00',
        amount: '0.00',
        payment_method: '',
        account_from: '',
        account_to: '',
        bank: '',
        cashbox: '',
        statement: '',
        has_check: false,
        check_no: '',
        check_bank: '',
        check_date: '',
        person_receipt: '',
        person_deliver: '',
        notes: '',
        has_document: false,
        document: null,
        document_no: '-',
        currency: 'AED',
        amount_to_arabic: '',
        amount_to_english: '',
        transaction_no: '',
        user_signature: '',
        manager_signature: '',
        second_person_signature: '',
        created_at: '',
        updated_at: '',
    };

    const [formData, setFormData] = useState(defaultFormData);

    const currencyOptions = [
        { value: 'AED', label: 'درهم اماراتي' },
        { value: 'USD', label: 'دولار' },
        { value: 'EUR', label: 'يورو' },
        { value: 'SAR', label: 'ريال سعودي' },
    ];

    // =========================================================
    // FIELD FLAGS
    // =========================================================
    const isAccountToFilled   = formData.account_to && formData.account_to !== '';
    const isSubtotalFilled    = formData.subtotal && parseFloat(formData.subtotal) > 0;
    const isStatementFilled   = formData.statement && formData.statement.trim() !== '';
    const isPersonReceiptFilled = formData.person_receipt && formData.person_receipt.trim() !== '';
    const isTransactionNoFilled = formData.transaction_no && formData.transaction_no.trim() !== '';

    const getAmountInWords = () => {
        if (!formData.amount || parseFloat(formData.amount) <= 0) return '';
        return formatAmountInWords(formData.amount);
    };

    const getFieldBorderColor = (filled, error) => {
        if (error) return '#ef4444';
        if (filled) return '#a47d52';
        return '#ef4444';
    };

    const getFieldShadow = (filled, error) => {
        if (error) return '0 0 0 3px rgba(239, 68, 68, 0.15)';
        if (filled) return '0 0 0 3px rgba(164, 125, 82, 0.12)';
        return '0 0 0 3px rgba(239, 68, 68, 0.08)';
    };

    // =========================================================
    // FETCHERS
    // =========================================================
    const fetchAccounts = async () => {
        try {
            const token = localStorage.getItem('access_token');
            if (!token) return [];
            const r = await fetch(`${BASE}/api/accounts/`, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            });
            if (!r.ok) return [];
            const data = await r.json();
            const list = data.results || data || [];
            setAccounts(list);
            return list;
        } catch (e) {
            console.error('fetchAccounts:', e);
            return [];
        }
    };

    const fetchBanks = async () => {
        try {
            const token = localStorage.getItem('access_token');
            if (!token) return [];
            const r = await fetch(`${BASE}/api/banks/`, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            });
            if (!r.ok) return [];
            const data = await r.json();
            const list = data.results || data || [];
            setBanks(list);
            return list;
        } catch (e) {
            console.error('fetchBanks:', e);
            return [];
        }
    };

    const fetchCashboxes = async () => {
        try {
            const token = localStorage.getItem('access_token');
            if (!token) return [];
            const r = await fetch(`${BASE}/api/cashboxes/`, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            });
            if (!r.ok) return [];
            const data = await r.json();
            const list = data.results || data || [];
            setCashboxes(list);
            return list;
        } catch (e) {
            console.error('fetchCashboxes:', e);
            return [];
        }
    };

    const findAccountIdByName = (accountName, list) => {
        if (!accountName || !list || list.length === 0) return '';
        if (!isNaN(accountName) && accountName !== '') return accountName;
        let found = list.find(
            (a) => a.name === accountName || a.name?.trim() === accountName?.trim(),
        );
        if (!found) {
            found = list.find(
                (a) =>
                    a.name?.toLowerCase().trim() ===
                    accountName?.toLowerCase().trim(),
            );
        }
        return found ? found.id : '';
    };

    // =========================================================
    // PAYMENT METHOD HANDLER
    // =========================================================
    const handlePaymentMethodChange = (method) => {
        if (!PAYMENT_METHODS.some((m) => m.value === method)) return;
        setPaymentMethod(method);

        const meta = getPaymentMethodMeta(method);
        setFormData((prev) => ({
            ...prev,
            payment_method: method,
            ...(meta?.requires === 'bank' ? { cashbox: '' } : { bank: '' }),
            ...(method === 'cheque' ? { has_check: true } : {}),
        }));

        setErrors((prev) => ({
            ...prev,
            payment_method: '',
            ...(meta?.requires === 'bank' ? { cashbox: '' } : { bank: '' }),
        }));
    };

    // =========================================================
    // INITIAL LOAD
    // =========================================================
    const initialDataId = initialData?.id ?? null;

    const loadSignatureIntoCanvas = (canvasRef, dataUrl) => {
        if (!canvasRef?.current || !dataUrl) return;
        try {
            const canvas = canvasRef.current.getCanvas();
            const ctx = canvas.getContext('2d');
            const img = new Image();
            img.onload = () => {
                const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
                const nw = img.width * ratio;
                const nh = img.height * ratio;
                const x = (canvas.width - nw) / 2;
                const y = (canvas.height - nh) / 2;
                ctx.drawImage(img, x, y, nw, nh);
            };
            img.src = dataUrl;
        } catch (err) {
            console.warn('loadSignatureIntoCanvas:', err);
        }
    };

    useEffect(() => {
        let cancelled = false;
        const hasInitialData =
            initialData && Object.keys(initialData).length > 0;

        if (!hasInitialData) {
            setIsEditMode(false);
            setTransactionId(null);
            setFormData({ ...defaultFormData });
            setPaymentMethod(null);
            setErrors({});
            setIsDataLoaded(false);
        }

        const loadDataAndPopulate = async () => {
            const accountsData = await fetchAccounts();
            await fetchBanks();
            await fetchCashboxes();
            if (cancelled) return;

            if (hasInitialData) {
                setIsEditMode(true);
                setTransactionId(initialData.id);

                const bankId =
                    typeof initialData.bank === 'object'
                        ? initialData.bank?.id || ''
                        : initialData.bank || '';
                const cashboxId =
                    typeof initialData.cashbox === 'object'
                        ? initialData.cashbox?.id || ''
                        : initialData.cashbox || '';

                let accountFromValue = initialData.account_from || '';
                let accountToValue = initialData.account_to || '';

                if (accountsData?.length) {
                    const foundA = findAccountIdByName(accountFromValue, accountsData);
                    if (foundA) accountFromValue = foundA;
                    if (accountToValue && isNaN(accountToValue)) {
                        const foundB = findAccountIdByName(accountToValue, accountsData);
                        if (foundB) accountToValue = foundB;
                    }
                }

                const loadedSubtotal =
                    initialData.subtotal !== undefined &&
                    initialData.subtotal !== null &&
                    initialData.subtotal !== ''
                        ? parseFloat(initialData.subtotal).toFixed(2)
                        : initialData.amount
                        ? (
                              parseFloat(initialData.amount) -
                              parseFloat(initialData.vat || 0)
                          ).toFixed(2)
                        : '';

                const loadedVat =
                    initialData.vat !== undefined &&
                    initialData.vat !== null &&
                    initialData.vat !== ''
                        ? parseFloat(initialData.vat).toFixed(2)
                        : '0.00';

                const loadedAmount =
                    initialData.amount !== undefined &&
                    initialData.amount !== null &&
                    initialData.amount !== ''
                        ? parseFloat(initialData.amount).toFixed(2)
                        : (
                              (parseFloat(loadedSubtotal || 0) || 0) +
                              (parseFloat(loadedVat || 0) || 0)
                          ).toFixed(2);

                const loadedDisplayDate = initialData.transaction_date
                    ? toDisplayDate(initialData.transaction_date)
                    : toDisplayDate(new Date());

                setFormData({
                    ...defaultFormData,
                    ...initialData,
                    transaction_date: loadedDisplayDate,
                    transaction_month:                                  // ✅ NEW
                        initialData.transaction_month ||
                        getMonthFromDisplayDate(loadedDisplayDate),
                    subtotal: loadedSubtotal,
                    vat: loadedVat,
                    amount: loadedAmount,
                    account_from: accountFromValue,
                    account_to: accountToValue,
                    bank: bankId,
                    cashbox: cashboxId,
                    statement: initialData.statement || '',
                    has_check: initialData.has_check || false,
                    check_no: initialData.check_no || '',
                    check_bank: initialData.check_bank || '',
                    check_date: initialData.check_date || '',
                    person_deliver: initialData.person_deliver || '',
                    person_receipt: initialData.person_receipt || '',
                    notes: initialData.notes || '',
                    has_document: !!initialData.document,
                    document_no: initialData.document_no || '',
                    currency: initialData.currency || 'AED',
                    amount_to_arabic: initialData.amount_to_arabic || '',
                    amount_to_english: initialData.amount_to_english || '',
                    transaction_no: initialData.transaction_no || '',
                    user_signature: initialData.user_signature || '',
                    manager_signature: initialData.manager_signature || '',
                    second_person_signature:
                        initialData.second_person_signature || '',
                    created_at: initialData.created_at || '',
                    updated_at: initialData.updated_at || '',
                });

                // Resolve payment method (legacy "banks" → "bank_transfer")
                const pm = initialData.payment_method;
                if (pm === 'banks') setPaymentMethod('bank_transfer');
                else if (PAYMENT_METHODS.some((m) => m.value === pm)) setPaymentMethod(pm);
                else if (bankId) setPaymentMethod('bank_transfer');
                else if (cashboxId) setPaymentMethod('cash');
                else setPaymentMethod(null);

                setTimeout(() => {
                    if (initialData.user_signature) {
                        loadSignatureIntoCanvas(userSignatureRef, initialData.user_signature);
                    }
                    if (initialData.manager_signature) {
                        loadSignatureIntoCanvas(managerSignatureRef, initialData.manager_signature);
                    }
                    if (initialData.second_person_signature) {
                        loadSignatureIntoCanvas(secondPersonSignatureRef, initialData.second_person_signature);
                    }
                }, 200);
            }
            if (!cancelled) setIsDataLoaded(true);
        };

        loadDataAndPopulate();
        return () => {
            cancelled = true;
        };
    }, [initialDataId]);

    // =========================================================
    // HANDLE INPUT
    // =========================================================
    const handleChange = (e) => {
        const { name, value, type, checked, files } = e.target;

        if (type === 'file') {
            const file = files?.[0] || null;
            setFormData((prev) => ({ ...prev, [name]: file }));
            if (file) setErrors((prev) => ({ ...prev, [name]: '' }));
            return;
        }

        if (type === 'checkbox') {
            setFormData((prev) => ({ ...prev, [name]: checked }));
            return;
        }

        if (name === 'transaction_date') {
            const cleaned = String(value).replace(/[^\dA-Za-z\/\-\s]/g, '');
            setFormData((prev) => ({
                ...prev,
                [name]: cleaned,
                transaction_month: getMonthFromDisplayDate(cleaned), // ✅ NEW
            }));
            setErrors((prev) => ({ ...prev, [name]: '' }));
            return;
        }

        setFormData((prev) => {
            const updated = { ...prev, [name]: value };
            if (name === 'subtotal' || name === 'vat') {
                const sub = parseFloat(name === 'subtotal' ? value : updated.subtotal) || 0;
                const v = parseFloat(name === 'vat' ? value : updated.vat) || 0;
                const total = (sub + v).toFixed(2);
                updated.amount = total;
                if (parseFloat(total) > 0) {
                    updated.amount_to_arabic = formatAmountInWords(parseFloat(total));
                    updated.amount_to_english = formatAmountInWords(parseFloat(total));
                } else {
                    updated.amount_to_arabic = '';
                    updated.amount_to_english = '';
                }
            }
            return updated;
        });

        setErrors((prev) => ({ ...prev, [name]: '' }));
    };

    const handleDatePickerChange = (e) => {
        const iso = e.target.value;
        if (!iso) return;
        const [y, m, d] = iso.split('-');
        const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
        setFormData((prev) => ({
            ...prev,
            transaction_date: toDisplayDate(dateObj),
            transaction_month: iso.slice(0, 7), // ✅ NEW
        }));
        setErrors((prev) => ({ ...prev, transaction_date: '' }));
        setTimeout(() => transactionDateRef.current?.focus(), 0);
    };

    const datePickerValue = (() => toISODate(formData.transaction_date) || '')();

    // =========================================================
    // ENTER NAVIGATION
    // =========================================================
    const focusAndOpen = (target) => {
        if (!target) return false;
        const el = target.current || (target instanceof HTMLElement ? target : null);
        if (!el) return false;
        try { el.focus({ preventScroll: false }); } catch {}
        const tag = el.tagName?.toLowerCase();
        if (tag === 'select') { try { el.showPicker?.(); } catch {} }
        else if (tag === 'button') { el.click?.(); }
        else if (el.type === 'file') { try { el.click?.(); } catch {} }
        return true;
    };

    const handleKeyDown = (e, nextTarget) => {
        if (e.key !== 'Enter') return;
        if (e.target.tagName === 'TEXTAREA' && (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        if (nextTarget) focusAndOpen(nextTarget);
    };

    // =========================================================
    // SIGNATURES
    // =========================================================
    const clearSignature = (canvasRef) => {
        if (canvasRef?.current) canvasRef.current.clear();
    };

    const getSignatureData = (canvasRef) => {
        if (!canvasRef?.current) return '';
        try {
            if (canvasRef.current.isEmpty()) return '';
            return canvasRef.current.getCanvas().toDataURL('image/png');
        } catch (err) {
            console.error('getSignatureData:', err);
            return '';
        }
    };

    // =========================================================
    // SUBMIT
    // =========================================================
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;

        setLoading(true);
        setErrors({});

        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('يرجى تسجيل الدخول');
                return;
            }

            const newErrors = {};
            if (!formData.subtotal || parseFloat(formData.subtotal) <= 0) {
                newErrors.subtotal = 'يرجى إدخال المبلغ';
            }
            if (!formData.transaction_no || formData.transaction_no.trim() === '') {
                newErrors.transaction_no = 'يرجى إدخال رقم المعاملة';
            }
            if (!formData.statement || formData.statement.trim() === '') {
                newErrors.statement = 'يرجى إدخال البيان';
            }
            if (!paymentMethod) {
                newErrors.payment_method = 'يرجى اختيار طريقة الدفع';
            }

            const pmMeta = getPaymentMethodMeta(paymentMethod);
            if (pmMeta?.requires === 'bank' && !formData.bank) {
                newErrors.bank = 'يرجى اختيار البنك';
            }
            if (pmMeta?.requires === 'cashbox' && !formData.cashbox) {
                newErrors.cashbox = 'يرجى اختيار الخزينة';
            }
            if (paymentMethod === 'cheque') {
                if (!formData.check_no) newErrors.check_no = 'رقم الشيك مطلوب';
                if (!formData.check_bank) newErrors.check_bank = 'بنك الشيك مطلوب';
                if (!formData.check_date) newErrors.check_date = 'تاريخ الشيك مطلوب';
            }

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                Object.values(newErrors).forEach((m) => toast.error(`❌ ${m}`));
                return;
            }

            const userSignatureData = getSignatureData(userSignatureRef) || formData.user_signature || '';
            const managerSignatureData = getSignatureData(managerSignatureRef) || formData.manager_signature || '';
            const secondPersonSignatureData = getSignatureData(secondPersonSignatureRef) || formData.second_person_signature || '';

            const computedSubtotal = parseFloat(formData.subtotal) || 0;
            const rawVat = parseFloat(formData.vat);
            const hasVat = !isNaN(rawVat) && rawVat > 0;
            const computedVat = hasVat ? parseFloat(rawVat.toFixed(2)) : 0;

            const isoDate =
                toISODate(formData.transaction_date) ||
                formData.transaction_date ||
                toISODate(toDisplayDate(new Date()));

            // ✅ Send only writable fields
            const submitData = {
                transaction_type: 'withdraw',
                transaction_date: isoDate,
                transaction_month:                                             // ✅ NEW
                    formData.transaction_month ||
                    getMonthFromDisplayDate(formData.transaction_date),
                subtotal: computedSubtotal,
                vat: computedVat,
                payment_method: paymentMethod,
                account_from: '',
                account_to: formData.account_to,
                statement: formData.statement,
                has_check: paymentMethod === 'cheque' ? true : formData.has_check,
                currency: formData.currency || 'AED',
                person_receipt: formData.person_receipt || '',
                notes: formData.notes || '',
                user_signature: userSignatureData,
                manager_signature: managerSignatureData,
                second_person_signature: secondPersonSignatureData,
                transaction_no: formData.transaction_no || '',
            };

            if (pmMeta?.requires === 'bank' && formData.bank) {
                submitData.bank = parseInt(formData.bank, 10);
            }
            if (pmMeta?.requires === 'cashbox' && formData.cashbox) {
                submitData.cashbox = parseInt(formData.cashbox, 10);
            }

            if (submitData.has_check) {
                submitData.check_no = formData.check_no || '';
                submitData.check_bank = formData.check_bank || '';
                submitData.check_date = formData.check_date || '';
            }

            let hasFileUpload = false;
            let actualFile = null;
            if (formData.has_document) {
                submitData.has_document = true;
                submitData.document_no = formData.document_no || '';
                if (formData.document instanceof File || formData.document instanceof Blob) {
                    hasFileUpload = true;
                    actualFile = formData.document;
                }
            } else {
                submitData.has_document = false;
            }

            const url = isEditMode
                ? `${BASE}/api/transactions/${transactionId}/update/`
                : `${BASE}/api/transactions/create/`;
            const method = isEditMode ? 'PUT' : 'POST';

            let response;
            if (hasFileUpload && actualFile) {
                const fd = new FormData();
                Object.keys(submitData).forEach((k) => {
                    const v = submitData[k];
                    if (v !== undefined && v !== null) fd.append(k, v);
                });
                fd.append('document', actualFile);
                response = await fetch(url, {
                    method,
                    headers: { Authorization: `Bearer ${token}` },
                    body: fd,
                });
            } else {
                response = await fetch(url, {
                    method,
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(submitData),
                });
            }

            if (!response.ok) {
                let errorData = null;
                try { errorData = await response.json(); } catch {}
                console.error('Error response:', errorData);

                if (isDuplicateTransactionNoError(errorData)) {
                    toast.error('❌ رقم المعاملة مستخدم بالفعل، يرجى إدخال رقم آخر');
                    setErrors((p) => ({
                        ...p,
                        transaction_no: 'رقم المعاملة مستخدم بالفعل، يرجى إدخال رقم آخر',
                    }));
                    return;
                }

                if (errorData) {
                    const msgs = [];
                    Object.keys(errorData).forEach((k) => {
                        const v = errorData[k];
                        if (Array.isArray(v)) v.forEach((x) => msgs.push(translateBackendError(k, x)));
                        else if (typeof v === 'string') msgs.push(translateBackendError(k, v));
                    });
                    throw new Error(msgs.join('\n') || 'فشل حفظ المعاملة، يرجى المحاولة مرة أخرى');
                }
                throw new Error('فشل حفظ المعاملة، يرجى المحاولة مرة أخرى');
            }

            toast.success(
                isEditMode
                    ? '✅ تم تحديث السحب بنجاح'
                    : '✅ تم إضافة السحب بنجاح'
            );

            onSuccess?.();
            handleClose();
        } catch (error) {
            console.error('Error saving transaction:', error);
            toast.error('❌ ' + (error?.message || 'حدث خطأ أثناء حفظ المعاملة، يرجى المحاولة مرة أخرى'));
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (loading) return;
        setIsEditMode(false);
        setTransactionId(null);
        setFormData({ ...defaultFormData });
        setPaymentMethod(null);
        setErrors({});
        setLoading(false);
        onClose();
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        return d.toLocaleDateString('ar-EG', {
            year: 'numeric', month: 'long', day: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    };

    const getAccountName = (accountId) => {
        if (!accountId) return '';
        const a = accounts.find((x) => x.id === parseInt(accountId));
        return a ? a.name : accountId;
    };

    // =========================================================
    // SIGNATURE FIELD
    // =========================================================
    const SignatureField = ({
        label,
        canvasRef,
        existingData,
        placeholder,
        wrapRef,
        nextTarget,
        height = 350,
    }) => (
        <div className="space-y-1">
            <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-gray-600">{label}</label>
                <button
                    type="button"
                    onClick={() => clearSignature(canvasRef)}
                    disabled={loading}
                    className="cursor-pointer flex items-center gap-1 text-[11px] text-red-500 hover:text-red-500 transition-colors disabled:opacity-50"
                >
                    <FaEraser className="text-[10px]" />
                    مسح
                </button>
            </div>
            <div
                ref={wrapRef}
                tabIndex={0}
                onKeyDown={(e) => handleKeyDown(e, nextTarget)}
                className="relative bg-white rounded-xs border-2 border-dashed overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#a47d52]/30"
                style={{
                    borderColor: '#a47d52',
                    boxShadow: '0 0 0 3px rgba(164, 125, 82, 0.08)',
                    height: `${height}px`,
                }}
            >
                <SignatureCanvas
                    ref={canvasRef}
                    penColor="#1e293b"
                    backgroundColor="rgba(255,255,255,0)"
                    canvasProps={{
                        className: 'w-full h-full touch-none cursor-crosshair',
                        style: { touchAction: 'none' },
                    }}
                />
                {!existingData && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-300">
                        {placeholder}
                    </span>
                )}
            </div>
        </div>
    );

    // =========================================================
    // RENDER
    // =========================================================
    const paymentMeta = getPaymentMethodMeta(paymentMethod);
    const isCheque = paymentMethod === 'cheque';
    const showBank = paymentMeta?.requires === 'bank';
    const showCashbox = paymentMeta?.requires === 'cashbox';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="bg-white rounded-xs shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                {/* HEADER */}
                <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 z-10 bg-red-50 shadow-sm">
                    <div>
                        <h3 className="text-xl md:text-2xl font-extrabold text-gray-800">
                            {isEditMode ? 'تحديث التوقيعات' : 'سحب جديد'}
                        </h3>
                        {isEditMode && formData.transaction_no && (
                            <p className="text-sm text-gray-500 mt-1">
                                رقم المعاملة:{' '}
                                <span className="font-bold text-[#a47d52]">
                                    {formData.transaction_no}
                                </span>
                            </p>
                        )}
                    </div>
                    <button
                        className="cursor-pointer text-gray-400 hover:text-gray-600 text-2xl font-light hover:rotate-90 transition-transform rounded-xs"
                        onClick={handleClose}
                        disabled={loading}
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white">
                    {isEditMode && (
                        <div className="bg-[#a47d52]/5 border border-[#a47d52]/20 rounded-xs p-4 space-y-3">
                            {formData.created_at && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-600">تاريخ الإنشاء:</span>
                                    <span className="font-medium text-gray-700">{formatDate(formData.created_at)}</span>
                                </div>
                            )}
                            {formData.updated_at && formData.updated_at !== formData.created_at && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-600">آخر تحديث:</span>
                                    <span className="font-medium text-gray-700">{formatDate(formData.updated_at)}</span>
                                </div>
                            )}

                            <div className="pt-3 border-t border-[#a47d52]/20">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">الى حساب:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {getAccountName(formData.account_to) || formData.account_to || '-'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">طريقة الدفع:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {paymentMeta?.label || formData.payment_method || '-'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">تاريخ المعاملة:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {formData.transaction_date || '-'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">الشهر:</span>
                                        <span className="font-medium text-[#a47d52]" dir="ltr">
                                            {formData.transaction_month || '-'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-[#a47d52]/20">
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">المبلغ قبل الضريبة:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {formData.subtotal ? parseFloat(formData.subtotal).toFixed(2) : '-'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">الضريبة:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {formData.vat ? parseFloat(formData.vat).toFixed(2) : '0.00'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">الإجمالي:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {formData.amount ? parseFloat(formData.amount).toFixed(2) : '-'}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">العملة:</span>
                                        <span className="font-medium text-[#a47d52]">
                                            {formData.currency || '-'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {getAmountInWords() && (
                                <div className="pt-3 border-t border-[#a47d52]/20">
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">المبلغ كتابةً:</span>
                                        <span className="font-medium text-[#a47d52]">{getAmountInWords()}</span>
                                        <span className="text-sm text-gray-500">فقط لا غير</span>
                                    </div>
                                </div>
                            )}

                            {formData.statement && (
                                <div className="pt-3 border-t border-[#a47d52]/20">
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">البيان:</span>
                                        <span className="font-medium text-[#a47d52]">{formData.statement}</span>
                                    </div>
                                </div>
                            )}

                            {formData.person_receipt && (
                                <div className="pt-3 border-t border-[#a47d52]/20">
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">الشخص المستلم:</span>
                                        <span className="font-medium text-[#a47d52]">{formData.person_receipt}</span>
                                    </div>
                                </div>
                            )}

                            {formData.has_check && (
                                <div className="pt-3 border-t border-[#a47d52]/20">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div className="flex gap-2 items-center text-sm">
                                            <span className="text-gray-600">رقم الشيك:</span>
                                            <span className="font-medium text-[#a47d52]">{formData.check_no || '-'}</span>
                                        </div>
                                        <div className="flex gap-2 items-center text-sm">
                                            <span className="text-gray-600">بنك الشيك:</span>
                                            <span className="font-medium text-[#a47d52]">{formData.check_bank || '-'}</span>
                                        </div>
                                        <div className="flex gap-2 items-center text-sm">
                                            <span className="text-gray-600">تاريخ الشيك:</span>
                                            <span className="font-medium text-[#a47d52]">{formData.check_date || '-'}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {formData.has_document && (
                                <div className="pt-3 border-t border-[#a47d52]/20">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="flex gap-2 items-center text-sm">
                                            <span className="text-gray-600">رقم المستند:</span>
                                            <span className="font-medium text-[#a47d52]">{formData.document_no || '-'}</span>
                                        </div>
                                        {formData.document && (
                                            <div className="flex gap-2 items-center text-sm">
                                                <span className="text-gray-600">المستند:</span>
                                                <span className="font-medium text-[#a47d52]">
                                                    {typeof formData.document === 'string'
                                                        ? formData.document
                                                        : formData.document?.name || 'مرفق'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {formData.notes && (
                                <div className="pt-3 border-t border-[#a47d52]/20">
                                    <div className="flex gap-2 items-center text-sm">
                                        <span className="text-gray-600">ملاحظات:</span>
                                        <span className="font-medium text-[#a47d52]">{formData.notes}</span>
                                    </div>
                                </div>
                            )}

                            <div className="pt-3 border-t-2 border-[#a47d52]/30">
                                <div className="flex items-center gap-2 mb-3">
                                    <FaSignature className="text-[#a47d52] text-sm" />
                                    <h4 className="text-sm font-bold text-gray-700">التوقيعات</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <SignatureField
                                        label="توقيع المحاسب"
                                        canvasRef={userSignatureRef}
                                        existingData={formData.user_signature}
                                        placeholder="وقّع هنا بالإصبع أو القلم ..."
                                        wrapRef={userSignatureWrapRef}
                                        nextTarget={managerSignatureWrapRef}
                                    />
                                    <SignatureField
                                        label="توقيع المدير"
                                        canvasRef={managerSignatureRef}
                                        existingData={formData.manager_signature}
                                        placeholder="وقّع هنا بالإصبع أو القلم ..."
                                        wrapRef={managerSignatureWrapRef}
                                        nextTarget={secondPersonSignatureWrapRef}
                                    />
                                    <SignatureField
                                        label="توقيع الشخص المستلم"
                                        canvasRef={secondPersonSignatureRef}
                                        existingData={formData.second_person_signature}
                                        placeholder="وقّع هنا بالإصبع أو القلم ..."
                                        wrapRef={secondPersonSignatureWrapRef}
                                        nextTarget={submitButtonRef}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {!isEditMode && (
                        <>
                            {/* ROW 1: DATE + MONTH + TRANSACTION NO + CURRENCY */}
                            <div className="flex flex-col md:flex-row md:flex-wrap md:items-end gap-4">
                                <div className="flex-1 min-w-[140px] space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        تاريخ المعاملة
                                    </label>
                                    <div className="relative">
                                        <input
                                            ref={transactionDateRef}
                                            type="text"
                                            name="transaction_date"
                                            value={formData.transaction_date}
                                            onChange={handleChange}
                                            onKeyDown={(e) => handleKeyDown(e, transactionNoRef)}
                                            placeholder="DD/Mon/YYYY"
                                            dir="ltr"
                                            className="w-full px-4 py-3 pl-11 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-left"
                                            style={{
                                                direction: 'ltr',
                                                borderTopColor: 'transparent',
                                                borderBottomColor: 'white',
                                                borderLeftColor: 'transparent',
                                                borderRightColor: formData.transaction_date ? '#a47d52' : '#ef4444',
                                                borderWidth: '2px',
                                                borderStyle: 'solid',
                                                boxShadow: formData.transaction_date
                                                    ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                    : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                            }}
                                            disabled={loading}
                                            autoFocus
                                        />
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            onClick={() => {
                                                const el = transactionDatePickerRef.current;
                                                if (!el) return;
                                                try { el.showPicker?.(); } catch { el.click(); }
                                            }}
                                            disabled={loading}
                                            className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded-xs text-[#a47d52] hover:bg-[#a47d52]/10 transition-colors cursor-pointer"
                                            aria-label="فتح التقويم"
                                        >
                                            <FaCalendarAlt className="text-base" />
                                        </button>
                                        <input
                                            ref={transactionDatePickerRef}
                                            type="date"
                                            value={datePickerValue}
                                            onChange={handleDatePickerChange}
                                            disabled={loading}
                                            tabIndex={-1}
                                            aria-hidden="true"
                                            className="absolute left-0 top-0 w-0 h-0 opacity-0 pointer-events-none"
                                        />
                                    </div>
                                    {errors.transaction_date && (
                                        <p className="text-red-500 text-sm mt-1">{errors.transaction_date}</p>
                                    )}
                                </div>

                                {/* ✅ NEW: auto-derived month field */}
                                <div className="flex-1 min-w-[120px] space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">الشهر</label>
                                    <input
                                        type="text"
                                        value={formData.transaction_month || ''}
                                        readOnly
                                        disabled
                                        dir="ltr"
                                        className="w-full px-4 py-3 bg-slate-100 rounded-xs text-left cursor-not-allowed text-[#a47d52] font-bold"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: '#a47d52',
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: '0 0 0 3px rgba(164, 125, 82, 0.12)',
                                        }}
                                        placeholder="YYYY-MM"
                                    />
                                </div>

                                <div className="flex-1 min-w-[140px] space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        رقم المعاملة <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        ref={transactionNoRef}
                                        type="text"
                                        name="transaction_no"
                                        value={formData.transaction_no}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, currencyRef)}
                                        className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: getFieldBorderColor(isTransactionNoFilled, errors.transaction_no),
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: getFieldShadow(isTransactionNoFilled, errors.transaction_no),
                                        }}
                                        placeholder="أدخل رقم المعاملة..."
                                        disabled={loading}
                                    />
                                    {errors.transaction_no && (
                                        <p className="text-red-500 text-sm mt-1">{errors.transaction_no}</p>
                                    )}
                                </div>

                                <div className="flex-1 min-w-[140px] space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">العملة</label>
                                    <select
                                        ref={currencyRef}
                                        name="currency"
                                        value={formData.currency}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, paymentMethodButtonRefs.current?.[PAYMENT_METHODS[0].value])}
                                        className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: formData.currency ? '#a47d52' : '#ef4444',
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: formData.currency
                                                ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                        }}
                                        disabled={loading}
                                    >
                                        {currencyOptions.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label} ({o.value})
                                            </option>
                                        ))}
                                    </select>
                                    {errors.currency && (
                                        <p className="text-red-500 text-sm mt-1">{errors.currency}</p>
                                    )}
                                </div>
                            </div>

                            {/* PAYMENT METHOD — 5 options */}
                            <div className="space-y-2">
                                <label className="block text-sm font-semibold text-slate-700">طريقة الدفع</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                                    {PAYMENT_METHODS.map((method, idx) => {
                                        const Icon = method.icon;
                                        const active = paymentMethod === method.value;
                                        const isLast = idx === PAYMENT_METHODS.length - 1;
                                        const nextRef = isLast
                                            ? accountToRef
                                            : paymentMethodButtonRefs.current?.[PAYMENT_METHODS[idx + 1].value];
                                        return (
                                            <button
                                                key={method.value}
                                                ref={(el) => { paymentMethodButtonRefs.current[method.value] = el; }}
                                                type="button"
                                                aria-pressed={active}
                                                onClick={() => handlePaymentMethodChange(method.value)}
                                                onKeyDown={(e) => handleKeyDown(e, nextRef)}
                                                disabled={loading}
                                                className={`group relative w-full min-h-[86px] px-3 py-3 rounded-xs cursor-pointer border-2 transition-all duration-200 flex flex-col items-center justify-center gap-2 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a47d52]/40 ${
                                                    active
                                                        ? 'border-[#a47d52] bg-[#a47d52]/5 shadow-md ring-1 ring-[#a47d52]/10'
                                                        : 'border-gray-200 bg-[#f8f7f5] hover:border-[#a47d52]/60 hover:bg-white hover:shadow-md active:scale-[0.99]'
                                                } ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
                                            >
                                                <span
                                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xs transition-all duration-200 ${
                                                        active ? 'bg-[#a47d52]/10' : 'bg-gray-100 group-hover:bg-[#a47d52]/10'
                                                    }`}
                                                >
                                                    <Icon
                                                        className={`text-lg sm:text-xl transition-colors ${
                                                            active
                                                                ? 'text-[#a47d52]'
                                                                : 'text-gray-400 group-hover:text-[#a47d52]'
                                                        }`}
                                                    />
                                                </span>
                                                <span
                                                    className={`font-semibold text-xs sm:text-sm text-center leading-tight ${
                                                        active ? 'text-[#a47d52]' : 'text-gray-700'
                                                    }`}
                                                >
                                                    {method.label}
                                                </span>
                                                {active && (
                                                    <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-xs bg-[#a47d52] text-white shadow-sm">
                                                        <FaCheck className="text-[10px]" />
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                                {errors.payment_method && (
                                    <p className="text-red-500 text-sm mt-1">{errors.payment_method}</p>
                                )}
                            </div>

                            {/* SOURCE / DESTINATION */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {showBank ? (
                                    <div className="space-y-1.5">
                                        <label className="block text-sm font-semibold text-slate-700">البنك</label>
                                        <select
                                            ref={bankRef}
                                            name="bank"
                                            value={formData.bank || ''}
                                            onChange={handleChange}
                                            onKeyDown={(e) => handleKeyDown(e, subtotalRef)}
                                            className="w-full cursor-pointer px-4 py-2.5 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right hover:border-[#a47d52]/60"
                                            style={{
                                                borderTopColor: 'transparent',
                                                borderBottomColor: 'white',
                                                borderLeftColor: 'transparent',
                                                borderRightColor: getFieldBorderColor(!!formData.bank, errors.bank),
                                                borderWidth: '2px',
                                                borderStyle: 'solid',
                                                boxShadow: getFieldShadow(!!formData.bank, errors.bank),
                                            }}
                                            disabled={loading}
                                        >
                                            <option value="">اختر البنك...</option>
                                            {banks.map((b) => (
                                                <option key={b.id} value={b.id}>{b.name}</option>
                                            ))}
                                        </select>
                                        {errors.bank && <p className="text-red-500 text-sm mt-1">{errors.bank}</p>}
                                    </div>
                                ) : showCashbox ? (
                                    <div className="space-y-1.5">
                                        <label className="block text-sm font-semibold text-slate-700">الخزينة النقدية</label>
                                        <select
                                            ref={cashboxRef}
                                            name="cashbox"
                                            value={formData.cashbox || ''}
                                            onChange={handleChange}
                                            onKeyDown={(e) => handleKeyDown(e, subtotalRef)}
                                            className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right hover:border-[#a47d52]/60"
                                            style={{
                                                borderTopColor: 'transparent',
                                                borderBottomColor: 'white',
                                                borderLeftColor: 'transparent',
                                                borderRightColor: getFieldBorderColor(!!formData.cashbox, errors.cashbox),
                                                borderWidth: '2px',
                                                borderStyle: 'solid',
                                                boxShadow: getFieldShadow(!!formData.cashbox, errors.cashbox),
                                            }}
                                            disabled={loading}
                                        >
                                            <option value="">اختر الخزينة...</option>
                                            {cashboxes.map((c) => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                        {errors.cashbox && <p className="text-red-500 text-sm mt-1">{errors.cashbox}</p>}
                                    </div>
                                ) : (
                                    <div className="space-y-1.5">
                                        <label className="block text-sm font-semibold text-slate-700">المصدر - البنك / الخزينة</label>
                                        <div className="w-full px-4 py-3 bg-slate-100 rounded-xs border border-dashed border-slate-300 text-slate-500 text-right">
                                            اختر طريقة الدفع أولاً
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <label className="block text-sm font-semibold text-slate-700">الى حساب</label>
                                    <select
                                        ref={accountToRef}
                                        name="account_to"
                                        value={formData.account_to}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, subtotalRef)}
                                        className="w-full cursor-pointer px-4 py-2.5 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right hover:border-[#a47d52]/60"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: getFieldBorderColor(isAccountToFilled, errors.account_to),
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: getFieldShadow(isAccountToFilled, errors.account_to),
                                        }}
                                        disabled={loading}
                                    >
                                        <option value="">اختر الحساب...</option>
                                        {accounts.map((a) => (
                                            <option key={a.id} value={a.id}>
                                                {a.name} {a.category_name ? `- ${a.category_name}` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.account_to && <p className="text-red-500 text-sm mt-1">{errors.account_to}</p>}
                                </div>
                            </div>

                            {/* AMOUNTS */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        المبلغ قبل الضريبة <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        ref={subtotalRef}
                                        type="text"
                                        name="subtotal"
                                        value={formData.subtotal}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, vatRef)}
                                        className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: getFieldBorderColor(isSubtotalFilled, errors.subtotal),
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: getFieldShadow(isSubtotalFilled, errors.subtotal),
                                        }}
                                        placeholder="أدخل المبلغ..."
                                        step="0.01"
                                        min="0.01"
                                        disabled={loading}
                                    />
                                    {errors.subtotal && <p className="text-red-500 text-sm mt-1">{errors.subtotal}</p>}
                                </div>

                                <div className="space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">الضريبة (VAT)</label>
                                    <input
                                        ref={vatRef}
                                        type="text"
                                        name="vat"
                                        value={formData.vat}
                                        onChange={handleChange}
                                        onKeyDown={(e) => handleKeyDown(e, statementRef)}
                                        className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: formData.vat !== '' ? '#a47d52' : '#ef4444',
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: formData.vat !== ''
                                                ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                        }}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        disabled={loading}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        الإجمالي (محسوب تلقائياً)
                                    </label>
                                    <input
                                        ref={amountRef}
                                        type="text"
                                        name="amount"
                                        value={formData.amount}
                                        readOnly
                                        disabled
                                        className="w-full px-4 py-3 bg-slate-100 rounded-xs text-right cursor-not-allowed text-[#a47d52] font-bold"
                                        style={{
                                            borderTopColor: 'transparent',
                                            borderBottomColor: 'white',
                                            borderLeftColor: 'transparent',
                                            borderRightColor: '#a47d52',
                                            borderWidth: '2px',
                                            borderStyle: 'solid',
                                            boxShadow: '0 0 0 3px rgba(164, 125, 82, 0.12)',
                                        }}
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>

                            {getAmountInWords() && (
                                <div className="p-3 bg-[#a47d52]/5 border border-[#a47d52]/20 rounded-xs text-right">
                                    <span className="text-sm font-medium text-gray-700">المبلغ كتابةً: </span>
                                    <span className="text-sm font-bold text-[#a47d52]">{getAmountInWords()}</span>{' '}
                                    <span>فقط لا غير</span>
                                </div>
                            )}

                            {/* STATEMENT */}
                            <div className="w-full space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">
                                    البيان <span className="text-red-500">*</span>
                                </label>
                                <input
                                    ref={statementRef}
                                    type="text"
                                    name="statement"
                                    value={formData.statement}
                                    onChange={handleChange}
                                    onKeyDown={(e) => handleKeyDown(e, personReceiptRef)}
                                    className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                    style={{
                                        borderTopColor: 'transparent',
                                        borderBottomColor: 'white',
                                        borderLeftColor: 'transparent',
                                        borderRightColor: getFieldBorderColor(isStatementFilled, errors.statement),
                                        borderWidth: '2px',
                                        borderStyle: 'solid',
                                        boxShadow: getFieldShadow(isStatementFilled, errors.statement),
                                    }}
                                    placeholder="وصف المعاملة..."
                                    disabled={loading}
                                />
                                {errors.statement && <p className="text-red-500 text-sm mt-1">{errors.statement}</p>}
                            </div>

                            {/* PERSON RECEIPT */}
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">الشخص المستلم</label>
                                <input
                                    ref={personReceiptRef}
                                    type="text"
                                    name="person_receipt"
                                    value={formData.person_receipt}
                                    onChange={handleChange}
                                    onKeyDown={(e) => handleKeyDown(e, notesRef)}
                                    className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                    style={{
                                        borderTopColor: 'transparent',
                                        borderBottomColor: 'white',
                                        borderLeftColor: 'transparent',
                                        borderRightColor: getFieldBorderColor(isPersonReceiptFilled, errors.person_receipt),
                                        borderWidth: '2px',
                                        borderStyle: 'solid',
                                        boxShadow: getFieldShadow(isPersonReceiptFilled, errors.person_receipt),
                                    }}
                                    placeholder="اسم الشخص المستلم..."
                                    disabled={loading}
                                />
                            </div>

                            {/* CHECK */}
                            <div className="space-y-3 pt-2 border-t border-gray-200">
                                <div className="flex items-center gap-3">
                                    <input
                                        ref={checkToggleRef}
                                        type="checkbox"
                                        name="has_check"
                                        checked={formData.has_check || isCheque}
                                        onChange={handleChange}
                                        disabled={loading || isCheque}
                                        className="w-5 h-5 rounded-xs border-gray-300 text-[#a47d52] focus:ring-[#a47d52] disabled:cursor-not-allowed"
                                    />
                                    <label className="text-sm font-semibold text-gray-700">
                                        يوجد شيك ؟
                                        {isCheque && (
                                            <span className="ml-2 text-xs text-[#a47d52] font-normal">
                                                (مطلوب لطريقة الدفع بالشيك)
                                            </span>
                                        )}
                                    </label>
                                </div>

                                {(formData.has_check || isCheque) && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pr-6 border-r-2 border-[#a47d52]/30 pl-2">
                                        <div className="space-y-1">
                                            <label className="block text-sm font-medium text-gray-600">رقم الشيك</label>
                                            <input
                                                ref={checkNoRef}
                                                type="text"
                                                name="check_no"
                                                value={formData.check_no}
                                                onChange={handleChange}
                                                onKeyDown={(e) => handleKeyDown(e, checkBankRef)}
                                                className="w-full px-4 py-2 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                                style={{
                                                    borderTopColor: 'transparent',
                                                    borderBottomColor: 'white',
                                                    borderLeftColor: 'transparent',
                                                    borderRightColor: formData.check_no ? '#a47d52' : '#ef4444',
                                                    borderWidth: '2px',
                                                    borderStyle: 'solid',
                                                    boxShadow: formData.check_no
                                                        ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                        : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                                }}
                                                placeholder="رقم الشيك..."
                                                disabled={loading}
                                            />
                                            {errors.check_no && <p className="text-red-500 text-xs">{errors.check_no}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <label className="block text-sm font-medium text-gray-600">بنك الشيك</label>
                                            <select
                                                ref={checkBankRef}
                                                name="check_bank"
                                                value={formData.check_bank}
                                                onChange={handleChange}
                                                onKeyDown={(e) => handleKeyDown(e, checkDateRef)}
                                                className="w-full cursor-pointer px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                                style={{
                                                    borderTopColor: 'transparent',
                                                    borderBottomColor: 'white',
                                                    borderLeftColor: 'transparent',
                                                    borderRightColor: getFieldBorderColor(!!formData.check_bank, errors.check_bank),
                                                    borderWidth: '2px',
                                                    borderStyle: 'solid',
                                                    boxShadow: getFieldShadow(!!formData.check_bank, errors.check_bank),
                                                }}
                                                disabled={loading}
                                            >
                                                <option value="">اختر البنك...</option>
                                                {banks.map((b) => (
                                                    <option key={b.id} value={b.id}>{b.name}</option>
                                                ))}
                                            </select>
                                            {errors.check_bank && <p className="text-red-500 text-xs">{errors.check_bank}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <label className="block text-sm font-medium text-gray-600">تاريخ الشيك</label>
                                            <input
                                                ref={checkDateRef}
                                                type="date"
                                                name="check_date"
                                                value={formData.check_date}
                                                onChange={handleChange}
                                                onKeyDown={(e) => handleKeyDown(e, documentToggleRef)}
                                                className="w-full px-4 py-2 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                                style={{
                                                    borderTopColor: 'transparent',
                                                    borderBottomColor: 'white',
                                                    borderLeftColor: 'transparent',
                                                    borderRightColor: formData.check_date ? '#a47d52' : '#ef4444',
                                                    borderWidth: '2px',
                                                    borderStyle: 'solid',
                                                    boxShadow: formData.check_date
                                                        ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                        : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                                }}
                                                disabled={loading}
                                            />
                                            {errors.check_date && <p className="text-red-500 text-xs">{errors.check_date}</p>}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* DOCUMENT */}
                            <div className="space-y-3 pt-2 border-t border-gray-200">
                                <div className="flex items-center gap-3">
                                    <input
                                        ref={documentToggleRef}
                                        type="checkbox"
                                        name="has_document"
                                        checked={formData.has_document}
                                        onChange={handleChange}
                                        disabled={loading}
                                        className="w-5 h-5 rounded-xs border-gray-300 text-[#a47d52] focus:ring-[#a47d52]"
                                    />
                                    <label className="text-sm font-semibold text-gray-700">يوجد مستند ؟</label>
                                </div>

                                {formData.has_document && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-6 border-r-2 border-[#a47d52]/30 pl-2">
                                        <div className="space-y-1">
                                            <label className="block text-sm font-medium text-gray-600">رقم المستند</label>
                                            <input
                                                ref={documentNoRef}
                                                type="text"
                                                name="document_no"
                                                value={formData.document_no}
                                                onChange={handleChange}
                                                onKeyDown={(e) => handleKeyDown(e, documentFileRef)}
                                                className="w-full px-4 py-2 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
                                                style={{
                                                    borderTopColor: 'transparent',
                                                    borderBottomColor: 'white',
                                                    borderLeftColor: 'transparent',
                                                    borderRightColor: formData.document_no ? '#a47d52' : '#ef4444',
                                                    borderWidth: '2px',
                                                    borderStyle: 'solid',
                                                    boxShadow: formData.document_no
                                                        ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                        : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                                }}
                                                placeholder="رقم المستند..."
                                                disabled={loading}
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="block text-sm font-medium text-gray-600">تحميل المستند</label>
                                            <div className="relative">
                                                <input
                                                    ref={documentFileRef}
                                                    type="file"
                                                    name="document"
                                                    onChange={handleChange}
                                                    onKeyDown={(e) => handleKeyDown(e, notesRef)}
                                                    accept=".pdf,.jpg,.jpeg,.png"
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                    disabled={loading}
                                                />
                                                <div
                                                    className="w-full px-4 py-2 bg-white rounded-xs shadow-sm flex items-center justify-between text-right"
                                                    style={{
                                                        borderTopColor: 'transparent',
                                                        borderBottomColor: 'white',
                                                        borderLeftColor: 'transparent',
                                                        borderRightColor: formData.document ? '#a47d52' : '#ef4444',
                                                        borderWidth: '2px',
                                                        borderStyle: 'solid',
                                                        boxShadow: formData.document
                                                            ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                                            : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                                    }}
                                                >
                                                    <span className={`text-sm ${formData.document ? 'text-[#a47d52]' : 'text-red-400'}`}>
                                                        {formData.document
                                                            ? formData.document.name
                                                            : 'اختر ملف...'}
                                                    </span>
                                                    <FaUpload className={formData.document ? 'text-[#a47d52]' : 'text-red-400'} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* NOTES */}
                            <div className="space-y-1">
                                <label className="block text-sm font-semibold text-gray-700">ملاحظات</label>
                                <textarea
                                    ref={notesRef}
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    onKeyDown={(e) => handleKeyDown(e, submitButtonRef)}
                                    rows="2"
                                    className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right resize-none"
                                    style={{
                                        borderTopColor: 'transparent',
                                        borderBottomColor: 'white',
                                        borderLeftColor: 'transparent',
                                        borderRightColor: formData.notes ? '#a47d52' : '#ef4444',
                                        borderWidth: '2px',
                                        borderStyle: 'solid',
                                        boxShadow: formData.notes
                                            ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
                                            : '0 0 0 3px rgba(239, 68, 68, 0.08)',
                                    }}
                                    placeholder="ملاحظات إضافية..."
                                    disabled={loading}
                                />
                            </div>
                        </>
                    )}

                    {/* BUTTONS */}
                    <div className="flex flex-col-reverse sm:flex-row gap-3 pt-5 border-t border-slate-200 sticky bottom-0 bg-white/95 backdrop-blur-sm">
                        {isEditMode ? (
                            <button
                                type="submit"
                                disabled={loading}
                                className={`cursor-pointer flex-1 min-h-12 bg-[#1e3a8a] text-white px-6 py-3 rounded-xs font-bold shadow-md shadow-[#1e3a8a]/20 transition-all duration-200 hover:bg-[#172554] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 ${
                                    loading ? 'opacity-70 cursor-not-allowed' : ''
                                }`}
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                                        جاري الحفظ...
                                    </span>
                                ) : (
                                    <span className="flex items-center justify-center gap-2">
                                        <FaSave />
                                        التالي
                                    </span>
                                )}
                            </button>
                        ) : (
                            <>
                                <button
                                    ref={submitButtonRef}
                                    type="submit"
                                    disabled={loading}
                                    className={`cursor-pointer flex-1 min-h-12 bg-[#1e3a8a] text-white px-6 py-3 rounded-xs font-bold shadow-md shadow-[#1e3a8a]/20 transition-all duration-200 hover:bg-[#172554] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 ${
                                        loading ? 'opacity-70 cursor-not-allowed' : ''
                                    }`}
                                >
                                    {loading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                                            جاري الحفظ...
                                        </span>
                                    ) : (
                                        <span className="flex items-center justify-center gap-2">
                                            <FaSave />
                                            حفظ
                                        </span>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="cursor-pointer w-full sm:w-auto min-h-12 px-6 py-3 rounded-xs bg-white text-red-700 font-bold shadow-md shadow-[#1e3a8a]/20 transition-all duration-200 hover:bg-[#172554] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                                    disabled={loading}
                                >
                                    إلغاء
                                </button>
                            </>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddWithdraw;

// import React, { useState, useEffect, useRef } from 'react';
// import { toast } from 'react-toastify';
// import {
//     FaSave,
//     FaUniversity,
//     FaMoneyBillWave,
//     FaCheck,
//     FaUpload,
//     FaSignature,
//     FaEraser,
//     FaCalendarAlt,
//     FaCreditCard,
//     FaWallet,
//     FaMoneyCheckAlt,
// } from 'react-icons/fa';
// import SignatureCanvas from 'react-signature-canvas';
// import { formatAmountInWords } from '../../../utils/numberToArabic';

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// // =============================================================
// // PAYMENT METHODS — mirrors backend PAYMENT_METHOD_CHOICES
// // =============================================================
// const PAYMENT_METHODS = [
//     { value: 'bank_transfer', label: 'تحويل بنكي', icon: FaUniversity,     requires: 'bank' },
//     { value: 'cash',          label: 'نقدي',       icon: FaMoneyBillWave,  requires: 'cashbox' },
//     { value: 'card',          label: 'بطاقة',      icon: FaCreditCard,     requires: 'bank' },
//     { value: 'wallet',        label: 'محفظة',      icon: FaWallet,         requires: 'bank' },
//     { value: 'cheque',        label: 'شيك',        icon: FaMoneyCheckAlt,  requires: 'bank' },
// ];

// const getPaymentMethodMeta = (v) =>
//     PAYMENT_METHODS.find((m) => m.value === v) || null;

// // =============================================================
// // DATE HELPERS
// // =============================================================
// const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// const toDisplayDate = (value) => {
//     if (!value) return '';
//     try {
//         const d = value instanceof Date ? value : new Date(value);
//         if (isNaN(d.getTime())) return '';
//         const day = String(d.getDate()).padStart(2, '0');
//         const mon = MONTH_ABBR[d.getMonth()];
//         const year = d.getFullYear();
//         return `${day}/${mon}/${year}`;
//     } catch {
//         return '';
//     }
// };

// const toISODate = (display) => {
//     if (!display) return '';
//     const cleaned = String(display).trim();
//     const match = cleaned.match(/^(\d{1,2})[\/\-\.\s]([A-Za-z]{3,})[\/\-\.\s](\d{2,4})$/);
//     if (!match) {
//         const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
//         if (isoMatch) return cleaned;
//         return '';
//     }
//     const day = match[1].padStart(2, '0');
//     const monName = match[2].slice(0, 3).toLowerCase();
//     const year = match[3].length === 2 ? `20${match[3]}` : match[3];
//     const monIndex = MONTH_ABBR.findIndex((m) => m.toLowerCase() === monName);
//     if (monIndex === -1) return '';
//     const month = String(monIndex + 1).padStart(2, '0');
//     return `${year}-${month}-${day}`;
// };

// // =============================================================
// // ERROR TRANSLATOR
// // =============================================================
// const translateBackendError = (key, value) => {
//     if (value === undefined || value === null || value === '') return '';
//     const v = String(value);

//     if (v.includes('Ensure this value is greater than or equal to')) {
//         const min = v.match(/[\d.]+/)?.[0] || '';
//         return `يجب أن تكون القيمة أكبر من أو تساوي ${min}`;
//     }
//     if (v.includes('Ensure this value is less than or equal to')) {
//         const max = v.match(/[\d.]+/)?.[0] || '';
//         return `يجب أن تكون القيمة أقل من أو تساوي ${max}`;
//     }
//     if (
//         v.includes('This field may not be null') ||
//         v.includes('This field may not be blank') ||
//         v.includes('This field is required')
//     ) return 'هذا الحقل مطلوب';
//     if (
//         v.includes('A valid number is required') ||
//         v.includes('A valid integer is required')
//     ) return 'يرجى إدخال رقم صحيح';
//     if (
//         v.includes('Invalid date') ||
//         v.includes('Date has wrong format') ||
//         v.includes('Expected a date but got')
//     ) return 'صيغة التاريخ غير صحيحة';
//     if (
//         v.includes('Enter a valid') ||
//         v.includes('is not a valid') ||
//         v.includes('Invalid pk')
//     ) return 'القيمة المدخلة غير صحيحة';

//     const keyLabels = {
//         vat: 'الضريبة (VAT)',
//         subtotal: 'المبلغ قبل الضريبة',
//         amount: 'الإجمالي',
//         account_from: 'الحساب المصدر',
//         account_to: 'الحساب الوجهة',
//         bank: 'البنك',
//         cashbox: 'الخزينة النقدية',
//         statement: 'البيان',
//         transaction_no: 'رقم المعاملة',
//         transaction_date: 'تاريخ المعاملة',
//         transaction_type: 'نوع المعاملة',
//         currency: 'العملة',
//         check_no: 'رقم الشيك',
//         check_bank: 'بنك الشيك',
//         check_date: 'تاريخ الشيك',
//         person_deliver: 'الشخص المسلم',
//         person_receipt: 'الشخص المستلم',
//         notes: 'الملاحظات',
//         document_no: 'رقم المستند',
//         document: 'المستند',
//         payment_method: 'طريقة الدفع',
//     };
//     return `${keyLabels[key] || key}: ${v}`;
// };

// const isDuplicateTransactionNoError = (errorData) => {
//     if (!errorData || typeof errorData !== 'object') return false;
//     for (const k of ['transaction_no', 'transaction_number', 'transactionNo']) {
//         const val = errorData[k];
//         if (!val) continue;
//         const arr = Array.isArray(val) ? val : [val];
//         for (const msg of arr) {
//             const s = String(msg).toLowerCase();
//             if (
//                 s.includes('already exists') ||
//                 s.includes('unique') ||
//                 s.includes('must be unique') ||
//                 s.includes('duplicate') ||
//                 s.includes('already been used')
//             ) return true;
//         }
//     }
//     return false;
// };

// const AddWithdraw = ({
//     onClose,
//     transactionData,
//     onSuccess,
//     initialData,
//     isEditMode: initialEditMode,
// }) => {
//     const [isEditMode, setIsEditMode] = useState(initialEditMode || false);
//     const [transactionId, setTransactionId] = useState(initialData?.id || null);

//     const [loading, setLoading] = useState(false);
//     const [accounts, setAccounts] = useState([]);
//     const [banks, setBanks] = useState([]);
//     const [cashboxes, setCashboxes] = useState([]);
//     const [paymentMethod, setPaymentMethod] = useState(null);
//     const [errors, setErrors] = useState({});
//     const [isDataLoaded, setIsDataLoaded] = useState(false);

//     // =========================================================
//     // REFS
//     // =========================================================
//     const accountToRef = useRef(null);
//     const subtotalRef = useRef(null);
//     const vatRef = useRef(null);
//     const amountRef = useRef(null);
//     const statementRef = useRef(null);
//     const personReceiptRef = useRef(null);
//     const notesRef = useRef(null);
//     const documentNoRef = useRef(null);
//     const documentFileRef = useRef(null);
//     const checkNoRef = useRef(null);
//     const checkBankRef = useRef(null);
//     const checkDateRef = useRef(null);
//     const currencyRef = useRef(null);
//     const transactionNoRef = useRef(null);
//     const transactionDateRef = useRef(null);
//     const transactionDatePickerRef = useRef(null);
//     const paymentMethodButtonRefs = useRef({});
//     const bankRef = useRef(null);
//     const cashboxRef = useRef(null);
//     const checkToggleRef = useRef(null);
//     const documentToggleRef = useRef(null);
//     const submitButtonRef = useRef(null);

//     const userSignatureRef = useRef(null);
//     const managerSignatureRef = useRef(null);
//     const secondPersonSignatureRef = useRef(null);

//     const userSignatureWrapRef = useRef(null);
//     const managerSignatureWrapRef = useRef(null);
//     const secondPersonSignatureWrapRef = useRef(null);

//     // =========================================================
//     // DEFAULT FORM DATA
//     // =========================================================
//     const defaultFormData = {
//         transaction_date: toDisplayDate(new Date()),
//         transaction_type: 'withdraw',
//         subtotal: '',
//         vat: '0.00',
//         amount: '0.00',
//         payment_method: '',
//         account_from: '',
//         account_to: '',
//         bank: '',
//         cashbox: '',
//         statement: '',
//         has_check: false,
//         check_no: '',
//         check_bank: '',
//         check_date: '',
//         person_receipt: '',
//         person_deliver: '',
//         notes: '',
//         has_document: false,
//         document: null,
//         document_no: '-',
//         currency: 'AED',
//         amount_to_arabic: '',
//         amount_to_english: '',
//         transaction_no: '',
//         user_signature: '',
//         manager_signature: '',
//         second_person_signature: '',
//         created_at: '',
//         updated_at: '',
//     };

//     const [formData, setFormData] = useState(defaultFormData);

//     const currencyOptions = [
//         { value: 'AED', label: 'درهم اماراتي' },
//         { value: 'USD', label: 'دولار' },
//         { value: 'EUR', label: 'يورو' },
//         { value: 'SAR', label: 'ريال سعودي' },
//     ];

//     // =========================================================
//     // FIELD FLAGS
//     // =========================================================
//     const isAccountToFilled   = formData.account_to && formData.account_to !== '';
//     const isSubtotalFilled    = formData.subtotal && parseFloat(formData.subtotal) > 0;
//     const isStatementFilled   = formData.statement && formData.statement.trim() !== '';
//     const isPersonReceiptFilled = formData.person_receipt && formData.person_receipt.trim() !== '';
//     const isTransactionNoFilled = formData.transaction_no && formData.transaction_no.trim() !== '';

//     const getAmountInWords = () => {
//         if (!formData.amount || parseFloat(formData.amount) <= 0) return '';
//         return formatAmountInWords(formData.amount);
//     };

//     const getFieldBorderColor = (filled, error) => {
//         if (error) return '#ef4444';
//         if (filled) return '#a47d52';
//         return '#ef4444';
//     };

//     const getFieldShadow = (filled, error) => {
//         if (error) return '0 0 0 3px rgba(239, 68, 68, 0.15)';
//         if (filled) return '0 0 0 3px rgba(164, 125, 82, 0.12)';
//         return '0 0 0 3px rgba(239, 68, 68, 0.08)';
//     };

//     // =========================================================
//     // FETCHERS
//     // =========================================================
//     const fetchAccounts = async () => {
//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) return [];
//             const r = await fetch(`${BASE}/api/accounts/`, {
//                 headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//             });
//             if (!r.ok) return [];
//             const data = await r.json();
//             const list = data.results || data || [];
//             setAccounts(list);
//             return list;
//         } catch (e) {
//             console.error('fetchAccounts:', e);
//             return [];
//         }
//     };

//     const fetchBanks = async () => {
//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) return [];
//             const r = await fetch(`${BASE}/api/banks/`, {
//                 headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//             });
//             if (!r.ok) return [];
//             const data = await r.json();
//             const list = data.results || data || [];
//             setBanks(list);
//             return list;
//         } catch (e) {
//             console.error('fetchBanks:', e);
//             return [];
//         }
//     };

//     const fetchCashboxes = async () => {
//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) return [];
//             const r = await fetch(`${BASE}/api/cashboxes/`, {
//                 headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
//             });
//             if (!r.ok) return [];
//             const data = await r.json();
//             const list = data.results || data || [];
//             setCashboxes(list);
//             return list;
//         } catch (e) {
//             console.error('fetchCashboxes:', e);
//             return [];
//         }
//     };

//     const findAccountIdByName = (accountName, list) => {
//         if (!accountName || !list || list.length === 0) return '';
//         if (!isNaN(accountName) && accountName !== '') return accountName;
//         let found = list.find(
//             (a) => a.name === accountName || a.name?.trim() === accountName?.trim(),
//         );
//         if (!found) {
//             found = list.find(
//                 (a) =>
//                     a.name?.toLowerCase().trim() ===
//                     accountName?.toLowerCase().trim(),
//             );
//         }
//         return found ? found.id : '';
//     };

//     // =========================================================
//     // PAYMENT METHOD HANDLER
//     // =========================================================
//     const handlePaymentMethodChange = (method) => {
//         if (!PAYMENT_METHODS.some((m) => m.value === method)) return;
//         setPaymentMethod(method);

//         const meta = getPaymentMethodMeta(method);
//         setFormData((prev) => ({
//             ...prev,
//             payment_method: method,
//             ...(meta?.requires === 'bank' ? { cashbox: '' } : { bank: '' }),
//             ...(method === 'cheque' ? { has_check: true } : {}),
//         }));

//         setErrors((prev) => ({
//             ...prev,
//             payment_method: '',
//             ...(meta?.requires === 'bank' ? { cashbox: '' } : { bank: '' }),
//         }));
//     };

//     // =========================================================
//     // INITIAL LOAD
//     // =========================================================
//     const initialDataId = initialData?.id ?? null;

//     const loadSignatureIntoCanvas = (canvasRef, dataUrl) => {
//         if (!canvasRef?.current || !dataUrl) return;
//         try {
//             const canvas = canvasRef.current.getCanvas();
//             const ctx = canvas.getContext('2d');
//             const img = new Image();
//             img.onload = () => {
//                 const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
//                 const nw = img.width * ratio;
//                 const nh = img.height * ratio;
//                 const x = (canvas.width - nw) / 2;
//                 const y = (canvas.height - nh) / 2;
//                 ctx.drawImage(img, x, y, nw, nh);
//             };
//             img.src = dataUrl;
//         } catch (err) {
//             console.warn('loadSignatureIntoCanvas:', err);
//         }
//     };

//     useEffect(() => {
//         let cancelled = false;
//         const hasInitialData =
//             initialData && Object.keys(initialData).length > 0;

//         if (!hasInitialData) {
//             setIsEditMode(false);
//             setTransactionId(null);
//             setFormData({ ...defaultFormData });
//             setPaymentMethod(null);
//             setErrors({});
//             setIsDataLoaded(false);
//         }

//         const loadDataAndPopulate = async () => {
//             const accountsData = await fetchAccounts();
//             await fetchBanks();
//             await fetchCashboxes();
//             if (cancelled) return;

//             if (hasInitialData) {
//                 setIsEditMode(true);
//                 setTransactionId(initialData.id);

//                 const bankId =
//                     typeof initialData.bank === 'object'
//                         ? initialData.bank?.id || ''
//                         : initialData.bank || '';
//                 const cashboxId =
//                     typeof initialData.cashbox === 'object'
//                         ? initialData.cashbox?.id || ''
//                         : initialData.cashbox || '';

//                 let accountFromValue = initialData.account_from || '';
//                 let accountToValue = initialData.account_to || '';

//                 if (accountsData?.length) {
//                     const foundA = findAccountIdByName(accountFromValue, accountsData);
//                     if (foundA) accountFromValue = foundA;
//                     if (accountToValue && isNaN(accountToValue)) {
//                         const foundB = findAccountIdByName(accountToValue, accountsData);
//                         if (foundB) accountToValue = foundB;
//                     }
//                 }

//                 const loadedSubtotal =
//                     initialData.subtotal !== undefined &&
//                     initialData.subtotal !== null &&
//                     initialData.subtotal !== ''
//                         ? parseFloat(initialData.subtotal).toFixed(2)
//                         : initialData.amount
//                         ? (
//                               parseFloat(initialData.amount) -
//                               parseFloat(initialData.vat || 0)
//                           ).toFixed(2)
//                         : '';

//                 const loadedVat =
//                     initialData.vat !== undefined &&
//                     initialData.vat !== null &&
//                     initialData.vat !== ''
//                         ? parseFloat(initialData.vat).toFixed(2)
//                         : '0.00';

//                 const loadedAmount =
//                     initialData.amount !== undefined &&
//                     initialData.amount !== null &&
//                     initialData.amount !== ''
//                         ? parseFloat(initialData.amount).toFixed(2)
//                         : (
//                               (parseFloat(loadedSubtotal || 0) || 0) +
//                               (parseFloat(loadedVat || 0) || 0)
//                           ).toFixed(2);

//                 setFormData({
//                     ...defaultFormData,
//                     ...initialData,
//                     transaction_date: initialData.transaction_date
//                         ? toDisplayDate(initialData.transaction_date)
//                         : toDisplayDate(new Date()),
//                     subtotal: loadedSubtotal,
//                     vat: loadedVat,
//                     amount: loadedAmount,
//                     account_from: accountFromValue,
//                     account_to: accountToValue,
//                     bank: bankId,
//                     cashbox: cashboxId,
//                     statement: initialData.statement || '',
//                     has_check: initialData.has_check || false,
//                     check_no: initialData.check_no || '',
//                     check_bank: initialData.check_bank || '',
//                     check_date: initialData.check_date || '',
//                     person_deliver: initialData.person_deliver || '',
//                     person_receipt: initialData.person_receipt || '',
//                     notes: initialData.notes || '',
//                     has_document: !!initialData.document,
//                     document_no: initialData.document_no || '',
//                     currency: initialData.currency || 'AED',
//                     amount_to_arabic: initialData.amount_to_arabic || '',
//                     amount_to_english: initialData.amount_to_english || '',
//                     transaction_no: initialData.transaction_no || '',
//                     user_signature: initialData.user_signature || '',
//                     manager_signature: initialData.manager_signature || '',
//                     second_person_signature:
//                         initialData.second_person_signature || '',
//                     created_at: initialData.created_at || '',
//                     updated_at: initialData.updated_at || '',
//                 });

//                 // Resolve payment method (legacy "banks" → "bank_transfer")
//                 const pm = initialData.payment_method;
//                 if (pm === 'banks') setPaymentMethod('bank_transfer');
//                 else if (PAYMENT_METHODS.some((m) => m.value === pm)) setPaymentMethod(pm);
//                 else if (bankId) setPaymentMethod('bank_transfer');
//                 else if (cashboxId) setPaymentMethod('cash');
//                 else setPaymentMethod(null);

//                 setTimeout(() => {
//                     if (initialData.user_signature) {
//                         loadSignatureIntoCanvas(userSignatureRef, initialData.user_signature);
//                     }
//                     if (initialData.manager_signature) {
//                         loadSignatureIntoCanvas(managerSignatureRef, initialData.manager_signature);
//                     }
//                     if (initialData.second_person_signature) {
//                         loadSignatureIntoCanvas(secondPersonSignatureRef, initialData.second_person_signature);
//                     }
//                 }, 200);
//             }
//             if (!cancelled) setIsDataLoaded(true);
//         };

//         loadDataAndPopulate();
//         return () => {
//             cancelled = true;
//         };
//     }, [initialDataId]);

//     // =========================================================
//     // HANDLE INPUT
//     // =========================================================
//     const handleChange = (e) => {
//         const { name, value, type, checked, files } = e.target;

//         if (type === 'file') {
//             const file = files?.[0] || null;
//             setFormData((prev) => ({ ...prev, [name]: file }));
//             if (file) setErrors((prev) => ({ ...prev, [name]: '' }));
//             return;
//         }

//         if (type === 'checkbox') {
//             setFormData((prev) => ({ ...prev, [name]: checked }));
//             return;
//         }

//         if (name === 'transaction_date') {
//             const cleaned = String(value).replace(/[^\dA-Za-z\/\-\s]/g, '');
//             setFormData((prev) => ({ ...prev, [name]: cleaned }));
//             setErrors((prev) => ({ ...prev, [name]: '' }));
//             return;
//         }

//         setFormData((prev) => {
//             const updated = { ...prev, [name]: value };
//             if (name === 'subtotal' || name === 'vat') {
//                 const sub = parseFloat(name === 'subtotal' ? value : updated.subtotal) || 0;
//                 const v = parseFloat(name === 'vat' ? value : updated.vat) || 0;
//                 const total = (sub + v).toFixed(2);
//                 updated.amount = total;
//                 if (parseFloat(total) > 0) {
//                     updated.amount_to_arabic = formatAmountInWords(parseFloat(total));
//                     updated.amount_to_english = formatAmountInWords(parseFloat(total));
//                 } else {
//                     updated.amount_to_arabic = '';
//                     updated.amount_to_english = '';
//                 }
//             }
//             return updated;
//         });

//         setErrors((prev) => ({ ...prev, [name]: '' }));
//     };

//     const handleDatePickerChange = (e) => {
//         const iso = e.target.value;
//         if (!iso) return;
//         const [y, m, d] = iso.split('-');
//         const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
//         setFormData((prev) => ({
//             ...prev,
//             transaction_date: toDisplayDate(dateObj),
//         }));
//         setErrors((prev) => ({ ...prev, transaction_date: '' }));
//         setTimeout(() => transactionDateRef.current?.focus(), 0);
//     };

//     const datePickerValue = (() => toISODate(formData.transaction_date) || '')();

//     // =========================================================
//     // ENTER NAVIGATION
//     // =========================================================
//     const focusAndOpen = (target) => {
//         if (!target) return false;
//         const el = target.current || (target instanceof HTMLElement ? target : null);
//         if (!el) return false;
//         try { el.focus({ preventScroll: false }); } catch {}
//         const tag = el.tagName?.toLowerCase();
//         if (tag === 'select') { try { el.showPicker?.(); } catch {} }
//         else if (tag === 'button') { el.click?.(); }
//         else if (el.type === 'file') { try { el.click?.(); } catch {} }
//         return true;
//     };

//     const handleKeyDown = (e, nextTarget) => {
//         if (e.key !== 'Enter') return;
//         if (e.target.tagName === 'TEXTAREA' && (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey)) return;
//         e.preventDefault();
//         if (nextTarget) focusAndOpen(nextTarget);
//     };

//     // =========================================================
//     // SIGNATURES
//     // =========================================================
//     const clearSignature = (canvasRef) => {
//         if (canvasRef?.current) canvasRef.current.clear();
//     };

//     const getSignatureData = (canvasRef) => {
//         if (!canvasRef?.current) return '';
//         try {
//             if (canvasRef.current.isEmpty()) return '';
//             return canvasRef.current.getCanvas().toDataURL('image/png');
//         } catch (err) {
//             console.error('getSignatureData:', err);
//             return '';
//         }
//     };

//     // =========================================================
//     // SUBMIT
//     // =========================================================
//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         if (loading) return;

//         setLoading(true);
//         setErrors({});

//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) {
//                 toast.error('يرجى تسجيل الدخول');
//                 return;
//             }

//             const newErrors = {};
//             if (!formData.subtotal || parseFloat(formData.subtotal) <= 0) {
//                 newErrors.subtotal = 'يرجى إدخال المبلغ';
//             }
//             if (!formData.transaction_no || formData.transaction_no.trim() === '') {
//                 newErrors.transaction_no = 'يرجى إدخال رقم المعاملة';
//             }
//             if (!formData.statement || formData.statement.trim() === '') {
//                 newErrors.statement = 'يرجى إدخال البيان';
//             }
//             if (!paymentMethod) {
//                 newErrors.payment_method = 'يرجى اختيار طريقة الدفع';
//             }

//             const pmMeta = getPaymentMethodMeta(paymentMethod);
//             if (pmMeta?.requires === 'bank' && !formData.bank) {
//                 newErrors.bank = 'يرجى اختيار البنك';
//             }
//             if (pmMeta?.requires === 'cashbox' && !formData.cashbox) {
//                 newErrors.cashbox = 'يرجى اختيار الخزينة';
//             }
//             if (paymentMethod === 'cheque') {
//                 if (!formData.check_no) newErrors.check_no = 'رقم الشيك مطلوب';
//                 if (!formData.check_bank) newErrors.check_bank = 'بنك الشيك مطلوب';
//                 if (!formData.check_date) newErrors.check_date = 'تاريخ الشيك مطلوب';
//             }

//             if (Object.keys(newErrors).length > 0) {
//                 setErrors(newErrors);
//                 Object.values(newErrors).forEach((m) => toast.error(`❌ ${m}`));
//                 return;
//             }

//             const userSignatureData = getSignatureData(userSignatureRef) || formData.user_signature || '';
//             const managerSignatureData = getSignatureData(managerSignatureRef) || formData.manager_signature || '';
//             const secondPersonSignatureData = getSignatureData(secondPersonSignatureRef) || formData.second_person_signature || '';

//             const computedSubtotal = parseFloat(formData.subtotal) || 0;
//             const rawVat = parseFloat(formData.vat);
//             const hasVat = !isNaN(rawVat) && rawVat > 0;
//             const computedVat = hasVat ? parseFloat(rawVat.toFixed(2)) : 0;

//             const isoDate =
//                 toISODate(formData.transaction_date) ||
//                 formData.transaction_date ||
//                 toISODate(toDisplayDate(new Date()));

//             // ✅ Send only writable fields
//             const submitData = {
//                 transaction_type: 'withdraw',
//                 transaction_date: isoDate,
//                 subtotal: computedSubtotal,
//                 vat: computedVat,
//                 payment_method: paymentMethod,
//                 account_from: '',
//                 account_to: formData.account_to,
//                 statement: formData.statement,
//                 has_check: paymentMethod === 'cheque' ? true : formData.has_check,
//                 currency: formData.currency || 'AED',
//                 person_receipt: formData.person_receipt || '',
//                 notes: formData.notes || '',
//                 user_signature: userSignatureData,
//                 manager_signature: managerSignatureData,
//                 second_person_signature: secondPersonSignatureData,
//                 transaction_no: formData.transaction_no || '',
//             };

//             if (pmMeta?.requires === 'bank' && formData.bank) {
//                 submitData.bank = parseInt(formData.bank, 10);
//             }
//             if (pmMeta?.requires === 'cashbox' && formData.cashbox) {
//                 submitData.cashbox = parseInt(formData.cashbox, 10);
//             }

//             if (submitData.has_check) {
//                 submitData.check_no = formData.check_no || '';
//                 submitData.check_bank = formData.check_bank || '';
//                 submitData.check_date = formData.check_date || '';
//             }

//             let hasFileUpload = false;
//             let actualFile = null;
//             if (formData.has_document) {
//                 submitData.has_document = true;
//                 submitData.document_no = formData.document_no || '';
//                 if (formData.document instanceof File || formData.document instanceof Blob) {
//                     hasFileUpload = true;
//                     actualFile = formData.document;
//                 }
//             } else {
//                 submitData.has_document = false;
//             }

//             const url = isEditMode
//                 ? `${BASE}/api/transactions/${transactionId}/update/`
//                 : `${BASE}/api/transactions/create/`;
//             const method = isEditMode ? 'PUT' : 'POST';

//             let response;
//             if (hasFileUpload && actualFile) {
//                 const fd = new FormData();
//                 Object.keys(submitData).forEach((k) => {
//                     const v = submitData[k];
//                     if (v !== undefined && v !== null) fd.append(k, v);
//                 });
//                 fd.append('document', actualFile);
//                 response = await fetch(url, {
//                     method,
//                     headers: { Authorization: `Bearer ${token}` },
//                     body: fd,
//                 });
//             } else {
//                 response = await fetch(url, {
//                     method,
//                     headers: {
//                         'Content-Type': 'application/json',
//                         Authorization: `Bearer ${token}`,
//                     },
//                     body: JSON.stringify(submitData),
//                 });
//             }

//             if (!response.ok) {
//                 let errorData = null;
//                 try { errorData = await response.json(); } catch {}
//                 console.error('Error response:', errorData);

//                 if (isDuplicateTransactionNoError(errorData)) {
//                     toast.error('❌ رقم المعاملة مستخدم بالفعل، يرجى إدخال رقم آخر');
//                     setErrors((p) => ({
//                         ...p,
//                         transaction_no: 'رقم المعاملة مستخدم بالفعل، يرجى إدخال رقم آخر',
//                     }));
//                     return;
//                 }

//                 if (errorData) {
//                     const msgs = [];
//                     Object.keys(errorData).forEach((k) => {
//                         const v = errorData[k];
//                         if (Array.isArray(v)) v.forEach((x) => msgs.push(translateBackendError(k, x)));
//                         else if (typeof v === 'string') msgs.push(translateBackendError(k, v));
//                     });
//                     throw new Error(msgs.join('\n') || 'فشل حفظ المعاملة، يرجى المحاولة مرة أخرى');
//                 }
//                 throw new Error('فشل حفظ المعاملة، يرجى المحاولة مرة أخرى');
//             }

//             toast.success(
//                 isEditMode
//                     ? '✅ تم تحديث السحب بنجاح'
//                     : '✅ تم إضافة السحب بنجاح'
//             );

//             onSuccess?.();
//             handleClose();
//         } catch (error) {
//             console.error('Error saving transaction:', error);
//             toast.error('❌ ' + (error?.message || 'حدث خطأ أثناء حفظ المعاملة، يرجى المحاولة مرة أخرى'));
//         } finally {
//             setLoading(false);
//         }
//     };

//     const handleClose = () => {
//         if (loading) return;
//         setIsEditMode(false);
//         setTransactionId(null);
//         setFormData({ ...defaultFormData });
//         setPaymentMethod(null);
//         setErrors({});
//         setLoading(false);
//         onClose();
//     };

//     const formatDate = (dateString) => {
//         if (!dateString) return '';
//         const d = new Date(dateString);
//         return d.toLocaleDateString('ar-EG', {
//             year: 'numeric', month: 'long', day: 'numeric',
//             hour: '2-digit', minute: '2-digit',
//         });
//     };

//     const getAccountName = (accountId) => {
//         if (!accountId) return '';
//         const a = accounts.find((x) => x.id === parseInt(accountId));
//         return a ? a.name : accountId;
//     };

//     // =========================================================
//     // SIGNATURE FIELD
//     // =========================================================
//     const SignatureField = ({
//         label,
//         canvasRef,
//         existingData,
//         placeholder,
//         wrapRef,
//         nextTarget,
//         height = 350,
//     }) => (
//         <div className="space-y-1">
//             <div className="flex items-center justify-between">
//                 <label className="block text-xs font-medium text-gray-600">{label}</label>
//                 <button
//                     type="button"
//                     onClick={() => clearSignature(canvasRef)}
//                     disabled={loading}
//                     className="cursor-pointer flex items-center gap-1 text-[11px] text-red-500 hover:text-red-500 transition-colors disabled:opacity-50"
//                 >
//                     <FaEraser className="text-[10px]" />
//                     مسح
//                 </button>
//             </div>
//             <div
//                 ref={wrapRef}
//                 tabIndex={0}
//                 onKeyDown={(e) => handleKeyDown(e, nextTarget)}
//                 className="relative bg-white rounded-xs border-2 border-dashed overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#a47d52]/30"
//                 style={{
//                     borderColor: '#a47d52',
//                     boxShadow: '0 0 0 3px rgba(164, 125, 82, 0.08)',
//                     height: `${height}px`,
//                 }}
//             >
//                 <SignatureCanvas
//                     ref={canvasRef}
//                     penColor="#1e293b"
//                     backgroundColor="rgba(255,255,255,0)"
//                     canvasProps={{
//                         className: 'w-full h-full touch-none cursor-crosshair',
//                         style: { touchAction: 'none' },
//                     }}
//                 />
//                 {!existingData && (
//                     <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-300">
//                         {placeholder}
//                     </span>
//                 )}
//             </div>
//         </div>
//     );

//     // =========================================================
//     // RENDER
//     // =========================================================
//     const paymentMeta = getPaymentMethodMeta(paymentMethod);
//     const isCheque = paymentMethod === 'cheque';
//     const showBank = paymentMeta?.requires === 'bank';
//     const showCashbox = paymentMeta?.requires === 'cashbox';

//     return (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
//             <div className="bg-white rounded-xs shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
//                 {/* HEADER */}
//                 <div className="flex justify-between items-center p-6 border-b border-gray-200 sticky top-0 z-10 bg-red-50 shadow-sm">
//                     <div>
//                         <h3 className="text-xl md:text-2xl font-extrabold text-gray-800">
//                             {isEditMode ? 'تحديث التوقيعات' : 'سحب جديد'}
//                         </h3>
//                         {isEditMode && formData.transaction_no && (
//                             <p className="text-sm text-gray-500 mt-1">
//                                 رقم المعاملة:{' '}
//                                 <span className="font-bold text-[#a47d52]">
//                                     {formData.transaction_no}
//                                 </span>
//                             </p>
//                         )}
//                     </div>
//                     <button
//                         className="cursor-pointer text-gray-400 hover:text-gray-600 text-2xl font-light hover:rotate-90 transition-transform rounded-xs"
//                         onClick={handleClose}
//                         disabled={loading}
//                     >
//                         ✕
//                     </button>
//                 </div>

//                 <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white">
//                     {isEditMode && (
//                         <div className="bg-[#a47d52]/5 border border-[#a47d52]/20 rounded-xs p-4 space-y-3">
//                             {formData.created_at && (
//                                 <div className="flex justify-between items-center text-sm">
//                                     <span className="text-gray-600">تاريخ الإنشاء:</span>
//                                     <span className="font-medium text-gray-700">{formatDate(formData.created_at)}</span>
//                                 </div>
//                             )}
//                             {formData.updated_at && formData.updated_at !== formData.created_at && (
//                                 <div className="flex justify-between items-center text-sm">
//                                     <span className="text-gray-600">آخر تحديث:</span>
//                                     <span className="font-medium text-gray-700">{formatDate(formData.updated_at)}</span>
//                                 </div>
//                             )}

//                             <div className="pt-3 border-t border-[#a47d52]/20">
//                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">الى حساب:</span>
//                                         <span className="font-medium text-[#a47d52]">
//                                             {getAccountName(formData.account_to) || formData.account_to || '-'}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">طريقة الدفع:</span>
//                                         <span className="font-medium text-[#a47d52]">
//                                             {paymentMeta?.label || formData.payment_method || '-'}
//                                         </span>
//                                     </div>
//                                 </div>
//                             </div>

//                             <div className="pt-3 border-t border-[#a47d52]/20">
//                                 <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">المبلغ قبل الضريبة:</span>
//                                         <span className="font-medium text-[#a47d52]">
//                                             {formData.subtotal ? parseFloat(formData.subtotal).toFixed(2) : '-'}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">الضريبة:</span>
//                                         <span className="font-medium text-[#a47d52]">
//                                             {formData.vat ? parseFloat(formData.vat).toFixed(2) : '0.00'}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">الإجمالي:</span>
//                                         <span className="font-medium text-[#a47d52]">
//                                             {formData.amount ? parseFloat(formData.amount).toFixed(2) : '-'}
//                                         </span>
//                                     </div>
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">العملة:</span>
//                                         <span className="font-medium text-[#a47d52]">
//                                             {formData.currency || '-'}
//                                         </span>
//                                     </div>
//                                 </div>
//                             </div>

//                             {getAmountInWords() && (
//                                 <div className="pt-3 border-t border-[#a47d52]/20">
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">المبلغ كتابةً:</span>
//                                         <span className="font-medium text-[#a47d52]">{getAmountInWords()}</span>
//                                         <span className="text-sm text-gray-500">فقط لا غير</span>
//                                     </div>
//                                 </div>
//                             )}

//                             {formData.statement && (
//                                 <div className="pt-3 border-t border-[#a47d52]/20">
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">البيان:</span>
//                                         <span className="font-medium text-[#a47d52]">{formData.statement}</span>
//                                     </div>
//                                 </div>
//                             )}

//                             {formData.person_receipt && (
//                                 <div className="pt-3 border-t border-[#a47d52]/20">
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">الشخص المستلم:</span>
//                                         <span className="font-medium text-[#a47d52]">{formData.person_receipt}</span>
//                                     </div>
//                                 </div>
//                             )}

//                             {formData.has_check && (
//                                 <div className="pt-3 border-t border-[#a47d52]/20">
//                                     <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
//                                         <div className="flex gap-2 items-center text-sm">
//                                             <span className="text-gray-600">رقم الشيك:</span>
//                                             <span className="font-medium text-[#a47d52]">{formData.check_no || '-'}</span>
//                                         </div>
//                                         <div className="flex gap-2 items-center text-sm">
//                                             <span className="text-gray-600">بنك الشيك:</span>
//                                             <span className="font-medium text-[#a47d52]">{formData.check_bank || '-'}</span>
//                                         </div>
//                                         <div className="flex gap-2 items-center text-sm">
//                                             <span className="text-gray-600">تاريخ الشيك:</span>
//                                             <span className="font-medium text-[#a47d52]">{formData.check_date || '-'}</span>
//                                         </div>
//                                     </div>
//                                 </div>
//                             )}

//                             {formData.has_document && (
//                                 <div className="pt-3 border-t border-[#a47d52]/20">
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
//                                         <div className="flex gap-2 items-center text-sm">
//                                             <span className="text-gray-600">رقم المستند:</span>
//                                             <span className="font-medium text-[#a47d52]">{formData.document_no || '-'}</span>
//                                         </div>
//                                         {formData.document && (
//                                             <div className="flex gap-2 items-center text-sm">
//                                                 <span className="text-gray-600">المستند:</span>
//                                                 <span className="font-medium text-[#a47d52]">
//                                                     {typeof formData.document === 'string'
//                                                         ? formData.document
//                                                         : formData.document?.name || 'مرفق'}
//                                                 </span>
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>
//                             )}

//                             {formData.notes && (
//                                 <div className="pt-3 border-t border-[#a47d52]/20">
//                                     <div className="flex gap-2 items-center text-sm">
//                                         <span className="text-gray-600">ملاحظات:</span>
//                                         <span className="font-medium text-[#a47d52]">{formData.notes}</span>
//                                     </div>
//                                 </div>
//                             )}

//                             <div className="pt-3 border-t-2 border-[#a47d52]/30">
//                                 <div className="flex items-center gap-2 mb-3">
//                                     <FaSignature className="text-[#a47d52] text-sm" />
//                                     <h4 className="text-sm font-bold text-gray-700">التوقيعات</h4>
//                                 </div>
//                                 <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
//                                     <SignatureField
//                                         label="توقيع المحاسب"
//                                         canvasRef={userSignatureRef}
//                                         existingData={formData.user_signature}
//                                         placeholder="وقّع هنا بالإصبع أو القلم ..."
//                                         wrapRef={userSignatureWrapRef}
//                                         nextTarget={managerSignatureWrapRef}
//                                     />
//                                     <SignatureField
//                                         label="توقيع المدير"
//                                         canvasRef={managerSignatureRef}
//                                         existingData={formData.manager_signature}
//                                         placeholder="وقّع هنا بالإصبع أو القلم ..."
//                                         wrapRef={managerSignatureWrapRef}
//                                         nextTarget={secondPersonSignatureWrapRef}
//                                     />
//                                     <SignatureField
//                                         label="توقيع الشخص المستلم"
//                                         canvasRef={secondPersonSignatureRef}
//                                         existingData={formData.second_person_signature}
//                                         placeholder="وقّع هنا بالإصبع أو القلم ..."
//                                         wrapRef={secondPersonSignatureWrapRef}
//                                         nextTarget={submitButtonRef}
//                                     />
//                                 </div>
//                             </div>
//                         </div>
//                     )}

//                     {!isEditMode && (
//                         <>
//                             {/* ROW 1: DATE + TRANSACTION NO + CURRENCY */}
//                             <div className="flex flex-col md:flex-row md:items-end gap-4">
//                                 <div className="flex-1 space-y-1">
//                                     <label className="block text-sm font-semibold text-gray-700">
//                                         تاريخ المعاملة
//                                     </label>
//                                     <div className="relative">
//                                         <input
//                                             ref={transactionDateRef}
//                                             type="text"
//                                             name="transaction_date"
//                                             value={formData.transaction_date}
//                                             onChange={handleChange}
//                                             onKeyDown={(e) => handleKeyDown(e, transactionNoRef)}
//                                             placeholder="DD/Mon/YYYY"
//                                             dir="ltr"
//                                             className="w-full px-4 py-3 pl-11 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-left"
//                                             style={{
//                                                 direction: 'ltr',
//                                                 borderTopColor: 'transparent',
//                                                 borderBottomColor: 'white',
//                                                 borderLeftColor: 'transparent',
//                                                 borderRightColor: formData.transaction_date ? '#a47d52' : '#ef4444',
//                                                 borderWidth: '2px',
//                                                 borderStyle: 'solid',
//                                                 boxShadow: formData.transaction_date
//                                                     ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                     : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                             }}
//                                             disabled={loading}
//                                             autoFocus
//                                         />
//                                         <button
//                                             type="button"
//                                             tabIndex={-1}
//                                             onClick={() => {
//                                                 const el = transactionDatePickerRef.current;
//                                                 if (!el) return;
//                                                 try { el.showPicker?.(); } catch { el.click(); }
//                                             }}
//                                             disabled={loading}
//                                             className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded-xs text-[#a47d52] hover:bg-[#a47d52]/10 transition-colors cursor-pointer"
//                                             aria-label="فتح التقويم"
//                                         >
//                                             <FaCalendarAlt className="text-base" />
//                                         </button>
//                                         <input
//                                             ref={transactionDatePickerRef}
//                                             type="date"
//                                             value={datePickerValue}
//                                             onChange={handleDatePickerChange}
//                                             disabled={loading}
//                                             tabIndex={-1}
//                                             aria-hidden="true"
//                                             className="absolute left-0 top-0 w-0 h-0 opacity-0 pointer-events-none"
//                                         />
//                                     </div>
//                                     {errors.transaction_date && (
//                                         <p className="text-red-500 text-sm mt-1">{errors.transaction_date}</p>
//                                     )}
//                                 </div>

//                                 <div className="flex-1 space-y-1">
//                                     <label className="block text-sm font-semibold text-gray-700">
//                                         رقم المعاملة <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         ref={transactionNoRef}
//                                         type="text"
//                                         name="transaction_no"
//                                         value={formData.transaction_no}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => handleKeyDown(e, currencyRef)}
//                                         className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                         style={{
//                                             borderTopColor: 'transparent',
//                                             borderBottomColor: 'white',
//                                             borderLeftColor: 'transparent',
//                                             borderRightColor: getFieldBorderColor(isTransactionNoFilled, errors.transaction_no),
//                                             borderWidth: '2px',
//                                             borderStyle: 'solid',
//                                             boxShadow: getFieldShadow(isTransactionNoFilled, errors.transaction_no),
//                                         }}
//                                         placeholder="أدخل رقم المعاملة..."
//                                         disabled={loading}
//                                     />
//                                     {errors.transaction_no && (
//                                         <p className="text-red-500 text-sm mt-1">{errors.transaction_no}</p>
//                                     )}
//                                 </div>

//                                 <div className="flex-1 space-y-1">
//                                     <label className="block text-sm font-semibold text-gray-700">العملة</label>
//                                     <select
//                                         ref={currencyRef}
//                                         name="currency"
//                                         value={formData.currency}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => handleKeyDown(e, paymentMethodButtonRefs.current?.[PAYMENT_METHODS[0].value])}
//                                         className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                         style={{
//                                             borderTopColor: 'transparent',
//                                             borderBottomColor: 'white',
//                                             borderLeftColor: 'transparent',
//                                             borderRightColor: formData.currency ? '#a47d52' : '#ef4444',
//                                             borderWidth: '2px',
//                                             borderStyle: 'solid',
//                                             boxShadow: formData.currency
//                                                 ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                 : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                         }}
//                                         disabled={loading}
//                                     >
//                                         {currencyOptions.map((o) => (
//                                             <option key={o.value} value={o.value}>
//                                                 {o.label} ({o.value})
//                                             </option>
//                                         ))}
//                                     </select>
//                                     {errors.currency && (
//                                         <p className="text-red-500 text-sm mt-1">{errors.currency}</p>
//                                     )}
//                                 </div>
//                             </div>

//                             {/* PAYMENT METHOD — 5 options */}
//                             <div className="space-y-2">
//                                 <label className="block text-sm font-semibold text-slate-700">طريقة الدفع</label>
//                                 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
//                                     {PAYMENT_METHODS.map((method, idx) => {
//                                         const Icon = method.icon;
//                                         const active = paymentMethod === method.value;
//                                         const isLast = idx === PAYMENT_METHODS.length - 1;
//                                         const nextRef = isLast
//                                             ? accountToRef
//                                             : paymentMethodButtonRefs.current?.[PAYMENT_METHODS[idx + 1].value];
//                                         return (
//                                             <button
//                                                 key={method.value}
//                                                 ref={(el) => { paymentMethodButtonRefs.current[method.value] = el; }}
//                                                 type="button"
//                                                 aria-pressed={active}
//                                                 onClick={() => handlePaymentMethodChange(method.value)}
//                                                 onKeyDown={(e) => handleKeyDown(e, nextRef)}
//                                                 disabled={loading}
//                                                 className={`group relative w-full min-h-[86px] px-3 py-3 rounded-xs cursor-pointer border-2 transition-all duration-200 flex flex-col items-center justify-center gap-2 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a47d52]/40 ${
//                                                     active
//                                                         ? 'border-[#a47d52] bg-[#a47d52]/5 shadow-md ring-1 ring-[#a47d52]/10'
//                                                         : 'border-gray-200 bg-[#f8f7f5] hover:border-[#a47d52]/60 hover:bg-white hover:shadow-md active:scale-[0.99]'
//                                                 } ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
//                                             >
//                                                 <span
//                                                     className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xs transition-all duration-200 ${
//                                                         active ? 'bg-[#a47d52]/10' : 'bg-gray-100 group-hover:bg-[#a47d52]/10'
//                                                     }`}
//                                                 >
//                                                     <Icon
//                                                         className={`text-lg sm:text-xl transition-colors ${
//                                                             active
//                                                                 ? 'text-[#a47d52]'
//                                                                 : 'text-gray-400 group-hover:text-[#a47d52]'
//                                                         }`}
//                                                     />
//                                                 </span>
//                                                 <span
//                                                     className={`font-semibold text-xs sm:text-sm text-center leading-tight ${
//                                                         active ? 'text-[#a47d52]' : 'text-gray-700'
//                                                     }`}
//                                                 >
//                                                     {method.label}
//                                                 </span>
//                                                 {active && (
//                                                     <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-xs bg-[#a47d52] text-white shadow-sm">
//                                                         <FaCheck className="text-[10px]" />
//                                                     </span>
//                                                 )}
//                                             </button>
//                                         );
//                                     })}
//                                 </div>
//                                 {errors.payment_method && (
//                                     <p className="text-red-500 text-sm mt-1">{errors.payment_method}</p>
//                                 )}
//                             </div>

//                             {/* SOURCE / DESTINATION */}
//                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                                 {showBank ? (
//                                     <div className="space-y-1.5">
//                                         <label className="block text-sm font-semibold text-slate-700">البنك</label>
//                                         <select
//                                             ref={bankRef}
//                                             name="bank"
//                                             value={formData.bank || ''}
//                                             onChange={handleChange}
//                                             onKeyDown={(e) => handleKeyDown(e, subtotalRef)}
//                                             className="w-full cursor-pointer px-4 py-2.5 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right hover:border-[#a47d52]/60"
//                                             style={{
//                                                 borderTopColor: 'transparent',
//                                                 borderBottomColor: 'white',
//                                                 borderLeftColor: 'transparent',
//                                                 borderRightColor: getFieldBorderColor(!!formData.bank, errors.bank),
//                                                 borderWidth: '2px',
//                                                 borderStyle: 'solid',
//                                                 boxShadow: getFieldShadow(!!formData.bank, errors.bank),
//                                             }}
//                                             disabled={loading}
//                                         >
//                                             <option value="">اختر البنك...</option>
//                                             {banks.map((b) => (
//                                                 <option key={b.id} value={b.id}>{b.name}</option>
//                                             ))}
//                                         </select>
//                                         {errors.bank && <p className="text-red-500 text-sm mt-1">{errors.bank}</p>}
//                                     </div>
//                                 ) : showCashbox ? (
//                                     <div className="space-y-1.5">
//                                         <label className="block text-sm font-semibold text-slate-700">الخزينة النقدية</label>
//                                         <select
//                                             ref={cashboxRef}
//                                             name="cashbox"
//                                             value={formData.cashbox || ''}
//                                             onChange={handleChange}
//                                             onKeyDown={(e) => handleKeyDown(e, subtotalRef)}
//                                             className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right hover:border-[#a47d52]/60"
//                                             style={{
//                                                 borderTopColor: 'transparent',
//                                                 borderBottomColor: 'white',
//                                                 borderLeftColor: 'transparent',
//                                                 borderRightColor: getFieldBorderColor(!!formData.cashbox, errors.cashbox),
//                                                 borderWidth: '2px',
//                                                 borderStyle: 'solid',
//                                                 boxShadow: getFieldShadow(!!formData.cashbox, errors.cashbox),
//                                             }}
//                                             disabled={loading}
//                                         >
//                                             <option value="">اختر الخزينة...</option>
//                                             {cashboxes.map((c) => (
//                                                 <option key={c.id} value={c.id}>{c.name}</option>
//                                             ))}
//                                         </select>
//                                         {errors.cashbox && <p className="text-red-500 text-sm mt-1">{errors.cashbox}</p>}
//                                     </div>
//                                 ) : (
//                                     <div className="space-y-1.5">
//                                         <label className="block text-sm font-semibold text-slate-700">المصدر - البنك / الخزينة</label>
//                                         <div className="w-full px-4 py-3 bg-slate-100 rounded-xs border border-dashed border-slate-300 text-slate-500 text-right">
//                                             اختر طريقة الدفع أولاً
//                                         </div>
//                                     </div>
//                                 )}

//                                 <div className="space-y-1.5">
//                                     <label className="block text-sm font-semibold text-slate-700">الى حساب</label>
//                                     <select
//                                         ref={accountToRef}
//                                         name="account_to"
//                                         value={formData.account_to}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => handleKeyDown(e, subtotalRef)}
//                                         className="w-full cursor-pointer px-4 py-2.5 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right hover:border-[#a47d52]/60"
//                                         style={{
//                                             borderTopColor: 'transparent',
//                                             borderBottomColor: 'white',
//                                             borderLeftColor: 'transparent',
//                                             borderRightColor: getFieldBorderColor(isAccountToFilled, errors.account_to),
//                                             borderWidth: '2px',
//                                             borderStyle: 'solid',
//                                             boxShadow: getFieldShadow(isAccountToFilled, errors.account_to),
//                                         }}
//                                         disabled={loading}
//                                     >
//                                         <option value="">اختر الحساب...</option>
//                                         {accounts.map((a) => (
//                                             <option key={a.id} value={a.id}>
//                                                 {a.name} {a.category_name ? `- ${a.category_name}` : ''}
//                                             </option>
//                                         ))}
//                                     </select>
//                                     {errors.account_to && <p className="text-red-500 text-sm mt-1">{errors.account_to}</p>}
//                                 </div>
//                             </div>

//                             {/* AMOUNTS */}
//                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//                                 <div className="space-y-1">
//                                     <label className="block text-sm font-semibold text-gray-700">
//                                         المبلغ قبل الضريبة <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         ref={subtotalRef}
//                                         type="text"
//                                         name="subtotal"
//                                         value={formData.subtotal}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => handleKeyDown(e, vatRef)}
//                                         className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                         style={{
//                                             borderTopColor: 'transparent',
//                                             borderBottomColor: 'white',
//                                             borderLeftColor: 'transparent',
//                                             borderRightColor: getFieldBorderColor(isSubtotalFilled, errors.subtotal),
//                                             borderWidth: '2px',
//                                             borderStyle: 'solid',
//                                             boxShadow: getFieldShadow(isSubtotalFilled, errors.subtotal),
//                                         }}
//                                         placeholder="أدخل المبلغ..."
//                                         step="0.01"
//                                         min="0.01"
//                                         disabled={loading}
//                                     />
//                                     {errors.subtotal && <p className="text-red-500 text-sm mt-1">{errors.subtotal}</p>}
//                                 </div>

//                                 <div className="space-y-1">
//                                     <label className="block text-sm font-semibold text-gray-700">الضريبة (VAT)</label>
//                                     <input
//                                         ref={vatRef}
//                                         type="text"
//                                         name="vat"
//                                         value={formData.vat}
//                                         onChange={handleChange}
//                                         onKeyDown={(e) => handleKeyDown(e, statementRef)}
//                                         className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                         style={{
//                                             borderTopColor: 'transparent',
//                                             borderBottomColor: 'white',
//                                             borderLeftColor: 'transparent',
//                                             borderRightColor: formData.vat !== '' ? '#a47d52' : '#ef4444',
//                                             borderWidth: '2px',
//                                             borderStyle: 'solid',
//                                             boxShadow: formData.vat !== ''
//                                                 ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                 : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                         }}
//                                         placeholder="0.00"
//                                         step="0.01"
//                                         min="0"
//                                         disabled={loading}
//                                     />
//                                 </div>

//                                 <div className="space-y-1">
//                                     <label className="block text-sm font-semibold text-gray-700">
//                                         الإجمالي (محسوب تلقائياً)
//                                     </label>
//                                     <input
//                                         ref={amountRef}
//                                         type="text"
//                                         name="amount"
//                                         value={formData.amount}
//                                         readOnly
//                                         disabled
//                                         className="w-full px-4 py-3 bg-slate-100 rounded-xs text-right cursor-not-allowed text-[#a47d52] font-bold"
//                                         style={{
//                                             borderTopColor: 'transparent',
//                                             borderBottomColor: 'white',
//                                             borderLeftColor: 'transparent',
//                                             borderRightColor: '#a47d52',
//                                             borderWidth: '2px',
//                                             borderStyle: 'solid',
//                                             boxShadow: '0 0 0 3px rgba(164, 125, 82, 0.12)',
//                                         }}
//                                         placeholder="0.00"
//                                     />
//                                 </div>
//                             </div>

//                             {getAmountInWords() && (
//                                 <div className="p-3 bg-[#a47d52]/5 border border-[#a47d52]/20 rounded-xs text-right">
//                                     <span className="text-sm font-medium text-gray-700">المبلغ كتابةً: </span>
//                                     <span className="text-sm font-bold text-[#a47d52]">{getAmountInWords()}</span>{' '}
//                                     <span>فقط لا غير</span>
//                                 </div>
//                             )}

//                             {/* STATEMENT */}
//                             <div className="w-full space-y-1">
//                                 <label className="block text-sm font-semibold text-gray-700">
//                                     البيان <span className="text-red-500">*</span>
//                                 </label>
//                                 <input
//                                     ref={statementRef}
//                                     type="text"
//                                     name="statement"
//                                     value={formData.statement}
//                                     onChange={handleChange}
//                                     onKeyDown={(e) => handleKeyDown(e, personReceiptRef)}
//                                     className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                     style={{
//                                         borderTopColor: 'transparent',
//                                         borderBottomColor: 'white',
//                                         borderLeftColor: 'transparent',
//                                         borderRightColor: getFieldBorderColor(isStatementFilled, errors.statement),
//                                         borderWidth: '2px',
//                                         borderStyle: 'solid',
//                                         boxShadow: getFieldShadow(isStatementFilled, errors.statement),
//                                     }}
//                                     placeholder="وصف المعاملة..."
//                                     disabled={loading}
//                                 />
//                                 {errors.statement && <p className="text-red-500 text-sm mt-1">{errors.statement}</p>}
//                             </div>

//                             {/* PERSON RECEIPT */}
//                             <div className="space-y-1">
//                                 <label className="block text-sm font-semibold text-gray-700">الشخص المستلم</label>
//                                 <input
//                                     ref={personReceiptRef}
//                                     type="text"
//                                     name="person_receipt"
//                                     value={formData.person_receipt}
//                                     onChange={handleChange}
//                                     onKeyDown={(e) => handleKeyDown(e, notesRef)}
//                                     className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                     style={{
//                                         borderTopColor: 'transparent',
//                                         borderBottomColor: 'white',
//                                         borderLeftColor: 'transparent',
//                                         borderRightColor: getFieldBorderColor(isPersonReceiptFilled, errors.person_receipt),
//                                         borderWidth: '2px',
//                                         borderStyle: 'solid',
//                                         boxShadow: getFieldShadow(isPersonReceiptFilled, errors.person_receipt),
//                                     }}
//                                     placeholder="اسم الشخص المستلم..."
//                                     disabled={loading}
//                                 />
//                             </div>

//                             {/* CHECK */}
//                             <div className="space-y-3 pt-2 border-t border-gray-200">
//                                 <div className="flex items-center gap-3">
//                                     <input
//                                         ref={checkToggleRef}
//                                         type="checkbox"
//                                         name="has_check"
//                                         checked={formData.has_check || isCheque}
//                                         onChange={handleChange}
//                                         disabled={loading || isCheque}
//                                         className="w-5 h-5 rounded-xs border-gray-300 text-[#a47d52] focus:ring-[#a47d52] disabled:cursor-not-allowed"
//                                     />
//                                     <label className="text-sm font-semibold text-gray-700">
//                                         يوجد شيك ؟
//                                         {isCheque && (
//                                             <span className="ml-2 text-xs text-[#a47d52] font-normal">
//                                                 (مطلوب لطريقة الدفع بالشيك)
//                                             </span>
//                                         )}
//                                     </label>
//                                 </div>

//                                 {(formData.has_check || isCheque) && (
//                                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pr-6 border-r-2 border-[#a47d52]/30 pl-2">
//                                         <div className="space-y-1">
//                                             <label className="block text-sm font-medium text-gray-600">رقم الشيك</label>
//                                             <input
//                                                 ref={checkNoRef}
//                                                 type="text"
//                                                 name="check_no"
//                                                 value={formData.check_no}
//                                                 onChange={handleChange}
//                                                 onKeyDown={(e) => handleKeyDown(e, checkBankRef)}
//                                                 className="w-full px-4 py-2 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                                 style={{
//                                                     borderTopColor: 'transparent',
//                                                     borderBottomColor: 'white',
//                                                     borderLeftColor: 'transparent',
//                                                     borderRightColor: formData.check_no ? '#a47d52' : '#ef4444',
//                                                     borderWidth: '2px',
//                                                     borderStyle: 'solid',
//                                                     boxShadow: formData.check_no
//                                                         ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                         : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                                 }}
//                                                 placeholder="رقم الشيك..."
//                                                 disabled={loading}
//                                             />
//                                             {errors.check_no && <p className="text-red-500 text-xs">{errors.check_no}</p>}
//                                         </div>
//                                         <div className="space-y-1">
//                                             <label className="block text-sm font-medium text-gray-600">بنك الشيك</label>
//                                             <select
//                                                 ref={checkBankRef}
//                                                 name="check_bank"
//                                                 value={formData.check_bank}
//                                                 onChange={handleChange}
//                                                 onKeyDown={(e) => handleKeyDown(e, checkDateRef)}
//                                                 className="w-full cursor-pointer px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                                 style={{
//                                                     borderTopColor: 'transparent',
//                                                     borderBottomColor: 'white',
//                                                     borderLeftColor: 'transparent',
//                                                     borderRightColor: getFieldBorderColor(!!formData.check_bank, errors.check_bank),
//                                                     borderWidth: '2px',
//                                                     borderStyle: 'solid',
//                                                     boxShadow: getFieldShadow(!!formData.check_bank, errors.check_bank),
//                                                 }}
//                                                 disabled={loading}
//                                             >
//                                                 <option value="">اختر البنك...</option>
//                                                 {banks.map((b) => (
//                                                     <option key={b.id} value={b.id}>{b.name}</option>
//                                                 ))}
//                                             </select>
//                                             {errors.check_bank && <p className="text-red-500 text-xs">{errors.check_bank}</p>}
//                                         </div>
//                                         <div className="space-y-1">
//                                             <label className="block text-sm font-medium text-gray-600">تاريخ الشيك</label>
//                                             <input
//                                                 ref={checkDateRef}
//                                                 type="date"
//                                                 name="check_date"
//                                                 value={formData.check_date}
//                                                 onChange={handleChange}
//                                                 onKeyDown={(e) => handleKeyDown(e, documentToggleRef)}
//                                                 className="w-full px-4 py-2 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                                 style={{
//                                                     borderTopColor: 'transparent',
//                                                     borderBottomColor: 'white',
//                                                     borderLeftColor: 'transparent',
//                                                     borderRightColor: formData.check_date ? '#a47d52' : '#ef4444',
//                                                     borderWidth: '2px',
//                                                     borderStyle: 'solid',
//                                                     boxShadow: formData.check_date
//                                                         ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                         : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                                 }}
//                                                 disabled={loading}
//                                             />
//                                             {errors.check_date && <p className="text-red-500 text-xs">{errors.check_date}</p>}
//                                         </div>
//                                     </div>
//                                 )}
//                             </div>

//                             {/* DOCUMENT */}
//                             <div className="space-y-3 pt-2 border-t border-gray-200">
//                                 <div className="flex items-center gap-3">
//                                     <input
//                                         ref={documentToggleRef}
//                                         type="checkbox"
//                                         name="has_document"
//                                         checked={formData.has_document}
//                                         onChange={handleChange}
//                                         disabled={loading}
//                                         className="w-5 h-5 rounded-xs border-gray-300 text-[#a47d52] focus:ring-[#a47d52]"
//                                     />
//                                     <label className="text-sm font-semibold text-gray-700">يوجد مستند ؟</label>
//                                 </div>

//                                 {formData.has_document && (
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-6 border-r-2 border-[#a47d52]/30 pl-2">
//                                         <div className="space-y-1">
//                                             <label className="block text-sm font-medium text-gray-600">رقم المستند</label>
//                                             <input
//                                                 ref={documentNoRef}
//                                                 type="text"
//                                                 name="document_no"
//                                                 value={formData.document_no}
//                                                 onChange={handleChange}
//                                                 onKeyDown={(e) => handleKeyDown(e, documentFileRef)}
//                                                 className="w-full px-4 py-2 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right"
//                                                 style={{
//                                                     borderTopColor: 'transparent',
//                                                     borderBottomColor: 'white',
//                                                     borderLeftColor: 'transparent',
//                                                     borderRightColor: formData.document_no ? '#a47d52' : '#ef4444',
//                                                     borderWidth: '2px',
//                                                     borderStyle: 'solid',
//                                                     boxShadow: formData.document_no
//                                                         ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                         : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                                 }}
//                                                 placeholder="رقم المستند..."
//                                                 disabled={loading}
//                                             />
//                                         </div>
//                                         <div className="space-y-1">
//                                             <label className="block text-sm font-medium text-gray-600">تحميل المستند</label>
//                                             <div className="relative">
//                                                 <input
//                                                     ref={documentFileRef}
//                                                     type="file"
//                                                     name="document"
//                                                     onChange={handleChange}
//                                                     onKeyDown={(e) => handleKeyDown(e, notesRef)}
//                                                     accept=".pdf,.jpg,.jpeg,.png"
//                                                     className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
//                                                     disabled={loading}
//                                                 />
//                                                 <div
//                                                     className="w-full px-4 py-2 bg-white rounded-xs shadow-sm flex items-center justify-between text-right"
//                                                     style={{
//                                                         borderTopColor: 'transparent',
//                                                         borderBottomColor: 'white',
//                                                         borderLeftColor: 'transparent',
//                                                         borderRightColor: formData.document ? '#a47d52' : '#ef4444',
//                                                         borderWidth: '2px',
//                                                         borderStyle: 'solid',
//                                                         boxShadow: formData.document
//                                                             ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                                             : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                                     }}
//                                                 >
//                                                     <span className={`text-sm ${formData.document ? 'text-[#a47d52]' : 'text-red-400'}`}>
//                                                         {formData.document
//                                                             ? formData.document.name
//                                                             : 'اختر ملف...'}
//                                                     </span>
//                                                     <FaUpload className={formData.document ? 'text-[#a47d52]' : 'text-red-400'} />
//                                                 </div>
//                                             </div>
//                                         </div>
//                                     </div>
//                                 )}
//                             </div>

//                             {/* NOTES */}
//                             <div className="space-y-1">
//                                 <label className="block text-sm font-semibold text-gray-700">ملاحظات</label>
//                                 <textarea
//                                     ref={notesRef}
//                                     name="notes"
//                                     value={formData.notes}
//                                     onChange={handleChange}
//                                     onKeyDown={(e) => handleKeyDown(e, submitButtonRef)}
//                                     rows="2"
//                                     className="w-full px-4 py-3 bg-white rounded-xs shadow-sm focus:outline-none transition-all duration-200 text-right resize-none"
//                                     style={{
//                                         borderTopColor: 'transparent',
//                                         borderBottomColor: 'white',
//                                         borderLeftColor: 'transparent',
//                                         borderRightColor: formData.notes ? '#a47d52' : '#ef4444',
//                                         borderWidth: '2px',
//                                         borderStyle: 'solid',
//                                         boxShadow: formData.notes
//                                             ? '0 0 0 3px rgba(164, 125, 82, 0.12)'
//                                             : '0 0 0 3px rgba(239, 68, 68, 0.08)',
//                                     }}
//                                     placeholder="ملاحظات إضافية..."
//                                     disabled={loading}
//                                 />
//                             </div>
//                         </>
//                     )}

//                     {/* BUTTONS */}
//                     <div className="flex flex-col-reverse sm:flex-row gap-3 pt-5 border-t border-slate-200 sticky bottom-0 bg-white/95 backdrop-blur-sm">
//                         {isEditMode ? (
//                             <button
//                                 type="submit"
//                                 disabled={loading}
//                                 className={`cursor-pointer flex-1 min-h-12 bg-[#1e3a8a] text-white px-6 py-3 rounded-xs font-bold shadow-md shadow-[#1e3a8a]/20 transition-all duration-200 hover:bg-[#172554] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 ${
//                                     loading ? 'opacity-70 cursor-not-allowed' : ''
//                                 }`}
//                             >
//                                 {loading ? (
//                                     <span className="flex items-center justify-center gap-2">
//                                         <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
//                                         جاري الحفظ...
//                                     </span>
//                                 ) : (
//                                     <span className="flex items-center justify-center gap-2">
//                                         <FaSave />
//                                         التالي
//                                     </span>
//                                 )}
//                             </button>
//                         ) : (
//                             <>
//                                 <button
//                                     ref={submitButtonRef}
//                                     type="submit"
//                                     disabled={loading}
//                                     className={`cursor-pointer flex-1 min-h-12 bg-[#1e3a8a] text-white px-6 py-3 rounded-xs font-bold shadow-md shadow-[#1e3a8a]/20 transition-all duration-200 hover:bg-[#172554] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 ${
//                                         loading ? 'opacity-70 cursor-not-allowed' : ''
//                                     }`}
//                                 >
//                                     {loading ? (
//                                         <span className="flex items-center justify-center gap-2">
//                                             <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
//                                             جاري الحفظ...
//                                         </span>
//                                     ) : (
//                                         <span className="flex items-center justify-center gap-2">
//                                             <FaSave />
//                                             حفظ
//                                         </span>
//                                     )}
//                                 </button>
//                                 <button
//                                     type="button"
//                                     onClick={handleClose}
//                                     className="cursor-pointer w-full sm:w-auto min-h-12 px-6 py-3 rounded-xs bg-white text-red-700 font-bold shadow-md shadow-[#1e3a8a]/20 transition-all duration-200 hover:bg-[#172554] hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
//                                     disabled={loading}
//                                 >
//                                     إلغاء
//                                 </button>
//                             </>
//                         )}
//                     </div>
//                 </form>
//             </div>
//         </div>
//     );
// };

// export default AddWithdraw;
