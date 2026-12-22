import React, { useState, useEffect, useMemo } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { MdDeleteForever } from 'react-icons/md';
import {
    FiSearch,
    FiGrid,
    FiList,
    FiRefreshCw,
    FiPlus,
    FiX,
} from 'react-icons/fi';
import AddBank from '../../components/ar/transactions/AddBank';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const Bank = () => {
    const [banks, setBanks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    // ✅ NEW: view mode + search
    const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchBanks();
    }, []);

    const fetchBanks = async () => {
        try {
            const token = localStorage.getItem('access_token');

            if (!token) {
                toast.error('يرجى تسجيل الدخول لعرض البنوك');
                setLoading(false);
                return;
            }

            const response = await fetch(`${BASE}/api/banks/`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
                } else {
                    toast.error('فشل تحميل البنوك');
                }
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            let banksData = [];
            if (data && Array.isArray(data)) {
                banksData = data;
            } else if (data && data.results && Array.isArray(data.results)) {
                banksData = data.results;
            } else {
                banksData = [];
            }

            const formattedData = banksData.map(bank => ({
                ...bank,
                balance: parseFloat(bank.balance) || 0,
                balance_opening: parseFloat(bank.balance_opening) || 0
            }));

            setBanks(formattedData);
            setLoading(false);
        } catch (err) {
            setError('فشل تحميل البنوك');
            setLoading(false);
            console.error('Error fetching banks:', err);
        }
    };

    const handleDeleteBank = async (id, name) => {
        if (!window.confirm(`هل أنت متأكد من حذف البنك "${name}"؟`)) {
            return;
        }

        setDeletingId(id);

        try {
            const token = localStorage.getItem('access_token');

            if (!token) {
                toast.error('يرجى تسجيل الدخول أولاً');
                setDeletingId(null);
                return;
            }

            const response = await fetch(`${BASE}/api/banks/${id}/delete/`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
                } else if (response.status === 404) {
                    toast.error('البنك غير موجود');
                } else {
                    toast.error('فشل حذف البنك');
                }
                setDeletingId(null);
                return;
            }

            setBanks(prev => prev.filter(bank => bank.id !== id));
            toast.success(`✅ تم حذف البنك "${name}" بنجاح!`);
            setDeletingId(null);

        } catch (err) {
            console.error('Error deleting bank:', err);
            toast.error('خطأ في الاتصال بالخادم');
            setDeletingId(null);
        }
    };

    const handleAddBank = () => {
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        fetchBanks();
    };

    const handleSelectBank = (id) => {
        toast.info('جاري تحميل تفاصيل البنك...');
    };

    const formatCurrency = (amount, currency = 'AED') => {
        const numAmount = parseFloat(amount);
        const safeAmount = isNaN(numAmount) ? 0 : numAmount;

        return new Intl.NumberFormat('ar-SA', {
            style: 'currency',
            currency: currency || 'AED',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(safeAmount);
    };

    /* --------------------------------------------------------
       ✅ Filtered list — search across name, account_number,
          iban, swift_code, and status
    -------------------------------------------------------- */
    const filteredBanks = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return banks;
        return banks.filter((b) => {
            const name = String(b.name || '').toLowerCase();
            const acc = String(b.account_number || '').toLowerCase();
            const iban = String(b.iban || '').toLowerCase();
            const swift = String(b.swift_code || '').toLowerCase();
            const status = b.is_active !== false ? 'نشط active' : 'غير نشط inactive';
            return (
                name.includes(q) ||
                acc.includes(q) ||
                iban.includes(q) ||
                swift.includes(q) ||
                status.includes(q)
            );
        });
    }, [banks, searchTerm]);

    const clearSearch = () => setSearchTerm('');

    /* --------------------------------------------------------
       LOADING
    -------------------------------------------------------- */
    if (loading) {
        return (
            <div className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-5 rtl">
                <div className="w-12 h-12 border-4 border-[#f0ebe5] border-t-[#a47d52] rounded-full animate-spin"></div>
                <p className="text-[#a47d52] text-lg font-extrabold">جاري تحميل البنوك...</p>
            </div>
        );
    }

    /* --------------------------------------------------------
       ERROR
    -------------------------------------------------------- */
    if (error) {
        return (
            <div className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-4 p-5 text-center rtl">
                <span className="text-5xl">⚠️</span>
                <p className="text-red-500 text-lg font-extrabold">{error}</p>
                <button
                    className="bg-[#a47d52] text-white px-8 py-3 rounded-lg font-extrabold transition-colors hover:bg-[#8a6a44]"
                    onClick={fetchBanks}
                >
                    إعادة المحاولة
                </button>
            </div>
        );
    }

    /* --------------------------------------------------------
       EMPTY STATE
    -------------------------------------------------------- */
    if (banks.length === 0) {
        return (
            <div className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-4 p-5 text-center rtl">
                <span className="text-6xl">🏦</span>
                <h3 className="text-2xl font-extrabold text-gray-800">لا توجد بنوك متاحة</h3>
                <p className="text-gray-600">لا توجد بنوك مكونة حالياً.</p>
                <button
                    className="bg-[#a47d52] cursor-pointer text-white px-8 py-3 rounded-lg font-extrabold transition-all hover:bg-[#8a6a44] hover:scale-105 active:scale-95 shadow-md"
                    onClick={handleAddBank}
                >
                    + إضافة بنك
                </button>
                {showModal && (
                    <AddBank onClose={handleCloseModal} onSuccess={fetchBanks} />
                )}
            </div>
        );
    }

    /* ============================================================
       CARD VIEW
    ============================================================ */
    const renderCardsView = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-7 max-w-7xl mx-auto">
            {filteredBanks.map((bank) => (
                <div
                    key={bank.id}
                    className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 hover:-translate-y-1 relative group flex flex-col"
                >
                    {/* Delete button */}
                    <button
                        onClick={() => handleDeleteBank(bank.id, bank.name)}
                        disabled={deletingId === bank.id}
                        className={`absolute cursor-pointer top-3 left-3 p-2 rounded-full transition-all duration-300 z-10 ${
                            deletingId === bank.id
                                ? 'bg-gray-300 cursor-not-allowed'
                                : 'bg-red-50 hover:bg-red-100 hover:scale-110 active:scale-95'
                        }`}
                        title="حذف البنك"
                    >
                        {deletingId === bank.id ? (
                            <svg className="animate-spin h-5 w-5 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                        ) : (
                            <MdDeleteForever className="text-red-500 text-2xl" />
                        )}
                    </button>

                    {/* Active badge (top-right) */}
                    <div className="absolute top-3 right-3 z-10">
                        <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold text-white tracking-wide shadow-sm ${
                                bank.is_active !== false ? 'bg-green-600' : 'bg-gray-400'
                            }`}
                        >
                            {bank.is_active !== false ? '✓ نشط' : '✗ غير نشط'}
                        </span>
                    </div>

                    <div className="p-5 md:p-6 pt-12 flex flex-col flex-1 items-center text-center">
                        {/* Icon */}
                        <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-[#f8f7f5] shadow-md flex items-center justify-center mb-4 border-b-2 border-[#a47d52] transition-all duration-300 group-hover:scale-105">
                            <span className="text-2xl md:text-3xl">🏦</span>
                        </div>

                        {/* Name */}
                        <h3 className="text-lg md:text-xl font-extrabold text-gray-800 mb-3 truncate w-full">
                            {bank.name}
                        </h3>

                        {/* Account Details */}
                        <div className="w-full space-y-2 mb-4 text-sm">
                            {bank.account_number && (
                                <div className="flex justify-between items-center border-b border-gray-100 pb-2 gap-2">
                                    <span className="text-xs text-gray-500 font-semibold shrink-0">رقم الحساب</span>
                                    <span className="font-bold text-gray-700 text-left truncate" title={bank.account_number}>
                                        {bank.account_number}
                                    </span>
                                </div>
                            )}
                            {bank.iban && (
                                <div className="flex justify-between items-center border-b border-gray-100 pb-2 gap-2">
                                    <span className="text-xs text-gray-500 font-semibold shrink-0">IBAN</span>
                                    <span className="font-bold text-gray-700 text-left truncate" dir="ltr" title={bank.iban}>
                                        {bank.iban}
                                    </span>
                                </div>
                            )}
                            {bank.swift_code && (
                                <div className="flex justify-between items-center border-b border-gray-100 pb-2 gap-2">
                                    <span className="text-xs text-gray-500 font-semibold shrink-0">SWIFT</span>
                                    <span className="font-bold text-gray-700 text-left truncate" dir="ltr" title={bank.swift_code}>
                                        {bank.swift_code}
                                    </span>
                                </div>
                            )}

                            {/* Balance highlight */}
                            <div className="bg-[#f8f7f5] rounded-lg p-3 mt-3 border border-[#a47d52]/20">
                                <p className="text-[10px] text-gray-500 font-bold mb-1">الرصيد الحالي</p>
                                <p className="text-base md:text-lg font-extrabold text-[#a47d52]" dir="ltr">
                                    {formatCurrency(bank.balance, bank.currency || 'AED')}
                                </p>
                            </div>

                            <div className="flex justify-between items-center pt-1">
                                <span className="text-xs text-gray-500 font-semibold">رصيد الافتتاح</span>
                                <span className="text-xs font-bold text-gray-600" dir="ltr">
                                    {formatCurrency(bank.balance_opening, bank.currency || 'AED')}
                                </span>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="w-full border-t border-gray-200 pt-4 mt-auto">
                            <button
                                className="w-full cursor-pointer bg-[#a47d52] shadow-md text-white py-2.5 px-4 rounded-lg font-extrabold text-sm transition-all duration-300 hover:bg-[#8a6a44] hover:scale-[1.02] active:scale-95"
                                onClick={() => handleSelectBank(bank.id)}
                            >
                                كشف حساب
                            </button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );

    /* ============================================================
       TABLE VIEW
    ============================================================ */
    const renderTableView = () => (
        <div className="max-w-7xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-right whitespace-nowrap">
                        <thead className="bg-[#f8f7f5] border-b border-gray-200">
                            <tr>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">#</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">اسم البنك</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">رقم الحساب</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">IBAN</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">SWIFT</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">الرصيد الحالي</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">رصيد الافتتاح</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">الحالة</th>
                                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredBanks.map((bank, index) => (
                                <tr
                                    key={bank.id}
                                    className="hover:bg-[#a47d52]/5 transition-colors duration-200"
                                >
                                    <td className="px-4 py-4 text-sm text-gray-500">{index + 1}</td>
                                    <td className="px-4 py-4 text-sm font-extrabold text-gray-800">
                                        <div className="flex items-center gap-2">
                                            <span className="w-8 h-8 rounded-full bg-[#f8f7f5] border-b-2 border-[#a47d52] flex items-center justify-center text-base shrink-0">
                                                🏦
                                            </span>
                                            <span className="truncate max-w-[180px]">{bank.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-sm text-gray-700 font-mono" dir="ltr">
                                        {bank.account_number || '—'}
                                    </td>
                                    <td className="px-4 py-4 text-sm text-gray-700 font-mono" dir="ltr">
                                        {bank.iban || '—'}
                                    </td>
                                    <td className="px-4 py-4 text-sm text-gray-700 font-mono" dir="ltr">
                                        {bank.swift_code || '—'}
                                    </td>
                                    <td className="px-4 py-4 text-sm font-extrabold text-[#a47d52]" dir="ltr">
                                        {formatCurrency(bank.balance, bank.currency || 'AED')}
                                    </td>
                                    <td className="px-4 py-4 text-sm font-bold text-gray-600" dir="ltr">
                                        {formatCurrency(bank.balance_opening, bank.currency || 'AED')}
                                    </td>
                                    <td className="px-4 py-4 text-sm text-center">
                                        <span
                                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold text-white ${
                                                bank.is_active !== false ? 'bg-green-600' : 'bg-gray-400'
                                            }`}
                                        >
                                            {bank.is_active !== false ? 'نشط' : 'غير نشط'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <div className="flex justify-center gap-1.5">
                                            <button
                                                onClick={() => handleSelectBank(bank.id)}
                                                className="cursor-pointer bg-[#a47d52] shadow-sm text-white py-1.5 px-3 rounded-md font-extrabold text-xs transition-all duration-200 hover:bg-[#8a6a44] hover:scale-105 active:scale-95"
                                                title="كشف حساب"
                                            >
                                                كشف حساب
                                            </button>
                                            <button
                                                onClick={() => handleDeleteBank(bank.id, bank.name)}
                                                disabled={deletingId === bank.id}
                                                className={`cursor-pointer p-1.5 rounded-md transition-all duration-200 ${
                                                    deletingId === bank.id
                                                        ? 'bg-gray-200 cursor-not-allowed'
                                                        : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                                                }`}
                                                title="حذف البنك"
                                            >
                                                {deletingId === bank.id ? (
                                                    <svg className="animate-spin h-4 w-4 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                    </svg>
                                                ) : (
                                                    <MdDeleteForever size={18} />
                                                )}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    /* ============================================================
       RENDER
    ============================================================ */
    return (
        <div className="min-h-screen bg-[#f8f7f5] py-6 px-3 sm:py-8 sm:px-4 md:py-10 md:px-6 lg:py-6 lg:px-8 rtl">
            <ToastContainer position="top-center" autoClose={3000} rtl theme="light" />

            {/* ================= HEADER ================= */}
            <div className="max-w-7xl mx-auto mb-5 sm:mb-6 md:mb-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-5 md:p-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="w-full md:w-auto text-center md:text-right">
                        <div className="flex items-center justify-center md:justify-start gap-3">
                            <span className="w-1.5 h-8 sm:h-10 rounded-full bg-[#a47d52] shrink-0" />
                            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#a47d52] tracking-wide">
                                البنوك
                            </h2>
                        </div>
                        <p className="text-xs sm:text-sm md:text-base text-gray-500 mt-1.5">
                            إدارة البنوك الخاصة بشركة بروكر سيتي
                        </p>
                    </div>

                    <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <button
                            className="flex items-center justify-center gap-2 bg-[#a47d52] cursor-pointer text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg font-extrabold text-sm transition-all duration-300 hover:bg-[#8a6a44] hover:shadow-md hover:scale-[1.02] active:scale-95 whitespace-nowrap w-full sm:w-auto"
                            onClick={handleAddBank}
                        >
                            <FiPlus size={16} />
                            إضافة بنك
                        </button>
                        <button
                            onClick={fetchBanks}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 bg-gray-100 text-gray-600 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg font-bold transition-all duration-300 hover:bg-gray-200 disabled:opacity-50 w-full sm:w-auto"
                            title="تحديث"
                        >
                            <FiRefreshCw size={15} />
                            تحديث
                        </button>
                    </div>
                </div>
            </div>

            {/* ================= SEARCH + VIEW TOGGLE ================= */}
            <div className="max-w-7xl mx-auto mb-5 sm:mb-6">
                <div className="flex flex-col md:flex-row gap-3 sm:gap-4 items-stretch md:items-center">
                    {/* Search */}
                    <div className="relative flex-1">
                        <FiSearch
                            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-400"
                            size={18}
                        />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="بحث باسم البنك، رقم الحساب، IBAN، SWIFT، الحالة..."
                            className="w-full bg-white border border-gray-200 border-r-4 border-r-[#a47d52] rounded-lg py-3 pr-10 sm:pr-11 pl-9 sm:pl-10 outline-none focus:ring-2 focus:ring-[#a47d52]/20 focus:border-[#a47d52] text-sm text-right transition-all"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={clearSearch}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                                title="مسح البحث"
                            >
                                <FiX size={16} />
                            </button>
                        )}
                    </div>

                    {/* View toggle */}
                    <div className="flex bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm shrink-0">
                        <button
                            type="button"
                            onClick={() => setViewMode('cards')}
                            className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${
                                viewMode === 'cards'
                                    ? 'bg-[#a47d52] text-white shadow-md'
                                    : 'text-gray-600 hover:bg-gray-50'
                            }`}
                            title="عرض البطاقات"
                        >
                            <FiGrid size={16} />
                            <span className="hidden sm:inline">بطاقات</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg font-bold text-sm transition-all duration-300 cursor-pointer ${
                                viewMode === 'table'
                                    ? 'bg-[#a47d52] text-white shadow-md'
                                    : 'text-gray-600 hover:bg-gray-50'
                            }`}
                            title="عرض الجدول"
                        >
                            <FiList size={16} />
                            <span className="hidden sm:inline">جدول</span>
                        </button>
                    </div>
                </div>

                {/* Results summary */}
                <div className="mt-3 text-xs sm:text-sm text-gray-500 flex items-center gap-2">
                    <span>
                        عرض <b className="text-[#a47d52]">{filteredBanks.length}</b> من إجمالي{' '}
                        <b className="text-[#a47d52]">{banks.length}</b> بنك
                    </span>
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={clearSearch}
                            className="text-red-500 hover:underline cursor-pointer text-xs"
                        >
                            مسح البحث
                        </button>
                    )}
                </div>
            </div>

            {/* ================= CONTENT ================= */}
            {filteredBanks.length === 0 ? (
                <div className="max-w-7xl mx-auto">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 text-center py-16 sm:py-20 px-4">
                        <FiSearch className="mx-auto text-gray-300 mb-4" size={50} />
                        <p className="text-gray-500 text-base sm:text-lg font-bold">
                            لا توجد نتائج مطابقة
                        </p>
                        <p className="text-gray-400 text-xs sm:text-sm mt-2">
                            جرب تعديل كلمة البحث أو مسحها
                        </p>
                        <button
                            onClick={clearSearch}
                            className="mt-5 bg-[#a47d52] text-white px-6 py-2.5 rounded-lg font-bold hover:bg-[#8a6a44] transition-colors cursor-pointer"
                        >
                            مسح البحث
                        </button>
                    </div>
                </div>
            ) : viewMode === 'cards' ? (
                renderCardsView()
            ) : (
                renderTableView()
            )}

            {/* ================= MODAL ================= */}
            {showModal && (
                <AddBank
                    onClose={handleCloseModal}
                    onSuccess={(data) => {
                        console.log('New bank added:', data);
                        setBanks(prev => [...prev, data]);
                        fetchBanks();
                    }}
                />
            )}
        </div>
    );
};

