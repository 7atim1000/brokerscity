import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { saveTokens } from "../../utils/auth";
import logo from "../../assets/images/white-logo.png";
import defaultAvatar from "../../assets/images/khaligi_avatar.png";
import background from "../../assets/images/background1.jpeg";
import {
    FaEye,
    FaEyeSlash,
    FaShieldAlt,
    FaEnvelope,
    FaHome,
    FaLock,
} from "react-icons/fa";
import { FaLanguage } from "react-icons/fa6";
import { IoSparkles, IoBusiness, IoPeople } from "react-icons/io5";
import { MdOutlineRealEstateAgent } from "react-icons/md";

import { usePermissions } from "../../pages/context/PermissionsContext";

/* ============================================================
   Config
============================================================ */
const OWNER = {
    title: "مالك عقار",
    // subtitle: "أحمد صالح ربيع ال بريك",
    subtitle: "سلطان فاضل مهدي صالح العبيدلي",
    // email: "ahmed@example.com",
    email: "sultan@example.com",
};


const MIN_PASSWORD_LENGTH = 4;
// Auto-login fires this long after the user stops typing a valid-length password
const AUTO_LOGIN_DELAY = 800;
const AVATAR_CACHE_KEY = "owner_avatar";

function OwnerLogin() {
    const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
    const navigate = useNavigate();
    const { refresh: refreshPermissions } = usePermissions();

    const [form, setForm] = useState({ email: OWNER.email, password: "" });
    const [msg, setMsg] = useState("");
    const [isLoggingIn, setIsLoggingIn] = useState(false); // locks the UI (manual submit / success)
    const [isAutoChecking, setIsAutoChecking] = useState(false); // silent auto-login in flight
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState(null);

    const passwordRef = useRef(null);
    const isLoggingInRef = useRef(false);
    const lastTriedRef = useRef(""); // last password already sent to the server
    const latestPasswordRef = useRef("");
    const autoTimerRef = useRef(null);
    const attemptLoginRef = useRef(null);

    /* --------------------------------------------------------
       Helpers
    -------------------------------------------------------- */
    const resolveImage = (img) => {
        if (!img) return null;
        return /^https?:\/\//i.test(img) ? img : `${BASE}${img}`;
    };

    const cacheAvatar = (url) => {
        try {
            if (url) localStorage.setItem(AVATAR_CACHE_KEY, url);
        } catch {
            /* storage unavailable */
        }
    };

    /* --------------------------------------------------------
       Owner avatar: cached copy first, then refresh from /api/me/
       when a token exists. Falls back to the icon avatar.
    -------------------------------------------------------- */
    useEffect(() => {
        try {
            const cached = localStorage.getItem(AVATAR_CACHE_KEY);
            if (cached) setAvatarUrl(cached);
        } catch {
            /* ignore */
        }

        const fetchAvatar = async () => {
            try {
                const token = localStorage.getItem("access_token");
                if (!token) return;
                const res = await fetch(`${BASE}/api/me/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) return;
                const data = await res.json();
                const url = resolveImage(data?.image);
                if (url) {
                    setAvatarUrl(url);
                    cacheAvatar(url);
                }
            } catch {
                /* silent */
            }
        };
        fetchAvatar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [BASE]);

    /* --------------------------------------------------------
       Login (manual submit and silent auto-login share this)
    -------------------------------------------------------- */
    const attemptLogin = async (password, silent = false) => {
        if (isLoggingInRef.current) return;

        if (!form.email) {
            if (!silent) setMsg("يرجى إدخال البريد الإلكتروني");
            return;
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
            if (!silent) {
                setMsg("يجب أن تتكون كلمة المرور من 4 أحرف على الأقل");
                passwordRef.current?.focus();
            }
            return;
        }

        isLoggingInRef.current = true;
        lastTriedRef.current = password;
        setMsg("");
        // Silent attempts must NOT disable the input, otherwise typing is interrupted
        if (silent) setIsAutoChecking(true);
        else setIsLoggingIn(true);

        const release = () => {
            isLoggingInRef.current = false;
            setIsLoggingIn(false);
            setIsAutoChecking(false);
        };

        // If the user kept typing during a failed silent attempt, re-check the newer value
        const rescheduleIfChanged = () => {
            const latest = latestPasswordRef.current;
            if (
                latest.length >= MIN_PASSWORD_LENGTH &&
                latest !== lastTriedRef.current
            ) {
                clearTimeout(autoTimerRef.current);
                autoTimerRef.current = setTimeout(
                    () => attemptLoginRef.current?.(latest, true),
                    AUTO_LOGIN_DELAY
                );
            }
        };

        try {
            const response = await fetch(`${BASE}/api/login/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: form.email, password }),
            });

            let data = {};
            try {
                data = await response.json();
            } catch {
                /* non-json response */
            }

            if (response.ok) {
                saveTokens(data);
                const savedAccessToken = localStorage.getItem("access_token");
                const savedRefreshToken = localStorage.getItem("refresh_token");

                if (!savedAccessToken || !savedRefreshToken) {
                    release();
                    setMsg("⚠️ تم تسجيل الدخول بنجاح ولكن تعذر حفظ الرموز.");
                    return;
                }

                if (data.user) {
                    localStorage.setItem("user", JSON.stringify(data.user));
                    cacheAvatar(resolveImage(data.user.image));
                }

                // Lock the UI while redirecting (keeps isLoggingInRef = true)
                setIsAutoChecking(false);
                setIsLoggingIn(true);

                try {
                    await refreshPermissions();
                } catch (err) {
                    console.error("Failed to refresh permissions:", err);
                }

                setMsg("✅ تم تسجيل الدخول بنجاح! جاري التحويل...");
                setTimeout(() => navigate("/ar/owner-dashboard"), 600);
            } else {
                release();
                if (!silent) {
                    const errMsg =
                        data?.detail ||
                        data?.non_field_errors?.[0] ||
                        data?.email?.[0] ||
                        "❌ فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.";
                    setMsg(errMsg);
                    passwordRef.current?.focus();
                    passwordRef.current?.select();
                } else {
                    rescheduleIfChanged();
                }
            }
        } catch (error) {
            console.error("Login error:", error);
            release();
            if (!silent) {
                setMsg("⚠️ حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.");
            }
        }
    };
    // Always point to the freshest closure so timers never use stale state
    attemptLoginRef.current = attemptLogin;

    /* --------------------------------------------------------
       Auto-login: when the user pauses typing a valid-length
       password, try it automatically (silently on failure).
    -------------------------------------------------------- */
    useEffect(() => {
        latestPasswordRef.current = form.password;
        clearTimeout(autoTimerRef.current);

        const pw = form.password;
        if (pw.length < MIN_PASSWORD_LENGTH) return;
        if (pw === lastTriedRef.current) return;

        autoTimerRef.current = setTimeout(
            () => attemptLoginRef.current?.(pw, true),
            AUTO_LOGIN_DELAY
        );
        return () => clearTimeout(autoTimerRef.current);
    }, [form.password]);

    /* --------------------------------------------------------
       Handlers
    -------------------------------------------------------- */
    const handleChange = (e) => {
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
        if (msg) setMsg("");
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        clearTimeout(autoTimerRef.current);
        attemptLogin(form.password, false);
    };

    /* --------------------------------------------------------
       Styles / data
    -------------------------------------------------------- */
    const inputBase =
        "w-full rounded-2xl border border-white/25 border-b-2 border-b-[#a47d52] bg-white/10 backdrop-blur-md " +
        "px-4 py-3 text-sm sm:text-base text-right text-white placeholder:text-white/45 " +
        "outline-none transition-all duration-300 " +
        "focus:ring-4 focus:ring-white/25 focus:border-white/60 hover:border-white/50";

    // useMemo so particles don't jump around on every keystroke
    const particles = useMemo(
        () =>
            Array.from({ length: 14 }, (_, i) => ({
                id: i,
                size: Math.random() * 4 + 2,
                x: Math.random() * 100,
                y: Math.random() * 100,
                duration: Math.random() * 20 + 10,
                delay: Math.random() * 10,
                opacity: Math.random() * 0.3 + 0.15,
            })),
        []
    );

    const passwordOk = form.password.length >= MIN_PASSWORD_LENGTH;
    const passwordStateClass = passwordOk
        ? "!border-emerald-300/60 !border-b-emerald-300/80 bg-emerald-500/10"
        : form.password.length > 0
        ? "!border-amber-300/60 !border-b-amber-300/80 bg-amber-500/10"
        : "";

    /* --------------------------------------------------------
       RENDER
    -------------------------------------------------------- */
    return (
        <div
            dir="rtl"
            className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-slate-800"
        >
            {/* Background image + lighter overlay */}
            <div
                className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${background})` }}
            />
            <div className="absolute inset-0 z-0 bg-gradient-to-br from-black/65 via-black/30 to-black/65" />

            {/* Floating particles */}
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                {particles.map((p) => (
                    <div
                        key={p.id}
                        className="absolute rounded-full bg-white"
                        style={{
                            width: p.size,
                            height: p.size,
                            left: `${p.x}%`,
                            top: `${p.y}%`,
                            animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite`,
                            opacity: p.opacity,
                        }}
                    />
                ))}
            </div>

            {/* Main content: scrolls naturally on small / short screens */}
            <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
                <div className="flex w-full max-w-6xl flex-col items-center justify-center gap-8 lg:flex-row lg:gap-14 xl:gap-20">
                    {/* ---------- LOGIN CARD ---------- */}
                    <section
                        className="
                            animate-scale-in relative w-full max-w-[26rem] sm:max-w-md lg:order-1 lg:max-w-lg
                            overflow-hidden rounded-3xl
                            border border-white/30 bg-transparent backdrop-blur-2xl backdrop-saturate-150
                            shadow-[0_30px_80px_rgba(0,0,0,0.4)]
                        "
                    >
                        {/* Top shimmer bar */}
                        <div className="relative h-1.5 overflow-hidden bg-gradient-to-r from-[#a47d52] via-[#f1dcc0] to-[#8a6a44]">
                            <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                        </div>

                        <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-6">
                            {/* Row: tagline + language switch */}
                            <div className="mb-5 flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-2">
                                    <div className="flex shrink-0 gap-1">
                                        {[0, 1, 2].map((i) => (
                                            <span
                                                key={i}
                                                className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d4a574]"
                                                style={{ animationDelay: `${i * 0.3}s` }}
                                            />
                                        ))}
                                    </div>
                                    <p className="truncate text-xs font-medium text-white/90 sm:text-sm">
                                        منصة عقارية متكاملة
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => navigate("/login")}
                                    aria-label="Switch to English"
                                    className="
                                        flex shrink-0 cursor-pointer select-none items-center gap-1.5
                                        rounded-full border border-white/30 bg-white/10 px-3 py-1.5 backdrop-blur-md
                                        text-xs font-semibold text-white shadow-sm
                                        transition-all duration-300
                                        hover:border-white/60 hover:bg-white/20 hover:shadow-md
                                    "
                                >
                                    <FaLanguage className="h-4 w-4" />
                                    <span>EN</span>
                                    <span className="text-white/70">←</span>
                                </button>
                            </div>

                            {/* Title */}
                            <div className="text-center">
                                <h1 className="text-2xl font-extrabold tracking-wide text-white drop-shadow-lg sm:text-3xl">
                                    بروكر سيتي العقارية
                                </h1>
                                <div className="mt-2 flex items-center justify-center gap-2">
                                    <div className="h-0.5 w-12 bg-gradient-to-l from-[#d4a574] to-transparent sm:w-16" />
                                    <MdOutlineRealEstateAgent className="text-lg text-white/90" />
                                    <div className="h-0.5 w-12 bg-gradient-to-r from-[#d4a574] to-transparent sm:w-16" />
                                </div>
                            </div>

                            {/* Owner avatar (replaces the logo) */}
                            <div className="mt-5 flex flex-col items-center sm:mt-6">
                                <div className="relative">
                                    <div className="absolute -inset-2 animate-pulse rounded-full bg-[#a47d52]/25 blur-md" />
                                    <img
                                        src={avatarUrl || defaultAvatar}
                                        alt={OWNER.subtitle}
                                        onError={(e) => {
                                            // broken fetched image -> fall back to the bundled avatar
                                            if (avatarUrl) setAvatarUrl(null);
                                            else e.currentTarget.onerror = null;
                                        }}
                                        className="relative h-24 w-24 rounded-full border-4 border-white/90 bg-white/10 object-cover shadow-xl ring-2 ring-[#a47d52] sm:h-28 sm:w-28"
                                    />
                                </div>

                                <div className="mt-3 flex items-center gap-2">
                                    <IoSparkles className="text-sm text-[#e3c79d]" />
                                    <span className="text-xs font-semibold tracking-wider text-[#e3c79d] sm:text-sm">
                                        {OWNER.title}
                                    </span>
                                    <IoSparkles className="text-sm text-[#e3c79d]" />
                                </div>
                                <p className="mt-1 max-w-full truncate text-center text-base font-bold text-white drop-shadow sm:text-lg">
                                    {OWNER.subtitle}
                                </p>
                            </div>

                            {/* ---------- FORM ---------- */}
                            <form
                                onSubmit={handleSubmit}
                                autoComplete="off"
                                className="mt-5 space-y-4 sm:mt-6"
                            >
                                {/* Email (read-only: single owner) */}
                                <div>
                                    <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/90 sm:text-sm">
                                        <FaEnvelope className="text-[#e3c79d]" />
                                        البريد الإلكتروني
                                    </label>
                                    <div className="relative">
                                        <input
                                            name="email"
                                            type="email"
                                            value={form.email}
                                            onChange={handleChange}
                                            placeholder="أدخل البريد الإلكتروني"
                                            required
                                            readOnly
                                            autoComplete="off"
                                            className={`${inputBase} cursor-not-allowed bg-white/5 pl-11 text-white/80`}
                                        />
                                        <FaLock
                                            size={14}
                                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50"
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div>
                                    <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/90 sm:text-sm">
                                        <FaShieldAlt className="text-[#e3c79d]" />
                                        كلمة المرور
                                    </label>
                                    <div className="relative">
                                        <input
                                            ref={passwordRef}
                                            name="password"
                                            type={showPassword ? "text" : "password"}
                                            value={form.password}
                                            onChange={handleChange}
                                            onFocus={() => setIsFocused(true)}
                                            onBlur={() => setIsFocused(false)}
                                            placeholder="أدخل كلمة المرور"
                                            required
                                            disabled={isLoggingIn}
                                            autoComplete="current-password"
                                            className={`${inputBase} pl-[4.5rem] disabled:cursor-not-allowed disabled:opacity-60 ${passwordStateClass} ${
                                                isFocused ? "shadow-md" : ""
                                            }`}
                                        />

                                        {/* status indicator */}
                                        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
                                            {isAutoChecking ? (
                                                <svg
                                                    className="h-4 w-4 animate-spin text-[#e3c79d]"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                                </svg>
                                            ) : form.password.length > 0 ? (
                                                <div
                                                    className={`h-2 w-2 rounded-full ${
                                                        passwordOk ? "animate-pulse bg-emerald-400" : "bg-amber-400"
                                                    }`}
                                                />
                                            ) : null}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((p) => !p)}
                                            disabled={isLoggingIn}
                                            aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                            className="absolute left-9 top-1/2 -translate-y-1/2 cursor-pointer rounded-xl p-2 text-white/60 transition-all duration-300 hover:bg-white/10 hover:text-white"
                                        >
                                            {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Submit */}
                                <button
                                    type="submit"
                                    disabled={isLoggingIn || !passwordOk}
                                    className="
                                        mt-1 flex w-full cursor-pointer items-center justify-center gap-2
                                        rounded-2xl bg-gradient-to-r from-white to-white
                                        py-3 text-sm font-extrabold text-[#1e3a8a] shadow-lg shadow-black/25
                                        transition-all duration-300
                                        hover:from-[#b88d63] hover:to-[#a47d52] hover:shadow-xl
                                        active:scale-[0.98]
                                        disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none
                                        sm:text-base
                                    "
                                >
                                    {isLoggingIn ? (
                                        <>
                                            <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                            جاري تسجيل الدخول...
                                        </>
                                    ) : (
                                        <>
                                            <FaHome size={14} />
                                            تسجيل الدخول
                                        </>
                                    )}
                                </button>
                            </form>

                            {/* Message */}
                            {msg && (
                                <div
                                    role="status"
                                    className={`animate-slide-down mt-4 flex items-center justify-center rounded-2xl border px-4 py-3 text-center backdrop-blur-md ${
                                        msg.includes("✅")
                                            ? "border-emerald-300/50 bg-emerald-500/15 text-emerald-100"
                                            : "border-amber-300/50 bg-amber-500/15 text-amber-100"
                                    }`}
                                >
                                    <p className="text-xs font-medium sm:text-sm">{msg}</p>
                                </div>
                            )}

                            {/* Footer link */}
                            <p className="mt-5 text-center text-[11px] leading-relaxed text-white/70 sm:text-xs">
                                بوابة مخصصة لمالك العقار — للدخول كموظف استخدم{" "}
                                <button
                                    type="button"
                                    onClick={() => navigate("/login")}
                                    className="cursor-pointer font-semibold text-white/90 underline underline-offset-4 hover:text-white"
                                >
                                    صفحة الدخول العامة
                                </button>
                            </p>
                        </div>

                        {/* Bottom shimmer bar */}
                        <div className="relative h-1.5 overflow-hidden bg-gradient-to-r from-[#8a6a44] via-[#f1dcc0] to-[#a47d52]">
                            <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                        </div>
                    </section>

                    {/* ---------- HERO (desktop only) ---------- */}
                    <aside
                        className="hidden flex-shrink-0 flex-col items-center justify-center px-6 text-white lg:order-2 lg:flex xl:px-10"
                        style={{ animation: "fadeInUp 0.8s ease-out both", animationDelay: "50ms" }}
                    >
                        <div className="relative">
                            <div className="pointer-events-none absolute -inset-6 animate-pulse-slow rounded-full bg-white/10 blur-3xl" />
                            <img
                                src={logo}
                                alt="بروكر سيتي"
                                className="relative mb-6 h-auto w-32 rounded-2xl drop-shadow-2xl transition-transform duration-500 hover:scale-105 xl:mb-8 xl:w-40 2xl:w-48"
                            />
                        </div>

                        <h2 className="mb-3 text-center text-3xl font-extrabold tracking-wide drop-shadow-lg xl:text-4xl 2xl:text-5xl">
                            بوابة المالك
                        </h2>
                        <div className="mb-4 h-0.5 w-24 bg-gradient-to-r from-[#d4a574] via-white to-[#d4a574] xl:mb-5" />
                        <p className="max-w-md text-center text-base leading-relaxed text-white/95 drop-shadow xl:text-lg">
                            مرحباً بك في بوابة مالك العقار — تابع وحداتك وعقودك بسهولة
                        </p>

                        <div className="mt-8 grid w-full max-w-md grid-cols-3 gap-4 xl:mt-10 xl:max-w-lg xl:gap-6">
                            {[
                                { Icon: IoBusiness, label: "عقاراتي" },
                                { Icon: IoPeople, label: "المستأجرون" },
                                { Icon: FaHome, label: "عقودي" },
                            ].map(({ Icon, label }, i) => (
                                <div
                                    key={label}
                                    style={{
                                        animation: "fadeInUp 0.6s ease-out both",
                                        animationDelay: `${300 + i * 120}ms`,
                                    }}
                                    className="group cursor-default rounded-2xl border border-white/40 border-b-4 border-b-[#d4a574] bg-white/20 p-5 text-center backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:bg-white/30 hover:shadow-[0_15px_40px_-10px_rgba(0,0,0,0.4)] xl:p-6"
                                >
                                    <Icon className="mx-auto mb-2 text-2xl text-white transition-transform duration-300 group-hover:scale-110 xl:text-3xl" />
                                    <span className="text-xs font-semibold text-white xl:text-sm">{label}</span>
                                </div>
                            ))}
                        </div>
                    </aside>
                </div>
            </main>

            {/* Footer (in normal flow so it never overlaps the card) */}
            <footer className="relative z-10 flex flex-col items-center gap-1.5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
                <p className="text-[10px] tracking-wider text-white/80 drop-shadow sm:text-xs">
                    © {new Date().getFullYear()} بروكر سيتي العقارية
                </p>
            </footer>

            {/* Keyframes */}
            <style>{`
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(16px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0px) translateX(0px); }
                    25% { transform: translateY(-20px) translateX(-10px); }
                    50% { transform: translateY(-10px) translateX(10px); }
                    75% { transform: translateY(-30px) translateX(-5px); }
                }
                @keyframes pulse-slow {
                    0%, 100% { opacity: 0.3; transform: scale(1); }
                    50% { opacity: 0.6; transform: scale(1.1); }
                }
                @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                @keyframes scale-in {
                    from { opacity: 0; transform: scale(0.95) translateY(20px); }
                    to   { opacity: 1; transform: scale(1) translateY(0); }
                }
                @keyframes slide-down {
                    from { opacity: 0; transform: translateY(-10px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .animate-pulse-slow { animation: pulse-slow 4s ease-in-out infinite; }
                .animate-shimmer { animation: shimmer 3s ease-in-out infinite; }
                .animate-scale-in { animation: scale-in 0.6s ease-out; }
                .animate-slide-down { animation: slide-down 0.4s ease-out; }
            `}</style>
        </div>
    );
}

