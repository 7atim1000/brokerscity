import React, { useState, useEffect, useMemo } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import AddDeposit from '../../components/ar/transactions/AddDeposit';
import AddWithdraw from '../../components/ar/transactions/AddWithdraw';
import AddBulkTransaction from '../../components/ar/transactions/AddBulkTransaction';

import TransactionDetails from '../../components/ar/transactions/TransactionDetails';
import { BiSolidShow } from 'react-icons/bi';
import { MdDeleteForever, MdAccountBalanceWallet } from 'react-icons/md';
import { FaFilePdf, FaFileExcel, FaRotateRight, FaMagnifyingGlass, FaFileSignature } from 'react-icons/fa6';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import ExcelJS from 'exceljs';
import logogo from '../../assets/images/logogo-removebg.png';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
const COMPANY_NAME_EN = 'Broker City Properties';
const COMPANY_NAME_AR = 'بروكر سيتي العقارية';

// =============================================================
// PAYMENT METHOD LABELS
// =============================================================
const PAYMENT_METHOD_LABELS = {
    bank_transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
    cash: { ar: 'نقدي', en: 'Cash' },
    card: { ar: 'بطاقة', en: 'Card' },
    wallet: { ar: 'محفظة', en: 'Wallet' },
    cheque: { ar: 'شيك', en: 'Cheque' },
};

// =============================================================
// FORMATTERS
// =============================================================
const renderAccountValue = (value) => {
    if (!value) return '-';
    return <span className="inline-flex items-center px-2.5 py-0.5 rounded-sm text-xs font-medium text-[#1e3a8a]">{value}</span>;
};