export default Bank;



// import React, { useState, useEffect } from 'react';
// import { toast } from 'react-toastify';
// import 'react-toastify/dist/ReactToastify.css';
// import { MdDeleteForever } from 'react-icons/md';
// import AddBank from '../../components/ar/transactions/AddBank';

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// const Bank = () => {
//     const [banks, setBanks] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [showModal, setShowModal] = useState(false);
//     const [deletingId, setDeletingId] = useState(null);

//     useEffect(() => {
//         fetchBanks();
//     }, []);

//     const fetchBanks = async () => {
//         try {
//             const token = localStorage.getItem('access_token');
            
//             if (!token) {
//                 toast.error('يرجى تسجيل الدخول لعرض البنوك');
//                 setLoading(false);
//                 return;
//             }

//             const response = await fetch(
//                 `${BASE}/api/banks/`,
//                 {
//                     method: "GET",
//                     headers: {
//                         "Content-Type": "application/json",
//                         "Authorization": `Bearer ${token}`
//                     }
//                 }
//             );

//             if (!response.ok) {
//                 if (response.status === 401) {
//                     toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
//                 } else {
//                     toast.error('فشل تحميل البنوك');
//                 }
//                 throw new Error(`HTTP error! status: ${response.status}`);
//             }

//             const data = await response.json();
//             console.log('Fetched banks data:', data);
            