export default OwnerLogin;


// import { useState, useRef, useEffect, useMemo } from "react";
// import { useNavigate } from "react-router-dom";
// import { saveTokens } from "../../utils/auth";
// import logo from "../../assets/images/white-logo.png";
// import avatar from "../../assets/images/khaligi_avatar.png";
// import background from "../../assets/images/background1.jpeg";
// import {
//     FaEye,
//     FaEyeSlash,
//     FaShieldAlt,
//     FaUserTie,
//     FaEnvelope,
//     FaHome,
//     FaLock,
// } from "react-icons/fa";
// import { FaLanguage } from "react-icons/fa6";
// import { IoSparkles, IoBusiness, IoPeople } from "react-icons/io5";
// import { MdOutlineRealEstateAgent } from "react-icons/md";

// import { usePermissions } from "../../pages/context/PermissionsContext";

// /* ============================================================
//    Config
// ============================================================ */
// const OWNER = {
//     title: "مالك عقار",
//     subtitle: "أحمد صالح ربيع ال بريك",
//     email: "ahmed@example.com",
// };

// const MIN_PASSWORD_LENGTH = 4;
// // Auto-login fires this long after the user stops typing a valid-length password
// const AUTO_LOGIN_DELAY = 800;
// const AVATAR_CACHE_KEY = "owner_avatar";