const formatMoney = (value) => (parseFloat(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value) => {
    if (!value) return '-';
    try {
        const d = new Date(value);
        if (isNaN(d.getTime())) return value;
        const day = String(d.getDate()).padStart(2, '0');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${day}/${monthNames[d.getMonth()]}/${d.getFullYear()}`;
    } catch { return value; }
};

const buildMonthOptions = (knownMonths = [], yearsBack = 5) => {
    const set = new Set();
    const now = new Date();
    const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    for (let i = 0; i <= yearsBack * 12; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        set.add(fmt(d));
    }
    (knownMonths || []).forEach((m) => { if (m && /^\d{4}-\d{2}$/.test(m)) set.add(m); });
    const arr = Array.from(set).sort((a, b) => (a < b ? 1 : -1));
    return arr.map((value) => {
        const [y, m] = value.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'short', year: 'numeric' });
        return { value, label };
    });
};

// =============================================================
// COMPONENT
// =============================================================
const Transaction = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showAddWithdrawModal, setShowAddWithdrawModal] = useState(false);
    const [showAddDepositModal, setShowAddDepositModal] = useState(false);
    const [showBulkTransactionModal, setShowBulkTransactionModal] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState(null);

    const [transactionToDelete, setTransactionToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterPaymentMethod, setFilterPaymentMethod] = useState('');
    const [filterDateFrom, setFilterDateFrom] = useState('');
    const [filterDateTo, setFilterDateTo] = useState('');
    const [filterMonth, setFilterMonth] = useState('');
    const [error, setError] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTransactionId, setSelectedTransactionId] = useState(null);

    const [printData, setPrintData] = useState([]);
    const [isExporting, setIsExporting] = useState(false);
    const [pendingExportAction, setPendingExportAction] = useState(null);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [isGeneratingExcel, setIsGeneratingExcel] = useState(false);

    const monthOptions = useMemo(() => {
        const known = transactions.map((t) => t.transaction_month).filter(Boolean);
        return buildMonthOptions(known, 5);
    }, [transactions]);

    const handleViewTransaction = (id) => { setSelectedTransactionId(id); setIsModalOpen(true); };
    const handleCloseModal = () => { setIsModalOpen(false); setSelectedTransactionId(null); };

    // =========================================================
    // QUERY BUILDER
    // =========================================================
    const buildQuery = ({ page, size }) => {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('page_size', String(size));
        if (searchTerm) params.set('search', searchTerm);
        if (filterType) params.set('transaction_type', filterType);
        if (filterPaymentMethod) params.set('payment_method', filterPaymentMethod);
        if (filterMonth) {
            params.set('transaction_month', filterMonth);
        } else {
            if (filterDateFrom) params.set('transaction_date_after', filterDateFrom);
            if (filterDateTo) params.set('transaction_date_before', filterDateTo);
        }
        return `${BASE}/api/transactions/?${params.toString()}`;
    };

    // =========================================================
    // FETCHERS
    // =========================================================
    const fetchTransactions = async (page = 1) => {
        setLoading(true);
        setError('');
        try {
            const token = localStorage.getItem('access_token');
            if (!token) { toast.error('يرجى تسجيل الدخول لعرض المعاملات'); setLoading(false); return; }

            if (!filterMonth && filterDateFrom && filterDateTo && filterDateFrom > filterDateTo) {
                toast.error('تاريخ "من" يجب أن يكون قبل أو يساوي تاريخ "إلى"');
                setTransactions([]);
                setTotalCount(0);
                setTotalPages(0);
                setLoading(false);
                return;
            }

            const url = buildQuery({ page, size: pageSize });
            const response = await fetch(url, { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } });
            if (!response.ok) {
                if (response.status === 401) toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
                else toast.error('فشل تحميل المعاملات');
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const sortDesc = (rows) => [...rows].sort((a, b) => {
                const d = new Date(b.transaction_date) - new Date(a.transaction_date);
                if (d !== 0) return d;
                return (b.id || 0) - (a.id || 0);
            });
            if (data?.results && Array.isArray(data.results)) {
                setTransactions(sortDesc(data.results));
                setTotalCount(data.count || 0);
                setTotalPages(Math.ceil((data.count || 0) / pageSize));
            } else if (Array.isArray(data)) {
                setTransactions(sortDesc(data));
                setTotalCount(data.length);
                setTotalPages(Math.ceil(data.length / pageSize));
            } else {
                setTransactions([]); setTotalCount(0); setTotalPages(0);
            }
        } catch (err) {
            setError('فشل تحميل المعاملات');
            console.error(err);
            toast.error('❌ حدث خطأ أثناء جلب المعاملات');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const t = setTimeout(() => {
            if (currentPage === 1) fetchTransactions(1);
            else setCurrentPage(1);
        }, 500);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchTerm, filterType, filterPaymentMethod, filterDateFrom, filterDateTo, filterMonth]);

    useEffect(() => { fetchTransactions(currentPage); /* eslint-disable-next-line */ }, [currentPage]);
    useEffect(() => { fetchTransactions(1); /* eslint-disable-next-line */ }, []);

    useEffect(() => {
        if (isExporting || printData.length === 0 || !pendingExportAction) return;
        if (pendingExportAction === 'pdf') {
            const t = setTimeout(() => generatePdf().finally(() => setPendingExportAction(null)), 200);
            return () => clearTimeout(t);
        }
        if (pendingExportAction === 'excel') {
            const t = setTimeout(() => generateExcel().finally(() => setPendingExportAction(null)), 50);
            return () => clearTimeout(t);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isExporting, printData, pendingExportAction]);

    // =========================================================
    // ACTIONS
    // =========================================================
    const handleDelete = (id) => setTransactionToDelete(id);

    const confirmDelete = async () => {
        if (!transactionToDelete) return;
        try {
            setIsDeleting(true);
            const token = localStorage.getItem('access_token');
            if (!token) { toast.error('يرجى تسجيل الدخول'); return; }
            const response = await fetch(`${BASE}/api/transactions/${transactionToDelete}/delete/`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            toast.success('✅ تم حذف المعاملة بنجاح');
            setTransactionToDelete(null);
            fetchTransactions(currentPage);
        } catch (err) {
            console.error(err);
            toast.error('❌ حدث خطأ أثناء حذف المعاملة');
        } finally {
            setIsDeleting(false);
        }
    };

    const handleUpdate = (transaction) => {
        setSelectedTransaction(transaction);
        if (transaction.transaction_type === 'deposit') setShowAddDepositModal(true);
        else if (transaction.transaction_type === 'withdraw') setShowAddWithdrawModal(true);
        else toast.error('نوع المعاملة غير معروف');
    };

    const handleModalClose = () => {
        setShowAddDepositModal(false);
        setShowAddWithdrawModal(false);
        setSelectedTransaction(null);
        fetchTransactions(currentPage);
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setFilterType('');
        setFilterPaymentMethod('');
        setFilterDateFrom('');
        setFilterDateTo('');
        setFilterMonth('');
        setCurrentPage(1);
    };

    const fetchFullDatasetForExport = async () => {
        const token = localStorage.getItem('access_token');
        if (!token) { toast.error('يرجى تسجيل الدخول'); return null; }
        const url = buildQuery({ page: 1, size: 100000 });
        const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const rows = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
        return [...rows].sort((a, b) => new Date(a.transaction_date) - new Date(b.transaction_date));
    };

    const handleDownloadPdf = async () => {
        try {
            setIsExporting(true); setPendingExportAction('pdf');
            const sorted = await fetchFullDatasetForExport();
            if (sorted) setPrintData(sorted);
            else setPendingExportAction(null);
        } catch { toast.error('❌ تعذر تجهيز ملف PDF'); setPendingExportAction(null); }
        finally { setIsExporting(false); }
    };

    const handleDownloadExcel = async () => {
        try {
            setIsExporting(true); setPendingExportAction('excel');
            const sorted = await fetchFullDatasetForExport();
            if (sorted) setPrintData(sorted);
            else setPendingExportAction(null);
        } catch { toast.error('❌ تعذر تجهيز ملف Excel'); setPendingExportAction(null); }
        finally { setIsExporting(false); }
    };

    // =========================================================
    // PDF
    // =========================================================
    const generatePdf = async () => {
        const element = document.querySelector('.print-area');
        if (!element) return;
        try {
            setIsGeneratingPdf(true);
            await new Promise((r) => setTimeout(r, 100));
            const canvas = await html2canvas(element, { scale: 4, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: element.scrollWidth, windowHeight: element.scrollHeight });
            const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            const margin = 6;
            const usableW = pageW - margin * 2;
            const usableH = pageH - margin * 2;
            const imgW = usableW;
            const imgH = (canvas.height * imgW) / canvas.width;
            const pages = Math.ceil(imgH / usableH);
            for (let p = 0; p < pages; p++) {
                if (p > 0) pdf.addPage();
                const srcY = (p * usableH * canvas.width) / imgW;
                const srcH = Math.min((usableH * canvas.width) / imgW, canvas.height - srcY);
                const slice = document.createElement('canvas');
                slice.width = canvas.width;
                slice.height = srcH;
                slice.getContext('2d').drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);
                const sliceData = slice.toDataURL('image/jpeg', 0.95);
                const sliceH = (srcH * imgW) / canvas.width;
                pdf.addImage(sliceData, 'JPEG', margin, margin, imgW, sliceH, undefined, 'FAST');
            }
            pdf.save(`Broker_City_Transactions_${new Date().toISOString().slice(0, 10)}.pdf`);
        } catch (err) { console.error(err); toast.error('❌ تعذر إنشاء ملف PDF'); }
        finally { setIsGeneratingPdf(false); }
    };

    // =========================================================
    // EXCEL
    // =========================================================
    const generateExcel = async () => {
        try {
            setIsGeneratingExcel(true);
            const wb = new ExcelJS.Workbook();
            wb.creator = COMPANY_NAME_EN;
            wb.created = new Date();
            const sheet = wb.addWorksheet('Transactions', { views: [{ rightToLeft: false }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
            const columnWidths = [10, 13, 16, 24, 34, 18, 18, 14, 14, 16];
            sheet.columns = columnWidths.map((w) => ({ width: w }));
            const columnCount = columnWidths.length;
            const thinBorder = { top: { style: 'thin', color: { argb: 'FFCCCCCC' } }, left: { style: 'thin', color: { argb: 'FFCCCCCC' } }, bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } }, right: { style: 'thin', color: { argb: 'FFCCCCCC' } } };

            sheet.mergeCells(1, 1, 1, columnCount);
            const titleRow = sheet.getRow(1);
            titleRow.height = 56;
            const titleCell = titleRow.getCell(1);
            titleCell.value = `${COMPANY_NAME_EN} — ${COMPANY_NAME_AR}\nAccounting Worksheet — ورقة عمل المحاسبة`;
            titleCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            titleCell.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
            titleCell.border = thinBorder;

            try {
                const logoResponse = await fetch(logogo);
                const logoBuffer = await logoResponse.arrayBuffer();
                const imageId = wb.addImage({ buffer: logoBuffer, extension: 'jpeg' });
                sheet.addImage(imageId, { tl: { col: 0.1, row: 0.1 }, ext: { width: 56, height: 56 } });
            } catch (e) { console.warn('logo skipped', e); }

            const headerRow = sheet.addRow(['Serial No.\nتسلسلي', 'Date\nالتاريخ', 'Voucher No.\nرقم السند', 'Invoice/Receipt No\nرقم الفاتوره / الايصال', 'Recipient / Beneficiary\nالمستلم / المستفيد', 'Description\nالبيان', 'To Account\nتم التحويل الى حساب', 'Income\nالدخل', 'Expense\nالمصروف', 'Balance\nالرصيد']);
            headerRow.height = 34;
            headerRow.eachCell((cell) => {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9E6E1' } };
                cell.font = { bold: true, color: { argb: 'FFA47D52' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cell.border = thinBorder;
            });

            printRows.forEach((t, idx) => {
                const row = sheet.addRow([idx + 1, formatDate(t.transaction_date), t.transaction_no, t.document_no || '-', t.transaction_type === 'withdraw' ? (t.person_receipt || '-') : (t.person_deliver || '-'), t.statement || '-', t.account_to || '-', t.transaction_type === 'deposit' ? (parseFloat(t.amount) || 0) : null, t.transaction_type === 'withdraw' ? (parseFloat(t.amount) || 0) : null, t.runningBalance]);
                const zebraFill = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFAF7F0';
                row.eachCell((cell, col) => {
                    cell.border = thinBorder;
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: col === 5 || col === 6 };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
                    if (col === 8 || col === 9 || col === 10) cell.numFmt = '#,##0.00';
                });
                row.getCell(8).font = { bold: true, color: { argb: 'FF16A34A' } };
                row.getCell(9).font = { bold: true, color: { argb: 'FFEF4444' } };
                row.getCell(10).font = { bold: true, color: { argb: 'FF1E3A8A' } };
            });

            const totalsRow = sheet.addRow(['', '', '', '', '', '', 'Gross Total — المجموع الكلي', printTotals.totalIncome, printTotals.totalExpense, printTotals.balance]);
            sheet.mergeCells(totalsRow.number, 1, totalsRow.number, 7);
            totalsRow.eachCell((cell, col) => {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9E6E1' } };
                cell.font = { bold: true, color: { argb: 'FF1E3A8A' } };
                cell.border = thinBorder;
                cell.alignment = { horizontal: col === 1 ? 'right' : 'center', vertical: 'middle' };
                if (col === 8 || col === 9 || col === 10) cell.numFmt = '#,##0.00';
            });

            const buffer = await wb.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Broker_City_Transactions_${new Date().toISOString().slice(0, 10)}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch (err) { console.error(err); toast.error('❌ تعذر إنشاء ملف Excel'); }
        finally { setIsGeneratingExcel(false); }
    };

    // =========================================================
    // BADGES
    // =========================================================
    const getTypeBadge = (type) => {
        if (type === 'deposit') return <span className="px-2.5 sm:px-3 py-1 rounded-sm text-[11px] sm:text-xs font-bold bg-green-100 text-green-800 whitespace-nowrap">إيداع</span>;
        if (type === 'withdraw') return <span className="px-2.5 sm:px-3 py-1 rounded-sm text-[11px] sm:text-xs font-bold bg-red-100 text-red-800 whitespace-nowrap">سحب</span>;
        return <span className="px-2.5 sm:px-3 py-1 rounded-sm text-[11px] sm:text-xs font-bold bg-gray-100 text-gray-800 whitespace-nowrap">{type}</span>;
    };

    const getPaymentMethodBadge = (method) => {
        const labels = PAYMENT_METHOD_LABELS[method];
        const label = labels ? labels.ar : method;
        const colorMap = {
            bank_transfer: 'bg-blue-100 text-[#1e3a8a]',
            cash: 'bg-yellow-100 text-yellow-800',
            card: 'bg-purple-100 text-purple-800',
            wallet: 'bg-indigo-100 text-indigo-800',
            cheque: 'bg-emerald-100 text-emerald-800',
        };
        const cls = colorMap[method] || 'bg-gray-100 text-gray-800';
        return <span className={`px-2.5 sm:px-3 py-1 rounded-sm text-[11px] sm:text-xs font-bold whitespace-nowrap ${cls}`}>{label}</span>;
    };

    const getPersonDisplay = (t) => {
        if (t.transaction_type === 'withdraw') return t.person_receipt || '-';
        if (t.transaction_type === 'deposit') return t.person_deliver || '-';
        return t.person_receipt || t.person_deliver || '-';
    };

    const getAmountDisplay = (t) => {
        const amount = parseFloat(t.amount) || 0;
        if (t.transaction_type === 'deposit') return <span className="text-green-600 font-bold whitespace-nowrap">+ {amount.toFixed(2)}</span>;
        return <span className="text-red-600 font-bold whitespace-nowrap">- {amount.toFixed(2)}</span>;
    };

    // =========================================================
    // PAGINATION + MEMO
    // =========================================================
    const handlePageChange = (p) => { if (p >= 1 && p <= totalPages) setCurrentPage(p); };
    const handlePageSizeChange = (e) => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); };

    const pageStats = useMemo(() => {
        const totalDeposit = transactions.reduce((s, t) => (t.transaction_type === 'deposit' ? s + parseFloat(t.amount || 0) : s), 0);
        const totalWithdraw = transactions.reduce((s, t) => (t.transaction_type === 'withdraw' ? s + parseFloat(t.amount || 0) : s), 0);
        return { totalDeposit, totalWithdraw, balance: totalDeposit - totalWithdraw };
    }, [transactions]);

    const printRows = useMemo(() => {
        let running = 0;
        return printData.map((t) => {
            const amount = parseFloat(t.amount || 0);
            if (t.transaction_type === 'deposit') running += amount;
            else if (t.transaction_type === 'withdraw') running -= amount;
            return { ...t, runningBalance: running };
        });
    }, [printData]);

    const printTotals = useMemo(() => {
        const totalIncome = printData.reduce((s, t) => (t.transaction_type === 'deposit' ? s + parseFloat(t.amount || 0) : s), 0);
        const totalExpense = printData.reduce((s, t) => (t.transaction_type === 'withdraw' ? s + parseFloat(t.amount || 0) : s), 0);
        return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
    }, [printData]);

    const printGeneratedAt = new Date().toLocaleString('ar-EG');

    const renderPagination = () => {
        if (totalPages <= 1) return null;
        const pages = [];
        const maxVisible = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
        if (endPage - startPage < maxVisible - 1) startPage = Math.max(1, endPage - maxVisible + 1);
        for (let i = startPage; i <= endPage; i++) pages.push(i);
        return (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-4 sm:mt-6 justify-center">
                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1}
                    className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-xs sm:text-sm">
                    السابق
                </button>
                {startPage > 1 && (
                    <>
                        <button onClick={() => handlePageChange(1)} className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 text-xs sm:text-sm">1</button>
                        {startPage > 2 && <span className="px-1.5 text-gray-500">...</span>}
                    </>
                )}
                {pages.map((page) => (
                    <button key={page} onClick={() => handlePageChange(page)}
                        className={`px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-md border transition-all duration-200 text-xs sm:text-sm ${
                            currentPage === page
                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] font-bold shadow-sm'
                                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                        }`}>
                        {page}
                    </button>
                ))}
                {endPage < totalPages && (
                    <>
                        {endPage < totalPages - 1 && <span className="px-1.5 text-gray-500">...</span>}
                        <button onClick={() => handlePageChange(totalPages)} className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 text-xs sm:text-sm">{totalPages}</button>
                    </>
                )}
                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages}
                    className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-xs sm:text-sm">
                    التالي
                </button>
            </div>
        );
    };

    const activeFiltersCount = [searchTerm, filterType, filterPaymentMethod, filterDateFrom, filterDateTo, filterMonth].filter(Boolean).length;

    return (
        <div className="min-h-screen bg-[#f8f7f5] py-4 sm:py-6 md:py-8 px-2 sm:px-3 md:px-4 lg:px-6 rtl" dir="rtl">
            <style>{`
                .print-area { position: absolute; top: -10000px; left: -10000px; width: 1400px; background: #ffffff; }
                @media print {
                    body * { visibility: hidden; }
                    .no-print { display: none !important; }
                    .print-area, .print-area * { visibility: visible; }
                    .print-area { position: absolute; inset: 0; top: 0; left: 0; width: 100%; }
                    @page { size: landscape; margin: 10mm; }
                    .print-area, .print-area table, .print-area th, .print-area td { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .print-area tr { page-break-inside: avoid; }
                    .print-area thead { display: table-header-group; }
                    .print-area tfoot { display: table-footer-group; }
                }
            `}</style>

            <ToastContainer position="top-center" autoClose={3000} rtl theme="light" />

            {/* HEADER */}
            <div className="no-print flex flex-col xl:flex-row justify-between items-start xl:items-center max-w-full mx-auto mb-5 sm:mb-6 md:mb-8 gap-3 sm:gap-4 bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
                <div className="w-full xl:w-auto text-center xl:text-start">
                    <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-[#1e3a8a] tracking-wide flex items-center justify-center xl:justify-start gap-2 sm:gap-3">
                        <span className="w-1.5 h-7 sm:h-8 rounded-full bg-[#a47d52] shrink-0"></span>
                        <MdAccountBalanceWallet className="text-[#1e3a8a]" />
                        المعاملات المالية
                    </h2>
                    <p className="text-xs sm:text-sm md:text-base text-gray-600 mt-1 sm:mt-2">
                        إدارة المعاملات المالية (إيداع / سحب)
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 w-full xl:w-auto">
                    <button
                        onClick={handleDownloadPdf}
                        disabled={isExporting || isGeneratingPdf || isGeneratingExcel}
                        className="group flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 bg-white border-2 border-gray-200 border-r-4 border-r-[#a47d52] rounded-lg shadow-sm text-xs sm:text-sm font-bold text-gray-700 hover:border-r-[#1e3a8a] hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/5 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <FaFilePdf className="text-red-600 group-hover:scale-110 transition-transform shrink-0" />
                        <span className="truncate">
                            {isGeneratingPdf ? 'جارٍ إنشاء PDF...' : (isExporting && pendingExportAction === 'pdf') ? 'جارٍ التجهيز...' : 'PDF'}
                        </span>
                    </button>
                    <button
                        onClick={handleDownloadExcel}
                        disabled={isExporting || isGeneratingPdf || isGeneratingExcel}
                        className="group flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 bg-white border-2 border-gray-200 border-r-4 border-r-[#a47d52] rounded-lg shadow-sm text-xs sm:text-sm font-bold text-gray-700 hover:border-r-[#1e3a8a] hover:text-[#1e3a8a] hover:bg-[#1e3a8a]/5 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <FaFileExcel className="text-green-600 group-hover:scale-110 transition-transform shrink-0" />
                        <span className="truncate">
                            {isGeneratingExcel ? 'جارٍ إنشاء Excel...' : (isExporting && pendingExportAction === 'excel') ? 'جارٍ التجهيز...' : 'Excel'}
                        </span>
                    </button>
                    <button
                        onClick={() => setShowBulkTransactionModal(true)}
                        className="group flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-lg bg-white border-2 border-[#a47d52]/40 border-r-4 border-r-[#a47d52] text-[#a47d52] font-bold text-xs sm:text-sm hover:bg-[#a47d52]/10 hover:shadow-md transition-all whitespace-nowrap cursor-pointer"
                    >
                        <FaFileExcel className="text-green-600 shrink-0" />
                        <span className="truncate">استيراد Excel</span>
                    </button>
                    <button
                        className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 rounded-lg font-bold text-xs sm:text-sm transition-all bg-[#1e3a8a] text-white hover:bg-[#172554] hover:shadow-md shadow-sm cursor-pointer whitespace-nowrap"
                        onClick={() => { setSelectedTransaction(null); setShowAddDepositModal(true); }}
                    >
                        + إيداع
                    </button>
                    <button
                        className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 rounded-lg font-bold text-xs sm:text-sm transition-all bg-[#b91c1c] text-white hover:bg-[#991b1b] hover:shadow-md shadow-sm cursor-pointer whitespace-nowrap"
                        onClick={() => { setSelectedTransaction(null); setShowAddWithdrawModal(true); }}
                    >
                        - سحب
                    </button>
                </div>
            </div>

            {/* FILTERS */}
            <div className="no-print max-w-full mx-auto mb-5 sm:mb-6">
                <div className="bg-white rounded-xl shadow-md border border-gray-100 border-r-4 border-r-[#a47d52] p-3 sm:p-4 flex flex-col gap-3">
                    {/* Row 1 */}
                    <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3 md:gap-4 items-stretch md:items-center">
                        <div className="w-full md:flex-1 relative">
                            <FaMagnifyingGlass className="absolute top-1/2 -translate-y-1/2 right-3 sm:right-4 text-gray-400 text-sm" />
                            <input
                                type="text"
                                placeholder="بحث عن معاملة..."
                                className="w-full pr-9 sm:pr-10 pl-3 sm:pl-4 py-2.5 sm:py-3 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="w-full md:w-1/5">
                            <select
                                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm"
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                            >
                                <option value="">جميع الأنواع</option>
                                <option value="deposit">إيداع</option>
                                <option value="withdraw">سحب</option>
                            </select>
                        </div>
                        <div className="w-full md:w-1/5">
                            <select
                                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm"
                                value={filterPaymentMethod}
                                onChange={(e) => setFilterPaymentMethod(e.target.value)}
                            >
                                <option value="">جميع طرق الدفع</option>
                                <option value="bank_transfer">تحويل بنكي</option>
                                <option value="cash">نقدي</option>
                                <option value="card">بطاقة</option>
                                <option value="wallet">محفظة</option>
                                <option value="cheque">شيك</option>
                            </select>
                        </div>
                    </div>

                    {/* Row 2: dates + month */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                        <div className="flex flex-col gap-1">
                            <label className="text-[11px] sm:text-xs font-semibold text-gray-600">من تاريخ</label>
                            <input
                                type="date"
                                disabled={!!filterMonth}
                                className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm disabled:bg-slate-100 disabled:cursor-not-allowed"
                                value={filterDateFrom}
                                onChange={(e) => setFilterDateFrom(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-[11px] sm:text-xs font-semibold text-gray-600">إلى تاريخ</label>
                            <input
                                type="date"
                                disabled={!!filterMonth}
                                className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm disabled:bg-slate-100 disabled:cursor-not-allowed"
                                value={filterDateTo}
                                onChange={(e) => setFilterDateTo(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-[11px] sm:text-xs font-semibold text-gray-600">الشهر</label>
                            <select
                                className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-gray-300 border-r-4 border-r-[#a47d52] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a] focus:border-[#1e3a8a] bg-white text-sm"
                                value={filterMonth}
                                onChange={(e) => setFilterMonth(e.target.value)}
                            >
                                <option value="">جميع الأشهر</option>
                                {monthOptions.map((m) => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Toolbar: count + page size + refresh + reset */}
                    <div className="flex flex-wrap gap-2 sm:gap-3 items-center justify-between pt-3 border-t border-gray-100">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                                إجمالي: <b className="text-[#1e3a8a]">{totalCount}</b> معاملة
                            </span>
                            <select
                                className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-xs sm:text-sm"
                                value={pageSize}
                                onChange={handlePageSizeChange}
                            >
                                <option value="5">5</option>
                                <option value="10">10</option>
                                <option value="20">20</option>
                                <option value="50">50</option>
                            </select>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={() => fetchTransactions(currentPage)}
                                title="تحديث"
                                className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-gray-600 text-xs sm:text-sm hover:bg-[#1e3a8a]/5 hover:border-[#1e3a8a]/40 hover:text-[#1e3a8a] transition-colors cursor-pointer"
                            >
                                <FaRotateRight /><span className="hidden sm:inline">تحديث</span>
                            </button>
                            {activeFiltersCount > 0 && (
                                <button
                                    onClick={handleResetFilters}
                                    className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md border border-gray-300 bg-white text-gray-600 text-xs sm:text-sm hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-colors cursor-pointer"
                                >
                                    <FaRotateRight /><span>إعادة تعيين ({activeFiltersCount})</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Active filter chips */}
                    {activeFiltersCount > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
                            {searchTerm && <span className="px-2 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-semibold">بحث: {searchTerm}</span>}
                            {filterType && <span className="px-2 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-semibold">النوع: {filterType === 'deposit' ? 'إيداع' : 'سحب'}</span>}
                            {filterPaymentMethod && <span className="px-2 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-semibold">الدفع: {PAYMENT_METHOD_LABELS[filterPaymentMethod]?.ar || filterPaymentMethod}</span>}
                            {filterDateFrom && <span className="px-2 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-semibold">من: {filterDateFrom}</span>}
                            {filterDateTo && <span className="px-2 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-semibold">إلى: {filterDateTo}</span>}
                            {filterMonth && <span className="px-2 py-1 rounded-md bg-[#1e3a8a]/10 text-[#1e3a8a] text-[11px] sm:text-xs font-semibold">الشهر: {filterMonth}</span>}
                        </div>
                    )}
                </div>
            </div>

            {/* TABLE */}
            <div className="no-print max-w-full mx-auto">
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 border-r-4 border-r-[#a47d52] overflow-hidden">
                    {loading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a8a]"></div>
                        </div>
                    ) : transactions.length === 0 ? (
                        <div className="text-center py-16 sm:py-20 px-4">
                            <MdAccountBalanceWallet className="mx-auto text-gray-300" size={56} />
                            <p className="text-gray-500 text-base sm:text-lg mt-3 font-bold">لا توجد معاملات</p>
                            <p className="text-gray-400 text-xs sm:text-sm mt-2">قم بإضافة معاملة جديدة</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px]">
                                    <thead className="bg-[#1e3a8a] text-white sticky top-0 z-10">
                                        <tr>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">#</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">رقم المعاملة</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">التاريخ</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">النوع</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">طريقة الدفع</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">من حساب</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">الى حساب</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">المستلم / المُسلِّم</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">المبلغ</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">البيان</th>
                                            <th className="px-3 sm:px-4 py-3 sm:py-4 text-center text-xs sm:text-sm font-bold">الإجراءات</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transactions.map((t, idx) => (
                                            <tr key={t.id} className="border-b border-gray-200 odd:bg-white even:bg-gray-50 hover:bg-[#1e3a8a]/5 transition-colors duration-200">
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">{(currentPage - 1) * pageSize + idx + 1}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-medium text-gray-800">{t.transaction_no}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700" dir="ltr">{formatDate(t.transaction_date)}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">{getTypeBadge(t.transaction_type)}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">{getPaymentMethodBadge(t.payment_method)}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">{renderAccountValue(t.account_from)}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">{t.account_to}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">{getPersonDisplay(t)}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm">{getAmountDisplay(t)}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700 max-w-[150px] truncate" title={t.statement || ''}>{t.statement || '-'}</td>
                                                <td className="px-3 sm:px-4 py-3 sm:py-4 text-center">
                                                    <div className="flex justify-center gap-1 sm:gap-2">
                                                        <button onClick={() => handleUpdate(t)} className="cursor-pointer p-1.5 sm:p-2 bg-white border border-gray-200 rounded-md transition-all duration-200 hover:scale-105 hover:border-[#1e3a8a]/40 hover:bg-[#1e3a8a]/5" title="تعديل">
                                                            <FaFileSignature className="text-[#1e3a8a]" size="16" />
                                                        </button>
                                                        <button onClick={() => handleViewTransaction(t.id)} className="cursor-pointer p-1.5 sm:p-2 bg-white border border-gray-200 rounded-md transition-all duration-200 hover:scale-105 hover:border-green-400 hover:bg-green-50" title="عرض">
                                                            <BiSolidShow className="text-green-600" size="16" />
                                                        </button>
                                                        <button onClick={() => handleDelete(t.id)} className="cursor-pointer p-1.5 sm:p-2 bg-white border border-gray-200 rounded-md transition-all duration-200 hover:scale-105 hover:border-red-400 hover:bg-red-50" title="حذف">
                                                            <MdDeleteForever className="text-red-600" size="16" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="bg-[#1e3a8a]/5 border-t-2 border-[#1e3a8a]">
                                            <td colSpan="8" className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-[#1e3a8a]">
                                                الإجمالي الكلي — الصفحة الحالية
                                            </td>
                                            <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-green-700 whitespace-nowrap" dir="ltr">
                                                {formatMoney(pageStats.totalDeposit)}
                                            </td>
                                            <td className="px-3 sm:px-4 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-red-700 whitespace-nowrap" dir="ltr">
                                                {formatMoney(pageStats.totalWithdraw)}
                                            </td>
                                            <td className={`px-3 sm:px-4 py-3 sm:py-4 text-center text-xs sm:text-sm font-extrabold whitespace-nowrap ${pageStats.balance >= 0 ? 'text-green-700' : 'text-red-700'}`} dir="ltr">
                                                {formatMoney(pageStats.balance)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                            <div className="px-3 sm:px-4 py-3 sm:py-4 border-t border-gray-200">
                                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4">
                                    <div className="text-[11px] sm:text-sm text-gray-600 text-center sm:text-right">
                                        عرض <b className="text-[#1e3a8a]">{(currentPage - 1) * pageSize + 1}</b> - <b className="text-[#1e3a8a]">{Math.min(currentPage * pageSize, totalCount)}</b> من <b className="text-[#1e3a8a]">{totalCount}</b> معاملة
                                    </div>
                                    {renderPagination()}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* PRINT / PDF VIEW */}
            <div className="print-area">
                <table dir="ltr" style={{ direction: 'ltr', width: '100%', borderCollapse: 'collapse', fontFamily: 'Calibri, Arial, sans-serif' }}>
                    <thead>
                        <tr>
                            <th colSpan={10} style={{ padding: '10px 6px 4px', border: '1px solid #000', borderBottom: 'none', background: '#FFFFFF' }}>
                                <div style={{ display: 'flex', justifyContent: 'center' }}>
                                    <img src={logogo} alt="logo" style={{ height: 72, width: 64, objectFit: 'cover', borderRadius: '50%' }} className="object-contain scale-[2.5] transform-gpu my-2" />
                                </div>
                            </th>
                        </tr>
                        <tr>
                            <th colSpan={10} style={{ padding: '4px 6px 10px', border: '1px solid #000', borderTop: 'none', background: '#FFFFFF' }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 26, fontWeight: 800, color: '#1e3a8a' }}>{COMPANY_NAME_EN} — {COMPANY_NAME_AR}</div>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: '#a47d52', marginTop: 6 }}>Accounting Worksheet — ورقة عمل المحاسبة</div>
                                    <div style={{ fontSize: 15, fontWeight: 400, color: '#333', marginTop: 4 }}>Generated: {printGeneratedAt}</div>
                                </div>
                            </th>
                        </tr>
                        <tr>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Serial No.{'\n'}الرقم التسلسلي</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Date{'\n'}التاريخ</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Voucher No.{'\n'}رقم السند</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Inv / Receipt No.{'\n'}رقم الفاتوره / الايصال</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Recipient / Deliverer{'\n'}المستلم / المستفيد</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Description{'\n'}البيان</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>To Account{'\n'}تم التحويل الى حساب</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Income{'\n'}الدخل</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Expense{'\n'}المصروف</th>
                            <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Balance{'\n'}الرصيد</th>
                        </tr>
                    </thead>
                    <tbody>
                        {printRows.map((t, idx) => (
                            <tr key={t.id} style={{ background: idx % 2 === 0 ? '#FFFFFF' : '#faf7f0' }}>
                                <td style={tdStyle}>{idx + 1}</td>
                                <td style={tdStyle} dir="ltr">{formatDate(t.transaction_date)}</td>
                                <td style={tdStyle}>{t.transaction_no}</td>
                                <td style={tdStyle}>{t.document_no}</td>
                                <td style={tdStyle}>{t.transaction_type === 'withdraw' ? (t.person_receipt || '-') : (t.person_deliver || '-')}</td>
                                <td style={{ ...tdStyle, textAlign: 'right', maxWidth: 260 }}>{t.statement || '-'}</td>
                                <td style={tdStyle}>{t.account_to || '-'}</td>
                                <td style={{ ...tdStyle, color: '#16a34a', fontWeight: 700 }}>{t.transaction_type === 'deposit' ? formatMoney(t.amount) : ''}</td>
                                <td style={{ ...tdStyle, color: '#ef4444', fontWeight: 700 }}>{t.transaction_type === 'withdraw' ? formatMoney(t.amount) : ''}</td>
                                <td style={{ ...tdStyle, fontWeight: 800, fontSize: 18, color: '#1e3a8a' }}>{formatMoney(t.runningBalance)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr style={{ background: '#e9e6e1', borderTop: '2px solid #a47d52' }}>
                            <td colSpan={7} style={{ ...tdStyle, fontWeight: 800, textAlign: 'right', fontSize: 18, background: '#e9e6e1' }}>Gross Total — المجموع الكلي</td>
                            <td style={{ ...tdStyle, fontWeight: 800, color: '#16a34a', fontSize: 20, background: '#e9e6e1' }}>{formatMoney(printTotals.totalIncome)}</td>
                            <td style={{ ...tdStyle, fontWeight: 800, color: '#ef4444', fontSize: 20, background: '#e9e6e1' }}>{formatMoney(printTotals.totalExpense)}</td>
                            <td style={{ ...tdStyle, fontWeight: 800, fontSize: 22, color: '#1e3a8a', background: '#e9e6e1' }}>{formatMoney(printTotals.balance)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* MODALS */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto no-print">
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative rounded-xl shadow-xl max-w-7xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto bg-[#f8f7f5]">
                            <button onClick={handleCloseModal} className="sticky top-3 float-end z-10 p-2 bg-white rounded-md shadow-md hover:bg-gray-100 transition-colors m-3" title="Close">
                                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                            <TransactionDetails transactionId={selectedTransactionId} onClose={handleCloseModal} />
                        </div>
                    </div>
                </div>
            )}

            {showAddDepositModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto no-print">
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative w-full max-w-4xl">
                            <AddDeposit onClose={handleModalClose} initialData={selectedTransaction} isEditMode={!!selectedTransaction} onSuccess={() => fetchTransactions(currentPage)} />
                        </div>
                    </div>
                </div>
            )}

            {showAddWithdrawModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto no-print">
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative w-full max-w-4xl">
                            <AddWithdraw onClose={handleModalClose} initialData={selectedTransaction} isEditMode={!!selectedTransaction} onSuccess={() => fetchTransactions(currentPage)} />
                        </div>
                    </div>
                </div>
            )}

            {showBulkTransactionModal && (
                <div className="fixed inset-0 z-[60] overflow-y-auto no-print">
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowBulkTransactionModal(false)} />
                    <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
                        <div className="relative w-full max-w-4xl">
                            <AddBulkTransaction
                                onClose={() => setShowBulkTransactionModal(false)}
                                onSuccess={() => {
                                    setShowBulkTransactionModal(false);
                                    setCurrentPage(1);
                                    fetchTransactions(1);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {transactionToDelete !== null && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 no-print">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !isDeleting && setTransactionToDelete(null)} />
                    <div className="relative z-10 w-full max-w-md rounded-xl bg-white shadow-2xl border border-gray-200 overflow-hidden">
                        <div className="flex items-center gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-100 bg-red-50">
                            <div className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-red-100 shrink-0">
                                <MdDeleteForever className="text-red-600" size={22} />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-base sm:text-lg font-bold text-gray-800">تأكيد حذف المعاملة</h3>
                                <p className="text-[11px] sm:text-xs text-gray-500">يرجى التأكيد قبل المتابعة</p>
                            </div>
                        </div>
                        <div className="px-4 sm:px-5 py-4 sm:py-6">
                            <p className="text-xs sm:text-sm text-gray-700 leading-6 sm:leading-7">
                                هل أنت متأكد من حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء بعد التأكيد.
                            </p>
                        </div>
                        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 px-4 sm:px-5 py-3 sm:py-4 bg-gray-50 border-t border-gray-100">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setTransactionToDelete(null)}
                                className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-gray-300 bg-white text-gray-700 text-xs sm:text-sm font-semibold hover:bg-gray-100 transition-colors disabled:opacity-50"
                            >
                                إلغاء
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={confirmDelete}
                                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#b91c1c] text-white text-xs sm:text-sm font-bold hover:bg-[#991b1b] transition-colors disabled:opacity-50"
                            >
                                <MdDeleteForever size={16} />
                                {isDeleting ? 'جارٍ الحذف...' : 'تأكيد الحذف'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const thStyle = { border: '1px solid #000', padding: '10px 8px', fontSize: 15, fontWeight: 700, color: '#a47d52', textAlign: 'center', whiteSpace: 'pre-line', background: '#e9e6e1' };
const tdStyle = { border: '1px solid #ccc', padding: '9px 8px', fontSize: 14, color: '#000', textAlign: 'center' };

export default Transaction;


// import React, { useState, useEffect, useMemo } from 'react';
// import { toast, ToastContainer } from 'react-toastify';
// import 'react-toastify/dist/ReactToastify.css';

// import AddDeposit from '../../components/ar/transactions/AddDeposit';
// import AddWithdraw from '../../components/ar/transactions/AddWithdraw';
// import AddBulkTransaction from '../../components/ar/transactions/AddBulkTransaction';

// import TransactionDetails from '../../components/ar/transactions/TransactionDetails';
// import { BiSolidShow } from 'react-icons/bi';
// import { MdDeleteForever, MdAccountBalanceWallet } from 'react-icons/md';
// import { FaFilePdf, FaFileExcel, FaRotateRight, FaMagnifyingGlass, FaFileSignature } from 'react-icons/fa6';
// import html2canvas from 'html2canvas';
// import jsPDF from 'jspdf';
// import ExcelJS from 'exceljs';
// import logogo from '../../assets/images/logogo-removebg.png';

// const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
// const COMPANY_NAME_EN = 'Broker City Properties';
// const COMPANY_NAME_AR = 'بروكر سيتي العقارية';

// // =============================================================
// // PAYMENT METHOD LABELS
// // =============================================================
// const PAYMENT_METHOD_LABELS = {
//     bank_transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
//     cash: { ar: 'نقدي', en: 'Cash' },
//     card: { ar: 'بطاقة', en: 'Card' },
//     wallet: { ar: 'محفظة', en: 'Wallet' },
//     cheque: { ar: 'شيك', en: 'Cheque' },
// };

// // =============================================================
// // FORMATTERS
// // =============================================================
// const renderAccountValue = (value) => {
//     if (!value) return '-';
//     return <span className="inline-flex items-center px-2.5 py-0.5 rounded-xs text-xs font-medium text-blue-800">{value}</span>;
// };

// const formatMoney = (value) => (parseFloat(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// const formatDate = (value) => {
//     if (!value) return '-';
//     try {
//         const d = new Date(value);
//         if (isNaN(d.getTime())) return value;
//         const day = String(d.getDate()).padStart(2, '0');
//         const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
//         return `${day}/${monthNames[d.getMonth()]}/${d.getFullYear()}`;
//     } catch { return value; }
// };

// // Build {value:'YYYY-MM', label:'Mon YYYY'} options, newest first.
// // Includes the loaded page months + a rolling 5-year window so the picker
// // always exposes valid values even if data is sparse.
// const buildMonthOptions = (knownMonths = [], yearsBack = 5) => {
//     const set = new Set();
//     const now = new Date();
//     const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
//     for (let i = 0; i <= yearsBack * 12; i++) {
//         const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
//         set.add(fmt(d));
//     }
//     (knownMonths || []).forEach((m) => { if (m && /^\d{4}-\d{2}$/.test(m)) set.add(m); });
//     const arr = Array.from(set).sort((a, b) => (a < b ? 1 : -1));
//     return arr.map((value) => {
//         const [y, m] = value.split('-').map(Number);
//         const label = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'short', year: 'numeric' });
//         return { value, label };
//     });
// };

// // =============================================================
// // COMPONENT
// // =============================================================
// const Transaction = () => {
//     const [transactions, setTransactions] = useState([]);
//     const [loading, setLoading] = useState(false);
//     const [showAddWithdrawModal, setShowAddWithdrawModal] = useState(false);
//     const [showAddDepositModal, setShowAddDepositModal] = useState(false);
//     const [showBulkTransactionModal, setShowBulkTransactionModal] = useState(false);
//     const [selectedTransaction, setSelectedTransaction] = useState(null);

//     // Delete confirmation modal state
//     const [transactionToDelete, setTransactionToDelete] = useState(null);
//     const [isDeleting, setIsDeleting] = useState(false);

//     // Filters
//     const [searchTerm, setSearchTerm] = useState('');
//     const [filterType, setFilterType] = useState('');
//     const [filterPaymentMethod, setFilterPaymentMethod] = useState('');
//     const [filterDateFrom, setFilterDateFrom] = useState('');   // YYYY-MM-DD
//     const [filterDateTo, setFilterDateTo] = useState('');       // YYYY-MM-DD
//     const [filterMonth, setFilterMonth] = useState('');         // YYYY-MM
//     const [error, setError] = useState('');

//     // Pagination
//     const [currentPage, setCurrentPage] = useState(1);
//     const [pageSize, setPageSize] = useState(10);
//     const [totalPages, setTotalPages] = useState(0);
//     const [totalCount, setTotalCount] = useState(0);

//     // Detail modal
//     const [isModalOpen, setIsModalOpen] = useState(false);
//     const [selectedTransactionId, setSelectedTransactionId] = useState(null);

//     // Export
//     const [printData, setPrintData] = useState([]);
//     const [isExporting, setIsExporting] = useState(false);
//     const [pendingExportAction, setPendingExportAction] = useState(null);
//     const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
//     const [isGeneratingExcel, setIsGeneratingExcel] = useState(false);

//     // Month options: union of loaded page months + rolling window
//     const monthOptions = useMemo(() => {
//         const known = transactions.map((t) => t.transaction_month).filter(Boolean);
//         return buildMonthOptions(known, 5);
//     }, [transactions]);

//     const handleViewTransaction = (id) => { setSelectedTransactionId(id); setIsModalOpen(true); };
//     const handleCloseModal = () => { setIsModalOpen(false); setSelectedTransactionId(null); };

//     // =========================================================
//     // QUERY BUILDER (supports date range + month)
//     // =========================================================
//     const buildQuery = ({ page, size }) => {
//         const params = new URLSearchParams();
//         params.set('page', String(page));
//         params.set('page_size', String(size));
//         if (searchTerm) params.set('search', searchTerm);
//         if (filterType) params.set('transaction_type', filterType);
//         if (filterPaymentMethod) params.set('payment_method', filterPaymentMethod);
//         if (filterMonth) {
//             // Month takes precedence over date range
//             params.set('transaction_month', filterMonth);
//         } else {
//             if (filterDateFrom) params.set('transaction_date_after', filterDateFrom);
//             if (filterDateTo) params.set('transaction_date_before', filterDateTo);
//         }
//         return `${BASE}/api/transactions/?${params.toString()}`;
//     };

//     // =========================================================
//     // FETCHERS
//     // =========================================================
//     const fetchTransactions = async (page = 1) => {
//         setLoading(true);
//         setError('');
//         try {
//             const token = localStorage.getItem('access_token');
//             if (!token) { toast.error('يرجى تسجيل الدخول لعرض المعاملات'); setLoading(false); return; }

//             // Guard: date-from must be <= date-to
//             if (!filterMonth && filterDateFrom && filterDateTo && filterDateFrom > filterDateTo) {
//                 toast.error('تاريخ "من" يجب أن يكون قبل أو يساوي تاريخ "إلى"');
//                 setTransactions([]);
//                 setTotalCount(0);
//                 setTotalPages(0);
//                 setLoading(false);
//                 return;
//             }

//             const url = buildQuery({ page, size: pageSize });
//             const response = await fetch(url, { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } });
//             if (!response.ok) {
//                 if (response.status === 401) toast.error('انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى');
//                 else toast.error('فشل تحميل المعاملات');
//                 throw new Error(`HTTP ${response.status}`);
//             }
//             const data = await response.json();
//             const sortDesc = (rows) => [...rows].sort((a, b) => {
//                 const d = new Date(b.transaction_date) - new Date(a.transaction_date);
//                 if (d !== 0) return d;
//                 return (b.id || 0) - (a.id || 0);
//             });
//             if (data?.results && Array.isArray(data.results)) {
//                 setTransactions(sortDesc(data.results));
//                 setTotalCount(data.count || 0);
//                 setTotalPages(Math.ceil((data.count || 0) / pageSize));
//             } else if (Array.isArray(data)) {
//                 setTransactions(sortDesc(data));
//                 setTotalCount(data.length);
//                 setTotalPages(Math.ceil(data.length / pageSize));
//             } else {
//                 setTransactions([]); setTotalCount(0); setTotalPages(0);
//             }
//         } catch (err) {
//             setError('فشل تحميل المعاملات');
//             console.error(err);
//             toast.error('❌ حدث خطأ أثناء جلب المعاملات');
//         } finally {
//             setLoading(false);
//         }
//     };

//     // Debounced re-fetch on any filter change
//     useEffect(() => {
//         const t = setTimeout(() => {
//             if (currentPage === 1) fetchTransactions(1);
//             else setCurrentPage(1);
//         }, 500);
//         return () => clearTimeout(t);
//     }, [searchTerm, filterType, filterPaymentMethod, filterDateFrom, filterDateTo, filterMonth]);

//     useEffect(() => { fetchTransactions(currentPage); }, [currentPage]);
//     useEffect(() => { fetchTransactions(1); }, []);

//     useEffect(() => {
//         if (isExporting || printData.length === 0 || !pendingExportAction) return;
//         if (pendingExportAction === 'pdf') {
//             const t = setTimeout(() => generatePdf().finally(() => setPendingExportAction(null)), 200);
//             return () => clearTimeout(t);
//         }
//         if (pendingExportAction === 'excel') {
//             const t = setTimeout(() => generateExcel().finally(() => setPendingExportAction(null)), 50);
//             return () => clearTimeout(t);
//         }
//     }, [isExporting, printData, pendingExportAction]);

//     // =========================================================
//     // ACTIONS
//     // =========================================================
//     // Open the custom confirmation modal before deleting a transaction.
//     const handleDelete = (id) => {
//         setTransactionToDelete(id);
//     };

//     // Confirm deletion after the user approves in the modal.
//     const confirmDelete = async () => {
//         if (!transactionToDelete) return;

//         try {
//             setIsDeleting(true);
//             const token = localStorage.getItem('access_token');
//             if (!token) {
//                 toast.error('يرجى تسجيل الدخول');
//                 return;
//             }

//             const response = await fetch(`${BASE}/api/transactions/${transactionToDelete}/delete/`, {
//                 method: 'DELETE',
//                 headers: {
//                     'Content-Type': 'application/json',
//                     Authorization: `Bearer ${token}`,
//                 },
//             });

//             if (!response.ok) throw new Error(`HTTP ${response.status}`);

//             toast.success('✅ تم حذف المعاملة بنجاح');
//             setTransactionToDelete(null);
//             fetchTransactions(currentPage);
//         } catch (err) {
//             console.error(err);
//             toast.error('❌ حدث خطأ أثناء حذف المعاملة');
//         } finally {
//             setIsDeleting(false);
//         }
//     };

//     const handleUpdate = (transaction) => {
//         setSelectedTransaction(transaction);
//         if (transaction.transaction_type === 'deposit') setShowAddDepositModal(true);
//         else if (transaction.transaction_type === 'withdraw') setShowAddWithdrawModal(true);
//         else toast.error('نوع المعاملة غير معروف');
//     };

//     const handleModalClose = () => {
//         setShowAddDepositModal(false);
//         setShowAddWithdrawModal(false);
//         setSelectedTransaction(null);
//         fetchTransactions(currentPage);
//     };

//     const handleResetFilters = () => {
//         setSearchTerm('');
//         setFilterType('');
//         setFilterPaymentMethod('');
//         setFilterDateFrom('');
//         setFilterDateTo('');
//         setFilterMonth('');
//         setCurrentPage(1);
//     };

//     const fetchFullDatasetForExport = async () => {
//         const token = localStorage.getItem('access_token');
//         if (!token) { toast.error('يرجى تسجيل الدخول'); return null; }
//         const url = buildQuery({ page: 1, size: 100000 });
//         const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
//         if (!response.ok) throw new Error(`HTTP ${response.status}`);
//         const data = await response.json();
//         const rows = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
//         return [...rows].sort((a, b) => new Date(a.transaction_date) - new Date(b.transaction_date));
//     };

//     const handleDownloadPdf = async () => {
//         try {
//             setIsExporting(true); setPendingExportAction('pdf');
//             const sorted = await fetchFullDatasetForExport();
//             if (sorted) setPrintData(sorted);
//             else setPendingExportAction(null);
//         } catch { toast.error('❌ تعذر تجهيز ملف PDF'); setPendingExportAction(null); }
//         finally { setIsExporting(false); }
//     };

//     const handleDownloadExcel = async () => {
//         try {
//             setIsExporting(true); setPendingExportAction('excel');
//             const sorted = await fetchFullDatasetForExport();
//             if (sorted) setPrintData(sorted);
//             else setPendingExportAction(null);
//         } catch { toast.error('❌ تعذر تجهيز ملف Excel'); setPendingExportAction(null); }
//         finally { setIsExporting(false); }
//     };

//     // =========================================================
//     // PDF
//     // =========================================================
//     const generatePdf = async () => {
//         const element = document.querySelector('.print-area');
//         if (!element) return;
//         try {
//             setIsGeneratingPdf(true);
//             await new Promise((r) => setTimeout(r, 100));
//             const canvas = await html2canvas(element, { scale: 4, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: element.scrollWidth, windowHeight: element.scrollHeight });
//             const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
//             const pageW = pdf.internal.pageSize.getWidth();
//             const pageH = pdf.internal.pageSize.getHeight();
//             const margin = 6;
//             const usableW = pageW - margin * 2;
//             const usableH = pageH - margin * 2;
//             const imgW = usableW;
//             const imgH = (canvas.height * imgW) / canvas.width;
//             const pages = Math.ceil(imgH / usableH);
//             for (let p = 0; p < pages; p++) {
//                 if (p > 0) pdf.addPage();
//                 const srcY = (p * usableH * canvas.width) / imgW;
//                 const srcH = Math.min((usableH * canvas.width) / imgW, canvas.height - srcY);
//                 const slice = document.createElement('canvas');
//                 slice.width = canvas.width;
//                 slice.height = srcH;
//                 slice.getContext('2d').drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);
//                 const sliceData = slice.toDataURL('image/jpeg', 0.95);
//                 const sliceH = (srcH * imgW) / canvas.width;
//                 pdf.addImage(sliceData, 'JPEG', margin, margin, imgW, sliceH, undefined, 'FAST');
//             }
//             pdf.save(`Broker_City_Transactions_${new Date().toISOString().slice(0, 10)}.pdf`);
//         } catch (err) { console.error(err); toast.error('❌ تعذر إنشاء ملف PDF'); }
//         finally { setIsGeneratingPdf(false); }
//     };

//     // =========================================================
//     // EXCEL
//     // =========================================================
//     const generateExcel = async () => {
//         try {
//             setIsGeneratingExcel(true);
//             const wb = new ExcelJS.Workbook();
//             wb.creator = COMPANY_NAME_EN;
//             wb.created = new Date();
//             const sheet = wb.addWorksheet('Transactions', { views: [{ rightToLeft: false }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
//             const columnWidths = [10, 13, 16, 24, 34, 18, 18, 14, 14, 16];
//             sheet.columns = columnWidths.map((w) => ({ width: w }));
//             const columnCount = columnWidths.length;
//             const thinBorder = { top: { style: 'thin', color: { argb: 'FFCCCCCC' } }, left: { style: 'thin', color: { argb: 'FFCCCCCC' } }, bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } }, right: { style: 'thin', color: { argb: 'FFCCCCCC' } } };

//             sheet.mergeCells(1, 1, 1, columnCount);
//             const titleRow = sheet.getRow(1);
//             titleRow.height = 56;
//             const titleCell = titleRow.getCell(1);
//             titleCell.value = `${COMPANY_NAME_EN} — ${COMPANY_NAME_AR}\nAccounting Worksheet — ورقة عمل المحاسبة`;
//             titleCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
//             titleCell.font = { bold: true, size: 14, color: { argb: 'FF1E3A8A' } };
//             titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
//             titleCell.border = thinBorder;

//             try {
//                 const logoResponse = await fetch(logogo);
//                 const logoBuffer = await logoResponse.arrayBuffer();
//                 const imageId = wb.addImage({ buffer: logoBuffer, extension: 'jpeg' });
//                 sheet.addImage(imageId, { tl: { col: 0.1, row: 0.1 }, ext: { width: 56, height: 56 } });
//             } catch (e) { console.warn('logo skipped', e); }

//             const headerRow = sheet.addRow(['Serial No.\nتسلسلي', 'Date\nالتاريخ', 'Voucher No.\nرقم السند', 'Invoice/Receipt No\nرقم الفاتوره / الايصال', 'Recipient / Beneficiary\nالمستلم / المستفيد', 'Description\nالبيان', 'To Account\nتم التحويل الى حساب', 'Income\nالدخل', 'Expense\nالمصروف', 'Balance\nالرصيد']);
//             headerRow.height = 34;
//             headerRow.eachCell((cell) => {
//                 cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9E6E1' } };
//                 cell.font = { bold: true, color: { argb: 'FFA47D52' } };
//                 cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
//                 cell.border = thinBorder;
//             });

//             printRows.forEach((t, idx) => {
//                 const row = sheet.addRow([idx + 1, formatDate(t.transaction_date), t.transaction_no, t.document_no || '-', t.transaction_type === 'withdraw' ? (t.person_receipt || '-') : (t.person_deliver || '-'), t.statement || '-', t.account_to || '-', t.transaction_type === 'deposit' ? (parseFloat(t.amount) || 0) : null, t.transaction_type === 'withdraw' ? (parseFloat(t.amount) || 0) : null, t.runningBalance]);
//                 const zebraFill = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFAF7F0';
//                 row.eachCell((cell, col) => {
//                     cell.border = thinBorder;
//                     cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: col === 5 || col === 6 };
//                     cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
//                     if (col === 8 || col === 9 || col === 10) cell.numFmt = '#,##0.00';
//                 });
//                 row.getCell(8).font = { bold: true, color: { argb: 'FF16A34A' } };
//                 row.getCell(9).font = { bold: true, color: { argb: 'FFEF4444' } };
//                 row.getCell(10).font = { bold: true, color: { argb: 'FF1E3A8A' } };
//             });

//             const totalsRow = sheet.addRow(['', '', '', '', '', '', 'Gross Total — المجموع الكلي', printTotals.totalIncome, printTotals.totalExpense, printTotals.balance]);
//             sheet.mergeCells(totalsRow.number, 1, totalsRow.number, 7);
//             totalsRow.eachCell((cell, col) => {
//                 cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9E6E1' } };
//                 cell.font = { bold: true, color: { argb: 'FF1E3A8A' } };
//                 cell.border = thinBorder;
//                 cell.alignment = { horizontal: col === 1 ? 'right' : 'center', vertical: 'middle' };
//                 if (col === 8 || col === 9 || col === 10) cell.numFmt = '#,##0.00';
//             });

//             const buffer = await wb.xlsx.writeBuffer();
//             const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
//             const url = URL.createObjectURL(blob);
//             const link = document.createElement('a');
//             link.href = url;
//             link.download = `Broker_City_Transactions_${new Date().toISOString().slice(0, 10)}.xlsx`;
//             document.body.appendChild(link);
//             link.click();
//             document.body.removeChild(link);
//             URL.revokeObjectURL(url);
//         } catch (err) { console.error(err); toast.error('❌ تعذر إنشاء ملف Excel'); }
//         finally { setIsGeneratingExcel(false); }
//     };

//     // =========================================================
//     // BADGES
//     // =========================================================
//     const getTypeBadge = (type) => {
//         if (type === 'deposit') return <span className="px-3 py-1 rounded-xs text-xs font-bold bg-green-100 text-green-800">إيداع</span>;
//         if (type === 'withdraw') return <span className="px-3 py-1 rounded-xs text-xs font-bold bg-red-100 text-red-800">سحب</span>;
//         return <span className="px-3 py-1 rounded-xs text-xs font-bold bg-gray-100 text-gray-800">{type}</span>;
//     };

//     const getPaymentMethodBadge = (method) => {
//         const labels = PAYMENT_METHOD_LABELS[method];
//         const label = labels ? labels.ar : method;
//         const colorMap = { bank_transfer: 'bg-blue-100 text-blue-800', cash: 'bg-yellow-100 text-yellow-800', card: 'bg-purple-100 text-purple-800', wallet: 'bg-indigo-100 text-indigo-800', cheque: 'bg-emerald-100 text-emerald-800' };
//         const cls = colorMap[method] || 'bg-gray-100 text-gray-800';
//         return <span className={`px-3 py-1 rounded-xs text-xs font-bold ${cls}`}>{label}</span>;
//     };

//     const getPersonDisplay = (t) => {
//         if (t.transaction_type === 'withdraw') return t.person_receipt || '-';
//         if (t.transaction_type === 'deposit') return t.person_deliver || '-';
//         return t.person_receipt || t.person_deliver || '-';
//     };

//     const getAmountDisplay = (t) => {
//         const amount = parseFloat(t.amount) || 0;
//         if (t.transaction_type === 'deposit') return <span className="text-green-600 font-bold">+ {amount.toFixed(2)}</span>;
//         return <span className="text-red-600 font-bold">- {amount.toFixed(2)}</span>;
//     };

//     // =========================================================
//     // PAGINATION + MEMO
//     // =========================================================
//     const handlePageChange = (p) => { if (p >= 1 && p <= totalPages) setCurrentPage(p); };
//     const handlePageSizeChange = (e) => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); };

//     const pageStats = useMemo(() => {
//         const totalDeposit = transactions.reduce((s, t) => (t.transaction_type === 'deposit' ? s + parseFloat(t.amount || 0) : s), 0);
//         const totalWithdraw = transactions.reduce((s, t) => (t.transaction_type === 'withdraw' ? s + parseFloat(t.amount || 0) : s), 0);
//         return { totalDeposit, totalWithdraw, balance: totalDeposit - totalWithdraw };
//     }, [transactions]);

//     const printRows = useMemo(() => {
//         let running = 0;
//         return printData.map((t) => {
//             const amount = parseFloat(t.amount || 0);
//             if (t.transaction_type === 'deposit') running += amount;
//             else if (t.transaction_type === 'withdraw') running -= amount;
//             return { ...t, runningBalance: running };
//         });
//     }, [printData]);

//     const printTotals = useMemo(() => {
//         const totalIncome = printData.reduce((s, t) => (t.transaction_type === 'deposit' ? s + parseFloat(t.amount || 0) : s), 0);
//         const totalExpense = printData.reduce((s, t) => (t.transaction_type === 'withdraw' ? s + parseFloat(t.amount || 0) : s), 0);
//         return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
//     }, [printData]);

//     const printGeneratedAt = new Date().toLocaleString('ar-EG');

//     const renderPagination = () => {
//         if (totalPages <= 1) return null;
//         const pages = [];
//         const maxVisible = 5;
//         let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
//         let endPage = Math.min(totalPages, startPage + maxVisible - 1);
//         if (endPage - startPage < maxVisible - 1) startPage = Math.max(1, endPage - maxVisible + 1);
//         for (let i = startPage; i <= endPage; i++) pages.push(i);
//         return (
//             <div className="flex flex-wrap items-center gap-2 mt-6 justify-center">
//                 <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-3 sm:px-4 py-2 rounded-xs border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-sm">السابق</button>
//                 {startPage > 1 && (<><button onClick={() => handlePageChange(1)} className="px-3 sm:px-4 py-2 rounded-xs border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 text-sm">1</button>{startPage > 2 && <span className="px-2 text-gray-500">...</span>}</>)}
//                 {pages.map((page) => (<button key={page} onClick={() => handlePageChange(page)} className={`px-3 sm:px-4 py-2 rounded-xs border transition-all duration-200 text-sm ${currentPage === page ? 'bg-[#a47d52] text-white border-[#a47d52]' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>{page}</button>))}
//                 {endPage < totalPages && (<>{endPage < totalPages - 1 && <span className="px-2 text-gray-500">...</span>}<button onClick={() => handlePageChange(totalPages)} className="px-3 sm:px-4 py-2 rounded-xs border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 text-sm">{totalPages}</button></>)}
//                 <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 sm:px-4 py-2 rounded-xs border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-sm">التالي</button>
//             </div>
//         );
//     };

//     // =========================================================
//     // RENDER
//     // =========================================================
//     const activeFiltersCount = [searchTerm, filterType, filterPaymentMethod, filterDateFrom, filterDateTo, filterMonth].filter(Boolean).length;

//     return (
//         <div className="min-h-screen bg-[#f8f7f5] py-6 px-3 sm:py-8 sm:px-4 md:py-10 md:px-6 lg:py-5 lg:px-0 rtl">
//             <style>{`
//                 .print-area { position: absolute; top: -10000px; left: -10000px; width: 1400px; background: #ffffff; }
//                 @media print {
//                     body * { visibility: hidden; }
//                     .no-print { display: none !important; }
//                     .print-area, .print-area * { visibility: visible; }
//                     .print-area { position: absolute; inset: 0; top: 0; left: 0; width: 100%; }
//                     @page { size: landscape; margin: 10mm; }
//                     .print-area, .print-area table, .print-area th, .print-area td { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
//                     .print-area tr { page-break-inside: avoid; }
//                     .print-area thead { display: table-header-group; }
//                     .print-area tfoot { display: table-footer-group; }
//                 }
//             `}</style>

//             <ToastContainer position="top-center" autoClose={3000} rtl theme="light" />

//             {/* HEADER */}
//             <div className="no-print flex flex-col xl:flex-row justify-between items-center max-w-full mx-auto px-4 md:px-3 mb-6 md:mb-8 gap-4">
//                 <div className="text-center xl:text-start">
//                     <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 tracking-wide flex items-center justify-center xl:justify-start gap-3"><MdAccountBalanceWallet className="text-[#4285F4]" /> المعاملات المالية</h2>
//                     <p className="text-sm sm:text-base text-gray-600 mt-2">إدارة المعاملات المالية (إيداع / سحب)</p>
//                 </div>
//                 <div className="flex flex-wrap items-center justify-center xl:justify-end gap-2.5 w-full xl:w-auto">
//                     <button
//                         onClick={handleDownloadPdf}
//                         disabled={isExporting || isGeneratingPdf || isGeneratingExcel}
//                         className="group flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-xs shadow-sm text-sm font-bold text-gray-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 hover:shadow-md transition-all duration-200 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
//                     >
//                         <FaFilePdf className="text-red-600 group-hover:scale-110 transition-transform" />
//                         {isGeneratingPdf ? 'جارٍ إنشاء PDF...' : (isExporting && pendingExportAction === 'pdf') ? 'جارٍ التجهيز...' : 'PDF'}
//                     </button>
//                     <button
//                         onClick={handleDownloadExcel}
//                         disabled={isExporting || isGeneratingPdf || isGeneratingExcel}
//                         className="group flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-xs shadow-sm text-sm font-bold text-gray-700 hover:bg-green-50 hover:text-green-700 hover:border-green-200 hover:shadow-md transition-all duration-200 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
//                     >
//                         <FaFileExcel className="text-green-600 group-hover:scale-110 transition-transform" />
//                         {isGeneratingExcel ? 'جارٍ إنشاء Excel...' : (isExporting && pendingExportAction === 'excel') ? 'جارٍ التجهيز...' : 'Excel'}
//                     </button>
//                     {/* Bulk import is available to every user; no permission condition is applied. */}
//                     <button
//                         onClick={() => setShowBulkTransactionModal(true)}
//                         className="flex items-center justify-center gap-2 px-4 py-3 rounded-xs border border-[#a47d52] bg-[#a47d52]/10 text-[#8a6a44] font-bold text-sm hover:bg-[#a47d52] hover:text-white hover:shadow-md transition-all duration-200 whitespace-nowrap cursor-pointer"
//                     >
//                         <FaFileExcel className="text-green-600" />
//                         استيراد Excel
//                     </button>
//                     <button
//                         className="flex items-center justify-center gap-2 px-5 py-3 rounded-xs font-bold text-sm transition-all duration-200 whitespace-nowrap cursor-pointer bg-[#1e3a8a] text-white hover:bg-[#172554] hover:shadow-md"
//                         onClick={() => { setSelectedTransaction(null); setShowAddDepositModal(true); }}
//                     >
//                         + إيداع
//                     </button>
//                     <button
//                         className="flex items-center justify-center gap-2 px-5 py-3 rounded-xs font-bold text-sm transition-all duration-200 whitespace-nowrap cursor-pointer bg-[#b91c1c] text-white hover:bg-[#991b1b] hover:shadow-md"
//                         onClick={() => { setSelectedTransaction(null); setShowAddWithdrawModal(true); }}
//                     >
//                         - سحب
//                     </button>
//                 </div>
//             </div>

//             {/* FILTERS */}
//             <div className="no-print max-w-full mx-auto px-4 md:px-3 mb-6">
//                 <div className="bg-white rounded-xs shadow-md p-4 flex flex-col gap-3">
//                     {/* Row 1 */}
//                     <div className="flex flex-col md:flex-row gap-3 md:gap-4 items-stretch md:items-center">
//                         <div className="w-full md:w-1/3 relative">
//                             <FaMagnifyingGlass className="absolute top-1/2 -translate-y-1/2 right-4 text-gray-400" />
//                             <input type="text" placeholder="بحث عن معاملة..." className="w-full pr-10 pl-4 py-3 rounded-xs border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#a47d52] focus:border-transparent bg-white text-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
//                         </div>
//                         <div className="w-full md:w-1/5">
//                             <select className="w-full px-4 py-3 rounded-xs border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#a47d52] focus:border-transparent bg-white text-sm" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
//                                 <option value="">جميع الأنواع</option>
//                                 <option value="deposit">إيداع</option>
//                                 <option value="withdraw">سحب</option>
//                             </select>
//                         </div>
//                         <div className="w-full md:w-1/5">
//                             <select className="w-full px-4 py-3 rounded-xs border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#a47d52] focus:border-transparent bg-white text-sm" value={filterPaymentMethod} onChange={(e) => setFilterPaymentMethod(e.target.value)}>
//                                 <option value="">جميع طرق الدفع</option>
//                                 <option value="bank_transfer">تحويل بنكي</option>
//                                 <option value="cash">نقدي</option>
//                                 <option value="card">بطاقة</option>
//                                 <option value="wallet">محفظة</option>
//                                 <option value="cheque">شيك</option>
//                             </select>
//                         </div>
//                         <div className="w-full md:w-auto flex flex-wrap gap-2 sm:gap-3 items-center justify-between md:justify-start">
//                             <span className="text-gray-600 text-sm whitespace-nowrap">إجمالي: {totalCount} معاملة</span>
//                             <select className="px-3 py-2 rounded-xs border border-gray-300 bg-white text-sm" value={pageSize} onChange={handlePageSizeChange}>
//                                 <option value="5">5</option><option value="10">10</option>
//                                 <option value="20">20</option><option value="50">50</option>
//                             </select>
//                             <button onClick={() => fetchTransactions(currentPage)} title="تحديث" className="flex items-center gap-1 px-3 py-2 rounded-xs border border-gray-300 bg-white text-gray-600 text-sm hover:bg-gray-50 transition-colors cursor-pointer">
//                                 <FaRotateRight /><span className="hidden sm:inline">تحديث</span>
//                             </button>
//                             {activeFiltersCount > 0 && (
//                                 <button onClick={handleResetFilters} className="flex items-center gap-1 px-3 py-2 rounded-xs border border-gray-300 bg-white text-gray-600 text-sm hover:bg-gray-50 transition-colors cursor-pointer">
//                                     <FaRotateRight /><span className="hidden sm:inline">إعادة تعيين ({activeFiltersCount})</span>
//                                 </button>
//                             )}
//                         </div>
//                     </div>

//                     {/* Row 2: from/to + month */}
//                     <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
//                         <div className="flex flex-col gap-1">
//                             <label className="text-xs font-semibold text-gray-600">من تاريخ</label>
//                             <input type="date" disabled={!!filterMonth} className="w-full px-4 py-2.5 rounded-xs border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#a47d52] focus:border-transparent bg-white text-sm disabled:bg-slate-100 disabled:cursor-not-allowed" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
//                         </div>
//                         <div className="flex flex-col gap-1">
//                             <label className="text-xs font-semibold text-gray-600">إلى تاريخ</label>
//                             <input type="date" disabled={!!filterMonth} className="w-full px-4 py-2.5 rounded-xs border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#a47d52] focus:border-transparent bg-white text-sm disabled:bg-slate-100 disabled:cursor-not-allowed" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
//                         </div>
//                         <div className="flex flex-col gap-1">
//                             <label className="text-xs font-semibold text-gray-600">الشهر</label>
//                             <select className="w-full px-4 py-2.5 rounded-xs border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#a47d52] focus:border-transparent bg-white text-sm" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
//                                 <option value="">جميع الأشهر</option>
//                                 {monthOptions.map((m) => (<option key={m.value} value={m.value}>{m.label}</option>))}
//                             </select>
//                         </div>
//                     </div>

//                     {/* Active filter chips */}
//                     {activeFiltersCount > 0 && (
//                         <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
//                             {searchTerm && <span className="px-2 py-1 rounded-xs bg-[#a47d52]/10 text-[#a47d52] text-xs font-semibold">بحث: {searchTerm}</span>}
//                             {filterType && <span className="px-2 py-1 rounded-xs bg-[#a47d52]/10 text-[#a47d52] text-xs font-semibold">النوع: {filterType === 'deposit' ? 'إيداع' : 'سحب'}</span>}
//                             {filterPaymentMethod && <span className="px-2 py-1 rounded-xs bg-[#a47d52]/10 text-[#a47d52] text-xs font-semibold">الدفع: {PAYMENT_METHOD_LABELS[filterPaymentMethod]?.ar || filterPaymentMethod}</span>}
//                             {filterDateFrom && <span className="px-2 py-1 rounded-xs bg-[#a47d52]/10 text-[#a47d52] text-xs font-semibold">من: {filterDateFrom}</span>}
//                             {filterDateTo && <span className="px-2 py-1 rounded-xs bg-[#a47d52]/10 text-[#a47d52] text-xs font-semibold">إلى: {filterDateTo}</span>}
//                             {filterMonth && <span className="px-2 py-1 rounded-xs bg-[#a47d52]/10 text-[#a47d52] text-xs font-semibold">الشهر: {filterMonth}</span>}
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* TABLE */}
//             <div className="no-print max-w-full mx-auto px-4 md:px-3">
//                 <div className="bg-white rounded-xs shadow-lg overflow-hidden">
//                     {loading ? (
//                         <div className="flex justify-center items-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#a47d52]"></div></div>
//                     ) : transactions.length === 0 ? (
//                         <div className="text-center py-20">
//                             <MdAccountBalanceWallet className="mx-auto text-gray-300" size="56" />
//                             <p className="text-gray-500 text-lg mt-3">لا توجد معاملات</p>
//                             <p className="text-gray-400 text-sm mt-2">قم بإضافة معاملة جديدة</p>
//                         </div>
//                     ) : (
//                         <>
//                             <div className="overflow-x-auto">
//                                 <table className="w-full min-w-[900px]">
//                                     <thead className="bg-[#f8f7f5] text-[#a47d52] sticky top-0 z-10">
//                                         <tr>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">#</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">رقم المعاملة</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">التاريخ</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">النوع</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">طريقة الدفع</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">من حساب</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">الى حساب</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">المستلم / المُسلِّم</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">المبلغ</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-bold">البيان</th>
//                                             <th className="px-3 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-bold">الإجراءات</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody>
//                                         {transactions.map((t, idx) => (
//                                             <tr key={t.id} className="border-b border-gray-200 odd:bg-white even:bg-gray-50 hover:bg-[#f8f2e7] transition-colors duration-200">
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700">{(currentPage - 1) * pageSize + idx + 1}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-medium text-gray-800">{t.transaction_no}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700" dir="ltr">{formatDate(t.transaction_date)}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm">{getTypeBadge(t.transaction_type)}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm">{getPaymentMethodBadge(t.payment_method)}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm">{renderAccountValue(t.account_from)}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm">{t.account_to}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm">{getPersonDisplay(t)}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm">{getAmountDisplay(t)}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-700 max-w-[150px] truncate" title={t.statement || ''}>{t.statement || '-'}</td>
//                                                 <td className="px-3 sm:px-6 py-3 sm:py-4 text-center">
//                                                     <div className="flex justify-center gap-1 sm:gap-2">
//                                                         <button onClick={() => handleUpdate(t)} className="cursor-pointer p-1.5 sm:p-2 bg-white rounded-xs transition-all duration-200 hover:scale-105" title="توقيع"><FaFileSignature className="text-[#a47d52]" size="18" /></button>
//                                                         <button onClick={() => handleViewTransaction(t.id)} className="cursor-pointer p-1.5 sm:p-2 bg-white rounded-xs transition-all duration-200 hover:scale-105" title="عرض"><BiSolidShow className="text-green-600" size="18" /></button>
//                                                         <button onClick={() => handleDelete(t.id)} className="cursor-pointer p-1.5 sm:p-2 bg-white rounded-xs transition-all duration-200 hover:scale-105" title="حذف"><MdDeleteForever className="text-red-600" size="18" /></button>
//                                                     </div>
//                                                 </td>
//                                             </tr>
//                                         ))}
//                                     </tbody>
//                                     <tfoot>
//                                         <tr className="bg-[#f8f7f5] border-t-2 border-[#a47d52]">
//                                             <td colSpan="8" className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-gray-900">الإجمالي الكلي — الصفحة الحالية</td>
//                                             <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-green-700">{formatMoney(pageStats.totalDeposit)}</td>
//                                             <td className="px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-extrabold text-red-700">{formatMoney(pageStats.totalWithdraw)}</td>
//                                             <td className={`px-3 sm:px-6 py-3 sm:py-4 text-center text-xs sm:text-sm font-extrabold ${pageStats.balance >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatMoney(pageStats.balance)}</td>
//                                         </tr>
//                                     </tfoot>
//                                 </table>
//                             </div>
//                             <div className="px-3 sm:px-6 py-4 border-t border-gray-200">
//                                 <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
//                                     <div className="text-xs sm:text-sm text-gray-600 text-center sm:text-right">عرض {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalCount)} من {totalCount} معاملة</div>
//                                     {renderPagination()}
//                                 </div>
//                             </div>
//                         </>
//                     )}
//                 </div>
//             </div>

//             {/* PRINT / PDF VIEW */}
//             <div className="print-area">
//                 <table dir="ltr" style={{ direction: 'ltr', width: '100%', borderCollapse: 'collapse', fontFamily: 'Calibri, Arial, sans-serif' }}>
//                     <thead>
//                         <tr>
//                             <th colSpan={10} style={{ padding: '10px 6px 4px', border: '1px solid #000', borderBottom: 'none', background: '#FFFFFF' }}>
//                                 <div style={{ display: 'flex', justifyContent: 'center' }}>
//                                     <img src={logogo} alt="logo" style={{ height: 72, width: 64, objectFit: 'cover', borderRadius: '50%' }} className="object-contain scale-[2.5] transform-gpu my-2" />
//                                 </div>
//                             </th>
//                         </tr>
//                         <tr>
//                             <th colSpan={10} style={{ padding: '4px 6px 10px', border: '1px solid #000', borderTop: 'none', background: '#FFFFFF' }}>
//                                 <div style={{ textAlign: 'center' }}>
//                                     <div style={{ fontSize: 26, fontWeight: 800, color: '#1e3a8a' }}>{COMPANY_NAME_EN} — {COMPANY_NAME_AR}</div>
//                                     <div style={{ fontSize: 20, fontWeight: 700, color: '#a47d52', marginTop: 6 }}>Accounting Worksheet — ورقة عمل المحاسبة</div>
//                                     <div style={{ fontSize: 15, fontWeight: 400, color: '#333', marginTop: 4 }}>Generated: {printGeneratedAt}</div>
//                                 </div>
//                             </th>
//                         </tr>
//                         <tr>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Serial No.{'\n'}الرقم التسلسلي</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Date{'\n'}التاريخ</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Voucher No.{'\n'}رقم السند</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Inv / Receipt No.{'\n'}رقم الفاتوره / الايصال</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Recipient / Deliverer{'\n'}المستلم / المستفيد</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Description{'\n'}البيان</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>To Account{'\n'}تم التحويل الى حساب</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Income{'\n'}الدخل</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Expense{'\n'}المصروف</th>
//                             <th style={{ ...thStyle, background: '#e9e6e1', color: '#a47d52' }}>Balance{'\n'}الرصيد</th>
//                         </tr>
//                     </thead>
//                     <tbody>
//                         {printRows.map((t, idx) => (
//                             <tr key={t.id} style={{ background: idx % 2 === 0 ? '#FFFFFF' : '#faf7f0' }}>
//                                 <td style={tdStyle}>{idx + 1}</td>
//                                 <td style={tdStyle} dir="ltr">{formatDate(t.transaction_date)}</td>
//                                 <td style={tdStyle}>{t.transaction_no}</td>
//                                 <td style={tdStyle}>{t.document_no}</td>
//                                 <td style={tdStyle}>{t.transaction_type === 'withdraw' ? (t.person_receipt || '-') : (t.person_deliver || '-')}</td>
//                                 <td style={{ ...tdStyle, textAlign: 'right', maxWidth: 260 }}>{t.statement || '-'}</td>
//                                 <td style={tdStyle}>{t.account_to || '-'}</td>
//                                 <td style={{ ...tdStyle, color: '#16a34a', fontWeight: 700 }}>{t.transaction_type === 'deposit' ? formatMoney(t.amount) : ''}</td>
//                                 <td style={{ ...tdStyle, color: '#ef4444', fontWeight: 700 }}>{t.transaction_type === 'withdraw' ? formatMoney(t.amount) : ''}</td>
//                                 <td style={{ ...tdStyle, fontWeight: 800, fontSize: 18, color: '#1e3a8a' }}>{formatMoney(t.runningBalance)}</td>
//                             </tr>
//                         ))}
//                     </tbody>
//                     <tfoot>
//                         <tr style={{ background: '#e9e6e1', borderTop: '2px solid #a47d52' }}>
//                             <td colSpan={7} style={{ ...tdStyle, fontWeight: 800, textAlign: 'right', fontSize: 18, background: '#e9e6e1' }}>Gross Total — المجموع الكلي</td>
//                             <td style={{ ...tdStyle, fontWeight: 800, color: '#16a34a', fontSize: 20, background: '#e9e6e1' }}>{formatMoney(printTotals.totalIncome)}</td>
//                             <td style={{ ...tdStyle, fontWeight: 800, color: '#ef4444', fontSize: 20, background: '#e9e6e1' }}>{formatMoney(printTotals.totalExpense)}</td>
//                             <td style={{ ...tdStyle, fontWeight: 800, fontSize: 22, color: '#1e3a8a', background: '#e9e6e1' }}>{formatMoney(printTotals.balance)}</td>
//                         </tr>
//                     </tfoot>
//                 </table>
//             </div>

//             {/* MODALS */}
//             {isModalOpen && (
//                 <div className="fixed inset-0 z-50 overflow-y-auto no-print">
//                     <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
//                     <div className="flex min-h-full items-center justify-center p-4">
//                         <div className="relative rounded-xs shadow-xl max-w-7xl w-full max-h-[90vh] overflow-y-auto bg-[#f8f7f5]">
//                             <button onClick={handleCloseModal} className="sticky top-4 float-end z-10 p-2 bg-white rounded-xs shadow-md hover:bg-gray-100 transition-colors m-4" title="Close">
//                                 <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
//                             </button>
//                             <TransactionDetails transactionId={selectedTransactionId} onClose={handleCloseModal} />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {showAddDepositModal && (
//                 <div className="fixed inset-0 z-50 overflow-y-auto no-print">
//                     <div className="flex min-h-full items-center justify-center p-4">
//                         <div className="relative w-full max-w-4xl">
//                             <AddDeposit onClose={handleModalClose} initialData={selectedTransaction} isEditMode={!!selectedTransaction} onSuccess={() => fetchTransactions(currentPage)} />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {showAddWithdrawModal && (
//                 <div className="fixed inset-0 z-50 overflow-y-auto no-print">
//                     <div className="flex min-h-full items-center justify-center p-4">
//                         <div className="relative w-full max-w-4xl">
//                             <AddWithdraw onClose={handleModalClose} initialData={selectedTransaction} isEditMode={!!selectedTransaction} onSuccess={() => fetchTransactions(currentPage)} />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* Bulk transaction import modal */}
//             {showBulkTransactionModal && (
//                 <div className="fixed inset-0 z-[60] overflow-y-auto no-print">
//                     <div
//                         className="fixed inset-0 bg-black/50 backdrop-blur-sm"
//                         onClick={() => setShowBulkTransactionModal(false)}
//                     />
//                     <div className="flex min-h-full items-center justify-center p-3 sm:p-5">
//                         <div className="relative w-full max-w-4xl">
//                             <AddBulkTransaction
//                                 onClose={() => setShowBulkTransactionModal(false)}
//                                 onSuccess={() => {
//                                     setShowBulkTransactionModal(false);
//                                     setCurrentPage(1);
//                                     fetchTransactions(1);
//                                 }}
//                             />
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* Custom delete confirmation modal */}
//             {transactionToDelete !== null && (
//                 <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 no-print">
//                     <div
//                         className="absolute inset-0 bg-black/50 backdrop-blur-sm"
//                         onClick={() => !isDeleting && setTransactionToDelete(null)}
//                     />
//                     <div className="relative z-10 w-full max-w-md rounded-xs bg-white shadow-2xl border border-gray-200 overflow-hidden">
//                         <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 bg-red-50">
//                             <div className="flex items-center justify-center w-10 h-10 rounded-xs bg-red-100">
//                                 <MdDeleteForever className="text-red-600" size={24} />
//                             </div>
//                             <div>
//                                 <h3 className="text-lg font-bold text-gray-800">تأكيد حذف المعاملة</h3>
//                                 <p className="text-xs text-gray-500">يرجى التأكيد قبل المتابعة</p>
//                             </div>
//                         </div>
//                         <div className="px-5 py-6">
//                             <p className="text-sm text-gray-700 leading-7">
//                                 هل أنت متأكد من حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء بعد التأكيد.
//                             </p>
//                         </div>
//                         <div className="flex justify-end gap-2 px-5 py-4 bg-gray-50 border-t border-gray-100">
//                             <button
//                                 type="button"
//                                 disabled={isDeleting}
//                                 onClick={() => setTransactionToDelete(null)}
//                                 className="px-4 py-2.5 rounded-xs border border-gray-300 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-100 transition-colors disabled:opacity-50"
//                             >
//                                 إلغاء
//                             </button>
//                             <button
//                                 type="button"
//                                 disabled={isDeleting}
//                                 onClick={confirmDelete}
//                                 className="flex items-center gap-2 px-4 py-2.5 rounded-xs bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-50"
//                             >
//                                 <MdDeleteForever size={18} />
//                                 {isDeleting ? 'جارٍ الحذف...' : 'تأكيد الحذف'}
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// const thStyle = { border: '1px solid #000', padding: '10px 8px', fontSize: 15, fontWeight: 700, color: '#a47d52', textAlign: 'center', whiteSpace: 'pre-line', background: '#e9e6e1' };
// const tdStyle = { border: '1px solid #ccc', padding: '9px 8px', fontSize: 14, color: '#000', textAlign: 'center' };

// export default Transaction;