//             // Check if data is paginated (has results array) or direct array
//             let banksData = [];
//             if (data && Array.isArray(data)) {
//                 banksData = data;
//             } else if (data && data.results && Array.isArray(data.results)) {
//                 banksData = data.results;
//             } else {
//                 banksData = [];
//             }
            
//             // Ensure each bank has proper values
//             const formattedData = banksData.map(bank => ({
//                 ...bank,
//                 balance: parseFloat(bank.balance) || 0,
//                 balance_opening: parseFloat(bank.balance_opening) || 0
//             }));
            
//             console.log('Formatted banks:', formattedData);
//             setBanks(formattedData);
//             setLoading(false);
//         } catch (err) {
//             setError('فشل تحميل البنوك');
//             setLoading(false);
//             console.error('Error fetching banks:', err);
//         }
//     };

//     const handleDeleteBank = async (id, name) => {
//         if (!window.confirm(`هل أنت متأكد من حذف البنك "${name}"؟`)) {
//             return;
//         }

//         setDeletingId(id);
        
//         try {
//             const token = localStorage.getItem('access_token');
            
//             if (!token) {
//                 toast.error('يرجى تسجيل الدخول أولاً');
//                 setDeletingId(null);
//                 return;
//             }

//             const response = await fetch(
//                 `${BASE}/api/banks/${id}/delete/`,
//                 {
//                     method: "DELETE",
//                     headers: {
//                         "Content-Type": "application/json",
//                         "Authorization": `Bearer ${token}`
//                     }
//                 }
//             );