// function OwnerLogin() {
//     const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//     const navigate = useNavigate();
//     const { refresh: refreshPermissions } = usePermissions();

//     const [form, setForm] = useState({ email: OWNER.email, password: "" });
//     const [msg, setMsg] = useState("");
//     const [isLoggingIn, setIsLoggingIn] = useState(false); // locks the UI (manual submit / success)
//     const [isAutoChecking, setIsAutoChecking] = useState(false); // silent auto-login in flight
//     const [isFocused, setIsFocused] = useState(false);
//     const [showPassword, setShowPassword] = useState(false);
//     const [avatarUrl, setAvatarUrl] = useState(null);

//     const passwordRef = useRef(null);
//     const isLoggingInRef = useRef(false);
//     const lastTriedRef = useRef(""); // last password already sent to the server
//     const latestPasswordRef = useRef("");
//     const autoTimerRef = useRef(null);
//     const attemptLoginRef = useRef(null);

//     /* --------------------------------------------------------
//        Helpers
//     -------------------------------------------------------- */
//     const resolveImage = (img) => {
//         if (!img) return null;
//         return /^https?:\/\//i.test(img) ? img : `${BASE}${img}`;
//     };

//     const cacheAvatar = (url) => {
//         try {
//             if (url) localStorage.setItem(AVATAR_CACHE_KEY, url);
//         } catch {
//             /* storage unavailable */
//         }
//     };

