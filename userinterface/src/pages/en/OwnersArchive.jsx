import React, { useState, useEffect, useRef, useMemo } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { MdDeleteForever, MdModeEdit, MdVisibility, MdClose } from 'react-icons/md';
import { FiUser, FiPhone, FiLock, FiGrid, FiList, FiAlertTriangle, FiUploadCloud, FiCheckSquare, FiCalendar, FiHome, FiDollarSign, FiSearch, FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { FaArchive, FaPlus, FaUserShield, FaTrash, FaUserEdit, FaMapMarkerAlt, FaFileExcel } from 'react-icons/fa';

import AddEditLandLord from "../../components/en/listing/AddEditLandLoard";
import LandLoardDetails from "../../components/en/listing/LandLordDetails";
import AddOwnersArchive from "../../components/en/listing/AddOwnersArchive";
import { usePermissions } from "../context/PermissionsContext";

import logo from '../../assets/images/logogo-removebg-old.png';

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

// ---------- Helpers ----------
const formatPrice = (value) => {
    if (!value || Number(value) === 0) return '—';
    return Number(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

const userLabel = (u) => `${u.first_name || u.username || 'User'} ${u.last_name || ''}`.trim();

const UNASSIGN_VALUE = "unassigned";

const INPUT_CLASS = "w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]";
const SELECT_CLASS = "px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#4285F4]";

// Pagination
const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];
const DEFAULT_PAGE_SIZE = 50;
const EXPORT_PAGE_SIZE = 500;

const getPageNumbers = (current, total) => {
    const pages = [];
    const delta = 2;
    for (let i = 1; i <= total; i++) {
        if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
            pages.push(i);
        } else if (pages[pages.length - 1] !== '...') {
            pages.push('...');
        }
    }
    return pages;
};

// =====================================================================
// ✅ GROUP RECORDS THAT SHARE THE SAME / COMMON NAME OR PHONE
// =====================================================================
const normPhone = (v) => (v || '').replace(/\s/g, '').split('/')[0];
const normName = (v) => (v || '').trim().toLowerCase();

const groupOwnersByNameOrPhone = (list) => {
    const parent = list.map((_, i) => i);

    const find = (x) => {
        while (parent[x] !== x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };

    const union = (a, b) => {
        const ra = find(a);
        const rb = find(b);
        if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
    };

    const firstSeen = new Map();
    list.forEach((owner, i) => {
        const keys = [];
        const phone = normPhone(owner.phone);
        const name = normName(owner.name);
        if (phone) keys.push(`p:${phone}`);
        if (name) keys.push(`n:${name}`);
        keys.forEach((key) => {
            if (firstSeen.has(key)) union(i, firstSeen.get(key));
            else firstSeen.set(key, i);
        });
    });

    const groups = new Map();
    list.forEach((owner, i) => {
        const root = find(i);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(owner);
    });

    return Array.from(groups.values());
};

const getGroupReason = (group) => {
    const phones = group.map((o) => normPhone(o.phone)).filter(Boolean);
    const names = group.map((o) => normName(o.name)).filter(Boolean);

    const allSamePhone = phones.length === group.length && new Set(phones).size === 1;
    const allSameName = names.length === group.length && new Set(names).size === 1;

    if (allSamePhone && allSameName) return 'Same name & phone';
    if (allSamePhone) return 'Same phone';
    if (allSameName) return 'Same name';
    return 'Common name / phone';
};

const buildGroupMeta = (groups) => {
    const meta = {};
    let groupNo = 0;

    groups.forEach((group) => {
        if (group.length < 2) {
            group.forEach((o) => { meta[o.id] = { grouped: false }; });
            return;
        }

        groupNo += 1;
        const reason = getGroupReason(group);

        group.forEach((o, idx) => {
            const p = normPhone(o.phone);
            const n = normName(o.name);
            meta[o.id] = {
                grouped: true,
                groupNo,
                size: group.length,
                reason,
                isFirst: idx === 0,
                isLast: idx === group.length - 1,
                sharedPhone: !!p && group.filter((x) => normPhone(x.phone) === p).length > 1,
                sharedName: !!n && group.filter((x) => normName(x.name) === n).length > 1,
            };
        });
    });

    return meta;
};

// ---------- Pagination bar ----------
const Pagination = ({ page, pageSize, totalCount, loading, onPageChange, onPageSizeChange }) => {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, totalCount);

    const btn = "min-w-[36px] px-3 py-1.5 text-sm font-bold border rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

    return (
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-4 border-t border-gray-100 bg-gray-50">
            <div className="flex items-center gap-3 text-sm text-gray-600">
                <span className="font-bold">{from}–{to} of {totalCount}</span>
                <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none"
                    disabled={loading}
                >
                    {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n} / page</option>)}
                </select>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)} title="Previous page">
                    <FiChevronLeft />
                </button>

                {getPageNumbers(page, totalPages).map((p, idx) =>
                    p === '...' ? (
                        <span key={`dots-${idx}`} className="px-2 text-gray-400">…</span>
                    ) : (
                        <button
                            key={p}
                            disabled={loading}
                            onClick={() => onPageChange(p)}
                            className={`${btn} ${p === page ? "bg-[#4285F4] border-[#4285F4] text-white" : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"}`}
                        >
                            {p}
                        </button>
                    )
                )}

                <button className={`${btn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`} disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)} title="Next page">
                    <FiChevronRight />
                </button>
            </div>
        </div>
    );
};