//             if (!response.ok) {
//                 if (response.status === 401) {
//                     toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
//                 } else if (response.status === 404) {
//                     toast.error('البنك غير موجود');
//                 } else {
//                     toast.error('فشل حذف البنك');
//                 }
//                 setDeletingId(null);
//                 return;
//             }

//             setBanks(prev => prev.filter(bank => bank.id !== id));
//             toast.success(`✅ تم حذف البنك "${name}" بنجاح!`);
//             setDeletingId(null);

//         } catch (err) {
//             console.error('Error deleting bank:', err);
//             toast.error('خطأ في الاتصال بالخادم');
//             setDeletingId(null);
//         }
//     };

//     const handleAddBank = () => {
//         setShowModal(true);
//     };

//     const handleCloseModal = () => {
//         setShowModal(false);
//         fetchBanks();
//     };

//     const handleSelectBank = (id) => {
//         console.log('View bank:', id);
//         toast.info('جاري تحميل تفاصيل البنك...');
//     };

//     const handleDeposit = (id) => {
//         console.log('Deposit to bank:', id);
//         toast.info('جاري فتح نموذج الإيداع...');
//     };

//     const handleWithdraw = (id) => {
//         console.log('Withdraw from bank:', id);
//         toast.info('جاري فتح نموذج السحب...');
//     };