//     /* --------------------------------------------------------
//        Owner avatar: cached copy first, then refresh from /api/me/
//        when a token exists. Falls back to the icon avatar.
//     -------------------------------------------------------- */
//     useEffect(() => {
//         try {
//             const cached = localStorage.getItem(AVATAR_CACHE_KEY);
//             if (cached) setAvatarUrl(cached);
//         } catch {
//             /* ignore */
//         }

//         const fetchAvatar = async () => {
//             try {
//                 const token = localStorage.getItem("access_token");
//                 if (!token) return;
//                 const res = await fetch(`${BASE}/api/me/`, {
//                     headers: { Authorization: `Bearer ${token}` },
//                 });
//                 if (!res.ok) return;
//                 const data = await res.json();
//                 const url = resolveImage(data?.image);
//                 if (url) {
//                     setAvatarUrl(url);
//                     cacheAvatar(url);
//                 }
//             } catch {
//                 /* silent */
//             }
//         };
//         fetchAvatar();
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [BASE]);

//     /* --------------------------------------------------------
//        Login (manual submit and silent auto-login share this)
//     -------------------------------------------------------- */
//     const attemptLogin = async (password, silent = false) => {
//         if (isLoggingInRef.current) return;

//         if (!form.email) {
//             if (!silent) setMsg("يرجى إدخال البريد الإلكتروني");
//             return;
//         }
//         if (password.length < MIN_PASSWORD_LENGTH) {
//             if (!silent) {
//                 setMsg("يجب أن تتكون كلمة المرور من 4 أحرف على الأقل");
//                 passwordRef.current?.focus();
//             }
//             return;
//         }

