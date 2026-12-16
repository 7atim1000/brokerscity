import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { saveTokens } from "../../utils/auth";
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
import { IoSparkles } from "react-icons/io5";
import { MdOutlineRealEstateAgent } from "react-icons/md";

import { usePermissions } from "../../pages/context/PermissionsContext";

/* ============================================================
   Config
============================================================ */
const OWNER = {
    title: "مالك عقار",
    subtitle: "أحمد صالح ربيع ال بريك",
    email: "ahmed@example.com",
};

const MIN_PASSWORD_LENGTH = 4;
const AUTO_LOGIN_DELAY = 800;
const AVATAR_CACHE_KEY = "owner_avatar";

function OwnerLogin() {
    const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
    const navigate = useNavigate();
    const { refresh: refreshPermissions } = usePermissions();

    const [form, setForm] = useState({ email: OWNER.email, password: "" });
    const [msg, setMsg] = useState("");
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [isAutoChecking, setIsAutoChecking] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState(null);

    const passwordRef = useRef(null);
    const isLoggingInRef = useRef(false);
    const lastTriedRef = useRef("");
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
       Owner avatar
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
       Login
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
        if (silent) setIsAutoChecking(true);
        else setIsLoggingIn(true);

        const release = () => {
            isLoggingInRef.current = false;
            setIsLoggingIn(false);
            setIsAutoChecking(false);
        };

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
    attemptLoginRef.current = attemptLogin;

    /* --------------------------------------------------------
       Auto-login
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
        "w-full rounded-xl sm:rounded-2xl border border-white/25 border-b-2 border-b-[#a47d52] bg-white/10 backdrop-blur-md " +
        "px-4 py-3 text-sm sm:text-base text-right text-white placeholder:text-white/45 " +
        "outline-none transition-all duration-300 " +
        "focus:ring-4 focus:ring-[#1e3a8a]/40 focus:border-white/60 hover:border-white/50";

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
    const isBusy = isLoggingIn || isAutoChecking;

    // ✅ Enhanced password state colors
    const passwordStateClass = isAutoChecking
        ? "!border-[#60a5fa] !border-b-[#1e3a8a] bg-[#1e3a8a]/25 shadow-[0_0_0_4px_rgba(30,58,138,0.15)] animate-pulse-soft"
        : passwordOk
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
            className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[#0b1220]"
        >
            {/* Background image */}
            <div
                className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${background})` }}
            />

            {/* ✅ Enhanced blue-tinted overlay — matches #1e3a8a primary theme */}
            <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#0b1220]/90 via-[#1e3a8a]/45 to-[#0b1220]/90" />

            {/* Soft radial blue glow */}
            <div className="pointer-events-none absolute inset-0 z-0">
                <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[#1e3a8a]/40 blur-3xl" />
                <div className="absolute -bottom-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-[#172554]/50 blur-3xl" />
                <div className="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3b82f6]/15 blur-3xl" />
            </div>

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

            {/* Main content */}
            <main className="relative z-10 flex flex-1 items-center justify-center px-3 py-5 sm:px-5 sm:py-8 md:px-8 md:py-10 lg:px-10">
                <div className="flex w-full flex-col items-center justify-center">
                    {/* ---------- LOGIN CARD ---------- */}
                    <section
                        className="
                            animate-scale-in relative mx-auto w-full
                            max-w-[24rem] sm:max-w-[26rem] md:max-w-md lg:max-w-lg
                            overflow-hidden rounded-2xl sm:rounded-3xl
                            border border-white/25 bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-150
                            shadow-[0_30px_80px_rgba(0,0,0,0.5)]
                            ring-1 ring-[#1e3a8a]/30
                        "
                    >
                        {/* Top shimmer bar */}
                        <div className="relative h-1 sm:h-1.5 overflow-hidden bg-gradient-to-r from-[#1e3a8a] via-[#60a5fa] to-[#1e3a8a]">
                            <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
                        </div>

                        <div className="px-4 pb-5 pt-4 sm:px-6 sm:pb-7 sm:pt-5 md:px-8 md:pb-8 md:pt-6">
                            {/* Tagline row */}
                            <div className="mb-4 sm:mb-5 flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-2">
                                    <div className="flex shrink-0 gap-1">
                                        {[0, 1, 2].map((i) => (
                                            <span
                                                key={i}
                                                className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#60a5fa]"
                                                style={{ animationDelay: `${i * 0.3}s` }}
                                            />
                                        ))}
                                    </div>
                                    <p className="truncate text-[11px] font-medium text-white/90 sm:text-xs md:text-sm">
                                        منصة عقارية متكاملة
                                    </p>
                                </div>
                            </div>

                            {/* Title */}
                            <div className="text-center">
                                <h1 className="text-xl font-extrabold tracking-wide text-white drop-shadow-lg sm:text-2xl md:text-3xl">
                                    بروكر سيتي العقارية
                                </h1>
                                <div className="mt-2 flex items-center justify-center gap-2">
                                    <div className="h-0.5 w-10 bg-gradient-to-l from-[#60a5fa] to-transparent sm:w-14 md:w-16" />
                                    <MdOutlineRealEstateAgent className="text-base sm:text-lg text-white/90" />
                                    <div className="h-0.5 w-10 bg-gradient-to-r from-[#60a5fa] to-transparent sm:w-14 md:w-16" />
                                </div>
                            </div>

                            {/* Owner avatar */}
                            <div className="mt-4 sm:mt-5 md:mt-6 flex flex-col items-center">
                                <div className="relative">
                                    <div className="absolute -inset-2 animate-pulse rounded-full bg-[#1e3a8a]/40 blur-md" />
                                    <img
                                        src={avatarUrl || defaultAvatar}
                                        alt={OWNER.subtitle}
                                        onError={(e) => {
                                            if (avatarUrl) setAvatarUrl(null);
                                            else e.currentTarget.onerror = null;
                                        }}
                                        className="relative h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 rounded-full border-4 border-white/90 bg-[#1e3a8a]/20 object-cover shadow-xl ring-2 ring-[#60a5fa]"
                                    />
                                </div>

                                <div className="mt-2.5 sm:mt-3 flex items-center gap-2">
                                    <IoSparkles className="text-xs sm:text-sm text-[#93c5fd]" />
                                    <span className="text-[11px] sm:text-xs md:text-sm font-semibold tracking-wider text-[#bfdbfe]">
                                        {OWNER.title}
                                    </span>
                                    <IoSparkles className="text-xs sm:text-sm text-[#93c5fd]" />
                                </div>
                                <p className="mt-1 max-w-full truncate text-center text-sm sm:text-base md:text-lg font-bold text-white drop-shadow px-2">
                                    {OWNER.subtitle}
                                </p>
                            </div>

                            {/* ---------- FORM ---------- */}
                            <form
                                onSubmit={handleSubmit}
                                autoComplete="off"
                                className="mt-4 sm:mt-5 md:mt-6 space-y-3.5 sm:space-y-4"
                            >
                                {/* Email (read-only) */}
                                <div>
                                    <label className="mb-1.5 flex items-center gap-2 text-[11px] sm:text-xs md:text-sm font-semibold text-white/90">
                                        <FaEnvelope className="text-[#93c5fd]" />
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
                                            className="pointer-events-none absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-white/50"
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div>
                                    <label className="mb-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs md:text-sm font-semibold text-white/90">
                                        <span className="flex items-center gap-2">
                                            <FaShieldAlt className="text-[#93c5fd]" />
                                            كلمة المرور
                                        </span>
                                        {isAutoChecking && (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-[#60a5fa]/40 bg-[#1e3a8a]/30 px-2 py-0.5 text-[9px] font-bold text-[#bfdbfe] sm:text-[10px]">
                                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#60a5fa]" />
                                                جاري التحقق
                                            </span>
                                        )}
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
                                            className={`${inputBase} pl-24 sm:pl-[6.5rem] disabled:cursor-not-allowed disabled:opacity-60 ${passwordStateClass} ${
                                                isFocused ? "shadow-md" : ""
                                            }`}
                                        />

                                        {/* ✅ Enhanced status indicator — spinner / dot / checkmark */}
                                        <div className="pointer-events-none absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 flex items-center">
                                            {isLoggingIn || isAutoChecking ? (
                                                <svg
                                                    className="h-4 w-4 animate-spin text-[#93c5fd]"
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

                                        {/* ✅ Enhanced in-field loading message */}
                                        {(isLoggingIn || isAutoChecking) && (
                                            <span className="pointer-events-none absolute left-10 sm:left-12 top-1/2 -translate-y-1/2 text-[10px] sm:text-xs font-bold text-[#bfdbfe] whitespace-nowrap">
                                                {isAutoChecking ? "جاري التحقق..." : "جاري الدخول..."}
                                            </span>
                                        )}

                                        {/* Eye toggle */}
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((p) => !p)}
                                            disabled={isLoggingIn}
                                            aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                            className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 cursor-pointer rounded-xl p-2 text-white/60 transition-all duration-300 hover:bg-white/10 hover:text-white disabled:opacity-40"
                                            style={{ display: isBusy ? "none" : undefined }}
                                        >
                                            {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                                        </button>
                                    </div>

                                    {/* ✅ Enhanced password hint — reflects loading state */}
                                    <p
                                        className={`mt-1.5 text-[10px] sm:text-[11px] leading-relaxed transition-colors duration-300 ${
                                            isAutoChecking
                                                ? "text-[#93c5fd] font-semibold"
                                                : passwordOk
                                                ? "text-emerald-300"
                                                : form.password.length > 0
                                                ? "text-amber-200"
                                                : "text-white/55"
                                        }`}
                                    >
                                        {isAutoChecking
                                            ? "⏳ جاري التحقق من كلمة المرور..."
                                            : isLoggingIn
                                            ? "⏳ جاري تسجيل الدخول..."
                                            : passwordOk
                                            ? "✅ كلمة المرور جاهزة — سيتم تسجيل الدخول تلقائياً..."
                                            : form.password.length > 0
                                            ? "⚠️ كلمة المرور قصيرة جداً (الحد الأدنى 4 أحرف)"
                                            : "أدخل كلمة المرور — سيتم الدخول تلقائياً عند اكتمالها"}
                                    </p>
                                </div>

                                {/* Submit button */}
                                <button
                                    type="submit"
                                    disabled={isLoggingIn || isAutoChecking}
                                    className="
                                        w-full flex cursor-pointer items-center justify-center gap-2
                                        rounded-xl sm:rounded-2xl
                                        bg-[#1e3a8a] py-3 text-sm font-extrabold text-white
                                        shadow-lg shadow-[#1e3a8a]/40 transition-all duration-300
                                        hover:bg-[#172554] active:scale-[0.98]
                                        disabled:cursor-not-allowed disabled:opacity-60
                                        sm:text-base
                                        relative overflow-hidden
                                    "
                                >
                                    {/* Shimmer when busy */}
                                    {(isLoggingIn || isAutoChecking) && (
                                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
                                    )}
                                    {isLoggingIn ? (
                                        <>
                                            <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                            جاري تسجيل الدخول...
                                        </>
                                    ) : isAutoChecking ? (
                                        <>
                                            <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                            جاري التحقق...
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
                                    className={`animate-slide-down mt-3 sm:mt-4 flex items-center justify-center rounded-xl sm:rounded-2xl border px-3 sm:px-4 py-2.5 sm:py-3 text-center backdrop-blur-md ${
                                        msg.includes("✅")
                                            ? "border-emerald-300/50 bg-emerald-500/15 text-emerald-100"
                                            : "border-amber-300/50 bg-amber-500/15 text-amber-100"
                                    }`}
                                >
                                    <p className="text-[11px] sm:text-xs md:text-sm font-medium">{msg}</p>
                                </div>
                            )}

                            {/* Footer link */}
                            <p className="mt-4 sm:mt-5 text-center text-[10px] sm:text-[11px] md:text-xs leading-relaxed text-white/70">
                                بوابة مخصصة لمالك العقار
                            </p>
                        </div>

                        {/* Bottom shimmer bar */}
                        <div className="relative h-1 sm:h-1.5 overflow-hidden bg-gradient-to-r from-[#1e3a8a] via-[#60a5fa] to-[#1e3a8a]">
                            <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
                        </div>
                    </section>
                </div>
            </main>

            {/* Footer */}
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
                @keyframes pulse-soft {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.75; }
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
                .animate-pulse-soft { animation: pulse-soft 1.2s ease-in-out infinite; }
                .animate-shimmer { animation: shimmer 2s ease-in-out infinite; }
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
// import defaultAvatar from "../../assets/images/khaligi_avatar.png";
// import background from "../../assets/images/background1.jpeg";
// import {
//     FaEye,
//     FaEyeSlash,
//     FaShieldAlt,
//     FaEnvelope,
//     FaHome,
//     FaLock,
// } from "react-icons/fa";
// import { FaLanguage } from "react-icons/fa6";
// import { IoSparkles } from "react-icons/io5";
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
// const AUTO_LOGIN_DELAY = 800;
// const AVATAR_CACHE_KEY = "owner_avatar";

// function OwnerLogin() {
//     const BASE = import.meta.env.VITE_DJANGO_BASE_URL;
//     const navigate = useNavigate();
//     const { refresh: refreshPermissions } = usePermissions();

//     const [form, setForm] = useState({ email: OWNER.email, password: "" });
//     const [msg, setMsg] = useState("");
//     const [isLoggingIn, setIsLoggingIn] = useState(false);
//     const [isAutoChecking, setIsAutoChecking] = useState(false);
//     const [isFocused, setIsFocused] = useState(false);
//     const [showPassword, setShowPassword] = useState(false);
//     const [avatarUrl, setAvatarUrl] = useState(null);

//     const passwordRef = useRef(null);
//     const isLoggingInRef = useRef(false);
//     const lastTriedRef = useRef("");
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
//        Owner avatar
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
//        Login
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
//         if (silent) setIsAutoChecking(true);
//         else setIsLoggingIn(true);

//         const release = () => {
//             isLoggingInRef.current = false;
//             setIsLoggingIn(false);
//             setIsAutoChecking(false);
//         };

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
//     attemptLoginRef.current = attemptLogin;

//     /* --------------------------------------------------------
//        Auto-login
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
//         "w-full rounded-xl sm:rounded-2xl border border-white/25 border-b-2 border-b-[#a47d52] bg-white/10 backdrop-blur-md " +
//         "px-4 py-3 text-sm sm:text-base text-right text-white placeholder:text-white/45 " +
//         "outline-none transition-all duration-300 " +
//         "focus:ring-4 focus:ring-[#1e3a8a]/40 focus:border-white/60 hover:border-white/50";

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
//     const isBusy = isLoggingIn || isAutoChecking;

//     // ✅ Enhanced password state colors
//     const passwordStateClass = isAutoChecking
//         ? "!border-[#60a5fa] !border-b-[#1e3a8a] bg-[#1e3a8a]/25 shadow-[0_0_0_4px_rgba(30,58,138,0.15)] animate-pulse-soft"
//         : passwordOk
//         ? "!border-emerald-300/60 !border-b-emerald-300/80 bg-emerald-500/10"
//         : form.password.length > 0
//         ? "!border-amber-300/60 !border-b-amber-300/80 bg-amber-500/10"
//         : "";

//     /* --------------------------------------------------------
//        RENDER
//     -------------------------------------------------------- */
//     return (
//         <div
//             dir="rtl"
//             className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[#0b1220]"
//         >
//             {/* Background image */}
//             <div
//                 className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
//                 style={{ backgroundImage: `url(${background})` }}
//             />

//             {/* ✅ Enhanced blue-tinted overlay — matches #1e3a8a primary theme */}
//             <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#0b1220]/90 via-[#1e3a8a]/45 to-[#0b1220]/90" />

//             {/* Soft radial blue glow */}
//             <div className="pointer-events-none absolute inset-0 z-0">
//                 <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[#1e3a8a]/40 blur-3xl" />
//                 <div className="absolute -bottom-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-[#172554]/50 blur-3xl" />
//                 <div className="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3b82f6]/15 blur-3xl" />
//             </div>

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

//             {/* Main content */}
//             <main className="relative z-10 flex flex-1 items-center justify-center px-3 py-5 sm:px-5 sm:py-8 md:px-8 md:py-10 lg:px-10">
//                 <div className="flex w-full flex-col items-center justify-center">
//                     {/* ---------- LOGIN CARD ---------- */}
//                     <section
//                         className="
//                             animate-scale-in relative mx-auto w-full
//                             max-w-[24rem] sm:max-w-[26rem] md:max-w-md lg:max-w-lg
//                             overflow-hidden rounded-2xl sm:rounded-3xl
//                             border border-white/25 bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-150
//                             shadow-[0_30px_80px_rgba(0,0,0,0.5)]
//                             ring-1 ring-[#1e3a8a]/30
//                         "
//                     >
//                         {/* Top shimmer bar */}
//                         <div className="relative h-1 sm:h-1.5 overflow-hidden bg-gradient-to-r from-[#1e3a8a] via-[#60a5fa] to-[#1e3a8a]">
//                             <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
//                         </div>

//                         <div className="px-4 pb-5 pt-4 sm:px-6 sm:pb-7 sm:pt-5 md:px-8 md:pb-8 md:pt-6">
//                             {/* Tagline row */}
//                             <div className="mb-4 sm:mb-5 flex items-center justify-between gap-3">
//                                 <div className="flex min-w-0 items-center gap-2">
//                                     <div className="flex shrink-0 gap-1">
//                                         {[0, 1, 2].map((i) => (
//                                             <span
//                                                 key={i}
//                                                 className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#60a5fa]"
//                                                 style={{ animationDelay: `${i * 0.3}s` }}
//                                             />
//                                         ))}
//                                     </div>
//                                     <p className="truncate text-[11px] font-medium text-white/90 sm:text-xs md:text-sm">
//                                         منصة عقارية متكاملة
//                                     </p>
//                                 </div>
//                             </div>

//                             {/* Title */}
//                             <div className="text-center">
//                                 <h1 className="text-xl font-extrabold tracking-wide text-white drop-shadow-lg sm:text-2xl md:text-3xl">
//                                     بروكر سيتي العقارية
//                                 </h1>
//                                 <div className="mt-2 flex items-center justify-center gap-2">
//                                     <div className="h-0.5 w-10 bg-gradient-to-l from-[#60a5fa] to-transparent sm:w-14 md:w-16" />
//                                     <MdOutlineRealEstateAgent className="text-base sm:text-lg text-white/90" />
//                                     <div className="h-0.5 w-10 bg-gradient-to-r from-[#60a5fa] to-transparent sm:w-14 md:w-16" />
//                                 </div>
//                             </div>

//                             {/* Owner avatar */}
//                             <div className="mt-4 sm:mt-5 md:mt-6 flex flex-col items-center">
//                                 <div className="relative">
//                                     <div className="absolute -inset-2 animate-pulse rounded-full bg-[#1e3a8a]/40 blur-md" />
//                                     <img
//                                         src={avatarUrl || defaultAvatar}
//                                         alt={OWNER.subtitle}
//                                         onError={(e) => {
//                                             if (avatarUrl) setAvatarUrl(null);
//                                             else e.currentTarget.onerror = null;
//                                         }}
//                                         className="relative h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 rounded-full border-4 border-white/90 bg-[#1e3a8a]/20 object-cover shadow-xl ring-2 ring-[#60a5fa]"
//                                     />
//                                 </div>

//                                 <div className="mt-2.5 sm:mt-3 flex items-center gap-2">
//                                     <IoSparkles className="text-xs sm:text-sm text-[#93c5fd]" />
//                                     <span className="text-[11px] sm:text-xs md:text-sm font-semibold tracking-wider text-[#bfdbfe]">
//                                         {OWNER.title}
//                                     </span>
//                                     <IoSparkles className="text-xs sm:text-sm text-[#93c5fd]" />
//                                 </div>
//                                 <p className="mt-1 max-w-full truncate text-center text-sm sm:text-base md:text-lg font-bold text-white drop-shadow px-2">
//                                     {OWNER.subtitle}
//                                 </p>
//                             </div>

//                             {/* ---------- FORM ---------- */}
//                             <form
//                                 onSubmit={handleSubmit}
//                                 autoComplete="off"
//                                 className="mt-4 sm:mt-5 md:mt-6 space-y-3.5 sm:space-y-4"
//                             >
//                                 {/* Email (read-only) */}
//                                 <div>
//                                     <label className="mb-1.5 flex items-center gap-2 text-[11px] sm:text-xs md:text-sm font-semibold text-white/90">
//                                         <FaEnvelope className="text-[#93c5fd]" />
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
//                                             className={`${inputBase} cursor-not-allowed bg-white/5 pl-11 text-white/80`}
//                                         />
//                                         <FaLock
//                                             size={14}
//                                             className="pointer-events-none absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-white/50"
//                                         />
//                                     </div>
//                                 </div>

//                                 {/* Password */}
//                                 <div>
//                                     <label className="mb-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs md:text-sm font-semibold text-white/90">
//                                         <span className="flex items-center gap-2">
//                                             <FaShieldAlt className="text-[#93c5fd]" />
//                                             كلمة المرور
//                                         </span>
//                                         {isAutoChecking && (
//                                             <span className="inline-flex items-center gap-1 rounded-full border border-[#60a5fa]/40 bg-[#1e3a8a]/30 px-2 py-0.5 text-[9px] font-bold text-[#bfdbfe] sm:text-[10px]">
//                                                 <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#60a5fa]" />
//                                                 جاري التحقق
//                                             </span>
//                                         )}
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
//                                             className={`${inputBase} pl-24 sm:pl-[6.5rem] disabled:cursor-not-allowed disabled:opacity-60 ${passwordStateClass} ${
//                                                 isFocused ? "shadow-md" : ""
//                                             }`}
//                                         />

//                                         {/* ✅ Enhanced status indicator — spinner / dot / checkmark */}
//                                         <div className="pointer-events-none absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 flex items-center">
//                                             {isLoggingIn || isAutoChecking ? (
//                                                 <svg
//                                                     className="h-4 w-4 animate-spin text-[#93c5fd]"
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
//                                                         passwordOk ? "animate-pulse bg-emerald-400" : "bg-amber-400"
//                                                     }`}
//                                                 />
//                                             ) : null}
//                                         </div>

//                                         {/* ✅ Enhanced in-field loading message */}
//                                         {(isLoggingIn || isAutoChecking) && (
//                                             <span className="pointer-events-none absolute left-10 sm:left-12 top-1/2 -translate-y-1/2 text-[10px] sm:text-xs font-bold text-[#bfdbfe] whitespace-nowrap">
//                                                 {isAutoChecking ? "جاري التحقق..." : "جاري الدخول..."}
//                                             </span>
//                                         )}

//                                         {/* Eye toggle */}
//                                         <button
//                                             type="button"
//                                             onClick={() => setShowPassword((p) => !p)}
//                                             disabled={isLoggingIn}
//                                             aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
//                                             className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 cursor-pointer rounded-xl p-2 text-white/60 transition-all duration-300 hover:bg-white/10 hover:text-white disabled:opacity-40"
//                                             style={{ display: isBusy ? "none" : undefined }}
//                                         >
//                                             {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
//                                         </button>
//                                     </div>

//                                     {/* ✅ Enhanced password hint — reflects loading state */}
//                                     <p
//                                         className={`mt-1.5 text-[10px] sm:text-[11px] leading-relaxed transition-colors duration-300 ${
//                                             isAutoChecking
//                                                 ? "text-[#93c5fd] font-semibold"
//                                                 : passwordOk
//                                                 ? "text-emerald-300"
//                                                 : form.password.length > 0
//                                                 ? "text-amber-200"
//                                                 : "text-white/55"
//                                         }`}
//                                     >
//                                         {isAutoChecking
//                                             ? "⏳ جاري التحقق من كلمة المرور..."
//                                             : isLoggingIn
//                                             ? "⏳ جاري تسجيل الدخول..."
//                                             : passwordOk
//                                             ? "✅ كلمة المرور جاهزة — سيتم تسجيل الدخول تلقائياً..."
//                                             : form.password.length > 0
//                                             ? "⚠️ كلمة المرور قصيرة جداً (الحد الأدنى 4 أحرف)"
//                                             : "أدخل كلمة المرور — سيتم الدخول تلقائياً عند اكتمالها"}
//                                     </p>
//                                 </div>

//                                 {/* Submit button */}
//                                 <button
//                                     type="submit"
//                                     disabled={isLoggingIn || isAutoChecking}
//                                     className="
//                                         w-full flex cursor-pointer items-center justify-center gap-2
//                                         rounded-xl sm:rounded-2xl
//                                         bg-[#1e3a8a] py-3 text-sm font-extrabold text-white
//                                         shadow-lg shadow-[#1e3a8a]/40 transition-all duration-300
//                                         hover:bg-[#172554] active:scale-[0.98]
//                                         disabled:cursor-not-allowed disabled:opacity-60
//                                         sm:text-base
//                                         relative overflow-hidden
//                                     "
//                                 >
//                                     {/* Shimmer when busy */}
//                                     {(isLoggingIn || isAutoChecking) && (
//                                         <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
//                                     )}
//                                     {isLoggingIn ? (
//                                         <>
//                                             <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                             </svg>
//                                             جاري تسجيل الدخول...
//                                         </>
//                                     ) : isAutoChecking ? (
//                                         <>
//                                             <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                                                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                                             </svg>
//                                             جاري التحقق...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <FaHome size={14} />
//                                             تسجيل الدخول
//                                         </>
//                                     )}
//                                 </button>
//                             </form>

//                             {/* Message */}
//                             {msg && (
//                                 <div
//                                     role="status"
//                                     className={`animate-slide-down mt-3 sm:mt-4 flex items-center justify-center rounded-xl sm:rounded-2xl border px-3 sm:px-4 py-2.5 sm:py-3 text-center backdrop-blur-md ${
//                                         msg.includes("✅")
//                                             ? "border-emerald-300/50 bg-emerald-500/15 text-emerald-100"
//                                             : "border-amber-300/50 bg-amber-500/15 text-amber-100"
//                                     }`}
//                                 >
//                                     <p className="text-[11px] sm:text-xs md:text-sm font-medium">{msg}</p>
//                                 </div>
//                             )}

//                             {/* Footer link */}
//                             <p className="mt-4 sm:mt-5 text-center text-[10px] sm:text-[11px] md:text-xs leading-relaxed text-white/70">
//                                 بوابة مخصصة لمالك العقار
//                             </p>
//                         </div>

//                         {/* Bottom shimmer bar */}
//                         <div className="relative h-1 sm:h-1.5 overflow-hidden bg-gradient-to-r from-[#1e3a8a] via-[#60a5fa] to-[#1e3a8a]">
//                             <div className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
//                         </div>
//                     </section>
//                 </div>
//             </main>

//             {/* Footer */}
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
//                 @keyframes pulse-soft {
//                     0%, 100% { opacity: 1; }
//                     50% { opacity: 0.75; }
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
//                 .animate-pulse-soft { animation: pulse-soft 1.2s ease-in-out infinite; }
//                 .animate-shimmer { animation: shimmer 2s ease-in-out infinite; }
//                 .animate-scale-in { animation: scale-in 0.6s ease-out; }
//                 .animate-slide-down { animation: slide-down 0.4s ease-out; }
//             `}</style>
//         </div>
//     );
// }

// export default OwnerLogin;