//     const formatCurrency = (amount, currency = 'AED') => {
//         const numAmount = parseFloat(amount);
//         const safeAmount = isNaN(numAmount) ? 0 : numAmount;
        
//         return new Intl.NumberFormat('ar-SA', {
//             style: 'currency',
//             currency: currency || 'AED',
//             minimumFractionDigits: 2,
//             maximumFractionDigits: 2
//         }).format(safeAmount);
//     };

//     if (loading) {
//         return (
//             <div className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-5 rtl">
//                 <div className="w-12 h-12 border-4 border-[#f0ebe5] border-t-[#a47d52] rounded-full animate-spin"></div>
//                 <p className="text-[#a47d52] text-lg font-extrabold">جاري تحميل البنوك...</p>
//             </div>
//         );
//     }

//     if (error) {
//         return (
//             <div className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-4 p-5 text-center rtl">
//                 <span className="text-5xl">⚠️</span>
//                 <p className="text-red-500 text-lg font-extrabold">{error}</p>
//                 <button 
//                     className="bg-[#a47d52] text-white px-8 py-3 rounded-full font-extrabold transition-colors hover:bg-[#8a6a44]"
//                     onClick={fetchBanks}
//                 >
//                     إعادة المحاولة
//                 </button>
//             </div>
//         );
//     }