//         isLoggingInRef.current = true;
//         lastTriedRef.current = password;
//         setMsg("");
//         // Silent attempts must NOT disable the input, otherwise typing is interrupted
//         if (silent) setIsAutoChecking(true);
//         else setIsLoggingIn(true);

//         const release = () => {
//             isLoggingInRef.current = false;
//             setIsLoggingIn(false);
//             setIsAutoChecking(false);
//         };

//         // If the user kept typing during a failed silent attempt, re-check the newer value
//         const rescheduleIfChanged = () => {
//             const latest = latestPasswordRef.current;
//             if (
//                 latest.length >= MIN_PASSWORD_LENGTH &&
//                 latest !== lastTriedRef.current
//             ) {
//                 clearTimeout(autoTimerRef.current);
//                 autoTimerRef.current = setTimeout(
//                     () => attemptLoginRef.current?.(latest, true),
//                     AUTO_LOGIN_DELAY
//                 );
//             }
//         };

//         try {
//             const response = await fetch(`${BASE}/api/login/`, {
//                 method: "POST",
//                 headers: { "Content-Type": "application/json" },
//                 body: JSON.stringify({ email: form.email, password }),
//             });

//             let data = {};
//             try {
//                 data = await response.json();
//             } catch {
//                 /* non-json response */
//             }

//             if (response.ok) {
//                 saveTokens(data);
//                 const savedAccessToken = localStorage.getItem("access_token");
//                 const savedRefreshToken = localStorage.getItem("refresh_token");

//                 if (!savedAccessToken || !savedRefreshToken) {
//                     release();
//                     setMsg("⚠️ تم تسجيل الدخول بنجاح ولكن تعذر حفظ الرموز.");
//                     return;
//                 }

//                 if (data.user) {
//                     localStorage.setItem("user", JSON.stringify(data.user));
//                     cacheAvatar(resolveImage(data.user.image));
//                 }

//                 // Lock the UI while redirecting (keeps isLoggingInRef = true)
//                 setIsAutoChecking(false);
//                 setIsLoggingIn(true);

//                 try {
//                     await refreshPermissions();
//                 } catch (err) {
//                     console.error("Failed to refresh permissions:", err);
//                 }

//                 setMsg("✅ تم تسجيل الدخول بنجاح! جاري التحويل...");
//                 setTimeout(() => navigate("/ar/owner-dashboard"), 600);
//             } else {
//                 release();
//                 if (!silent) {
//                     const errMsg =
//                         data?.detail ||
//                         data?.non_field_errors?.[0] ||
//                         data?.email?.[0] ||
//                         "❌ فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.";
//                     setMsg(errMsg);
//                     passwordRef.current?.focus();
//                     passwordRef.current?.select();
//                 } else {
//                     rescheduleIfChanged();
//                 }
//             }
//         } catch (error) {
//             console.error("Login error:", error);
//             release();
//             if (!silent) {
//                 setMsg("⚠️ حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.");
//             }
//         }
//     };
//     // Always point to the freshest closure so timers never use stale state
//     attemptLoginRef.current = attemptLogin;

//     /* --------------------------------------------------------
//        Auto-login: when the user pauses typing a valid-length
//        password, try it automatically (silently on failure).
//     -------------------------------------------------------- */
//     useEffect(() => {
//         latestPasswordRef.current = form.password;
//         clearTimeout(autoTimerRef.current);

