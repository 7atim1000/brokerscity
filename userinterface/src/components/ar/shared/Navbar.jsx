// NAV_ROUTES /466
import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../../../assets/images/white-logo.png";

import {
    clearTokens,
    getAccessToken,
    authFetch,
} from "../../../utils/auth";

import { SlUserFollow } from "react-icons/sl";
import { MdDashboardCustomize } from "react-icons/md";
import { IoMdLogOut } from "react-icons/io";
import {
    FaBars,
    FaTimes,
    FaUserCircle,
    FaPauseCircle,
    FaPlayCircle,
    FaCog,
    FaUser,
    FaClock,
    FaLanguage,
    FaChevronRight,
    FaUsers,
} from "react-icons/fa";
import { FiExternalLink } from "react-icons/fi";

import { BsCalendar2Date } from "react-icons/bs";
import { FaClockRotateLeft } from "react-icons/fa6";

// ✅ SAME permission context used by Sidebar.jsx
import { usePermissions } from "../../../pages/context/PermissionsContext";


/* ============================================================
   STATUS CONFIG
============================================================ */
const STATUS_CONFIG = {
    online: { label: "متصل", color: "bg-emerald-400", animate: true },
    pause: { label: "متوقف مؤقتاً", color: "bg-amber-400", animate: false },
    offline: { label: "غير متصل", color: "bg-gray-400", animate: false },
};

const getStatusConfig = (status) =>
    STATUS_CONFIG[status] || STATUS_CONFIG.offline;


/* ============================================================
   NAV ROUTES  ←  source of truth for the NEW burger menu
============================================================ */
const NAV_ROUTES = [
    {
        name: "شؤون الموظفين",
        path: "/ar/attendance",
        icon: FaUsers,
        permission: "ListWorkLog",
    },
    // add more, e.g.:
    // {
    //     name: "العقارات",
    //     path: "/ar/properties",
    //     icon: FaBuilding,
    //     permission: ["ListProperty", "ViewProperty"],
    // },
];


/* ============================================================
   LIVE DIGITAL CLOCK — Abu Dhabi time
============================================================ */
const pad = (n) => String(n).padStart(2, "0");

const DigitalClock = () => {
    const [now, setNow] = useState(new Date());
    const [synced, setSynced] = useState(false);
    const offsetRef = useRef(0);

    useEffect(() => {
        let cancelled = false;

        const fetchTime = async () => {
            try {
                const res = await fetch(
                    "https://timeapi.io/api/Time/current/zone?timeZone=Asia/Dubai"
                );
                if (!res.ok) throw new Error("Time API failed");
                const data = await res.json();
                const serverDate = new Date(
                    data.year, data.month - 1, data.day,
                    data.hour, data.minute, data.seconds
                );
                if (!cancelled) {
                    offsetRef.current = serverDate.getTime() - Date.now();
                    setNow(serverDate);
                    setSynced(true);
                }
            } catch (err) {
                console.warn("Time sync failed, using local clock:", err);
            }
        };

        fetchTime();
        const syncInterval = setInterval(fetchTime, 10 * 60 * 1000);
        return () => { cancelled = true; clearInterval(syncInterval); };
    }, []);

    useEffect(() => {
        const id = setInterval(() => {
            setNow(new Date(Date.now() + offsetRef.current));
        }, 1000);
        return () => clearInterval(id);
    }, []);

    const hh = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const dateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;

    return (
        <div
            dir="ltr"
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-sm bg-white/25 backdrop-blur-sm shadow-sm select-none"
            title={`Abu Dhabi Time (UTC+4)${synced ? "" : " — local fallback"}`}
        >
            <BsCalendar2Date className="text-white/90 text-[10px] sm:text-xs shrink-0" />
            <span className="font-mono font-black text-white text-xs sm:text-sm tabular-nums tracking-wide leading-none [-webkit-text-stroke:0.3px_white]">
                {dateStr}
            </span>
            <FaClock className="text-[#f8f7f5] text-[10px] sm:text-xs shrink-0" />
            <span className="font-mono font-black text-white text-sm sm:text-base tabular-nums tracking-wider leading-none [-webkit-text-stroke:0.3px_white]">
                {hh}:{mm}:{ss}
            </span>
        </div>
    );
};