//     if (banks.length === 0) {
//         return (
//             <div className="min-h-screen bg-[#f8f7f5] flex flex-col justify-center items-center gap-4 p-5 text-center rtl">
//                 <span className="text-6xl">🏦</span>
//                 <h3 className="text-2xl font-extrabold text-gray-800">لا توجد بنوك متاحة</h3>
//                 <p className="text-gray-600">لا توجد بنوك مكونة حالياً.</p>
//                 <button 
//                     className="bg-[#a47d52] cursor-pointer text-white px-8 py-3 rounded-full font-extrabold transition-colors hover:bg-[#8a6a44] hover:scale-105 active:scale-95"
//                     onClick={handleAddBank}
//                 >
//                     إضافة بنك
//                 </button>
//                 {showModal && (
//                     <AddBank 
//                         onClose={handleCloseModal}
//                         onSuccess={fetchBanks}
//                     />
//                 )}
//             </div>
//         );
//     }

//     return (
//         <div className="min-h-screen bg-[#f8f7f5] py-10 px-5 md:py-12 md:px-8 lg:py-5 lg:px-0 rtl">
//             {/* Header with Add Button */}
//             <div className="flex flex-col sm:flex-row justify-between items-center max-w-full mx-auto px-4 md:px-3 mb-8 md:mb-10 lg:mb-12 gap-4 lg:shadow-lg">
//                 <div className="text-center sm:text-right">
//                     <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-800 tracking-wide">
//                         البنوك
//                     </h2>
//                     <p className="text-base md:text-lg text-gray-600 mt-1">
//                           اداره البنوك الخاصة بشركة بروكر سيتي
//                     </p>
//                 </div>
//                 <button 
//                     className="bg-[#a47d52] cursor-pointer text-white px-6 md:px-8 py-3 rounded-sm font-extrabold text-sm md:text-base uppercase tracking-wide transition-all duration-300 hover:bg-[#8a6a44] hover:scale-105 hover:shadow-lg active:scale-95 whitespace-nowrap"
//                     onClick={handleAddBank}
//                 >
//                     + إضافة بنك
//                 </button>
//             </div>
            
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8 max-w-7xl mx-auto px-4 md:px-6">
//                 {banks.map((bank) => (
//                     <div 
//                         key={bank.id} 
//                         className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 hover:-translate-y-1 relative group"
//                     >
//                         {/* Delete Button */}
//                         <button
//                             onClick={() => handleDeleteBank(bank.id, bank.name)}
//                             disabled={deletingId === bank.id}
//                             className={`absolute cursor-pointer top-3 left-3 p-2 rounded-full transition-all duration-300 z-10
//                                 ${deletingId === bank.id 
//                                     ? 'bg-gray-300 cursor-not-allowed' 
//                                     : 'bg-red-50 hover:bg-red-100 hover:scale-110 active:scale-95'
//                                 }`}
//                             title="حذف البنك"
//                         >
//                             {deletingId === bank.id ? (
//                                 <svg className="animate-spin h-5 w-5 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
//                                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
//                                 </svg>
//                             ) : (
//                                 <MdDeleteForever className="text-red-500 text-2xl" />
//                             )}
//                         </button>