//         const pw = form.password;
//         if (pw.length < MIN_PASSWORD_LENGTH) return;
//         if (pw === lastTriedRef.current) return;

//         autoTimerRef.current = setTimeout(
//             () => attemptLoginRef.current?.(pw, true),
//             AUTO_LOGIN_DELAY
//         );
//         return () => clearTimeout(autoTimerRef.current);
//     }, [form.password]);

//     /* --------------------------------------------------------
//        Handlers
//     -------------------------------------------------------- */
//     const handleChange = (e) => {
//         setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
//         if (msg) setMsg("");
//     };

//     const handleSubmit = (e) => {
//         if (e?.preventDefault) e.preventDefault();
//         clearTimeout(autoTimerRef.current);
//         attemptLogin(form.password, false);
//     };

//     /* --------------------------------------------------------
//        Styles / data
//     -------------------------------------------------------- */
//     const inputBase =
//         "w-full rounded-2xl border border-slate-300/80 border-b-2 border-b-[#a47d52] bg-white/80 " +
//         "px-4 py-3 text-sm sm:text-base text-right text-slate-800 placeholder:text-slate-400 " +
//         "outline-none transition-all duration-300 " +
//         "focus:ring-4 focus:ring-[#a47d52]/25 focus:border-[#a47d52] hover:border-[#a47d52]/70";

//     // useMemo so particles don't jump around on every keystroke
//     const particles = useMemo(
//         () =>
//             Array.from({ length: 14 }, (_, i) => ({
//                 id: i,
//                 size: Math.random() * 4 + 2,
//                 x: Math.random() * 100,
//                 y: Math.random() * 100,
//                 duration: Math.random() * 20 + 10,
//                 delay: Math.random() * 10,
//                 opacity: Math.random() * 0.3 + 0.15,
//             })),
//         []
//     );

//     const passwordOk = form.password.length >= MIN_PASSWORD_LENGTH;
//     const passwordStateClass = passwordOk
//         ? "!border-emerald-400 !border-b-emerald-500 bg-emerald-50/80"
//         : form.password.length > 0
//         ? "!border-amber-300 !border-b-amber-400 bg-amber-50/80"
//         : "";

//     /* --------------------------------------------------------
//        RENDER
//     -------------------------------------------------------- */
//     return (
//         <div
//             dir="rtl"
//             className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-slate-800"
//         >
//             {/* Background image + lighter overlay */}
//             <div
//                 className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
//                 style={{ backgroundImage: `url(${background})` }}
//             />
//             <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-900/50 via-slate-900/20 to-slate-900/55" />

//             {/* Floating particles */}
//             <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
//                 {particles.map((p) => (
//                     <div
//                         key={p.id}
//                         className="absolute rounded-full bg-white"
//                         style={{
//                             width: p.size,
//                             height: p.size,
//                             left: `${p.x}%`,
//                             top: `${p.y}%`,
//                             animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite`,
//                             opacity: p.opacity,
//                         }}
//                     />
//                 ))}
//             </div>

//             {/* Main content: scrolls naturally on small / short screens */}
//             <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
//                 <div className="flex w-full max-w-6xl flex-col items-center justify-center gap-8 lg:flex-row lg:gap-14 xl:gap-20">
//                     {/* ---------- LOGIN CARD ---------- */}
//                     <section
//                         className="
//                             animate-scale-in relative w-full max-w-[26rem] sm:max-w-md lg:order-1 lg:max-w-lg
//                             overflow-hidden rounded-3xl
//                             border border-white/70 bg-white/85 backdrop-blur-2xl backdrop-saturate-150
//                             shadow-[0_25px_70px_rgba(0,0,0,0.35)]
//                         "
//                     >
//                         {/* Top shimmer bar */}
//                         <div className="relative h-1.5 overflow-hidden bg-gradient-to-r from-[#a47d52] via-[#f1dcc0] to-[#8a6a44]">
//                             <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
//                         </div>

//                         <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-6">
//                             {/* Row: tagline + language switch */}
//                             <div className="mb-5 flex items-center justify-between gap-3">
//                                 <div className="flex min-w-0 items-center gap-2">
//                                     <div className="flex shrink-0 gap-1">
//                                         {[0, 1, 2].map((i) => (
//                                             <span
//                                                 key={i}
//                                                 className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#a47d52]"
//                                                 style={{ animationDelay: `${i * 0.3}s` }}
//                                             />
//                                         ))}
//                                     </div>
//                                     <p className="truncate text-xs font-medium text-slate-600 sm:text-sm">
//                                         منصة عقارية متكاملة
//                                     </p>
//                                 </div>

//                                 <button
//                                     type="button"
//                                     onClick={() => navigate("/login")}
//                                     aria-label="Switch to English"
//                                     className="
//                                         flex shrink-0 cursor-pointer select-none items-center gap-1.5
//                                         rounded-full border border-slate-300 bg-white/80 px-3 py-1.5
//                                         text-xs font-semibold text-slate-700 shadow-sm
//                                         transition-all duration-300
//                                         hover:border-[#a47d52] hover:bg-white hover:text-[#8a6a44] hover:shadow-md
//                                     "
//                                 >
//                                     <FaLanguage className="h-4 w-4" />
//                                     <span>EN</span>
//                                     <span className="text-slate-400">←</span>
//                                 </button>
//                             </div>

//                             {/* Title */}
//                             <div className="text-center">
//                                 <h1 className="text-2xl font-extrabold tracking-wide text-[#0f2a47] sm:text-3xl">
//                                     بروكر سيتي العقارية
//                                 </h1>
//                                 <div className="mt-2 flex items-center justify-center gap-2">
//                                     <div className="h-0.5 w-12 bg-gradient-to-l from-[#a47d52] to-transparent sm:w-16" />
//                                     <MdOutlineRealEstateAgent className="text-lg text-[#a47d52]" />
//                                     <div className="h-0.5 w-12 bg-gradient-to-r from-[#a47d52] to-transparent sm:w-16" />
//                                 </div>
//                             </div>