/* ============================================================
   NAVBAR
============================================================ */
const Navbar = () => {
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [menuOpen, setMenuOpen] = useState(false);
    const [navMenuOpen, setNavMenuOpen] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    const menuRef = useRef(null);
    const navMenuRef = useRef(null);
    const isLoggedIn = !!getAccessToken();

    const { permissions, loading: permissionsLoading } = usePermissions();

    const hasPermission = (permissionKey) => {
        if (!permissionKey) return true;
        if (Array.isArray(permissionKey)) {
            return permissionKey.some((key) => permissions?.[key] === true);
        }
        return permissions?.[permissionKey] === true;
    };

    /* ------------------------------------------------
       GET LOGGED-IN USER
    ------------------------------------------------ */
    useEffect(() => {
        if (!isLoggedIn) { setLoading(false); return; }

        const fetchUser = async () => {
            try {
                const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
                const response = await authFetch(`${BASE}/api/me/`);
                if (!response.ok) throw new Error("Failed to get user information");
                setUser(await response.json());
            } catch (error) {
                console.error("Error fetching user:", error);
                clearTokens();
                navigate("/login");
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
    }, [isLoggedIn, navigate]);

    /* ------------------------------------------------
       HEARTBEAT
    ------------------------------------------------ */
    useEffect(() => {
        if (!isLoggedIn || !user) return;
        if (user.status === "pause" || user.status === "offline") return;

        const sendHeartbeat = async () => {
            try {
                const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
                const res = await authFetch(`${BASE}/api/profile/heartbeat/`, { method: "POST" });
                if (res.ok) {
                    const data = await res.json();
                    if (data.status) {
                        setUser((prev) => prev ? { ...prev, status: data.status } : prev);
                    }
                }
            } catch { /* silent */ }
        };

        const initial = setTimeout(sendHeartbeat, 3000);
        const interval = setInterval(sendHeartbeat, 30000);
        return () => { clearTimeout(initial); clearInterval(interval); };
    }, [isLoggedIn, user?.status, user?.id]);

    /* ------------------------------------------------
       MARK OFFLINE ON TAB CLOSE
    ------------------------------------------------ */
    useEffect(() => {
        if (!isLoggedIn) return;
        const handleBeforeUnload = () => {
            try {
                const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
                const blob = new Blob([""], { type: "application/json" });
                navigator.sendBeacon(`${BASE}/api/profile/offline/`, blob);
            } catch { /* silent */ }
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isLoggedIn]);

    /* ------------------------------------------------
       CLOSE MENUS — outside click + Escape
    ------------------------------------------------ */
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
            if (navMenuRef.current && !navMenuRef.current.contains(e.target)) {
                setNavMenuOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === "Escape") {
                setMenuOpen(false);
                setNavMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    /* ------------------------------------------------
       STATUS ACTIONS
    ------------------------------------------------ */
    const callStatusEndpoint = async (endpoint, nextStatus) => {
        setActionLoading(true);
        try {
            const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
            const res = await authFetch(`${BASE}${endpoint}`, { method: "POST" });
            if (res.ok) {
                const data = await res.json();
                setUser((prev) => prev ? { ...prev, status: data.status || nextStatus } : prev);
            }
        } catch (err) {
            console.error("Status action failed:", err);
        } finally {
            setActionLoading(false);
        }
    };

    const handlePause = async () => {
        await callStatusEndpoint("/api/profile/pause/", "pause");
        setMenuOpen(false);
    };

    const handleResume = async () => {
        await callStatusEndpoint("/api/profile/resume/", "online");
        setMenuOpen(false);
    };

    /* ------------------------------------------------
       LOGOUT  (✅ owner → /ar/owner-login, else → /ar/login)

       Complete component with the logout logic updated so that if the logged-in user has role === "owner", logout navigates to /ar/owner-login instead of /ar/login. Everything else is unchanged.


    ------------------------------------------------ */

    const handleLogout = async () => {
        setActionLoading(true);
        try {
            const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
            await authFetch(`${BASE}/api/logout/`, { method: "POST" });
        } catch (err) {
            console.error("Logout request failed:", err);
        } finally {
            // ✅ Determine redirect target BEFORE clearing tokens
            const isOwner = String(user?.role || "").toLowerCase() === "owner";

            clearTokens();
            setActionLoading(false);
            setMenuOpen(false);
            navigate(isOwner ? "/ar/owner-login" : "/ar/login");
        }
    };

    const statusConfig = user ? getStatusConfig(user.status) : null;

    const allowedRoutes = NAV_ROUTES.filter(
        (r) => permissionsLoading || hasPermission(r.permission)
    );

    /* ============================================================
       RENDER
    ============================================================ */
    return (
        <nav
            dir="rtl"
            className="
                fixed top-0 left-0 right-0 w-full
                h-14 sm:h-12
                bg-gradient-to-l from-[#f8f7f5]/10 via-[#a47d52]/80 to-[#a47d52]/10
                border-b border-[#a47d52]/30
                shadow-[0_4px_20px_rgba(164,125,82,0.25)]
                z-50 px-3 sm:px-0
                transition-all duration-300
            "
        >
            <div className="relative h-full flex items-center justify-between gap-3 sm:gap-4 bg-white/20">

                {/* RIGHT — Title */}
                <div className="hidden sm:flex flex-col items-center justify-center leading-tight min-w-0 shrink mx-2">
                    <span className="text-[#f8f7f5] font-[1000] text-[10px] sm:text-base md:text-base tracking-wide scale-110 whitespace-nowrap drop-shadow-[#f8f7f5] [-webkit-text-stroke:0.5px_#f8f7f5]">
                        منصة بروكر سيتي العقارية الرقمية
                    </span>
                </div>

                {/* CENTER — Logo */}
                <Link
                    to="/ar-dashboard"
                    className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center shrink-0 rounded-full p-1 transition-transform duration-300 hover:scale-110"
                >
                    <img
                        src={logo}
                        alt="Broker City"
                        className="h-10 sm:h-12 w-auto object-contain scale-140 contrast-125 saturate-125"
                        style={{
                            filter:
                                "drop-shadow(0 0 1px rgba(0,0,0,0.25)) contrast(1.2) saturate(1.15)",
                        }}
                    />
                </Link>

                {/* LEFT — Clock + EN + User info + Burgers */}
                <div className="flex items-center gap-2 sm:gap-4 shrink-0">

                    <div className="hidden md:block">
                        <DigitalClock />
                    </div>

                    <Link
                        to="/en/dashboard"
                        className="hidden sm:flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm bg-green-500/10 hover:bg-green-500/20 text-green-200 font-bold text-xs transition-all duration-200 shadow-sm"
                        title="Switch to English"
                    >
                        <FaLanguage size={16} className="text-green-200" />
                        EN
                    </Link>

                    {!isLoggedIn ? (
                        <>
                            <Link
                                to="/login"
                                className="px-3 py-1.5 rounded-lg text-[#a47d52] font-bold text-xs sm:text-sm bg-white/70 hover:bg-white shadow-sm hover:shadow-md border border-[#a47d52]/20 transition-all duration-200"
                            >
                                تسجيل الدخول
                            </Link>

                            <Link
                                to="/signup"
                                className="hidden sm:inline-block px-3 py-1.5 rounded-lg text-white font-bold text-xs sm:text-sm bg-gradient-to-l from-[#a47d52] to-[#b88d63] hover:from-[#8a6a44] hover:to-[#a47d52] shadow-md hover:shadow-lg transition-all duration-200"
                            >
                                إنشاء حساب
                            </Link>
                        </>
                    ) : (
                        <>
                            {/* USER PILL */}
                            {!loading && user && (
                                <div className="hidden sm:flex items-center gap-2 px-2 sm:px-3 py-0.5 rounded-sm bg-white/20 backdrop-blur-sm shadow-sm hover:bg-white/30 transition-all duration-200">
                                    <div className="relative shrink-0">
                                        {user.image ? (
                                            <img
                                                src={`${import.meta.env.VITE_DJANGO_BASE_URL}${user.image}`}
                                                alt={user.username}
                                                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-white shadow-sm"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#a47d52] to-[#8a6a44] flex items-center justify-center border-b-2 border-white shadow-sm">
                                                <SlUserFollow size={18} className="text-white" />
                                            </div>
                                        )}

                                        {statusConfig && (
                                            <span
                                                className={`
                                                    absolute -bottom-0.5 -left-0.5
                                                    w-3 h-3 rounded-full
                                                    ${statusConfig.color}
                                                    border-2 border-white
                                                    ${statusConfig.animate ? "animate-pulse" : ""}
                                                `}
                                                title={statusConfig.label}
                                            />
                                        )}
                                    </div>

                                    <div className="hidden sm:flex flex-row items-center gap-1.5 leading-tight max-w-[140px]">
                                        <span className="font-bold text-white text-[9px] truncate">
                                            {user.username}
                                        </span>
                                        {statusConfig && (
                                            <>
                                                <span className="text-white/50 text-[9px]">·</span>
                                                <span className="text-[9px] text-white/80 truncate">
                                                    {statusConfig.label}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* NAV BURGER */}
                            <div className="relative hidden" ref={navMenuRef}>
                                <button
                                    onClick={() => { setNavMenuOpen((p) => !p); setMenuOpen(false); }}
                                    className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#a47d52] shadow-md hover:shadow-lg hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
                                    title="التنقل"
                                    aria-label="قائمة التنقل"
                                    aria-expanded={navMenuOpen}
                                >
                                    {navMenuOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
                                </button>

                                {navMenuOpen && (
                                    <>
                                        <div
                                            className="sm:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[55]"
                                            onClick={() => setNavMenuOpen(false)}
                                            aria-hidden="true"
                                        />

                                        <div
                                            dir="rtl"
                                            className="sm:hidden fixed top-0 right-0 h-full w-[82vw] max-w-xs bg-white z-[60] shadow-2xl flex flex-col overflow-hidden"
                                            style={{ animation: "slideInRight 0.28s cubic-bezier(0.4, 0, 0.2, 1)" }}
                                        >
                                            <div className="p-4 bg-gradient-to-l from-[#a47d52] to-[#8a6a44] text-white flex-shrink-0">
                                                <div className="flex justify-between items-center">
                                                    <span className="font-extrabold text-base">التنقل</span>
                                                    <button
                                                        onClick={() => setNavMenuOpen(false)}
                                                        className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                                                        aria-label="إغلاق"
                                                    >
                                                        <FaTimes size={14} />
                                                    </button>
                                                </div>
                                                <p className="text-[11px] text-white/70 mt-1">
                                                    انتقل إلى صفحة أخرى
                                                </p>
                                            </div>

                                            <div className="flex-1 overflow-y-auto py-2">
                                                {permissionsLoading ? (
                                                    <div className="px-5 py-6 text-center text-xs text-gray-400 font-bold">
                                                        جاري تحميل الصلاحيات...
                                                    </div>
                                                ) : allowedRoutes.length === 0 ? (
                                                    <p className="px-5 py-6 text-center text-xs text-gray-400 font-bold">
                                                        لا توجد صفحات متاحة
                                                    </p>
                                                ) : (
                                                    allowedRoutes.map((route) => {
                                                        const Icon = route.icon;
                                                        return (
                                                            <button
                                                                key={route.path}
                                                                onClick={() => {
                                                                    setNavMenuOpen(false);
                                                                    navigate(route.path);
                                                                }}
                                                                className="w-full flex items-center gap-3 px-5 py-3 text-sm font-bold text-gray-700 hover:bg-[#a47d52]/10 hover:text-[#a47d52] transition-all duration-200 text-right"
                                                            >
                                                                <span className="text-lg shrink-0 text-[#a47d52]">
                                                                    {Icon ? <Icon /> : <FaChevronRight size={12} />}
                                                                </span>
                                                                <span className="flex-1">{route.name}</span>
                                                                <FaChevronRight size={10} className="text-gray-300" />
                                                            </button>
                                                        );
                                                    })
                                                )}
                                            </div>

                                            <div className="border-t border-gray-100 p-3 flex-shrink-0">
                                                <p className="text-[10px] text-gray-400 text-center">
                                                    منصة بروكر سيتي
                                                </p>
                                            </div>
                                        </div>

                                        <div
                                            dir="rtl"
                                            className="hidden sm:block absolute left-0 top-12 w-72 max-w-[90vw] rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-[#a47d52]/20 overflow-hidden z-50  hidden md:hidden lg:hidden"
                                            style={{ animation: "slideDown 0.2s ease-out" }}
                                        >
                                            <div className="px-4 py-3 bg-gradient-to-l from-[#a47d52]/10 to-transparent border-b border-gray-100 hidden md:hidden lg:hidden xl:block">
                                                <div className="flex items-center gap-2">
                                                    <FiExternalLink className="text-[#a47d52]" size={16} />
                                                    <span className="font-extrabold text-gray-800 text-sm">
                                                        التنقل السريع
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="py-1 max-h-[60vh] overflow-y-auto">
                                                {permissionsLoading ? (
                                                    <div className="px-4 py-6 text-center text-xs text-gray-400 font-bold">
                                                        جاري تحميل الصلاحيات...
                                                    </div>
                                                ) : allowedRoutes.length === 0 ? (
                                                    <p className="px-4 py-6 text-center text-xs text-gray-400 font-bold">
                                                        لا توجد صفحات متاحة
                                                    </p>
                                                ) : (
                                                    allowedRoutes.map((route) => {
                                                        const Icon = route.icon;
                                                        return (
                                                            <button
                                                                key={route.path}
                                                                onClick={() => {
                                                                    setNavMenuOpen(false);
                                                                    navigate(route.path);
                                                                }}
                                                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-[#a47d52]/10 hover:text-[#a47d52] transition-all duration-200 text-right"
                                                            >
                                                                <span className="text-base shrink-0 text-[#a47d52]">
                                                                    {Icon ? <Icon /> : null}
                                                                </span>
                                                                <span className="flex-1">{route.name}</span>
                                                                <FaChevronRight size={10} className="text-gray-300" />
                                                            </button>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* ORIGINAL BURGER — User menu */}
                            <div className="relative" ref={menuRef}>
                                <button
                                    onClick={() => { setMenuOpen((p) => !p); setNavMenuOpen(false); }}
                                    className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#a47d52] shadow-md hover:shadow-lg hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
                                    title="القائمة"
                                    aria-label="القائمة"
                                    aria-expanded={menuOpen}
                                >
                                    {menuOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
                                </button>

                                {menuOpen && (
                                    <>
                                        <div
                                            className="sm:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[55]"
                                            onClick={() => setMenuOpen(false)}
                                            aria-hidden="true"
                                        />

                                        <div
                                            dir="rtl"
                                            className="sm:hidden fixed top-0 right-0 h-full w-[82vw] max-w-xs bg-white z-[60] shadow-2xl flex flex-col overflow-hidden"
                                            style={{ animation: "slideInRight 0.28s cubic-bezier(0.4, 0, 0.2, 1)" }}
                                        >
                                            <div className="p-4 bg-gradient-to-l from-[#a47d52] to-[#8a6a44] text-white flex-shrink-0">
                                                <div className="flex justify-between items-center mb-3">
                                                    <span className="font-extrabold text-base">القائمة</span>
                                                    <button
                                                        onClick={() => setMenuOpen(false)}
                                                        className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                                                        aria-label="إغلاق"
                                                    >
                                                        <FaTimes size={14} />
                                                    </button>
                                                </div>

                                                {user && (
                                                    <div className="flex items-center gap-3">
                                                        <div className="relative shrink-0">
                                                            {user.image ? (
                                                                <img
                                                                    src={`${import.meta.env.VITE_DJANGO_BASE_URL}${user.image}`}
                                                                    alt={user.username}
                                                                    className="w-12 h-12 rounded-full object-cover border-2 border-white/60 shadow-sm"
                                                                />
                                                            ) : (
                                                                <div className="w-12 h-12 rounded-full bg-white/20 border-2 border-white/60 flex items-center justify-center">
                                                                    <FaUserCircle size={26} />
                                                                </div>
                                                            )}
                                                            {statusConfig && (
                                                                <span
                                                                    className={`absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full ${statusConfig.color} border-2 border-white ${statusConfig.animate ? "animate-pulse" : ""}`}
                                                                />
                                                            )}
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <div className="font-bold text-sm truncate">
                                                                {user.username}
                                                            </div>
                                                            <div className="text-[11px] text-white/80 truncate">
                                                                {user.email}
                                                            </div>
                                                            {statusConfig && (
                                                                <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 w-fit">
                                                                    <span className={`w-2 h-2 rounded-full ${statusConfig.color} ${statusConfig.animate ? "animate-pulse" : ""}`} />
                                                                    <span className="text-[9px] font-bold">{statusConfig.label}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex-1 overflow-y-auto py-2">
                                                <MenuItem
                                                    icon={<MdDashboardCustomize />}
                                                    label="الرئيسية"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar-dashboard"); }}
                                                />
                                                <MenuItem
                                                    icon={<FaUser />}
                                                    label="الملف الشخصي"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar-profile"); }}
                                                />
                                                <MenuItem
                                                    icon={<FaClockRotateLeft />}
                                                    label="الحضور والانصراف"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar/attendance"); }}
                                                    color="text-[#a47d52]"
                                                />

                                                <div className="my-2 border-t border-gray-100" />

                                                {user?.status === "pause" ? (
                                                    <MenuItem
                                                        icon={<FaPlayCircle />}
                                                        label="استئناف النشاط"
                                                        onClick={handleResume}
                                                        color="text-emerald-600"
                                                        disabled={actionLoading}
                                                    />
                                                ) : (
                                                    <MenuItem
                                                        icon={<FaPauseCircle />}
                                                        label="إيقاف مؤقت"
                                                        onClick={handlePause}
                                                        color="text-amber-600"
                                                        disabled={actionLoading}
                                                    />
                                                )}

                                                <MenuItem
                                                    icon={<FaCog />}
                                                    label="الإعدادات"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar-settings"); }}
                                                />

                                                <MenuItem
                                                    icon={<FaLanguage />}
                                                    label="English"
                                                    onClick={() => { setMenuOpen(false); navigate("/en/dashboard"); }}
                                                    color="text-emerald-600"
                                                />
                                            </div>

                                            <div className="border-t border-gray-100 p-2 flex-shrink-0">
                                                <MenuItem
                                                    icon={<IoMdLogOut />}
                                                    label="تسجيل الخروج"
                                                    onClick={handleLogout}
                                                    color="text-red-600"
                                                    disabled={actionLoading}
                                                />
                                            </div>
                                        </div>

                                        <div
                                            dir="rtl"
                                            className="hidden sm:block absolute left-0 top-12 w-72 max-w-[90vw] rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-[#a47d52]/20 overflow-hidden z-50"
                                            style={{ animation: "slideDown 0.2s ease-out" }}
                                        >
                                            <div className="px-4 py-3 bg-gradient-to-l from-[#a47d52]/10 to-transparent border-b border-gray-100">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#a47d52] to-[#8a6a44] flex items-center justify-center shrink-0">
                                                        <FaUserCircle className="text-white" size={18} />
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="font-extrabold text-gray-800 text-[10px] truncate">
                                                            {user?.username}
                                                        </span>
                                                        <span className="text-[9px] text-gray-500 truncate">
                                                            {user?.email}
                                                        </span>
                                                    </div>
                                                </div>

                                                {statusConfig && (
                                                    <div className="mt-2 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-gray-200 w-fit">
                                                        <span
                                                            className={`w-2 h-2 rounded-full ${statusConfig.color} ${statusConfig.animate ? "animate-pulse" : ""}`}
                                                        />
                                                        <span className="text-[8px] font-bold text-gray-700">
                                                            {statusConfig.label}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="py-2">
                                                <MenuItem
                                                    icon={<MdDashboardCustomize />}
                                                    label="الرئيسية"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar-dashboard"); }}
                                                />
                                                <MenuItem
                                                    icon={<FaUser />}
                                                    label="الملف الشخصي"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar-profile"); }}
                                                />
                                                <MenuItem
                                                    icon={<FaClockRotateLeft />}
                                                    label="الحضور والانصراف"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar/attendance"); }}
                                                    color="text-[#a47d52]"
                                                />

                                                <div className="my-2 border-t border-gray-100" />

                                                {user?.status === "pause" ? (
                                                    <MenuItem
                                                        icon={<FaPlayCircle />}
                                                        label="استئناف النشاط"
                                                        onClick={handleResume}
                                                        color="text-emerald-600"
                                                        disabled={actionLoading}
                                                    />
                                                ) : (
                                                    <MenuItem
                                                        icon={<FaPauseCircle />}
                                                        label="إيقاف مؤقت"
                                                        onClick={handlePause}
                                                        color="text-amber-600"
                                                        disabled={actionLoading}
                                                    />
                                                )}

                                                <MenuItem
                                                    icon={<FaCog />}
                                                    label="الإعدادات"
                                                    onClick={() => { setMenuOpen(false); navigate("/ar-settings"); }}
                                                />

                                                <div className="my-2 border-t border-gray-100" />

                                                <MenuItem
                                                    icon={<IoMdLogOut />}
                                                    label="تسجيل الخروج"
                                                    onClick={handleLogout}
                                                    color="text-red-600"
                                                    disabled={actionLoading}
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Shimmer accent bar */}
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#a47d52] via-white to-[#8a6a44] overflow-hidden pointer-events-none">
                <div className="absolute inset-0 bg-gradient-to-r from-[#d4a574] via-white to-[#b88d63] animate-shimmer" />
            </div>

            {/* Keyframes */}
            <style>{`
                @keyframes slideDown {
                    from { opacity: 0; transform: translateY(-8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes slideInRight {
                    from { transform: translateX(100%); }
                    to   { transform: translateX(0); }
                }
                @keyframes shimmer {
                    0%   { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                .animate-shimmer {
                    animation: shimmer 3s ease-in-out infinite;
                }
            `}</style>
        </nav>
    );
};

/* ============================================================
   MENU ITEM (user menu)
============================================================ */
const MenuItem = ({
    icon,
    label,
    onClick,
    color = "text-gray-700",
    disabled = false,
}) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`
            w-full flex items-center gap-3
            px-5 py-3
            text-sm font-bold ${color}
            hover:bg-[#a47d52]/10
            transition-all duration-200
            cursor-pointer text-right
            disabled:opacity-50 disabled:cursor-not-allowed
        `}
    >
        <span className="text-lg shrink-0">{icon}</span>
        <span className="flex-1">{label}</span>
    </button>
);


export default Navbar;


// // NAV_ROUTES /466
// import { useState, useEffect, useRef } from "react";
// import { useNavigate, Link } from "react-router-dom";
// import logo from "../../../assets/images/white-logo.png";

// import {
//     clearTokens,
//     getAccessToken,
//     authFetch,
// } from "../../../utils/auth";

// import { SlUserFollow } from "react-icons/sl";
// import { MdDashboardCustomize } from "react-icons/md";
// import { IoMdLogOut } from "react-icons/io";
// import {
//     FaBars,
//     FaTimes,
//     FaUserCircle,
//     FaPauseCircle,
//     FaPlayCircle,
//     FaCog,
//     FaUser,
//     FaClock,
//     FaLanguage,
//     FaChevronRight,
//     FaUsers,
// } from "react-icons/fa";
// import { FiExternalLink } from "react-icons/fi";

// import { BsCalendar2Date } from "react-icons/bs";
// import { FaClockRotateLeft } from "react-icons/fa6";

// // ✅ SAME permission context used by Sidebar.jsx
// import { usePermissions } from "../../../pages/context/PermissionsContext";


// /* ============================================================
//    STATUS CONFIG
// ============================================================ */
// const STATUS_CONFIG = {
//     online: { label: "متصل", color: "bg-emerald-400", animate: true },
//     pause: { label: "متوقف مؤقتاً", color: "bg-amber-400", animate: false },
//     offline: { label: "غير متصل", color: "bg-gray-400", animate: false },
// };

// const getStatusConfig = (status) =>
//     STATUS_CONFIG[status] || STATUS_CONFIG.offline;


// /* ============================================================
//    NAV ROUTES  ←  source of truth for the NEW burger menu
//    ------------------------------------------------------------
//    • permission can be a STRING or an ARRAY of strings.
//      - STRING → user must have that exact permission
//      - ARRAY  → user must have AT LEAST ONE of them
//    • icon must be a COMPONENT reference (not JSX).
// ============================================================ */
// const NAV_ROUTES = [
//     {
//         name: "شؤون الموظفين",
//         path: "/ar/attendance",
//         icon: FaUsers,
//         permission: "ListWorkLog",
//     },
//     // add more, e.g.:
//     // {
//     //     name: "العقارات",
//     //     path: "/ar/properties",
//     //     icon: FaBuilding,
//     //     permission: ["ListProperty", "ViewProperty"],
//     // },
// ];


// /* ============================================================
//    LIVE DIGITAL CLOCK — Abu Dhabi time
// ============================================================ */
// const pad = (n) => String(n).padStart(2, "0");

// const DigitalClock = () => {
//     const [now, setNow] = useState(new Date());
//     const [synced, setSynced] = useState(false);
//     const offsetRef = useRef(0);

//     useEffect(() => {
//         let cancelled = false;

//         const fetchTime = async () => {
//             try {
//                 const res = await fetch(
//                     "https://timeapi.io/api/Time/current/zone?timeZone=Asia/Dubai"
//                 );
//                 if (!res.ok) throw new Error("Time API failed");
//                 const data = await res.json();
//                 const serverDate = new Date(
//                     data.year, data.month - 1, data.day,
//                     data.hour, data.minute, data.seconds
//                 );
//                 if (!cancelled) {
//                     offsetRef.current = serverDate.getTime() - Date.now();
//                     setNow(serverDate);
//                     setSynced(true);
//                 }
//             } catch (err) {
//                 console.warn("Time sync failed, using local clock:", err);
//             }
//         };

//         fetchTime();
//         const syncInterval = setInterval(fetchTime, 10 * 60 * 1000);
//         return () => { cancelled = true; clearInterval(syncInterval); };
//     }, []);

//     useEffect(() => {
//         const id = setInterval(() => {
//             setNow(new Date(Date.now() + offsetRef.current));
//         }, 1000);
//         return () => clearInterval(id);
//     }, []);

//     const hh = pad(now.getHours());
//     const mm = pad(now.getMinutes());
//     const ss = pad(now.getSeconds());
//     const dateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;

//     return (
//         <div
//             dir="ltr"
//             className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-sm bg-white/25 backdrop-blur-sm shadow-sm select-none"
//             title={`Abu Dhabi Time (UTC+4)${synced ? "" : " — local fallback"}`}
//         >
//             <BsCalendar2Date className="text-white/90 text-[10px] sm:text-xs shrink-0" />
//             <span className="font-mono font-black text-white text-xs sm:text-sm tabular-nums tracking-wide leading-none [-webkit-text-stroke:0.3px_white]">
//                 {dateStr}
//             </span>
//             <FaClock className="text-[#f8f7f5] text-[10px] sm:text-xs shrink-0" />
//             <span className="font-mono font-black text-white text-sm sm:text-base tabular-nums tracking-wider leading-none [-webkit-text-stroke:0.3px_white]">
//                 {hh}:{mm}:{ss}
//             </span>
//         </div>
//     );
// };


// /* ============================================================
//    NAVBAR
// ============================================================ */
// const Navbar = () => {
//     const navigate = useNavigate();

//     const [user, setUser] = useState(null);
//     const [loading, setLoading] = useState(true);
//     const [menuOpen, setMenuOpen] = useState(false);
//     const [navMenuOpen, setNavMenuOpen] = useState(false);
//     const [actionLoading, setActionLoading] = useState(false);

//     const menuRef = useRef(null);
//     const navMenuRef = useRef(null);
//     const isLoggedIn = !!getAccessToken();

//     /* ------------------------------------------------
//        ✅ PERMISSIONS — same source as Sidebar.jsx
//        permissions is an object: { PermissionKey: true|false }
//     ------------------------------------------------ */
//     const { permissions, loading: permissionsLoading } = usePermissions();

//     /* ------------------------------------------------
//        ✅ hasPermission — identical logic to Sidebar
//        supports STRING or ARRAY of permission keys
//     ------------------------------------------------ */
//     const hasPermission = (permissionKey) => {
//         if (!permissionKey) return true;
//         if (Array.isArray(permissionKey)) {
//             return permissionKey.some((key) => permissions?.[key] === true);
//         }
//         return permissions?.[permissionKey] === true;
//     };

//     /* ------------------------------------------------
//        GET LOGGED-IN USER
//     ------------------------------------------------ */
//     useEffect(() => {
//         if (!isLoggedIn) { setLoading(false); return; }

//         const fetchUser = async () => {
//             try {
//                 const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//                 const response = await authFetch(`${BASE}/api/me/`);
//                 if (!response.ok) throw new Error("Failed to get user information");
//                 setUser(await response.json());
//             } catch (error) {
//                 console.error("Error fetching user:", error);
//                 clearTokens();
//                 navigate("/login");
//             } finally {
//                 setLoading(false);
//             }
//         };

//         fetchUser();
//     }, [isLoggedIn, navigate]);

//     /* ------------------------------------------------
//        HEARTBEAT
//     ------------------------------------------------ */
//     useEffect(() => {
//         if (!isLoggedIn || !user) return;
//         if (user.status === "pause" || user.status === "offline") return;

//         const sendHeartbeat = async () => {
//             try {
//                 const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//                 const res = await authFetch(`${BASE}/api/profile/heartbeat/`, { method: "POST" });
//                 if (res.ok) {
//                     const data = await res.json();
//                     if (data.status) {
//                         setUser((prev) => prev ? { ...prev, status: data.status } : prev);
//                     }
//                 }
//             } catch { /* silent */ }
//         };

//         const initial = setTimeout(sendHeartbeat, 3000);
//         const interval = setInterval(sendHeartbeat, 30000);
//         return () => { clearTimeout(initial); clearInterval(interval); };
//     }, [isLoggedIn, user?.status, user?.id]);

//     /* ------------------------------------------------
//        MARK OFFLINE ON TAB CLOSE
//     ------------------------------------------------ */
//     useEffect(() => {
//         if (!isLoggedIn) return;
//         const handleBeforeUnload = () => {
//             try {
//                 const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//                 const blob = new Blob([""], { type: "application/json" });
//                 navigator.sendBeacon(`${BASE}/api/profile/offline/`, blob);
//             } catch { /* silent */ }
//         };
//         window.addEventListener("beforeunload", handleBeforeUnload);
//         return () => window.removeEventListener("beforeunload", handleBeforeUnload);
//     }, [isLoggedIn]);

//     /* ------------------------------------------------
//        CLOSE MENUS — outside click + Escape
//     ------------------------------------------------ */
//     useEffect(() => {
//         const handleClickOutside = (e) => {
//             if (menuRef.current && !menuRef.current.contains(e.target)) {
//                 setMenuOpen(false);
//             }
//             if (navMenuRef.current && !navMenuRef.current.contains(e.target)) {
//                 setNavMenuOpen(false);
//             }
//         };
//         const handleEscape = (e) => {
//             if (e.key === "Escape") {
//                 setMenuOpen(false);
//                 setNavMenuOpen(false);
//             }
//         };
//         document.addEventListener("mousedown", handleClickOutside);
//         document.addEventListener("keydown", handleEscape);
//         return () => {
//             document.removeEventListener("mousedown", handleClickOutside);
//             document.removeEventListener("keydown", handleEscape);
//         };
//     }, []);

//     /* ------------------------------------------------
//        STATUS ACTIONS
//     ------------------------------------------------ */
//     const callStatusEndpoint = async (endpoint, nextStatus) => {
//         setActionLoading(true);
//         try {
//             const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//             const res = await authFetch(`${BASE}${endpoint}`, { method: "POST" });
//             if (res.ok) {
//                 const data = await res.json();
//                 setUser((prev) => prev ? { ...prev, status: data.status || nextStatus } : prev);
//             }
//         } catch (err) {
//             console.error("Status action failed:", err);
//         } finally {
//             setActionLoading(false);
//         }
//     };

//     const handlePause = async () => {
//         await callStatusEndpoint("/api/profile/pause/", "pause");
//         setMenuOpen(false);
//     };

//     const handleResume = async () => {
//         await callStatusEndpoint("/api/profile/resume/", "online");
//         setMenuOpen(false);
//     };

//     /* ------------------------------------------------
//        LOGOUT
//     ------------------------------------------------ */
//     const handleLogout = async () => {
//         setActionLoading(true);
//         try {
//             const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//             await authFetch(`${BASE}/api/logout/`, { method: "POST" });
//         } catch (err) {
//             console.error("Logout request failed:", err);
//         } finally {
//             clearTokens();
//             setActionLoading(false);
//             setMenuOpen(false);
//             navigate("/ar/login");
//         }
//     };

//     const statusConfig = user ? getStatusConfig(user.status) : null;

//     /* ============================================================
//        ✅ PERMISSION-FILTERED ROUTES
//        ------------------------------------------------------------
//        Uses the SAME hasPermission() logic as Sidebar.jsx,
//        driven by usePermissions().permissions.
//        While permissions are still loading, we temporarily
//        include all routes so the menu isn't empty on first paint;
//        once loading finishes, only allowed routes remain.
//     ============================================================ */
//     const allowedRoutes = NAV_ROUTES.filter(
//         (r) => permissionsLoading || hasPermission(r.permission)
//     );

//     /* ============================================================
//        RENDER
//     ============================================================ */
//     return (
//         <nav
//             dir="rtl"
//             className="
//                 fixed top-0 left-0 right-0 w-full
//                 h-14 sm:h-12
//                 bg-gradient-to-l from-[#f8f7f5]/10 via-[#a47d52]/80 to-[#a47d52]/10
//                 border-b border-[#a47d52]/30
//                 shadow-[0_4px_20px_rgba(164,125,82,0.25)]
//                 z-50 px-3 sm:px-0
//                 transition-all duration-300
//             "
//         >
//             <div className="relative h-full flex items-center justify-between gap-3 sm:gap-4 bg-white/20">

//                 {/* RIGHT — Title */}
//                 <div className="hidden sm:flex flex-col items-center justify-center leading-tight min-w-0 shrink mx-2">
//                     <span className="text-[#f8f7f5] font-[1000] text-[10px] sm:text-base md:text-base tracking-wide scale-110 whitespace-nowrap drop-shadow-[#f8f7f5] [-webkit-text-stroke:0.5px_#f8f7f5]">
//                         منصة بروكر سيتي العقارية الرقمية
//                     </span>
//                 </div>

//                 {/* CENTER — Logo */}
//                 <Link
//                     to="/ar-dashboard"
//                     className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center shrink-0 rounded-full p-1 transition-transform duration-300 hover:scale-110"
//                 >
//                     <img
//                         src={logo}
//                         alt="Broker City"
//                         className="h-10 sm:h-12 w-auto object-contain scale-140 contrast-125 saturate-125"
//                         style={{
//                             filter:
//                                 "drop-shadow(0 0 1px rgba(0,0,0,0.25)) contrast(1.2) saturate(1.15)",
//                         }}
//                     />
//                 </Link>

//                 {/* LEFT — Clock + EN + User info + Burgers */}
//                 <div className="flex items-center gap-2 sm:gap-4 shrink-0">

//                     <div className="hidden md:block">
//                         <DigitalClock />
//                     </div>

//                     <Link
//                         to="/en/dashboard"
//                         className="hidden sm:flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm bg-green-500/10 hover:bg-green-500/20 text-green-200 font-bold text-xs transition-all duration-200 shadow-sm"
//                         title="Switch to English"
//                     >
//                         <FaLanguage size={16} className="text-green-200" />
//                         EN
//                     </Link>

//                     {!isLoggedIn ? (
//                         <>
//                             <Link
//                                 to="/login"
//                                 className="px-3 py-1.5 rounded-lg text-[#a47d52] font-bold text-xs sm:text-sm bg-white/70 hover:bg-white shadow-sm hover:shadow-md border border-[#a47d52]/20 transition-all duration-200"
//                             >
//                                 تسجيل الدخول
//                             </Link>

//                             <Link
//                                 to="/signup"
//                                 className="hidden sm:inline-block px-3 py-1.5 rounded-lg text-white font-bold text-xs sm:text-sm bg-gradient-to-l from-[#a47d52] to-[#b88d63] hover:from-[#8a6a44] hover:to-[#a47d52] shadow-md hover:shadow-lg transition-all duration-200"
//                             >
//                                 إنشاء حساب
//                             </Link>
//                         </>
//                     ) : (
//                         <>
//                             {/* USER PILL */}
//                             {!loading && user && (
//                                 <div className="hidden sm:flex items-center gap-2 px-2 sm:px-3 py-0.5 rounded-sm bg-white/20 backdrop-blur-sm shadow-sm hover:bg-white/30 transition-all duration-200">
//                                     <div className="relative shrink-0">
//                                         {user.image ? (
//                                             <img
//                                                 src={`${import.meta.env.VITE_DJANGO_BASE_URL}${user.image}`}
//                                                 alt={user.username}
//                                                 className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-white shadow-sm"
//                                             />
//                                         ) : (
//                                             <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#a47d52] to-[#8a6a44] flex items-center justify-center border-b-2 border-white shadow-sm">
//                                                 <SlUserFollow size={18} className="text-white" />
//                                             </div>
//                                         )}

//                                         {statusConfig && (
//                                             <span
//                                                 className={`
//                                                     absolute -bottom-0.5 -left-0.5
//                                                     w-3 h-3 rounded-full
//                                                     ${statusConfig.color}
//                                                     border-2 border-white
//                                                     ${statusConfig.animate ? "animate-pulse" : ""}
//                                                 `}
//                                                 title={statusConfig.label}
//                                             />
//                                         )}
//                                     </div>

//                                     <div className="hidden sm:flex flex-row items-center gap-1.5 leading-tight max-w-[140px]">
//                                         <span className="font-bold text-white text-[9px] truncate">
//                                             {user.username}
//                                         </span>
//                                         {statusConfig && (
//                                             <>
//                                                 <span className="text-white/50 text-[9px]">·</span>
//                                                 <span className="text-[9px] text-white/80 truncate">
//                                                     {statusConfig.label}
//                                                 </span>
//                                             </>
//                                         )}
//                                     </div>
//                                 </div>
//                             )}

//                             {/* ============================================================
//                                 ⭐ NAV BURGER — route navigation (permission-gated)
//                                 ------------------------------------------------------------
//                                 • Click toggles navMenuOpen; also closes the other menu.
//                                 • MOBILE → slide-in sidebar. DESKTOP → dropdown.
//                                 • Renders `allowedRoutes` (filtered by usePermissions).
//                                 • Each row is a <button> that:
//                                     1. closes the menu
//                                     2. navigate(route.path)
//                                 • Icon is a component: `const Icon = route.icon` then <Icon />.
//                                 • While permissionsLoading → show a loader row
//                                   instead of "لا توجد صفحات متاحة".
//                             ============================================================ */}
//                             <div className="relative hidden" ref={navMenuRef}>
//                                 <button
//                                     onClick={() => { setNavMenuOpen((p) => !p); setMenuOpen(false); }}
//                                     className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#a47d52] shadow-md hover:shadow-lg hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
//                                     title="التنقل"
//                                     aria-label="قائمة التنقل"
//                                     aria-expanded={navMenuOpen}
//                                 >
//                                     {navMenuOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
//                                 </button>

//                                 {navMenuOpen && (
//                                     <>
//                                         {/* Mobile backdrop */}
//                                         <div
//                                             className="sm:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[55]"
//                                             onClick={() => setNavMenuOpen(false)}
//                                             aria-hidden="true"
//                                         />

//                                         {/* MOBILE SIDEBAR */}
//                                         <div
//                                             dir="rtl"
//                                             className="sm:hidden fixed top-0 right-0 h-full w-[82vw] max-w-xs bg-white z-[60] shadow-2xl flex flex-col overflow-hidden"
//                                             style={{ animation: "slideInRight 0.28s cubic-bezier(0.4, 0, 0.2, 1)" }}
//                                         >
//                                             <div className="p-4 bg-gradient-to-l from-[#a47d52] to-[#8a6a44] text-white flex-shrink-0">
//                                                 <div className="flex justify-between items-center">
//                                                     <span className="font-extrabold text-base">التنقل</span>
//                                                     <button
//                                                         onClick={() => setNavMenuOpen(false)}
//                                                         className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
//                                                         aria-label="إغلاق"
//                                                     >
//                                                         <FaTimes size={14} />
//                                                     </button>
//                                                 </div>
//                                                 <p className="text-[11px] text-white/70 mt-1">
//                                                     انتقل إلى صفحة أخرى
//                                                 </p>
//                                             </div>

//                                             <div className="flex-1 overflow-y-auto py-2">
//                                                 {/* MOBILE ROUTE BUTTONS */}
//                                                 {permissionsLoading ? (
//                                                     <div className="px-5 py-6 text-center text-xs text-gray-400 font-bold">
//                                                         جاري تحميل الصلاحيات...
//                                                     </div>
//                                                 ) : allowedRoutes.length === 0 ? (
//                                                     <p className="px-5 py-6 text-center text-xs text-gray-400 font-bold">
//                                                         لا توجد صفحات متاحة
//                                                     </p>
//                                                 ) : (
//                                                     allowedRoutes.map((route) => {
//                                                         const Icon = route.icon;
//                                                         return (
//                                                             <button
//                                                                 key={route.path}
//                                                                 onClick={() => {
//                                                                     setNavMenuOpen(false);
//                                                                     navigate(route.path);
//                                                                 }}
//                                                                 className="w-full flex items-center gap-3 px-5 py-3 text-sm font-bold text-gray-700 hover:bg-[#a47d52]/10 hover:text-[#a47d52] transition-all duration-200 text-right"
//                                                             >
//                                                                 <span className="text-lg shrink-0 text-[#a47d52]">
//                                                                     {Icon ? <Icon /> : <FaChevronRight size={12} />}
//                                                                 </span>
//                                                                 <span className="flex-1">{route.name}</span>
//                                                                 <FaChevronRight size={10} className="text-gray-300" />
//                                                             </button>
//                                                         );
//                                                     })
//                                                 )}
//                                             </div>

//                                             <div className="border-t border-gray-100 p-3 flex-shrink-0">
//                                                 <p className="text-[10px] text-gray-400 text-center">
//                                                     منصة بروكر سيتي
//                                                 </p>
//                                             </div>
//                                         </div>

//                                         {/* DESKTOP DROPDOWN */}
//                                         <div
//                                             dir="rtl"
//                                             className="hidden sm:block absolute left-0 top-12 w-72 max-w-[90vw] rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-[#a47d52]/20 overflow-hidden z-50  hidden md:hidden lg:hidden"
//                                             style={{ animation: "slideDown 0.2s ease-out" }}
//                                         >

//                                                 <div className="px-4 py-3 bg-gradient-to-l from-[#a47d52]/10 to-transparent border-b border-gray-100 hidden md:hidden lg:hidden xl:block">
//                                                     <div className="flex items-center gap-2">
//                                                         <FiExternalLink className="text-[#a47d52]" size={16} />
//                                                         <span className="font-extrabold text-gray-800 text-sm">
//                                                             التنقل السريع
//                                                         </span>
//                                                     </div>
//                                                 </div>
                                            


//                                             <div className="py-1 max-h-[60vh] overflow-y-auto">
//                                                 {/* DESKTOP ROUTE BUTTONS */}
//                                                 {permissionsLoading ? (
//                                                     <div className="px-4 py-6 text-center text-xs text-gray-400 font-bold">
//                                                         جاري تحميل الصلاحيات...
//                                                     </div>
//                                                 ) : allowedRoutes.length === 0 ? (
//                                                     <p className="px-4 py-6 text-center text-xs text-gray-400 font-bold">
//                                                         لا توجد صفحات متاحة
//                                                     </p>
//                                                 ) : (
//                                                     allowedRoutes.map((route) => {
//                                                         const Icon = route.icon;
//                                                         return (
//                                                             <button
//                                                                 key={route.path}
//                                                                 onClick={() => {
//                                                                     setNavMenuOpen(false);
//                                                                     navigate(route.path);
//                                                                 }}
//                                                                 className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-[#a47d52]/10 hover:text-[#a47d52] transition-all duration-200 text-right"
//                                                             >
//                                                                 <span className="text-base shrink-0 text-[#a47d52]">
//                                                                     {Icon ? <Icon /> : null}
//                                                                 </span>
//                                                                 <span className="flex-1">{route.name}</span>
//                                                                 <FaChevronRight size={10} className="text-gray-300" />
//                                                             </button>
//                                                         );
//                                                     })
//                                                 )}
//                                             </div>
//                                         </div>
//                                     </>
//                                 )}
//                             </div>




//                             {/* ORIGINAL BURGER — User menu */}
//                             <div className="relative" ref={menuRef}>
//                                 <button
//                                     onClick={() => { setMenuOpen((p) => !p); setNavMenuOpen(false); }}
//                                     className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#a47d52] shadow-md hover:shadow-lg hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
//                                     title="القائمة"
//                                     aria-label="القائمة"
//                                     aria-expanded={menuOpen}
//                                 >
//                                     {menuOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
//                                 </button>

//                                 {menuOpen && (
//                                     <>
//                                         {/* Mobile backdrop */}
//                                         <div
//                                             className="sm:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[55]"
//                                             onClick={() => setMenuOpen(false)}
//                                             aria-hidden="true"
//                                         />

//                                         {/* Mobile sidebar */}
//                                         <div
//                                             dir="rtl"
//                                             className="sm:hidden fixed top-0 right-0 h-full w-[82vw] max-w-xs bg-white z-[60] shadow-2xl flex flex-col overflow-hidden"
//                                             style={{ animation: "slideInRight 0.28s cubic-bezier(0.4, 0, 0.2, 1)" }}
//                                         >
//                                             <div className="p-4 bg-gradient-to-l from-[#a47d52] to-[#8a6a44] text-white flex-shrink-0">
//                                                 <div className="flex justify-between items-center mb-3">
//                                                     <span className="font-extrabold text-base">القائمة</span>
//                                                     <button
//                                                         onClick={() => setMenuOpen(false)}
//                                                         className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
//                                                         aria-label="إغلاق"
//                                                     >
//                                                         <FaTimes size={14} />
//                                                     </button>
//                                                 </div>

//                                                 {user && (
//                                                     <div className="flex items-center gap-3">
//                                                         <div className="relative shrink-0">
//                                                             {user.image ? (
//                                                                 <img
//                                                                     src={`${import.meta.env.VITE_DJANGO_BASE_URL}${user.image}`}
//                                                                     alt={user.username}
//                                                                     className="w-12 h-12 rounded-full object-cover border-2 border-white/60 shadow-sm"
//                                                                 />
//                                                             ) : (
//                                                                 <div className="w-12 h-12 rounded-full bg-white/20 border-2 border-white/60 flex items-center justify-center">
//                                                                     <FaUserCircle size={26} />
//                                                                 </div>
//                                                             )}
//                                                             {statusConfig && (
//                                                                 <span
//                                                                     className={`absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full ${statusConfig.color} border-2 border-white ${statusConfig.animate ? "animate-pulse" : ""}`}
//                                                                 />
//                                                             )}
//                                                         </div>

//                                                         <div className="min-w-0 flex-1">
//                                                             <div className="font-bold text-sm truncate">
//                                                                 {user.username}
//                                                             </div>
//                                                             <div className="text-[11px] text-white/80 truncate">
//                                                                 {user.email}
//                                                             </div>
//                                                             {statusConfig && (
//                                                                 <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 w-fit">
//                                                                     <span className={`w-2 h-2 rounded-full ${statusConfig.color} ${statusConfig.animate ? "animate-pulse" : ""}`} />
//                                                                     <span className="text-[9px] font-bold">{statusConfig.label}</span>
//                                                                 </div>
//                                                             )}
//                                                         </div>
//                                                     </div>
//                                                 )}
//                                             </div>

//                                             <div className="flex-1 overflow-y-auto py-2">
//                                                 <MenuItem
//                                                     icon={<MdDashboardCustomize />}
//                                                     label="الرئيسية"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar-dashboard"); }}
//                                                 />
//                                                 <MenuItem
//                                                     icon={<FaUser />}
//                                                     label="الملف الشخصي"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar-profile"); }}
//                                                 />
//                                                 <MenuItem
//                                                     icon={<FaClockRotateLeft />}
//                                                     label="الحضور والانصراف"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar/attendance"); }}
//                                                     color="text-[#a47d52]"
//                                                 />

//                                                 <div className="my-2 border-t border-gray-100" />

//                                                 {user?.status === "pause" ? (
//                                                     <MenuItem
//                                                         icon={<FaPlayCircle />}
//                                                         label="استئناف النشاط"
//                                                         onClick={handleResume}
//                                                         color="text-emerald-600"
//                                                         disabled={actionLoading}
//                                                     />
//                                                 ) : (
//                                                     <MenuItem
//                                                         icon={<FaPauseCircle />}
//                                                         label="إيقاف مؤقت"
//                                                         onClick={handlePause}
//                                                         color="text-amber-600"
//                                                         disabled={actionLoading}
//                                                     />
//                                                 )}

//                                                 <MenuItem
//                                                     icon={<FaCog />}
//                                                     label="الإعدادات"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar-settings"); }}
//                                                 />

//                                                 <MenuItem
//                                                     icon={<FaLanguage />}
//                                                     label="English"
//                                                     onClick={() => { setMenuOpen(false); navigate("/en/dashboard"); }}
//                                                     color="text-emerald-600"
//                                                 />
//                                             </div>

//                                             <div className="border-t border-gray-100 p-2 flex-shrink-0">
//                                                 <MenuItem
//                                                     icon={<IoMdLogOut />}
//                                                     label="تسجيل الخروج"
//                                                     onClick={handleLogout}
//                                                     color="text-red-600"
//                                                     disabled={actionLoading}
//                                                 />
//                                             </div>
//                                         </div>

//                                         {/* Desktop dropdown */}
//                                         <div
//                                             dir="rtl"
//                                             className="hidden sm:block absolute left-0 top-12 w-72 max-w-[90vw] rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-[#a47d52]/20 overflow-hidden z-50"
//                                             style={{ animation: "slideDown 0.2s ease-out" }}
//                                         >
//                                             <div className="px-4 py-3 bg-gradient-to-l from-[#a47d52]/10 to-transparent border-b border-gray-100">
//                                                 <div className="flex items-center gap-2.5">
//                                                     <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#a47d52] to-[#8a6a44] flex items-center justify-center shrink-0">
//                                                         <FaUserCircle className="text-white" size={18} />
//                                                     </div>
//                                                     <div className="flex flex-col min-w-0">
//                                                         <span className="font-extrabold text-gray-800 text-[10px] truncate">
//                                                             {user?.username}
//                                                         </span>
//                                                         <span className="text-[9px] text-gray-500 truncate">
//                                                             {user?.email}
//                                                         </span>
//                                                     </div>
//                                                 </div>

//                                                 {statusConfig && (
//                                                     <div className="mt-2 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-gray-200 w-fit">
//                                                         <span
//                                                             className={`w-2 h-2 rounded-full ${statusConfig.color} ${statusConfig.animate ? "animate-pulse" : ""}`}
//                                                         />
//                                                         <span className="text-[8px] font-bold text-gray-700">
//                                                             {statusConfig.label}
//                                                         </span>
//                                                     </div>
//                                                 )}
//                                             </div>

//                                             <div className="py-2">
//                                                 <MenuItem
//                                                     icon={<MdDashboardCustomize />}
//                                                     label="الرئيسية"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar-dashboard"); }}
//                                                 />
//                                                 <MenuItem
//                                                     icon={<FaUser />}
//                                                     label="الملف الشخصي"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar-profile"); }}
//                                                 />
//                                                 <MenuItem
//                                                     icon={<FaClockRotateLeft />}
//                                                     label="الحضور والانصراف"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar/attendance"); }}
//                                                     color="text-[#a47d52]"
//                                                 />

//                                                 <div className="my-2 border-t border-gray-100" />

//                                                 {user?.status === "pause" ? (
//                                                     <MenuItem
//                                                         icon={<FaPlayCircle />}
//                                                         label="استئناف النشاط"
//                                                         onClick={handleResume}
//                                                         color="text-emerald-600"
//                                                         disabled={actionLoading}
//                                                     />
//                                                 ) : (
//                                                     <MenuItem
//                                                         icon={<FaPauseCircle />}
//                                                         label="إيقاف مؤقت"
//                                                         onClick={handlePause}
//                                                         color="text-amber-600"
//                                                         disabled={actionLoading}
//                                                     />
//                                                 )}

//                                                 <MenuItem
//                                                     icon={<FaCog />}
//                                                     label="الإعدادات"
//                                                     onClick={() => { setMenuOpen(false); navigate("/ar-settings"); }}
//                                                 />

//                                                 <div className="my-2 border-t border-gray-100" />

//                                                 <MenuItem
//                                                     icon={<IoMdLogOut />}
//                                                     label="تسجيل الخروج"
//                                                     onClick={handleLogout}
//                                                     color="text-red-600"
//                                                     disabled={actionLoading}
//                                                 />
//                                             </div>
//                                         </div>
//                                     </>
//                                 )}
//                             </div>
//                         </>
//                     )}
//                 </div>
//             </div>

//             {/* Shimmer accent bar */}
//             <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#a47d52] via-white to-[#8a6a44] overflow-hidden pointer-events-none">
//                 <div className="absolute inset-0 bg-gradient-to-r from-[#d4a574] via-white to-[#b88d63] animate-shimmer" />
//             </div>

//             {/* Keyframes */}
//             <style>{`
//                 @keyframes slideDown {
//                     from { opacity: 0; transform: translateY(-8px); }
//                     to   { opacity: 1; transform: translateY(0); }
//                 }
//                 @keyframes slideInRight {
//                     from { transform: translateX(100%); }
//                     to   { transform: translateX(0); }
//                 }
//                 @keyframes shimmer {
//                     0%   { transform: translateX(-100%); }
//                     100% { transform: translateX(100%); }
//                 }
//                 .animate-shimmer {
//                     animation: shimmer 3s ease-in-out infinite;
//                 }
//             `}</style>
//         </nav>
//     );
// };

// /* ============================================================
//    MENU ITEM (user menu)
// ============================================================ */
// const MenuItem = ({
//     icon,
//     label,
//     onClick,
//     color = "text-gray-700",
//     disabled = false,
// }) => (
//     <button
//         onClick={onClick}
//         disabled={disabled}
//         className={`
//             w-full flex items-center gap-3
//             px-5 py-3
//             text-sm font-bold ${color}
//             hover:bg-[#a47d52]/10
//             transition-all duration-200
//             cursor-pointer text-right
//             disabled:opacity-50 disabled:cursor-not-allowed
//         `}
//     >
//         <span className="text-lg shrink-0">{icon}</span>
//         <span className="flex-1">{label}</span>
//     </button>
// );



// export default Navbar;