//                         <div className="p-6 md:p-8 flex flex-col items-center text-center">
//                             {/* Icon */}
//                             <div className="w-20 h-20 rounded-full bg-[#f8f7f5] shadow-xl flex items-center justify-center mb-5 border-b-2 border-[#a47d52] transition-all duration-300 group-hover:bg-[#f8f7f5] group-hover:border-[#a47d52]">
//                                 <span className="text-3xl transition-colors duration-300">
//                                     🏦
//                                 </span>
//                             </div>
                            
//                             {/* Name */}
//                             <h3 className="text-xl font-extrabold text-gray-800 mb-2">
//                                 {bank.name}
//                             </h3>
                            
//                             {/* Account Details */}
//                             <div className="w-full space-y-2 mb-4">
//                                 {bank.account_number && (
//                                     <div className="flex justify-between items-center border-b border-gray-100 pb-2">
//                                         <span className="text-sm text-gray-500 font-semibold">رقم الحساب</span>
//                                         <span className="text-sm font-bold text-gray-700">
//                                             {bank.account_number}
//                                         </span>
//                                     </div>
//                                 )}
//                                 {bank.iban && (
//                                     <div className="flex justify-between items-center border-b border-gray-100 pb-2">
//                                         <span className="text-sm text-gray-500 font-semibold">IBAN</span>
//                                         <span className="text-sm font-bold text-gray-700">
//                                             {bank.iban}
//                                         </span>
//                                     </div>
//                                 )}
//                                 {bank.swift_code && (
//                                     <div className="flex justify-between items-center border-b border-gray-100 pb-2">
//                                         <span className="text-sm text-gray-500 font-semibold">SWIFT</span>
//                                         <span className="text-sm font-bold text-gray-700">
//                                             {bank.swift_code}
//                                         </span>
//                                     </div>
//                                 )}
//                                 <div className="flex justify-between items-center border-b border-gray-100 pb-2">
//                                     <span className="text-sm text-gray-500 font-semibold">الرصيد الحالي</span>
//                                     <span className="text-lg font-extrabold text-[#a47d52]">
//                                         {formatCurrency(bank.balance, bank.currency || 'AED')}
//                                     </span>
//                                 </div>
//                                 <div className="flex justify-between items-center">
//                                     <span className="text-sm text-gray-500 font-semibold">رصيد الافتتاح</span>
//                                     <span className="text-sm font-bold text-gray-700">
//                                         {formatCurrency(bank.balance_opening, bank.currency || 'AED')}
//                                     </span>
//                                 </div>
//                             </div>
                            