// ======================================================================
const OwnersArchive = () => {
    const { permissions } = usePermissions();

    const [owners, setOwners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState("table");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [totalCount, setTotalCount] = useState(0);

    const tableScrollRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollButtons = () => {
        const el = tableScrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 2);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };

    const scrollTableBy = (direction) => {
        tableScrollRef.current?.scrollBy({ left: direction * 500, behavior: 'smooth' });
    };

    useEffect(() => {
        updateScrollButtons();
        window.addEventListener('resize', updateScrollButtons);
        return () => window.removeEventListener('resize', updateScrollButtons);
    }, [owners, viewMode, loading, initialLoading]);

    const [showAddEditModal, setShowAddEditModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showBulkImportModal, setShowBulkImportModal] = useState(false);
    const [selectedOwner, setSelectedOwner] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

    const [selectedIds, setSelectedIds] = useState([]);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [selectedUser, setSelectedUser] = useState("");
    const [bulkActionLoading, setBulkActionLoading] = useState(false);
    const [chunkSize, setChunkSize] = useState(100);
    const [isSelectingAll, setIsSelectingAll] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [searchArea, setSearchArea] = useState("");
    const [searchCommunity, setSearchCommunity] = useState("");
    const [searchSubCommunity, setSearchSubCommunity] = useState("");
    const [searchResponsibility, setSearchResponsibility] = useState("");
    const [searchDate, setSearchDate] = useState("");
    const [searchCategory, setSearchCategory] = useState("");
    const [searchOffer, setSearchOffer] = useState("");

    const withReset = (setter) => (value) => {
        setter(value);
        setPage(1);
    };

    const [isGeneratingExcel, setIsGeneratingExcel] = useState(false);
    const [isGeneratingFollowup, setIsGeneratingFollowup] = useState(false);

    const requestId = useRef(0);
    const controllerRef = useRef(null);

    const canViewAll = permissions?.view_all_archive_owners === true;
    const canCreate = permissions?.create_bulk_archive_owners === true;
    const canUpdate = permissions?.update_bulk_responsibility_archive_owners === true;
    const canDelete = permissions?.delete_bulk_archive_owners === true;

    const activeFilterCount = [searchTerm, searchArea, searchCommunity, searchSubCommunity, searchResponsibility, searchDate, searchCategory, searchOffer].filter(Boolean).length;

    const allPageSelected = owners.length > 0 && owners.every((o) => selectedIds.includes(o.id));

    const { displayOwners, groupMeta } = useMemo(() => {
        const groups = groupOwnersByNameOrPhone(owners);
        return {
            displayOwners: groups.flat(),
            groupMeta: buildGroupMeta(groups),
        };
    }, [owners]);

    const buildParams = (p = page, size = pageSize) => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.append('search', searchTerm.trim());
        if (searchArea.trim()) params.append('area', searchArea.trim());
        if (searchCommunity.trim()) params.append('community', searchCommunity.trim());
        if (searchSubCommunity.trim()) params.append('sub_community', searchSubCommunity.trim());
        if (searchResponsibility) params.append('responsibility', searchResponsibility);
        if (searchDate) params.append('last_communication_date', searchDate);
        if (searchCategory) params.append('property_category', searchCategory);
        if (searchOffer) params.append('property_offer', searchOffer);
        params.append('page', p);
        params.append('page_size', size);
        return params;
    };

    const buildQueryString = () => `?${buildParams().toString()}`;

    const fetchOwners = async (queryString = "") => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        const myRequest = ++requestId.current;
        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('Please login to view Archive Owners');
                setLoading(false);
                window.location.href = '/login';
                return;
            }

            const response = await fetch(`${BASE}/api/archive-owners/${queryString}`, {
                method: "GET",
                signal: controller.signal,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error('Session expired. Please login again.');
                    localStorage.removeItem('access_token');
                    window.location.href = '/login';
                } else if (response.status === 404) {
                    setPage((p) => Math.max(1, p - 1));
                    return;
                } else {
                    toast.error('Failed to load Archive Owners');
                }
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (myRequest !== requestId.current) return;

            if (Array.isArray(data)) {
                setOwners(data);
                setTotalCount(data.length);
            } else {
                setOwners(Array.isArray(data.results) ? data.results : []);
                setTotalCount(data.count ?? 0);
            }
        } catch (err) {
            if (err.name === 'AbortError') return;
            if (myRequest !== requestId.current) return;
            setError('Failed to load Archive Owners');
            console.error('Error fetching archive owners:', err);
        } finally {
            if (myRequest === requestId.current) {
                setLoading(false);
                setInitialLoading(false);
            }
        }
    };

    const refreshOwners = () => fetchOwners(buildQueryString());

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchOwners(buildQueryString());
        }, 400);
        return () => clearTimeout(timeout);
    }, [page, pageSize, searchTerm, searchArea, searchCommunity, searchSubCommunity, searchResponsibility, searchDate, searchCategory, searchOffer]);

    useEffect(() => {
        setSelectedIds([]);
    }, [searchTerm, searchArea, searchCommunity, searchSubCommunity, searchResponsibility, searchDate, searchCategory, searchOffer]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    const handlePageChange = (newPage) => {
        setPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handlePageSizeChange = (size) => {
        setPageSize(size);
        setPage(1);
    };

    const refreshAfterRemoval = (removedCount) => {
        if (removedCount >= owners.length && page > 1) {
            setPage((p) => p - 1);
        } else {
            refreshOwners();
        }
    };

    const fetchUsers = async () => {
        if (users.length > 0 || loadingUsers) return;
        setLoadingUsers(true);
        try {
            const token = localStorage.getItem('access_token');
            const response = await fetch(`${BASE}/api/users/`, {
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                const userList = Array.isArray(data) ? data : (data.results || data.users || []);
                setUsers(userList.filter(u => u.role === 'listing' || u.role === 'listing_sales_rent'));
            }
        } catch (err) {
            console.error("Failed to load users", err);
        } finally {
            setLoadingUsers(false);
        }
    };

    useEffect(() => {
        if (canViewAll) fetchUsers();
    }, [canViewAll]);

    const handleSmartSelectAll = () => {
        const totalVisibleRecords = owners.length;
        if (allPageSelected && totalVisibleRecords > 0) {
            const pageIds = owners.map((o) => o.id);
            setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
            return;
        }
        if (chunkSize === "All") {
            setSelectedIds(owners.map(o => o.id));
            return;
        }
        const nextChunk = owners
            .filter(o => !selectedIds.includes(o.id))
            .slice(0, chunkSize)
            .map(o => o.id);

        if (nextChunk.length === 0) {
            toast.info("All records on this page are already selected.");
            return;
        }
        setSelectedIds(prev => [...prev, ...nextChunk]);
    };

    const toggleSelectRow = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
    };

    const handleSelectAllFiltered = async () => {
        if (totalCount === 0) return;
        setIsSelectingAll(true);
        try {
            const all = await fetchAllForExport();
            setSelectedIds(all.map((o) => o.id));
            toast.success(`✅ Selected all ${all.length} matching records.`);
        } catch (err) {
            console.error(err);
            toast.error("❌ Failed to select all records.");
        } finally {
            setIsSelectingAll(false);
        }
    };

    const ID_CHUNK = 1000;
    const chunkIds = (ids) => {
        const out = [];
        for (let i = 0; i < ids.length; i += ID_CHUNK) out.push(ids.slice(i, i + ID_CHUNK));
        return out;
    };

    const handleBulkDelete = async () => {
        setBulkActionLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            for (const ids of chunkIds(selectedIds)) {
                const response = await fetch(`${BASE}/api/archive-owners/bulk-delete/`, {
                    method: 'DELETE',
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({ ids })
                });

                if (!response.ok) throw new Error("Failed to bulk delete");
            }

            const removed = selectedIds.length;
            toast.success(`✅ Successfully deleted ${removed} records.`);
            setBulkDeleteConfirm(false);
            setSelectedIds([]);
            refreshAfterRemoval(removed);
        } catch (err) {
            console.error(err);
            toast.error("❌ Error deleting records.");
        } finally {
            setBulkActionLoading(false);
        }
    };

    const handleBulkAssign = async () => {
        if (!selectedUser) return toast.error("Please select a user to assign.");
        const isUnassign = selectedUser === UNASSIGN_VALUE;

        setBulkActionLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            for (const ids of chunkIds(selectedIds)) {
                const response = await fetch(`${BASE}/api/archive-owners/bulk-assign/`, {
                    method: 'PATCH',
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        ids,
                        responsibility_id: isUnassign ? null : selectedUser
                    })
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || "Failed to bulk assign");
                }
            }

            const assignedUserObj = isUnassign ? null : users.find(u => u.id.toString() === selectedUser.toString());
            const assignedName = isUnassign ? "Unassigned" : (assignedUserObj ? userLabel(assignedUserObj) : "Assigned User");

            setOwners(prevOwners =>
                prevOwners.map(owner =>
                    selectedIds.includes(owner.id)
                        ? { ...owner, responsibility: isUnassign ? null : selectedUser, responsibility_name: isUnassign ? null : assignedName }
                        : owner
                )
            );

            toast.success(
                isUnassign
                    ? `✅ Responsibility removed from ${selectedIds.length} records.`
                    : `✅ Successfully assigned responsibility for ${selectedIds.length} records.`
            );
            setSelectedIds([]);
            setShowAssignModal(false);
            setSelectedUser("");
            refreshOwners();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        } finally {
            setBulkActionLoading(false);
        }
    };

    const confirmDelete = (owner) => {
        if (!canDelete) return toast.error("You don't have permission to delete archive owners.");
        setDeleteConfirm(owner);
    };

    const handleDeleteOwner = async () => {
        if (!deleteConfirm) return;
        const id = deleteConfirm.id;
        setDeletingId(id);
        try {
            const token = localStorage.getItem('access_token');
            const response = await fetch(`${BASE}/api/archive-owners/${id}/delete/`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });

            if (!response.ok) {
                toast.error('Failed to delete Archive Owner');
                return;
            }

            toast.success(`✅ Archive Owner deleted successfully!`);
            setSelectedIds((prev) => prev.filter((x) => x !== id));
            setDeleteConfirm(null);
            refreshAfterRemoval(1);
        } catch (err) {
            toast.error('Server connection error');
        } finally {
            setDeletingId(null);
        }
    };

    const handleOpenCreate = () => {
        if (!canCreate) return toast.error("You don't have permission to create archive owners.");
        setSelectedOwner(null);
        setShowAddEditModal(true);
    };

    const handleOpenEdit = (owner) => {
        if (!canUpdate) return toast.error("You don't have permission to edit archive owners.");
        setSelectedOwner(owner);
        setShowAddEditModal(true);
    };

    const handleOpenDetails = (owner) => {
        setSelectedOwner(owner);
        setShowDetailsModal(true);
    };

    const handleCloseModals = () => {
        setShowAddEditModal(false);
        setShowDetailsModal(false);
        setShowBulkImportModal(false);
        setShowAssignModal(false);
        setSelectedOwner(null);
        setDeleteConfirm(null);
    };

    const clearFilters = () => {
        setSearchTerm("");
        setSearchArea("");
        setSearchCommunity("");
        setSearchSubCommunity("");
        setSearchResponsibility("");
        setSearchDate("");
        setSearchCategory("");
        setSearchOffer("");
        setPage(1);
    };

    const fetchAllForExport = async () => {
        const token = localStorage.getItem('access_token');
        let pageNo = 1;
        let all = [];
        while (true) {
            const params = buildParams(pageNo, EXPORT_PAGE_SIZE);
            const res = await fetch(`${BASE}/api/archive-owners/?${params.toString()}`, {
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to fetch records for export');
            const data = await res.json();
            if (Array.isArray(data)) return data;
            all = all.concat(data.results || []);
            if (!data.next) break;
            pageNo++;
        }
        return all;
    };

    const getRecordsToExport = () => {
        if (selectedIds.length > 0) {
            return displayOwners.filter(o => selectedIds.includes(o.id));
        }
        return displayOwners;
    };

    // ✅ Helper: returns Set of owner ids that share a name or phone with another row
    // so we can highlight the corresponding Excel cell in red-200.
    const getSharedHighlightSets = (records) => {
        const groups = groupOwnersByNameOrPhone(records);
        const sharedNames = new Set();   // normName keys that appear in groups of size >= 2
        const sharedPhones = new Set();  // normPhone keys that appear in groups of size >= 2

        groups.forEach((group) => {
            if (group.length < 2) return;

            const nameCounts = new Map();
            const phoneCounts = new Map();

            group.forEach((o) => {
                const n = normName(o.name);
                const p = normPhone(o.phone);
                if (n) nameCounts.set(n, (nameCounts.get(n) || 0) + 1);
                if (p) phoneCounts.set(p, (phoneCounts.get(p) || 0) + 1);
            });

            nameCounts.forEach((count, key) => { if (count > 1) sharedNames.add(key); });
            phoneCounts.forEach((count, key) => { if (count > 1) sharedPhones.add(key); });
        });

        return { sharedNames, sharedPhones };
    };

    const handleExportExcel = async () => {
        if (totalCount === 0) return toast.error("No records to export.");
        const recordsToExport = getRecordsToExport();

        if (recordsToExport.length === 0) {
            return toast.info("No records selected to export. Please select rows or clear selection to export the page.");
        }

        setIsGeneratingExcel(true);
        const toastId = toast.loading("Preparing Excel...");

        try {
            const mod = await import('exceljs');
            const ExcelJS = mod.default || mod;

            const workbook = new ExcelJS.Workbook();
            const ws = workbook.addWorksheet('Archive Properties', {
                views: [{ rightToLeft: false, state: 'frozen', ySplit: 3 }],
            });

            const FONT = 'Tahoma';
            const border = { top: { style: 'thin', color: { argb: 'FF999999' } }, left: { style: 'thin', color: { argb: 'FF999999' } }, bottom: { style: 'thin', color: { argb: 'FF999999' } }, right: { style: 'thin', color: { argb: 'FF999999' } } };
            const align = { vertical: 'middle', horizontal: 'left', wrapText: true, readingOrder: 'ltr' };

            ws.columns = [
                { width: 32 }, { width: 18 }, { width: 22 }, { width: 24 }, { width: 24 }, { width: 40 }, { width: 22 },
            ];

            try {
                const response = await fetch(logo);
                const blob = await response.blob();
                const base64data = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
                const imageId = workbook.addImage({ base64: base64data, extension: 'png' });
                ws.addImage(imageId, { tl: { col: 0, row: 0 }, ext: { width: 250, height: 75 } });
            } catch (err) {
                console.error("Failed to load logo for Excel", err);
            }

            ws.mergeCells('A2:G2');
            const title = ws.getCell('A2');
            title.value = `Archive Properties Sheet — ${new Date().toLocaleDateString()}`;
            title.font = { name: 'Arial', size: 18, bold: true, color: { argb: 'FF1e3a8a' } };
            title.alignment = { vertical: 'middle', horizontal: 'left', readingOrder: 'ltr' };

            ws.getRow(1).height = 110;
            ws.getRow(2).height = 34;
            ws.getRow(3).height = 28;

            const headerRow = ws.addRow(['Name', 'Phone', 'Unit No', 'Community', 'Sub-community', 'Notes', 'Responsibility']);
            headerRow.eachCell((cell) => {
                cell.font = { name: FONT, size: 12, bold: true };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F7F5' } };
                cell.alignment = align;
                cell.border = border;
            });

            // ✅ Compute shared name / phone keys so we can highlight the matching cell in red-200
            const { sharedNames, sharedPhones } = getSharedHighlightSets(recordsToExport);
            const RED_200 = 'FFFECACA'; // red-200

            recordsToExport.forEach((owner) => {
                const row = ws.addRow([
                    owner.name || owner.company || '—',
                    owner.phone || '—',
                    owner.unit_no || '—',
                    owner.community || '—',
                    owner.sub_community || '—',
                    '',
                    owner.responsibility_name || 'Unassigned',
                ]);
                row.eachCell({ includeEmpty: true }, (cell) => {
                    cell.font = { name: FONT, size: 12 };
                    cell.alignment = align;
                    cell.border = border;
                });

                // ✅ Highlight Name cell (col 1) if this record shares its name with another
                const n = normName(owner.name);
                if (n && sharedNames.has(n)) {
                    const cell = row.getCell(1);
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_200 } };
                    cell.font = { name: FONT, size: 12, bold: true, color: { argb: 'FF991B1B' } };
                }

                // ✅ Highlight Phone cell (col 2) if this record shares its phone with another
                const p = normPhone(owner.phone);
                if (p && sharedPhones.has(p)) {
                    const cell = row.getCell(2);
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_200 } };
                    cell.font = { name: FONT, size: 12, bold: true, color: { argb: 'FF991B1B' } };
                }
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Archive_Owners_${new Date().toISOString().slice(0, 10)}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.update(toastId, { render: `✅ Excel downloaded! (${recordsToExport.length} records)`, type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            console.error("Excel error:", err);
            toast.update(toastId, { render: "❌ Failed to generate Excel file", type: "error", isLoading: false, autoClose: 4000 });
        } finally {
            setIsGeneratingExcel(false);
        }
    };

    const handleExportExcelFollowup = async () => {
        if (totalCount === 0) return toast.error("No records to export.");
        const recordsToExport = getRecordsToExport();

        if (recordsToExport.length === 0) {
            return toast.info("No records selected to export. Please select rows or clear selection to export the page.");
        }

        setIsGeneratingFollowup(true);
        const toastId = toast.loading("Preparing Followup Excel...");

        try {
            const mod = await import('exceljs');
            const ExcelJS = mod.default || mod;

            const workbook = new ExcelJS.Workbook();
            const ws = workbook.addWorksheet('Followup', {
                views: [{ rightToLeft: false, state: 'frozen', ySplit: 4 }],
            });

            const FONT = 'Tahoma';
            const border = { top: { style: 'thin', color: { argb: 'FF999999' } }, left: { style: 'thin', color: { argb: 'FF999999' } }, bottom: { style: 'thin', color: { argb: 'FF999999' } }, right: { style: 'thin', color: { argb: 'FF999999' } } };
            const align = { vertical: 'middle', horizontal: 'left', wrapText: true, readingOrder: 'ltr' };

            ws.columns = [
                { width: 32 }, { width: 16 }, { width: 22 }, { width: 16 }, { width: 36 }, { width: 40 }, { width: 12 }, { width: 16 }, { width: 16 }, { width: 22 }, { width: 40 },
            ];

            try {
                const response = await fetch(logo);
                const blob = await response.blob();
                const base64data = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
                const imageId = workbook.addImage({ base64: base64data, extension: 'png' });
                ws.addImage(imageId, { tl: { col: 0, row: 0 }, ext: { width: 250, height: 75 } });
            } catch (err) {
                console.error("Failed to load logo for Followup Excel", err);
            }

            ws.mergeCells('A2:K2');
            const title = ws.getCell('A2');
            title.value = `Archive Properties Followup — ${new Date().toLocaleDateString()}`;
            title.font = { name: 'Arial', size: 18, bold: true, color: { argb: 'FF1e3a8a' } };
            title.alignment = { vertical: 'middle', horizontal: 'left', readingOrder: 'ltr' };

            ws.getRow(1).height = 110;
            ws.getRow(2).height = 34;
            ws.getRow(3).height = 28;

            const headerRow = ws.addRow(['Owner / Phone', 'Last Contact', 'Unit / Ref', 'Property Cat.', 'Location (Area, Comm, Sub)', 'Description', 'Offer', 'Sale Price', 'Rent Price', 'Responsibility', 'Notes']);
            headerRow.eachCell((cell) => {
                cell.font = { name: FONT, size: 12, bold: true };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F7F5' } };
                cell.alignment = align;
                cell.border = border;
            });

            // ✅ Same highlight logic for followup sheet on the "Owner / Phone" cell
            const { sharedNames, sharedPhones } = getSharedHighlightSets(recordsToExport);
            const RED_200 = 'FFFECACA';

            recordsToExport.forEach((owner) => {
                const ownerPhone = `${owner.name || owner.company || '—'}\n${owner.phone || '—'}`;
                const unitRef = owner.refrence_no ? `${owner.unit_no || '—'}\nRef: ${owner.refrence_no}` : (owner.unit_no || '—');
                const location = [owner.area, owner.community, owner.sub_community].filter(Boolean).join(', ') || '—';

                const row = ws.addRow([
                    ownerPhone,
                    owner.last_communication_date || '—',
                    unitRef,
                    owner.property_category || '—',
                    location,
                    owner.description || '—',
                    owner.property_offer || '—',
                    formatPrice(owner.sale_price),
                    formatPrice(owner.rent_price),
                    owner.responsibility_name || 'Unassigned',
                    '',
                ]);
                row.eachCell({ includeEmpty: true }, (cell) => {
                    cell.font = { name: FONT, size: 12 };
                    cell.alignment = align;
                    cell.border = border;
                });

                const n = normName(owner.name);
                const p = normPhone(owner.phone);
                if ((n && sharedNames.has(n)) || (p && sharedPhones.has(p))) {
                    const cell = row.getCell(1);
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_200 } };
                    cell.font = { name: FONT, size: 12, bold: true, color: { argb: 'FF991B1B' } };
                }
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Archive_Owners_Followup_${new Date().toISOString().slice(0, 10)}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.update(toastId, { render: `✅ Followup Excel downloaded! (${recordsToExport.length} records)`, type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            console.error("Followup Excel error:", err);
            toast.update(toastId, { render: "❌ Failed to generate Followup Excel file", type: "error", isLoading: false, autoClose: 4000 });
        } finally {
            setIsGeneratingFollowup(false);
        }
    };

    if (initialLoading) {
        return (
            <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-5">
                <div className="w-12 h-12 border-4 border-[#f8f7f5] border-t-[#4285F4] rounded-full animate-spin"></div>
                <p className="text-[#4285F4] text-lg font-extrabold">Loading Archive Owners...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div dir="ltr" className="min-h-screen bg-white flex flex-col justify-center items-center gap-4 p-5 text-center">
                <span className="text-5xl">⚠️</span>
                <p className="text-red-500 text-lg font-extrabold">{error}</p>
                <button className="bg-[#4285F4] text-white px-8 py-3 rounded-lg font-extrabold transition-colors hover:bg-blue-600" onClick={() => refreshOwners()}>
                    Retry
                </button>
            </div>
        );
    }

    const paginationBar = (
        <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            loading={loading}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
        />
    );

    return (
        <div dir="ltr" className="min-h-screen bg-white py-10 px-5 md:py-12 md:px-8 lg:py-8 lg:px-6 font-sans relative pb-24">
            <ToastContainer position="top-right" theme="light" />

            {/* HEADER */}
            <div className="flex flex-col xl:flex-row justify-between items-center max-w-full mx-auto mb-6 md:mb-8 gap-4">
                <div className="text-center xl:text-left">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-800 tracking-wide flex items-center justify-center xl:justify-start gap-3">
                        <FaArchive className="text-[#4285F4]" /> Archive Properties Sheet
                    </h2>
                    <div className="flex items-center justify-center xl:justify-start gap-2 mt-2">
                        {canViewAll ? (
                            <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2 py-1 rounded-md border border-blue-100">Viewing: All</span>
                        ) : (
                            <span className="bg-orange-50 text-orange-600 text-xs font-bold px-2 py-1 rounded-md border border-orange-100 flex items-center gap-1">
                                <FiLock size={10} /> Viewing: Only My
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-center xl:justify-end gap-3 w-full xl:w-auto">
                    <div className="flex bg-[#f8f7f5] p-1.5 rounded-lg border border-gray-200 shadow-sm">
                        <button onClick={() => setViewMode("cards")} className={`p-2 rounded-md transition-all ${viewMode === "cards" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}><FiGrid size={18} /></button>
                        <button onClick={() => setViewMode("table")} className={`p-2 rounded-md transition-all ${viewMode === "table" ? "bg-white text-[#4285F4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}><FiList size={18} /></button>
                    </div>

                    <button
                        onClick={handleExportExcel}
                        disabled={isGeneratingExcel || totalCount === 0}
                        title="Export records matching the current page or selection to Excel (new data format)"
                        className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-bold text-gray-700 hover:bg-green-50 hover:text-green-600 hover:border-green-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <FaFileExcel className="text-green-600" /> {isGeneratingExcel ? "Generating..." : "Export Excel New Data"}
                    </button>

                    <button
                        onClick={handleExportExcelFollowup}
                        disabled={isGeneratingFollowup || totalCount === 0}
                        title="Export records matching the current page or selection to Excel (followup format)"
                        className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-bold text-gray-700 hover:bg-green-50 hover:text-green-600 hover:border-green-200 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <FaFileExcel className="text-green-600" /> {isGeneratingFollowup ? "Generating..." : "Export Excel Followup"}
                    </button>

                    <button className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-bold text-sm transition-all duration-300 whitespace-nowrap ${canCreate ? "bg-[#1e3a8a] text-white hover:bg-[#172554] hover:shadow-lg hover:-translate-y-0.5" : "bg-gray-300 text-gray-500 cursor-not-allowed"}`} onClick={() => { if (!canCreate) return toast.error("No permission."); setShowBulkImportModal(true); }}>
                        <FiUploadCloud size={18} /> Import
                    </button>
                    <button className={`flex items-center justify-center gap-2 px-6 md:px-8 py-3 rounded-lg font-bold text-sm md:text-base transition-all duration-300 whitespace-nowrap ${canCreate ? "bg-[#a47d52] text-white hover:bg-blue-600 hover:shadow-lg hover:-translate-y-0.5" : "bg-gray-300 text-gray-500 cursor-not-allowed"}`} onClick={handleOpenCreate}>
                        <FaPlus /> Add Owner
                    </button>
                </div>
            </div>

            {/* SEARCH BAR */}
            <div className="max-w-full mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search name, phone, unit, reference..."
                            value={searchTerm}
                            onChange={(e) => withReset(setSearchTerm)(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div className="relative">
                        <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Area"
                            value={searchArea}
                            onChange={(e) => withReset(setSearchArea)(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div className="relative">
                        <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Community"
                            value={searchCommunity}
                            onChange={(e) => withReset(setSearchCommunity)(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div className="relative">
                        <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Sub-community"
                            value={searchSubCommunity}
                            onChange={(e) => withReset(setSearchSubCommunity)(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                    {canViewAll && (
                        <div className="relative">
                            <FaUserShield className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            <select
                                value={searchResponsibility}
                                onChange={(e) => withReset(setSearchResponsibility)(e.target.value)}
                                className={`${SELECT_CLASS} pl-9 min-w-[200px]`}
                                disabled={loadingUsers}
                                title="Filter by responsibility"
                            >
                                <option value="">{loadingUsers ? "Loading users..." : "Responsibility (All)"}</option>
                                <option value="unassigned" className="font-bold text-gray-800">-- Unassigned Only --</option>
                                {users.map((u) => (
                                    <option key={u.id} value={u.id}>{userLabel(u)}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="relative">
                        <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <input
                            type="date"
                            value={searchDate}
                            onChange={(e) => withReset(setSearchDate)(e.target.value)}
                            title="Last communication date"
                            className="pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
                        />
                    </div>

                    <select value={searchCategory} onChange={(e) => withReset(setSearchCategory)(e.target.value)} className={SELECT_CLASS}>
                        <option value="">Category (All)</option>
                        <option value="residential">Residential</option>
                        <option value="commercial">Commercial</option>
                    </select>
                    <select value={searchOffer} onChange={(e) => withReset(setSearchOffer)(e.target.value)} className={SELECT_CLASS}>
                        <option value="">Offer (All)</option>
                        <option value="sale">Sale</option>
                        <option value="rent">Rent</option>
                    </select>

                    <button
                        onClick={clearFilters}
                        disabled={activeFilterCount === 0}
                        className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Clear all filters"
                    >
                        <FiX /> Clear{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                    </button>

                    <span className="ml-auto flex items-center gap-2 text-xs font-bold text-gray-500">
                        {loading && <span className="w-4 h-4 border-2 border-[#4285F4] border-t-transparent rounded-full animate-spin"></span>}
                        {totalCount} {totalCount === 1 ? "record" : "records"}
                    </span>
                </div>
            </div>

            <hr className="border-t-2 border-gray-100 max-w-full mx-auto mb-8" />

            {/* EMPTY STATE */}
            {owners.length === 0 ? (
                <div className="flex flex-col justify-center items-center gap-4 p-10 text-center bg-[#f8f7f5] rounded-2xl border border-gray-100 max-w-3xl mx-auto shadow-sm">
                    <span className="text-6xl">🗂️</span>
                    <h3 className="text-2xl font-extrabold text-gray-800">No Archive Owners Found</h3>
                    <p className="text-gray-500">Try adjusting your search filters or import a new list.</p>
                </div>
            ) : viewMode === "cards" ? (
                <div className={`max-w-full mx-auto animate-fadeIn transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <div className="mb-4 flex flex-wrap items-center gap-4 bg-gray-50 w-fit px-4 py-2 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                            <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                            <span className="text-sm font-bold text-gray-700 cursor-pointer" onClick={handleSmartSelectAll}>Select Next</span>
                        </div>
                        <select value={chunkSize} onChange={(e) => setChunkSize(e.target.value === 'All' ? 'All' : Number(e.target.value))} className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none">
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                            <option value={200}>200</option>
                            <option value="All">All ({owners.length})</option>
                        </select>
                        <span className="text-sm font-bold text-[#4285F4]">({selectedIds.length} Selected)</span>
                        {selectedIds.length < totalCount && (
                            <button onClick={handleSelectAllFiltered} disabled={isSelectingAll} className="text-xs font-bold text-white bg-[#4285F4] hover:bg-blue-600 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50">
                                {isSelectingAll ? "Selecting..." : `Select all ${totalCount} filtered`}
                            </button>
                        )}
                        {selectedIds.length > 0 && (
                            <button onClick={() => setSelectedIds([])} className="text-xs font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors">Clear selection</button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {displayOwners.map((owner) => (
                            <div key={owner.id} className={`bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border relative group ${selectedIds.includes(owner.id) ? 'border-[#4285F4] ring-1 ring-[#4285F4]' : (groupMeta[owner.id]?.grouped ? 'border-amber-300 ring-1 ring-amber-200' : 'border-gray-100')}`}>
                                <div className="absolute top-4 left-4 z-20">
                                    <input type="checkbox" checked={selectedIds.includes(owner.id)} onChange={() => toggleSelectRow(owner.id)} className="w-5 h-5 text-[#4285F4] rounded border-gray-300 focus:ring-[#4285F4] cursor-pointer shadow-sm bg-white" />
                                </div>
                                <div className="absolute top-4 right-4 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleOpenEdit(owner)} className={`p-2 rounded-full shadow transition-colors ${canUpdate ? "bg-white/90 text-gray-600 hover:bg-[#4285F4] hover:text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"}`}><MdModeEdit size={18} /></button>
                                    <button onClick={() => confirmDelete(owner)} className={`p-2 rounded-full shadow transition-colors ${canDelete ? "bg-white/90 text-red-500 hover:bg-red-500 hover:text-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"}`}><MdDeleteForever size={18} /></button>
                                </div>
                                <div className="p-6 pt-10 flex flex-col h-full">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="relative">
                                            <div className="w-14 h-14 rounded-full bg-[#f8f7f5] flex items-center justify-center border border-[#4285F4]/20 group-hover:bg-[#4285F4]/10 transition-colors"><FiUser className="text-[#4285F4]" size={28} /></div>
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-800 mb-1 truncate hover:text-[#4285F4] cursor-pointer transition-colors" title={owner.name || 'Unnamed Owner'} onClick={() => handleOpenDetails(owner)}>{owner.name || 'Unnamed Owner'}</h3>
                                    {owner.company && <p className="text-sm font-medium text-gray-500 mb-2 truncate">{owner.company}</p>}

                                    <div className="mb-4 flex flex-wrap gap-2">
                                        {groupMeta[owner.id]?.grouped && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded-md">
                                                Group {groupMeta[owner.id].groupNo} · {groupMeta[owner.id].reason}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-md">
                                            <FaUserShield className="text-gray-400" /> {owner.responsibility_name || 'Unassigned'}
                                        </span>
                                        {owner.unit_no && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-md">
                                                <FiHome className="text-gray-400" /> {owner.unit_no}
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-3 mt-auto pt-4 border-t border-gray-50">
                                        <div className="flex items-center gap-3 text-sm text-gray-600">
                                            <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0"><FiPhone className="text-[#4285F4]" size={12} /></div>
                                            <span className="truncate font-medium">{owner.phone || 'No phone'}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm text-gray-600">
                                            <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0"><FiDollarSign className="text-[#4285F4]" size={12} /></div>
                                            <span className="truncate font-medium">Sale: {formatPrice(owner.sale_price)} | Rent: {formatPrice(owner.rent_price)}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm text-gray-600">
                                            <div className="w-6 h-6 rounded bg-[#f8f7f5] flex items-center justify-center shrink-0"><FiCalendar className="text-[#4285F4]" size={12} /></div>
                                            <span className="truncate font-medium">{owner.last_communication_date || 'No date'}</span>
                                        </div>
                                    </div>
                                    <button onClick={() => handleOpenDetails(owner)} className="mt-6 w-full flex items-center justify-center gap-2 bg-[#f8f7f5] text-[#4285F4] py-2.5 rounded-lg font-bold text-sm transition-all duration-300 hover:bg-[#4285F4] hover:text-white"><MdVisibility size={16} /> View Details</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 rounded-xl border border-gray-100 overflow-hidden">
                        {paginationBar}
                    </div>
                </div>
            ) : (
                <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden max-w-full mx-auto animate-fadeIn transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                            <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" title="Select Next Chunk" />
                            <span className="text-sm font-bold text-gray-700 cursor-pointer" onClick={handleSmartSelectAll}>Select Next Chunk</span>
                        </div>
                        <select value={chunkSize} onChange={(e) => setChunkSize(e.target.value === 'All' ? 'All' : Number(e.target.value))} className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white cursor-pointer outline-none">
                            <option value={50}>50 Records</option>
                            <option value={100}>100 Records</option>
                            <option value={200}>200 Records</option>
                            <option value="All">All on page ({owners.length})</option>
                        </select>
                        {selectedIds.length > 0 && <span className="text-sm font-bold text-[#4285F4] bg-blue-50 px-2 py-1 rounded">{selectedIds.length} Selected</span>}
                        {selectedIds.length < totalCount && (
                            <button onClick={handleSelectAllFiltered} disabled={isSelectingAll} className="text-xs font-bold text-white bg-[#4285F4] hover:bg-blue-600 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50">
                                {isSelectingAll ? "Selecting..." : `Select all ${totalCount} filtered`}
                            </button>
                        )}
                        {selectedIds.length > 0 && (
                            <button onClick={() => setSelectedIds([])} className="text-xs font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors">Clear selection</button>
                        )}
                    </div>

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 w-14 z-20 pointer-events-none">
                            {canScrollLeft && (
                                <button type="button" onClick={() => scrollTableBy(-1)} title="Scroll left" className="pointer-events-auto sticky top-[45vh] ml-2 flex items-center justify-center w-11 h-11 rounded-full bg-gray-500/70 hover:bg-gray-600/80 shadow-lg backdrop-blur-sm transition-all">
                                    <FiChevronLeft size={26} color="#f8f7f5" />
                                </button>
                            )}
                        </div>

                        <div className="absolute inset-y-0 right-0 w-14 z-20 pointer-events-none">
                            {canScrollRight && (
                                <button type="button" onClick={() => scrollTableBy(1)} title="Scroll right" className="pointer-events-auto sticky top-[45vh] ml-auto mr-2 flex items-center justify-center w-11 h-11 rounded-full bg-gray-500/70 hover:bg-gray-600/80 shadow-lg backdrop-blur-sm transition-all">
                                    <FiChevronRight size={26} color="#f8f7f5" />
                                </button>
                            )}
                        </div>

                        <div ref={tableScrollRef} onScroll={updateScrollButtons} className="overflow-x-auto custom-scrollbar pb-2">
                            <table className="w-full text-left border-collapse min-w-max">
                                <thead className="bg-[#f8f7f5] border-b border-gray-200">
                                    <tr>
                                        <th className="px-4 py-4 w-12 text-center">
                                            <input type="checkbox" checked={allPageSelected} onChange={handleSmartSelectAll} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                                        </th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Owner / Phone</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Unit No</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Plot / Land</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Description</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Property Cat.</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Municipality</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Mun. No</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Offer</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Sale Price</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Rent Price</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Responsibility</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {displayOwners.map((owner) => (
                                        <tr
                                            key={owner.id}
                                            className={`transition-colors ${
                                                selectedIds.includes(owner.id)
                                                    ? 'bg-blue-50/50'
                                                    : (groupMeta[owner.id]?.grouped ? 'bg-red-200/60 hover:bg-red-200' : 'hover:bg-gray-50')
                                            } ${groupMeta[owner.id]?.isLast ? 'border-b-2 border-red-200' : ''}`}
                                        >
                                            <td
                                                className="px-4 py-4 text-center"
                                                style={groupMeta[owner.id]?.grouped ? { boxShadow: 'inset 4px 0 0 #f87171' } : undefined}
                                            >
                                                <input type="checkbox" checked={selectedIds.includes(owner.id)} onChange={() => toggleSelectRow(owner.id)} className="w-4 h-4 text-[#4285F4] rounded focus:ring-[#4285F4] cursor-pointer" />
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-[#4285F4]/20 shrink-0">
                                                        <FiUser className="text-[#4285F4]" size={18} />
                                                    </div>
                                                    <div className="flex flex-col gap-0.5">
                                                        {groupMeta[owner.id]?.isFirst && (
                                                            <span className="text-[10px] font-bold text-red-700 bg-white px-2 py-0.5 rounded w-fit mb-1 shadow-sm border border-red-200">
                                                                Group {groupMeta[owner.id].groupNo} · {groupMeta[owner.id].reason} · {groupMeta[owner.id].size} records
                                                            </span>
                                                        )}
                                                        <p className={`font-bold ${groupMeta[owner.id]?.sharedName ? 'text-red-700' : 'text-gray-800'}`}>{owner.name || 'Unnamed Owner'}</p>
                                                        {owner.company && <p className="text-xs text-gray-500">{owner.company}</p>}
                                                        <p className={`text-xs flex items-center gap-1 mt-1 ${groupMeta[owner.id]?.sharedPhone ? 'text-red-700 font-bold' : 'text-gray-600'}`}>
                                                            <FiPhone size={10} className="text-gray-400" />
                                                            {owner.phone || '—'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1 text-sm text-gray-600">
                                                    {owner.unit_no && <span className="flex items-center gap-2 font-semibold"><FiHome size={12} className="text-gray-400" /> {owner.unit_no}</span>}
                                                    {owner.refrence_no && <span className="flex items-center gap-2 text-xs text-gray-400">Ref: {owner.refrence_no}</span>}
                                                    {!owner.unit_no && !owner.refrence_no && <span>—</span>}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1 text-sm text-gray-600">
                                                    {owner.plot_no && <span className="font-semibold">Plot: {owner.plot_no}</span>}
                                                    {owner.land_no && <span className="text-xs text-gray-500">Land: {owner.land_no}</span>}
                                                    {!owner.plot_no && !owner.land_no && <span>—</span>}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 max-w-[200px] truncate" title={owner.description}>
                                                {owner.description || '—'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 capitalize">{owner.property_category || '—'}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1 text-sm text-gray-600">
                                                    <span className="font-bold">{owner.municipality || '—'}</span>
                                                    {(owner.zone || owner.area) && (
                                                        <span className="text-xs text-gray-500">
                                                            {[owner.zone, owner.area].filter(Boolean).join(', ')}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 font-semibold">
                                                {owner.municipality_no || '—'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 capitalize">{owner.property_offer || '—'}</td>
                                            <td className="px-6 py-4 font-bold text-emerald-600 text-sm">{formatPrice(owner.sale_price)}</td>
                                            <td className="px-6 py-4 font-bold text-blue-600 text-sm">{formatPrice(owner.rent_price)}</td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 bg-white px-2.5 py-1 rounded-md shadow-sm border border-gray-200">
                                                    <FaUserShield className="text-gray-400" /> {owner.responsibility_name || 'Unassigned'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => handleOpenDetails(owner)} className="p-2 text-gray-400 hover:text-[#4285F4] hover:bg-[#4285F4]/10 rounded-lg transition-colors"><MdVisibility size={18} /></button>
                                                    <button onClick={() => handleOpenEdit(owner)} className={`p-2 rounded-lg transition-colors ${canUpdate ? "text-gray-400 hover:text-[#4285F4] hover:bg-[#4285F4]/10" : "text-gray-300 cursor-not-allowed"}`}><MdModeEdit size={18} /></button>
                                                    <button onClick={() => confirmDelete(owner)} className={`p-2 rounded-lg transition-colors ${canDelete ? "text-gray-400 hover:text-red-500 hover:bg-red-50" : "text-gray-300 cursor-not-allowed"}`}><MdDeleteForever size={18} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {paginationBar}
                </div>
            )}

            {/* FLOATING BULK ACTIONS BAR */}
            {selectedIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e3a8a] text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-6 animate-slideUp">
                    <div className="flex items-center gap-2 border-r border-white/20 pr-6">
                        <FiCheckSquare size={20} className="text-blue-300" />
                        <span className="font-bold whitespace-nowrap">{selectedIds.length} Selected</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => { setShowAssignModal(true); fetchUsers(); }} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg font-bold text-sm transition-colors"><FaUserEdit size={16} /> Assign Responsibility</button>
                        <button onClick={() => setBulkDeleteConfirm(true)} disabled={bulkActionLoading} className="flex items-center gap-2 px-4 py-2 bg-red-500/80 hover:bg-red-500 rounded-lg font-bold text-sm transition-colors disabled:opacity-50">
                            {bulkActionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <FaTrash size={16} />} Delete Selected
                        </button>
                    </div>
                    <button onClick={() => setSelectedIds([])} className="ml-2 p-1 hover:bg-white/10 rounded-full transition-colors text-gray-300 hover:text-white"><MdClose size={20} /></button>
                </div>
            )}

            {/* MODALS */}
            {showAddEditModal && <AddEditLandLord landlord={selectedOwner} onClose={handleCloseModals} onSuccess={() => { handleCloseModals(); refreshOwners(); }} />}
            {showDetailsModal && selectedOwner && <LandLoardDetails landlord={selectedOwner} onClose={handleCloseModals} />}
            {showBulkImportModal && <AddOwnersArchive onClose={handleCloseModals} onSuccess={() => { refreshOwners(); }} />}

            {showAssignModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100 bg-white">
                            <h3 className="text-lg font-extrabold text-gray-800 flex items-center gap-2"><FaUserShield className="text-[#4285F4]" /> Assign Responsibility</h3>
                            <button onClick={() => setShowAssignModal(false)} className="text-gray-400 hover:text-red-500"><MdClose size={20} /></button>
                        </div>

                        <div className="p-6">
                            <p className="text-sm text-gray-600 mb-4">Assign responsibility for <strong>{selectedIds.length}</strong> selected records to:</p>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Select Listing Agent</label>
                            <select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]" disabled={loadingUsers}>
                                <option value="">-- Select User --</option>
                                <option value={UNASSIGN_VALUE}>Unassigned (remove responsibility)</option>
                                {users.map(u => <option key={u.id} value={u.id}>{u.first_name || u.username} {u.last_name || ''} ({u.role === 'listing' ? 'Listing' : 'Listing Sales Rent'})</option>)}
                            </select>
                            {loadingUsers && <p className="text-xs text-blue-500 mt-2">Loading agents...</p>}
                            {!loadingUsers && users.length === 0 && <p className="text-xs text-red-500 mt-2">No eligible users found.</p>}
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button onClick={() => setShowAssignModal(false)} className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-white transition-colors">Cancel</button>
                            <button onClick={handleBulkAssign} disabled={!selectedUser || bulkActionLoading} className="px-6 py-2.5 rounded-lg bg-[#4285F4] text-white font-bold hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center gap-2">
                                {bulkActionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null} Assign
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {bulkDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
                        <div className="flex justify-center pt-6 pb-4">
                            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100"><FiAlertTriangle className="text-red-500" size={32} /></div>
                        </div>
                        <div className="px-6 pb-6">
                            <h3 className="text-xl font-extrabold text-gray-800 mb-2">Confirm Bulk Delete</h3>
                            <p className="text-sm text-gray-500 mb-6">Are you sure you want to delete <span className="font-bold text-red-600">{selectedIds.length}</span> selected records? This action cannot be undone.</p>
                            <div className="flex gap-3">
                                <button onClick={() => setBulkDeleteConfirm(false)} disabled={bulkActionLoading} className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50">Cancel</button>
                                <button onClick={handleBulkDelete} disabled={bulkActionLoading} className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2">
                                    {bulkActionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <MdDeleteForever size={18} />} Yes, Delete {selectedIds.length} Records
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {deleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn" dir="ltr">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-center">
                        <div className="flex justify-center pt-6 pb-4"><div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center border border-red-100"><FiAlertTriangle className="text-red-500" size={32} /></div></div>
                        <div className="px-6 pb-6">
                            <h3 className="text-xl font-extrabold text-gray-800 mb-2">Confirm Delete</h3>
                            <p className="text-sm text-gray-500 mb-6">Are you sure you want to delete <span className="font-bold text-gray-800">"{deleteConfirm.name || deleteConfirm.company}"</span>? This action cannot be undone.</p>
                            <div className="flex gap-3">
                                <button onClick={() => setDeleteConfirm(null)} disabled={deletingId === deleteConfirm.id} className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50">Cancel</button>
                                <button onClick={handleDeleteOwner} disabled={deletingId === deleteConfirm.id} className="flex-1 px-4 py-2.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2">
                                    {deletingId === deleteConfirm.id ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <MdDeleteForever size={18} />} Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OwnersArchive;