//                             {/* Owner avatar (replaces the logo) */}
//                             <div className="mt-5 flex flex-col items-center sm:mt-6">
//                                 <div className="relative">
//                                     <div className="absolute -inset-2 animate-pulse rounded-full bg-[#a47d52]/25 blur-md" />
//                                     {avatarUrl ? (
//                                         <img
//                                             src={avatarUrl}
//                                             alt={OWNER.subtitle}
//                                             onError={() => setAvatarUrl(null)}
//                                             className="relative h-24 w-24 rounded-full border-4 border-white object-cover shadow-xl ring-2 ring-[#a47d52] sm:h-28 sm:w-28"
//                                         />
//                                     ) : (
//                                         <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#14365d] to-[#0b2342] shadow-xl ring-2 ring-[#a47d52] sm:h-28 sm:w-28">
//                                             <FaUserTie className="text-4xl text-white sm:text-5xl" />
//                                         </div>
//                                     )}
//                                 </div>

//                                 <div className="mt-3 flex items-center gap-2">
//                                     <IoSparkles className="text-sm text-[#a47d52]" />
//                                     <span className="text-xs font-semibold tracking-wider text-[#8a6a44] sm:text-sm">
//                                         {OWNER.title}
//                                     </span>
//                                     <IoSparkles className="text-sm text-[#a47d52]" />
//                                 </div>
//                                 <p className="mt-1 max-w-full truncate text-center text-base font-bold text-slate-800 sm:text-lg">
//                                     {OWNER.subtitle}
//                                 </p>
//                             </div>

//                             {/* ---------- FORM ---------- */}
//                             <form
//                                 onSubmit={handleSubmit}
//                                 autoComplete="off"
//                                 className="mt-5 space-y-4 sm:mt-6"
//                             >
//                                 {/* Email (read-only: single owner) */}
//                                 <div>
//                                     <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700 sm:text-sm">
//                                         <FaEnvelope className="text-[#a47d52]" />
//                                         البريد الإلكتروني
//                                     </label>
//                                     <div className="relative">
//                                         <input
//                                             name="email"
//                                             type="email"
//                                             value={form.email}
//                                             onChange={handleChange}
//                                             placeholder="أدخل البريد الإلكتروني"
//                                             required
//                                             readOnly
//                                             autoComplete="off"
//                                             className={`${inputBase} cursor-not-allowed bg-slate-100/80 pl-11 text-slate-600`}
//                                         />
//                                         <FaLock
//                                             size={14}
//                                             className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
//                                         />
//                                     </div>
//                                 </div>

//                                 {/* Password */}
//                                 <div>
//                                     <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700 sm:text-sm">
//                                         <FaShieldAlt className="text-[#a47d52]" />
//                                         كلمة المرور
//                                     </label>
//                                     <div className="relative">
//                                         <input
//                                             ref={passwordRef}
//                                             name="password"
//                                             type={showPassword ? "text" : "password"}
//                                             value={form.password}
//                                             onChange={handleChange}
//                                             onFocus={() => setIsFocused(true)}
//                                             onBlur={() => setIsFocused(false)}
//                                             placeholder="أدخل كلمة المرور"
//                                             required
//                                             disabled={isLoggingIn}
//                                             autoComplete="current-password"
//                                             className={`${inputBase} pl-[4.5rem] disabled:cursor-not-allowed disabled:opacity-60 ${passwordStateClass} ${
//                                                 isFocused ? "shadow-md" : ""
//                                             }`}
//                                         />

//                                         {/* status indicator */}
//                                         <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
//                                             {isAutoChecking ? (
//                                                 <svg
//                                                     className="h-4 w-4 animate-spin text-[#a47d52]"
//                                                     xmlns="http://www.w3.org/2000/svg"
//                                                     fill="none"
//                                                     viewBox="0 0 24 24"
//                                                 >
//                                                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
//                                                 </svg>
//                                             ) : form.password.length > 0 ? (
//                                                 <div
//                                                     className={`h-2 w-2 rounded-full ${
//                                                         passwordOk ? "animate-pulse bg-emerald-500" : "bg-amber-400"
//                                                     }`}
//                                                 />
//                                             ) : null}
//                                         </div>

//                                         <button
//                                             type="button"
//                                             onClick={() => setShowPassword((p) => !p)}
//                                             disabled={isLoggingIn}
//                                             aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
//                                             className="absolute left-9 top-1/2 -translate-y-1/2 cursor-pointer rounded-xl p-2 text-slate-500 transition-all duration-300 hover:bg-slate-200/70 hover:text-[#8a6a44]"
//                                         >
//                                             {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
//                                         </button>
//                                     </div>
//                                 </div>

//                                 {/* Submit */}
//                                 <button
//                                     type="submit"
//                                     disabled={isLoggingIn || !passwordOk}
//                                     className="
//                                         mt-1 flex w-full cursor-pointer items-center justify-center gap-2
//                                         rounded-2xl bg-gradient-to-r from-[#14365d] to-[#0b2342]
//                                         py-3 text-sm font-extrabold text-white shadow-lg shadow-[#0b2342]/30
//                                         transition-all duration-300
//                                         hover:from-[#1b4a7d] hover:to-[#14365d] hover:shadow-xl
//                                         active:scale-[0.98]
//                                         disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none
//                                         sm:text-base
//                                     "
//                                 >
//                                     {isLoggingIn ? (
//                                         <>
//                                             <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                             </svg>
//                                             جاري تسجيل الدخول...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <FaHome size={14} className="text-[#e3c79d]" />
//                                             تسجيل الدخول
//                                         </>
//                                     )}
//                                 </button>
//                             </form>