//                             {/* Status */}
//                             <div className="mb-2 md:mb-10 w-full mt-5">
//                                 <span 
//                                     className={`inline-block px-4 py-1.5 rounded-full text-xs font-extrabold text-white tracking-wide ${
//                                         bank.is_active !== false ? 'bg-green-600' : 'bg-gray-300'
//                                     }`}
//                                 >
//                                     {bank.is_active !== false ? '✓ نشط' : '✗ غير نشط'}
//                                 </span>
//                             </div>
                            
//                             {/* Action Buttons */}
//                             <div className="flex flex-col sm:flex-row gap-2 w-full border-t border-gray-300 pt-5">
//                                 <button 
//                                     className="flex-1 cursor-pointer bg-[#a47d52] shadow-lg text-white py-2.5 px-4 rounded-xs font-extrabold text-sm transition-all duration-300 hover:bg-[#8a6a44] hover:scale-105 active:scale-95"
//                                     onClick={() => handleSelectBank(bank.id)}
//                                 >
//                                     كشف حساب
//                                 </button>
//                                 {/* <button 
//                                     className="flex-1 bg-green-600 text-white py-2.5 px-4 rounded-full font-extrabold text-sm transition-all duration-300 hover:bg-green-700 hover:scale-105 active:scale-95"
//                                     onClick={() => handleDeposit(bank.id)}
//                                 >
//                                     إيداع
//                                 </button>
//                                 <button 
//                                     className="flex-1 bg-red-600 text-white py-2.5 px-4 rounded-full font-extrabold text-sm transition-all duration-300 hover:bg-red-700 hover:scale-105 active:scale-95"
//                                     onClick={() => handleWithdraw(bank.id)}
//                                 >
//                                     سحب
//                                 </button> */}
//                             </div>
//                         </div>
//                     </div>
//                 ))}
//             </div>

//             {/* Modal */}
//             {showModal && (
//                 <AddBank 
//                     onClose={handleCloseModal}
//                     onSuccess={(data) => {
//                         console.log('New bank added:', data);
//                         setBanks(prev => [...prev, data]);
//                         fetchBanks();
//                     }}
//                 />
//             )}
//         </div>
//     );
// };



// export default Bank;