//                             {/* Message */}
//                             {msg && (
//                                 <div
//                                     role="status"
//                                     className={`animate-slide-down mt-4 flex items-center justify-center rounded-2xl border px-4 py-3 text-center ${
//                                         msg.includes("✅")
//                                             ? "border-emerald-300 bg-emerald-50 text-emerald-800"
//                                             : "border-amber-300 bg-amber-50 text-amber-800"
//                                     }`}
//                                 >
//                                     <p className="text-xs font-medium sm:text-sm">{msg}</p>
//                                 </div>
//                             )}

//                             {/* Footer link */}
//                             <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500 sm:text-xs">
//                                 بوابة مخصصة لمالك العقار — للدخول كموظف استخدم{" "}
//                                 <button
//                                     type="button"
//                                     onClick={() => navigate("/login")}
//                                     className="cursor-pointer font-semibold text-[#8a6a44] underline underline-offset-4 hover:text-[#14365d]"
//                                 >
//                                     صفحة الدخول العامة
//                                 </button>
//                             </p>
//                         </div>

//                         {/* Bottom shimmer bar */}
//                         <div className="relative h-1.5 overflow-hidden bg-gradient-to-r from-[#8a6a44] via-[#f1dcc0] to-[#a47d52]">
//                             <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
//                         </div>
//                     </section>

//                     {/* ---------- HERO (desktop only) ---------- */}
//                     <aside
//                         className="hidden flex-shrink-0 flex-col items-center justify-center px-6 text-white lg:order-2 lg:flex xl:px-10"
//                         style={{ animation: "fadeInUp 0.8s ease-out both", animationDelay: "50ms" }}
//                     >
//                         <div className="relative">
//                             <div className="pointer-events-none absolute -inset-6 animate-pulse-slow rounded-full bg-white/10 blur-3xl" />
//                             <img
//                                 src={logo}
//                                 alt="بروكر سيتي"
//                                 className="relative mb-6 h-auto w-32 rounded-2xl drop-shadow-2xl transition-transform duration-500 hover:scale-105 xl:mb-8 xl:w-40 2xl:w-48"
//                             />
//                         </div>

//                         <h2 className="mb-3 text-center text-3xl font-extrabold tracking-wide drop-shadow-lg xl:text-4xl 2xl:text-5xl">
//                             بوابة المالك
//                         </h2>
//                         <div className="mb-4 h-0.5 w-24 bg-gradient-to-r from-[#d4a574] via-white to-[#d4a574] xl:mb-5" />
//                         <p className="max-w-md text-center text-base leading-relaxed text-white/95 drop-shadow xl:text-lg">
//                             مرحباً بك في بوابة مالك العقار — تابع وحداتك وعقودك بسهولة
//                         </p>

//                         <div className="mt-8 grid w-full max-w-md grid-cols-3 gap-4 xl:mt-10 xl:max-w-lg xl:gap-6">
//                             {[
//                                 { Icon: IoBusiness, label: "عقاراتي" },
//                                 { Icon: IoPeople, label: "المستأجرون" },
//                                 { Icon: FaHome, label: "عقودي" },
//                             ].map(({ Icon, label }, i) => (
//                                 <div
//                                     key={label}
//                                     style={{
//                                         animation: "fadeInUp 0.6s ease-out both",
//                                         animationDelay: `${300 + i * 120}ms`,
//                                     }}
//                                     className="group cursor-default rounded-2xl border border-white/40 border-b-4 border-b-[#d4a574] bg-white/20 p-5 text-center backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:bg-white/30 hover:shadow-[0_15px_40px_-10px_rgba(0,0,0,0.4)] xl:p-6"
//                                 >
//                                     <Icon className="mx-auto mb-2 text-2xl text-white transition-transform duration-300 group-hover:scale-110 xl:text-3xl" />
//                                     <span className="text-xs font-semibold text-white xl:text-sm">{label}</span>
//                                 </div>
//                             ))}
//                         </div>
//                     </aside>
//                 </div>
//             </main>

//             {/* Footer (in normal flow so it never overlaps the card) */}
//             <footer className="relative z-10 flex flex-col items-center gap-1.5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
//                 <p className="text-[10px] tracking-wider text-white/80 drop-shadow sm:text-xs">
//                     © {new Date().getFullYear()} بروكر سيتي العقارية
//                 </p>
//             </footer>

//             {/* Keyframes */}
//             <style>{`
//                 @keyframes fadeInUp {
//                     from { opacity: 0; transform: translateY(16px); }
//                     to   { opacity: 1; transform: translateY(0); }
//                 }
//                 @keyframes float {
//                     0%, 100% { transform: translateY(0px) translateX(0px); }
//                     25% { transform: translateY(-20px) translateX(-10px); }
//                     50% { transform: translateY(-10px) translateX(10px); }
//                     75% { transform: translateY(-30px) translateX(-5px); }
//                 }
//                 @keyframes pulse-slow {
//                     0%, 100% { opacity: 0.3; transform: scale(1); }
//                     50% { opacity: 0.6; transform: scale(1.1); }
//                 }
//                 @keyframes shimmer {
//                     0% { transform: translateX(-100%); }
//                     100% { transform: translateX(100%); }
//                 }
//                 @keyframes scale-in {
//                     from { opacity: 0; transform: scale(0.95) translateY(20px); }
//                     to   { opacity: 1; transform: scale(1) translateY(0); }
//                 }
//                 @keyframes slide-down {
//                     from { opacity: 0; transform: translateY(-10px); }
//                     to   { opacity: 1; transform: translateY(0); }
//                 }
//                 .animate-pulse-slow { animation: pulse-slow 4s ease-in-out infinite; }
//                 .animate-shimmer { animation: shimmer 3s ease-in-out infinite; }
//                 .animate-scale-in { animation: scale-in 0.6s ease-out; }
//                 .animate-slide-down { animation: slide-down 0.4s ease-out; }
//             `}</style>
//         </div>
//     );
// }

// export default OwnerLogin;