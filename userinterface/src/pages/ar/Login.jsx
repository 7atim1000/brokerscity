import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { saveTokens } from "../../utils/auth";
import logo from "../../assets/images/white-logo.png";
import background from "../../assets/images/background1.jpeg";
import {
    FaEye,
    FaEyeSlash,
    FaBuilding,
    FaShieldAlt,
    FaUserTie,
    FaBalanceScale,
    FaChartLine,
    FaUsers,
    FaTasks,
    FaEnvelope,
    FaUser,
} from "react-icons/fa";
import { FaLanguage } from "react-icons/fa6";
import {
    IoSparkles,
    IoShield,
    IoBusiness,
    IoPeople,
    IoMegaphoneOutline,
} from "react-icons/io5";
import { GiCrown } from "react-icons/gi";
import { MdOutlineRealEstateAgent } from "react-icons/md";

import { usePermissions } from "../../pages/context/PermissionsContext";

/* ============================================================
   Animated hero waves (decorative, hidden for reduced-motion users)
   Each layer: outer div bobs up/down, inner svg drifts sideways.
   The path is two identical periods wide, so the drift loops seamlessly.
============================================================ */
// open wave line (stroke) – two identical periods so the sideways drift loops seamlessly
const waveLine = (amp, base = 110) =>
    `M0 ${base} Q180 ${base - amp} 360 ${base} T720 ${base} T1080 ${base} T1440 ${base} ` +
    `T1800 ${base} T2160 ${base} T2520 ${base} T2880 ${base}`;
// same line closed to the bottom (fill)
const waveArea = (amp, base = 110) => `${waveLine(amp, base)} V260 H0 Z`;

const WAVE_LAYERS = [
    // amp, top offset, drift s, bob s, bob delay, fill, stroke, direction
    { amp: 70, top: "0%",  drift: 38, bob: 7, delay: 0,    fill: "rgba(255,255,255,0.10)", stroke: "rgba(255,255,255,0.35)", rev: false },
    { amp: 90, top: "14%", drift: 30, bob: 9, delay: -2,   fill: "rgba(164,125,82,0.20)",  stroke: "rgba(212,165,116,0.55)", rev: true  },
    { amp: 60, top: "28%", drift: 24, bob: 6, delay: -4,   fill: "rgba(255,255,255,0.09)", stroke: "rgba(255,255,255,0.28)", rev: false },
    { amp: 80, top: "42%", drift: 46, bob: 11, delay: -1,  fill: "rgba(138,106,68,0.22)",  stroke: "rgba(184,141,99,0.45)",  rev: true  },
];

function HeroWaves() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-64 overflow-hidden opacity-65 motion-reduce:hidden sm:h-96 md:h-[28rem]"
            style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 45%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 45%, transparent 100%)",
            }}
        >
            {WAVE_LAYERS.map((l, i) => (
                <div
                    key={i}
                    className="absolute inset-x-0 h-28 sm:h-40 md:h-48"
                    style={{
                        top: l.top,
                        animation: `wave-bob ${l.bob}s ease-in-out ${l.delay}s infinite`,
                    }}
                >
                    <svg
                        className="h-full w-[200%] max-w-none"
                        viewBox="0 0 2880 260"
                        preserveAspectRatio="none"
                        style={{
                            animation: `wave-drift ${l.drift}s linear infinite ${l.rev ? "reverse" : "normal"}`,
                        }}
                    >
                        <defs>
                            <linearGradient id={`wave-fill-${i}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={l.fill} />
                                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                            </linearGradient>
                        </defs>
                        <path d={waveArea(l.amp)} fill={`url(#wave-fill-${i})`} />
                        <path
                            d={waveLine(l.amp)}
                            fill="none"
                            stroke={l.stroke}
                            strokeWidth="2"
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>
                </div>
            ))}
        </div>
    );
}

function Login() {
    const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

    const [view, setView] = useState("login"); // "login" | "signup"

    const [form, setForm] = useState({ email: "", password: "" });
    const [loginMode, setLoginMode] = useState(null);
    const [msg, setMsg] = useState("");
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const navigate = useNavigate();

    const { refresh: refreshPermissions } = usePermissions();

    const [showPassword, setShowPassword] = useState(false);
    const passwordRef = useRef(null);

    const loginTimeoutRef = useRef(null);
    const isLoggingInRef = useRef(false);
    const userInteractedRef = useRef(false);

    // ✅ blocks auto-submit after a failed attempt until the user edits a field again
    const autoSubmitBlockedRef = useRef(false);

    useEffect(() => {
        isLoggingInRef.current = isLoggingIn;
    }, [isLoggingIn]);

    const [signupForm, setSignupForm] = useState({
        username: "",
        email: "",
        password: "",
        password2: "",
        role: "user",
    });
    const [signupMsg, setSignupMsg] = useState("");
    const [isSigningUp, setIsSigningUp] = useState(false);
    const [showSignupPassword, setShowSignupPassword] = useState(false);

    useEffect(() => {
        if (loginTimeoutRef.current) {
            clearTimeout(loginTimeoutRef.current);
            loginTimeoutRef.current = null;
        }

        if (
            !autoSubmitBlockedRef.current &&
            userInteractedRef.current &&
            form.email &&
            form.password &&
            form.password.length >= 4 &&
            !isLoggingIn
        ) {
            loginTimeoutRef.current = setTimeout(() => {
                if (!isLoggingInRef.current && !autoSubmitBlockedRef.current) handleSubmit();
            }, 600);
        }

        return () => {
            if (loginTimeoutRef.current) {
                clearTimeout(loginTimeoutRef.current);
                loginTimeoutRef.current = null;
            }
        };
    }, [form.password, form.email, loginMode, isLoggingIn]);

    const handleChange = (e) => {
        userInteractedRef.current = true;
        autoSubmitBlockedRef.current = false;
        setForm({ ...form, [e.target.name]: e.target.value });
        if (msg) setMsg("");
    };

    const handleUserLogin = (email) => {
        if (loginTimeoutRef.current) {
            clearTimeout(loginTimeoutRef.current);
            loginTimeoutRef.current = null;
        }
        userInteractedRef.current = true;
        autoSubmitBlockedRef.current = false;
        setLoginMode(email);
        setForm({ email: email, password: "" });
        setMsg("");
        setIsLoggingIn(false);
        setTimeout(() => passwordRef.current?.focus(), 100);
    };

    const handleNormalLogin = () => {
        if (loginTimeoutRef.current) {
            clearTimeout(loginTimeoutRef.current);
            loginTimeoutRef.current = null;
        }
        userInteractedRef.current = false;
        autoSubmitBlockedRef.current = false;
        setLoginMode(null);
        setForm({ email: "", password: "" });
        setMsg("");
        setIsLoggingIn(false);
    };

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (isLoggingInRef.current) return;

        if (!form.email) {
            setMsg("يرجى إدخال البريد الإلكتروني");
            return;
        }
        if (form.password.length < 4) {
            setMsg("يجب أن تتكون كلمة المرور من 4 أحرف على الأقل");
            passwordRef.current?.focus();
            return;
        }

        setMsg("");
        isLoggingInRef.current = true;
        setIsLoggingIn(true);

        try {
            const response = await fetch(`${BASE}/api/login/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: form.email,
                    password: form.password,
                }),
            });

            let data = {};
            try {
                data = await response.json();
            } catch (jsonError) {
                console.error("Failed to parse login response:", jsonError);
            }

            if (response.ok) {
                autoSubmitBlockedRef.current = false;
                saveTokens(data);
                const savedAccessToken = localStorage.getItem("access_token");
                const savedRefreshToken = localStorage.getItem("refresh_token");

                if (!savedAccessToken || !savedRefreshToken) {
                    setMsg("⚠️ تم تسجيل الدخول بنجاح ولكن تعذر حفظ الرموز.");
                    isLoggingInRef.current = false;
                    setIsLoggingIn(false);
                    return;
                }

                if (data.user) {
                    localStorage.setItem("user", JSON.stringify(data.user));
                }

                try {
                    await refreshPermissions();
                } catch (err) {
                    console.error("Failed to refresh permissions after login:", err);
                }

                setMsg("✅ تم تسجيل الدخول بنجاح! جاري التحويل...");
                setTimeout(() => navigate("/ar-dashboard"), 600);
            } else {
                autoSubmitBlockedRef.current = true;
                const errMsg =
                    data?.detail ||
                    data?.non_field_errors?.[0] ||
                    data?.email?.[0] ||
                    "❌ فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.";
                setMsg(errMsg);
                isLoggingInRef.current = false;
                setIsLoggingIn(false);
                passwordRef.current?.focus();
                passwordRef.current?.select();
            }
        } catch (error) {
            console.error("Login error:", error);
            autoSubmitBlockedRef.current = true;
            setMsg("⚠️ حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.");
            isLoggingInRef.current = false;
            setIsLoggingIn(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && form.password && !isLoggingIn) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const handleSignupChange = (e) => {
        setSignupForm({ ...signupForm, [e.target.name]: e.target.value });
        if (signupMsg) setSignupMsg("");
    };

    const handleSignupSubmit = async (e) => {
        e.preventDefault();
        if (signupForm.password !== signupForm.password2) {
            setSignupMsg("⚠️ كلمتا المرور غير متطابقتين");
            return;
        }
        if (signupForm.password.length < 8) {
            setSignupMsg("⚠️ كلمة المرور يجب أن تكون 8 أحرف على الأقل");
            return;
        }

        setIsSigningUp(true);
        setSignupMsg("");

        try {
            const res = await fetch(`${BASE}/api/register/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(signupForm),
            });

            let data = {};
            try {
                data = await res.json();
            } catch {}

            if (res.ok) {
                setSignupMsg("✅ تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.");
                setSignupForm({
                    username: "",
                    email: "",
                    password: "",
                    password2: "",
                    role: "user",
                });
                setTimeout(() => {
                    setView("login");
                    setSignupMsg("");
                }, 1500);
            } else {
                const errs = data?.errors || data;
                let firstError = "❌ فشل إنشاء الحساب";
                if (typeof errs === "object" && errs !== null) {
                    const k = Object.keys(errs)[0];
                    const v = errs[k];
                    firstError = Array.isArray(v) ? v[0] : String(v);
                }
                setSignupMsg(firstError);
            }
        } catch (err) {
            console.error("Signup error:", err);
            setSignupMsg("⚠️ حدث خطأ أثناء إنشاء الحساب");
        } finally {
            setIsSigningUp(false);
        }
    };

    const userRoles = {
        manager: {
            title: "المدير العام",
            icon: IoShield,
            color: "from-white/20 to-white/5",
            bgColor: "bg-white/10",
            borderColor: "border-white/30",
            badgeColor: "bg-white/15 text-white",
            glowColor: "shadow-white/20",
            gradient: "from-white/15 via-white/5 to-transparent",
            emoji: "👑",
            subtitle: "الاداره العليا",
            email: "manager@example.com",
        },
        muhsin: {
            title: "مدير إداري",
            icon: FaUserTie,
            color: "from-white/20 to-white/5",
            bgColor: "bg-white/10",
            borderColor: "border-white/30",
            badgeColor: "bg-white/15 text-white",
            glowColor: "shadow-white/20",
            gradient: "from-white/15 via-white/5 to-transparent",
            emoji: "📋",
            subtitle: "إدارة العمليات",
            email: "muhsin@brokercity.com",
        },
        ghada: {
            title: "مدير الموارد البشرية",
            icon: FaUsers,
            color: "from-white/20 to-white/5",
            bgColor: "bg-white/10",
            borderColor: "border-white/30",
            badgeColor: "bg-white/15 text-white",
            glowColor: "shadow-white/20",
            gradient: "from-white/15 via-white/5 to-transparent",
            emoji: "👥",
            subtitle: "الموارد البشرية",
            email: "ghada@brokercity.com",
        },
        muhammed: {
            title: "مدير التسويق",
            icon: FaChartLine,
            color: "from-white/20 to-white/5",
            bgColor: "bg-white/10",
            borderColor: "border-white/30",
            badgeColor: "bg-white/15 text-white",
            glowColor: "shadow-white/20",
            gradient: "from-white/15 via-white/5 to-transparent",
            emoji: "📈",
            subtitle: "استراتيجية التسويق",
            email: "muhammed@brokercity.com",
        },
        pro: {
            title: "مدير العلاقات العامة",
            icon: IoMegaphoneOutline,
            color: "from-white/20 to-white/5",
            bgColor: "bg-white/10",
            borderColor: "border-white/30",
            badgeColor: "bg-white/15 text-white",
            glowColor: "shadow-white/20",
            gradient: "from-white/15 via-white/5 to-transparent",
            emoji: "📢",
            subtitle: "اداره العلاقات العامة",
            email: "brokercity71@gmail.com",
        },
        abubakr: {
            title: "المستشار القانوني",
            icon: FaBalanceScale,
            color: "from-white/20 to-white/5",
            bgColor: "bg-white/10",
            borderColor: "border-white/30",
            badgeColor: "bg-white/15 text-white",
            glowColor: "shadow-white/20",
            gradient: "from-white/15 via-white/5 to-transparent",
            emoji: "⚖️",
            subtitle: "الشؤون القانونية",
            email: "abubakr@brokercity.com",
        },
    };

    const particles = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        size: Math.random() * 4 + 2,
        x: Math.random() * 100,
        y: Math.random() * 100,
        duration: Math.random() * 20 + 10,
        delay: Math.random() * 10,
        opacity: Math.random() * 0.3 + 0.1,
    }));

    const sharedInputClass =
        "w-full rounded-2xl border-b-2 border-[#a47d52] bg-white/10 backdrop-blur-md px-4 md:px-5 py-2.5 sm:py-3 outline-none focus:ring-4 focus:ring-white/25 focus:border-white/60 text-white placeholder:text-white/45 transition-all duration-300 text-right text-[13px] sm:text-sm md:text-base";

    const renderRoleCard = (key, role, isManager = false) => {
        const Icon = role.icon;

        if (isManager) {
            return (
                <button
                    key={key}
                    type="button"
                    onClick={() => handleUserLogin(role.email)}
                    className="
                        relative w-full h-16 sm:h-20 md:h-18
                        bg-gradient-to-r from-white/25 via-white/15 to-white/25
                        bg-[length:200%_100%] hover:bg-[length:100%_100%]
                        py-1.5 sm:py-2 px-2.5 sm:px-3 md:px-4 rounded-2xl
                        transition-all duration-500 cursor-pointer
                        shadow-lg hover:shadow-2xl hover:scale-[1.02]
                        group overflow-hidden border-b-4 border-[#a47d52]
                        hover:border-white/70 animate-gradient-x
                        backdrop-blur-md
                    "
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/25 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
                    <div className="absolute -inset-1 bg-white/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

                    <div className="flex items-center gap-1.5 sm:gap-2 justify-between relative z-10 pointer-events-none h-full">
                        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5 min-w-0">
                            <div className="relative shrink-0">
                                <div className="absolute -inset-1 bg-white/30 rounded-full blur-sm animate-pulse"></div>
                                <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full bg-white/25 border border-white/40 flex items-center justify-center relative">
                                    <GiCrown className="text-white text-sm sm:text-base md:text-lg animate-pulse" />
                                </div>
                            </div>

                            <div className="text-right min-w-0">
                                <span className="font-bold text-[9px] sm:text-xs md:text-sm text-white block drop-shadow truncate">
                                    {role.title}
                                </span>
                                <span className="text-[7px] sm:text-[8px] md:text-[10px] text-white/70 block truncate">
                                    {role.subtitle}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                            <div className="px-1.5 sm:px-2 md:px-2.5 py-0.5 md:py-1 rounded-full bg-white/20 text-[8px] md:text-[10px] font-bold text-white border border-white/40 backdrop-blur-sm">
                                👑
                            </div>
                        </div>
                    </div>
                </button>
            );
        }

        return (
            <button
                key={key}
                type="button"
                onClick={() => handleUserLogin(role.email)}
                className={`
                    relative w-full h-16 sm:h-20 md:h-[73px]
                    bg-gradient-to-r ${role.color}
                    bg-[length:200%_100%] hover:bg-[length:100%_100%]
                    py-1 px-2 md:px-3 rounded-2xl
                    transition-all duration-500 cursor-pointer
                    shadow-lg hover:shadow-2xl hover:scale-[1.02]
                    group overflow-hidden
                    border-b-4 border-[#a47d52]
                    hover:border-white/60
                    backdrop-blur-md
                    animate-gradient-x
                `}
            >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
                <div className="absolute -inset-1 bg-white/15 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

                <div className="flex items-center gap-1.5 sm:gap-2 justify-between relative z-10 pointer-events-none h-full">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <div
                            className={`w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 rounded-full ${role.badgeColor} border border-white/30 flex items-center justify-center backdrop-blur-sm flex-shrink-0`}
                        >
                            <Icon className="text-white text-[10px] sm:text-xs md:text-sm" />
                        </div>

                        <div className="text-right flex flex-col gap-0 min-w-0">
                            <span className="font-bold text-[8px] sm:text-[10px] md:text-xs text-white block drop-shadow leading-tight truncate">
                                {role.title}
                            </span>
                            <span className="text-[6.5px] sm:text-[7px] md:text-[9px] text-white/70 leading-tight truncate">
                                {role.subtitle}
                            </span>
                        </div>
                    </div>

                    <div className="text-white text-xs sm:text-sm md:text-base flex-shrink-0">
                        {role.emoji}
                    </div>
                </div>
            </button>
        );
    };

    const LogoSection = () => (
        <div className="flex flex-col items-center justify-center mb-5 sm:mb-5 md:mb-6 relative flex-shrink-0">
            {/* ✅ Mobile-safe spacing — old `sm:mt-[400px]` pushed content off phones */}
            <div
                className="
                    flex flex-col justify-center md:flex md:flex-row md:justify-between
                    items-center w-full gap-2 sm:gap-3
                    mt-1 sm:mt-6 md:mt-[100px] lg:mt-16 xl:mt-[60px] 2xl:mt-0
                "
            >
                <div className="relative group order-2 md:order-2 pointer-events-none">
                    <img
                        src={logo}
                        alt="شعار بروكر سيتي"
                        className="
                            w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-8
                            object-contain rounded-2xl
                            my-2 sm:my-3 md:my-0 md:ml-14
                            relative z-10 shadow-2xl
                            group-hover:ring-white/60
                            transition-all duration-500
                            group-hover:scale-105 scale-125 sm:scale-200 md:scale-300
                        "
                    />
                </div>

                <div className="text-center md:text-right relative order-1 md:order-1">
                    <h1 className="text-sm sm:text-xl md:text-3xl lg:text-4xl font-extrabold text-white mb-1 drop-shadow-lg tracking-wide">
                        بروكر سيتي العقارية
                    </h1>

                    <div className="flex items-center justify-center md:justify-end gap-2">
                        <MdOutlineRealEstateAgent className="text-white/80 text-sm sm:text-base md:text-lg" />
                        <div className="w-10 sm:w-12 md:w-16 h-0.5 bg-gradient-to-l from-white/80 to-transparent"></div>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between w-full mt-3 sm:mt-4 md:mt-5">
                <div className="flex items-center gap-2">
                    <p className="text-white/85 text-[9px] sm:text-xs md:text-sm font-light">
                        منصة عقارية متكاملة
                    </p>
                    <div className="flex gap-1">
                        {[...Array(3)].map((_, i) => (
                            <span
                                key={i}
                                className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-white/80 animate-pulse"
                                style={{ animationDelay: `${i * 0.3}s` }}
                            ></span>
                        ))}
                    </div>
                </div>

                <button
                    type="button"
                    className="
                        flex flex-row items-center gap-1 sm:gap-1.5
                        px-2 sm:px-2.5 md:px-3 py-1 md:py-1.5
                        rounded-full bg-white/10
                        hover:bg-white/20 transition-colors
                        duration-300 cursor-pointer
                        border border-white/30
                        hover:border-white/60 hover:shadow-lg
                        group relative overflow-hidden backdrop-blur-md
                        select-none
                    "
                    onClick={() => navigate("/login")}
                    aria-label="Switch to English"
                    style={{ pointerEvents: "auto" }}
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none"></div>
                    <FaLanguage className="text-white w-3 h-3 sm:w-3.5 sm:h-3.5 relative z-10 pointer-events-none" />
                    <p className="text-white text-[10px] sm:text-xs md:text-sm font-medium m-0 p-0 relative z-10 pointer-events-none">
                        EN
                    </p>
                    <span className="text-white/80 text-[10px] sm:text-xs relative z-10 pointer-events-none">
                        ←
                    </span>
                </button>
            </div>
        </div>
    );

    return (
        // ✅ min-h-screen on mobile so content can scroll; fixed viewport only from lg up
        <div
            dir="rtl"
            className="w-full min-h-[100dvh] lg:h-screen lg:max-h-screen flex flex-col lg:flex-row items-center justify-center px-2 py-6 sm:px-3 sm:py-8 md:p-4 lg:p-8 bg-slate-900 relative lg:overflow-hidden"
        >
            <div
                className="absolute inset-0 z-[1] bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${background})` }}
            />
            <div className="absolute inset-0 z-[1] bg-gradient-to-br from-black/75 via-black/30 to-black/75"></div>

            <div className="absolute inset-0 z-[2] overflow-hidden pointer-events-none">
                {particles.map((p) => (
                    <div
                        key={p.id}
                        className="absolute rounded-full bg-white/20"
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

            {/* Animated waves behind the header / logo area */}
            <HeroWaves />

            <div className="absolute top-10 right-10 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-pulse-slow hidden 2xl:block z-[2] pointer-events-none"></div>
            <div className="absolute bottom-10 left-10 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow delay-1500 hidden 2xl:block z-[2] pointer-events-none"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-white/5 rounded-full blur-3xl animate-pulse-slow delay-750 hidden 2xl:block z-[2] pointer-events-none"></div>

            <div className="absolute top-1/4 right-1/4 animate-float-slow opacity-20 text-8xl hidden 2xl:block z-[2] pointer-events-none">💎</div>
            <div className="absolute bottom-1/4 right-1/4 animate-float-slow-delay opacity-20 text-8xl hidden 2xl:block z-[2] pointer-events-none">✨</div>

            <div className="relative z-10 w-full max-w-7xl flex flex-col lg:flex-row items-center justify-center gap-4 sm:gap-6 lg:gap-12 2xl:gap-20 lg:h-full lg:max-h-full lg:overflow-hidden">
                {/* ✅ Form card — scrollable content on mobile, height-constrained only on lg+ */}
                <div className="relative w-full max-w-lg lg:max-w-xl xl:max-w-2xl flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden bg-transparent backdrop-blur-2xl backdrop-saturate-150 border border-white/30 shadow-[0_30px_80px_rgba(0,0,0,0.4)] transition-all duration-500 hover:shadow-[0_40px_100px_rgba(255,255,255,0.15)] animate-scale-in lg:order-1 lg:max-h-[92vh] no-scrollbar">
                    <div className="h-1 sm:h-1.5 bg-gradient-to-r from-[#a47d52] via-white to-[#8a6a44] relative overflow-hidden flex-shrink-0">
                        <div className="absolute inset-0 bg-gradient-to-r from-[#d4a574] via-white to-[#b88d63] animate-shimmer pointer-events-none"></div>
                    </div>

                    <div className="w-full bg-transparent px-3 sm:px-5 md:px-8 lg:px-10 pt-5 sm:pt-6 md:pt-8 lg:pt-10 pb-5 sm:pb-5 md:pb-7 lg:pb-8 flex flex-col justify-center relative lg:overflow-y-auto no-scrollbar lg:flex-1">
                        <div className="absolute top-0 left-0 w-32 h-32 overflow-hidden opacity-10 pointer-events-none">
                            <div className="w-full h-full bg-gradient-to-br from-white to-transparent transform rotate-45 -translate-x-8 -translate-y-8"></div>
                        </div>
                        <div className="absolute bottom-0 right-0 w-32 h-32 overflow-hidden opacity-10 pointer-events-none">
                            <div className="w-full h-full bg-gradient-to-tl from-white to-transparent transform rotate-45 translate-x-8 translate-y-8"></div>
                        </div>

                        <LogoSection />

                        {view === "login" && (
                            <>
                                {!loginMode && (
                                    <div className="mb-3 md:mb-4 flex-shrink-0">
                                        <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-2.5 md:mb-3">
                                            <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/40"></div>
                                            <div className="flex items-center gap-1.5 sm:gap-2">
                                                <IoSparkles className="text-white/90 text-[10px] sm:text-xs md:text-sm" />
                                                <span className="text-[9px] sm:text-[10px] md:text-xs text-white font-medium tracking-wider">
                                                    الاداره
                                                </span>
                                                <IoSparkles className="text-white/90 text-[10px] sm:text-xs md:text-sm" />
                                            </div>
                                            <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/40"></div>
                                        </div>

                                        <div className="flex flex-col gap-1.5 sm:gap-2 md:gap-2.5">
                                            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:gap-2.5">
                                                {renderRoleCard("manager", userRoles.manager, true)}
                                                {renderRoleCard("muhsin", userRoles.muhsin)}
                                            </div>

                                            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:gap-2.5">
                                                {Object.entries(userRoles)
                                                    .filter(([key]) => !["manager", "muhsin"].includes(key))
                                                    .map(([key, role]) => renderRoleCard(key, role))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {loginMode && (
                                    <div className="mb-3 md:mb-4 rounded-2xl bg-white/10 border border-white/30 px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 md:py-3.5 text-center relative overflow-hidden shadow-inner flex-shrink-0 backdrop-blur-md">
                                        <div className="absolute inset-0 bg-gradient-to-r from-white/5 via-transparent to-white/5 pointer-events-none"></div>
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer pointer-events-none"></div>

                                        <div className="relative z-10">
                                            <div className="flex items-center justify-center gap-1.5 sm:gap-2 md:gap-3 flex-wrap">
                                                <div className="flex items-center gap-1 md:gap-2">
                                                    <span className="text-[8px] sm:text-[10px] md:text-xs text-white/75">
                                                        المستخدم:
                                                    </span>
                                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                                                </div>

                                                <span className="text-[9px] sm:text-xs md:text-sm font-bold text-white max-w-[55vw] sm:max-w-none truncate" dir="ltr">
                                                    {loginMode}
                                                </span>

                                                <div className="w-px h-3 md:h-4 bg-white/30"></div>

                                                <div className="flex items-center gap-1">
                                                    <IoSparkles className="text-white/80 text-[9px] md:text-xs" />
                                                    <span className="text-[8px] md:text-[10px] text-green-400">
                                                        متصل
                                                    </span>
                                                </div>
                                            </div>

                                            {isLoggingIn && (
                                                <div className="flex items-center justify-center gap-2 mt-1">
                                                    <svg
                                                        className="animate-spin h-3 w-3 md:h-3.5 md:w-3.5 text-white"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    <p className="text-[9px] sm:text-[10px] md:text-xs text-white font-medium">
                                                        جاري تسجيل الدخول...
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} autoComplete="off" className="space-y-2.5 sm:space-y-3 md:space-y-4 flex-1">
                                    {!loginMode && (
                                        <div className="flex-shrink-0">
                                            <label className="block text-[10px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
                                                <span className="flex items-center gap-1.5 sm:gap-2">
                                                    <FaEnvelope className="text-white/80 text-[10px] md:text-xs" />
                                                    البريد الإلكتروني
                                                </span>
                                            </label>

                                            <div className="relative group">
                                                <input
                                                    name="email"
                                                    type="email"
                                                    value={form.email}
                                                    onChange={handleChange}
                                                    placeholder="أدخل البريد الإلكتروني"
                                                    required
                                                    autoComplete="off"
                                                    className={sharedInputClass + " pl-10 sm:pl-11 md:pl-12 group-hover:border-white/50"}
                                                />

                                                <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-white/50 group-focus-within:text-white transition-colors duration-300 pointer-events-none">
                                                    <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex-shrink-0">
                                        <label className="block text-[10px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
                                            <span className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                                <FaShieldAlt className="text-white/80 text-[10px] md:text-xs" />
                                                كلمة المرور
                                                {loginMode && (
                                                    <span className="text-[8px] sm:text-[9px] md:text-xs text-white/90 mr-1 sm:mr-2 font-normal bg-white/15 border border-white/25 px-2 py-0.5 rounded-full">
                                                        دخول تلقائي
                                                    </span>
                                                )}
                                            </span>
                                        </label>

                                        <div className="relative group">
                                            <input
                                                ref={passwordRef}
                                                name="password"
                                                type={showPassword ? "text" : "password"}
                                                value={form.password}
                                                onChange={handleChange}
                                                onKeyDown={handleKeyDown}
                                                onFocus={() => setIsFocused(true)}
                                                onBlur={() => setIsFocused(false)}
                                                placeholder="أدخل كلمة المرور"
                                                required
                                                disabled={isLoggingIn}
                                                autoComplete="new-password"
                                                className={`
                                                    w-full rounded-2xl border-b-2
                                                    ${form.password.length >= 4 && !isLoggingIn
                                                        ? "border-emerald-300/60 bg-emerald-500/10"
                                                        : form.password.length > 0 && form.password.length < 4
                                                        ? "border-yellow-300/60 bg-yellow-500/10"
                                                        : "border-[#a47d52] bg-white/10"}
                                                    backdrop-blur-md px-4 md:px-5 py-2.5 sm:py-3 pl-10 sm:pl-11 md:pl-12
                                                    outline-none focus:ring-4 focus:ring-white/25 focus:border-white/60
                                                    transition-all duration-300 text-white placeholder:text-white/45
                                                    disabled:opacity-60 disabled:cursor-not-allowed
                                                    group-hover:border-white/50 text-right text-[13px] sm:text-sm md:text-base
                                                `}
                                            />

                                            {form.password.length > 0 && (
                                                <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                                    <div className={`w-2 h-2 rounded-full ${form.password.length >= 4 ? "bg-emerald-400 animate-pulse" : "bg-yellow-400"}`}></div>
                                                </div>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer transition-all duration-300 p-2 rounded-xl hover:bg-white/10 hover:scale-110"
                                                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                                disabled={isLoggingIn}
                                            >
                                                {showPassword ? <FaEyeSlash size={14} className="md:w-[18px] md:h-[18px]" /> : <FaEye size={14} className="md:w-[18px] md:h-[18px]" />}
                                            </button>

                                            {isFocused && (
                                                <div className="absolute -inset-0.5 bg-gradient-to-r from-white/20 to-white/10 rounded-2xl blur-sm -z-10 animate-pulse pointer-events-none"></div>
                                            )}
                                        </div>

                                        {loginMode && form.password.length === 0 && (
                                            <p className="text-[9px] sm:text-[10px] md:text-xs text-white/60 mt-2 flex items-center gap-1.5">
                                                <span className="text-sm md:text-lg">🔑</span>
                                                أدخل كلمة المرور للدخول التلقائي
                                            </p>
                                        )}
                                        {loginMode && form.password.length > 0 && form.password.length < 4 && (
                                            <p className="text-[9px] sm:text-[10px] md:text-xs text-yellow-200 mt-2 flex items-center gap-1.5">
                                                <span className="text-sm md:text-lg">⚠️</span>
                                                كلمة المرور قصيرة جداً (الحد الأدنى 4 أحرف)
                                            </p>
                                        )}
                                        {loginMode && form.password.length >= 4 && (
                                            <p className="text-[9px] sm:text-[10px] md:text-xs text-emerald-200 mt-2 flex items-center gap-1.5 animate-pulse">
                                                <span className="text-sm md:text-lg">✅</span>
                                                كلمة المرور جاهزة - الدخول التلقائي مفعل
                                            </p>
                                        )}
                                    </div>

                                    <button type="submit" disabled={isLoggingIn} className="sr-only" aria-hidden="true" tabIndex={-1}>
                                        Sign In
                                    </button>

                                    {isLoggingIn && (
                                        <div className="relative mt-2 w-full rounded-2xl overflow-hidden bg-white/10 border border-white/30 px-3 sm:px-5 md:px-6 py-2.5 sm:py-2.5 sm:py-3.5 animate-slide-down flex-shrink-0 backdrop-blur-md">
                                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full animate-shimmer pointer-events-none"></div>
                                            <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-3">
                                                <div className="relative shrink-0">
                                                    <div className="absolute -inset-1.5 bg-white/25 rounded-full blur-md animate-pulse"></div>
                                                    <svg className="relative animate-spin h-5 w-5 md:h-6 md:w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                </div>
                                                <div className="flex flex-col text-right">
                                                    <span className="text-[10px] sm:text-xs md:text-sm font-bold text-white">
                                                        تمت عملية تسجيل الدخول بنجاح
                                                    </span>
                                                    <span className="text-[9px] md:text-[10px] text-white/60">
                                                        Please wait a moment
                                                    </span>
                                                </div>
                                                <div className="flex gap-1">
                                                    {[0, 1, 2].map((i) => (
                                                        <span key={i} className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-white animate-pulse" style={{ animationDelay: `${i * 0.2}s` }}></span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </form>

                                {loginMode && (
                                    <button
                                        type="button"
                                        onClick={handleNormalLogin}
                                        disabled={isLoggingIn}
                                        className="w-full mt-2.5 sm:mt-3 md:mt-4 text-[10px] sm:text-xs md:text-sm text-white/90 hover:text-white transition-all duration-300 cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed py-2.5 md:py-2.5 rounded-xl hover:bg-white/10 hover:scale-[1.02] border border-white/20 hover:border-white/40 flex items-center justify-center gap-2 flex-shrink-0"
                                    >
                                        <span>→</span>
                                        العودة إلى تسجيل الدخول العادي
                                    </button>
                                )}

                                {msg && (
                                    <div className={`mt-2.5 sm:mt-3 md:mt-4 rounded-2xl px-3 sm:px-5 md:px-6 py-2.5 sm:py-2.5 sm:py-3.5 text-center border-2 animate-slide-down backdrop-blur-md ${msg.includes("✅") ? "bg-emerald-500/15 border-emerald-300/50 text-emerald-100" : "bg-amber-500/15 border-amber-300/50 text-amber-100"} flex items-center gap-2 justify-center flex-shrink-0`}>
                                        <p className="text-[10px] sm:text-xs md:text-sm font-medium">{msg}</p>
                                    </div>
                                )}

                                {!loginMode && (
                                    <div className="mt-2.5 sm:mt-3 md:mt-4 text-center text-[10px] sm:text-xs md:text-sm flex-shrink-0">
                                        <span className="text-white/70">ليس لديك حساب؟</span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setView("signup");
                                                setMsg("");
                                                setSignupMsg("");
                                            }}
                                            className="mr-1 sm:mr-2 font-semibold text-white hover:text-white/80 transition-all duration-300 underline-offset-4 hover:underline hover:scale-105 inline-block cursor-pointer bg-transparent border-none p-0"
                                        >
                                            <span className="ml-1">✨</span>
                                            إنشاء حساب جديد
                                        </button>
                                    </div>
                                )}
                            </>
                        )}

                        {view === "signup" && (
                            <>
                                <div className="mb-3 sm:mb-4 text-center flex-shrink-0">
                                    <h2 className="text-sm sm:text-lg md:text-2xl font-extrabold text-white mb-1">
                                        إنشاء حساب جديد
                                    </h2>
                                    <p className="text-[10px] sm:text-xs md:text-sm text-white/70">
                                        أدخل بياناتك للانضمام إلى المنصة
                                    </p>
                                </div>

                                <form onSubmit={handleSignupSubmit} autoComplete="off" className="space-y-2.5 sm:space-y-3 md:space-y-4 flex-1">
                                    <div>
                                        <label className="block text-[10px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
                                            <span className="flex items-center gap-1.5 sm:gap-2">
                                                <FaUser className="text-white/80 text-[10px] md:text-xs" />
                                                اسم المستخدم
                                            </span>
                                        </label>
                                        <input
                                            name="username"
                                            type="text"
                                            value={signupForm.username}
                                            onChange={handleSignupChange}
                                            placeholder="أدخل اسم المستخدم"
                                            required
                                            disabled={isSigningUp}
                                            autoComplete="off"
                                            className={sharedInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[10px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
                                            <span className="flex items-center gap-1.5 sm:gap-2">
                                                <FaEnvelope className="text-white/80 text-[10px] md:text-xs" />
                                                البريد الإلكتروني
                                            </span>
                                        </label>
                                        <input
                                            name="email"
                                            type="email"
                                            value={signupForm.email}
                                            onChange={handleSignupChange}
                                            placeholder="example@brokercity.com"
                                            required
                                            disabled={isSigningUp}
                                            autoComplete="off"
                                            className={sharedInputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[10px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
                                            <span className="flex items-center gap-1.5 sm:gap-2">
                                                <FaShieldAlt className="text-white/80 text-[10px] md:text-xs" />
                                                كلمة المرور
                                            </span>
                                        </label>
                                        <div className="relative">
                                            <input
                                                name="password"
                                                type={showSignupPassword ? "text" : "password"}
                                                value={signupForm.password}
                                                onChange={handleSignupChange}
                                                placeholder="8 أحرف على الأقل"
                                                required
                                                minLength={8}
                                                disabled={isSigningUp}
                                                autoComplete="new-password"
                                                className={sharedInputClass + " pl-10 sm:pl-11 md:pl-12"}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowSignupPassword((p) => !p)}
                                                className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer transition-all duration-300 p-2 rounded-xl hover:bg-white/10"
                                                aria-label="إظهار/إخفاء كلمة المرور"
                                                disabled={isSigningUp}
                                            >
                                                {showSignupPassword ? <FaEyeSlash size={14} className="md:w-[18px] md:h-[18px]" /> : <FaEye size={14} className="md:w-[18px] md:h-[18px]" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
                                            <span className="flex items-center gap-1.5 sm:gap-2">
                                                <FaShieldAlt className="text-white/80 text-[10px] md:text-xs" />
                                                تأكيد كلمة المرور
                                            </span>
                                        </label>
                                        <input
                                            name="password2"
                                            type="password"
                                            value={signupForm.password2}
                                            onChange={handleSignupChange}
                                            placeholder="أعد كتابة كلمة المرور"
                                            required
                                            minLength={8}
                                            disabled={isSigningUp}
                                            autoComplete="new-password"
                                            className={sharedInputClass}
                                        />
                                    </div>

                                    {/* ✅ Blue theme button on mobile/tablet (matches app theme) */}
                                    <button
                                        type="submit"
                                        disabled={isSigningUp}
                                        className="w-full mt-2 py-3 rounded-2xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-extrabold text-[11px] sm:text-sm md:text-base transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-md"
                                    >
                                        {isSigningUp ? (
                                            <>
                                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                جاري إنشاء الحساب...
                                            </>
                                        ) : (
                                            <>
                                                <span>✨</span>
                                                إنشاء الحساب
                                            </>
                                        )}
                                    </button>

                                    {signupMsg && (
                                        <div className={`mt-2.5 sm:mt-3 rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-center border-2 backdrop-blur-md text-[10px] sm:text-xs md:text-sm animate-slide-down ${signupMsg.includes("✅") ? "bg-emerald-500/15 border-emerald-300/50 text-emerald-100" : "bg-amber-500/15 border-amber-300/50 text-amber-100"}`}>
                                            {signupMsg}
                                        </div>
                                    )}
                                </form>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setView("login");
                                        setSignupMsg("");
                                    }}
                                    disabled={isSigningUp}
                                    className="w-full mt-2.5 sm:mt-3 text-[10px] sm:text-xs md:text-sm text-white/90 hover:text-white transition-all duration-300 cursor-pointer font-medium py-2.5 md:py-2.5 rounded-xl hover:bg-white/10 hover:scale-[1.02] border border-white/20 hover:border-white/40 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <span>→</span>
                                    العودة إلى تسجيل الدخول
                                </button>
                            </>
                        )}
                    </div>

                    <div className="h-1 sm:h-1.5 bg-gradient-to-r from-[#d4a574] via-white to-[#b88d63] relative overflow-hidden flex-shrink-0">
                        <div className="absolute inset-0 bg-gradient-to-r from-[#8a6a44] via-white/60 to-transparent animate-shimmer pointer-events-none"></div>
                    </div>
                </div>

                {/* Desktop-only marketing column — unchanged */}
                <div
                    dir="rtl"
                    className="hidden lg:flex flex-col items-center justify-center text-white px-6 xl:px-10 2xl:px-14 lg:order-2 flex-shrink-0"
                    style={{ animation: "fadeInUp 0.8s ease-out both", animationDelay: "50ms" }}
                >
                    <div className="relative">
                        <div className="absolute -inset-6 bg-white/5 rounded-full blur-3xl animate-pulse-slow pointer-events-none"></div>
                        <img
                            src={logo}
                            alt="بروكر سيتي"
                            className="relative w-32 xl:w-40 2xl:w-48 h-auto mb-6 xl:mb-8 2xl:mb-10 drop-shadow-2xl transition-transform duration-500 hover:scale-105 scale-220 rounded-2xl"
                        />
                    </div>

                    <h1 className="text-3xl xl:text-4xl 2xl:text-5xl font-extrabold text-center mb-3 xl:mb-4 drop-shadow-lg tracking-wide">
                        بروكر سيتي العقارية
                    </h1>

                    <div className="w-24 h-0.5 bg-gradient-to-r from-[#b88d63] via-white/80 to-[#b88d63] mb-4 xl:mb-5"></div>

                    <p className="text-base xl:text-lg 2xl:text-xl text-center text-white/85 leading-relaxed max-w-md">
                        منصتك العقارية الرقمية المتكاملة
                    </p>

                    <div className="mt-8 xl:mt-10 2xl:mt-12 grid grid-cols-3 gap-5 xl:gap-6 2xl:gap-8 w-full max-w-md xl:max-w-lg">
                        {[
                            { Icon: IoBusiness, label: "العقارات" },
                            { Icon: IoPeople, label: "العملاء" },
                            { Icon: FaTasks, label: "الإدارة" },
                        ].map(({ Icon, label }, i) => (
                            <div
                                key={label}
                                style={{ animation: "fadeInUp 0.6s ease-out both", animationDelay: `${300 + i * 120}ms` }}
                                className="bg-white/10 backdrop-blur-md rounded-sm p-5 xl:p-7 2xl:p-8 text-center border border-white/25 transition-all duration-500 hover:bg-white/20 hover:border-white/50 hover:-translate-y-1.5 hover:shadow-[0_15px_40px_-10px_rgba(255,255,255,0.35)] cursor-default border-b-5 group"
                            >
                                <Icon className="text-2xl xl:text-3xl 2xl:text-4xl mx-auto mb-2 xl:mb-3 text-white/95 transition-all duration-300 group-hover:scale-110 group-hover:text-white" />
                                <span className="text-xs xl:text-sm text-white/90 font-medium">{label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ✅ Footer — in-flow on mobile so it can't overlap the card; absolute only from lg up */}
            <div className="lg:absolute lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2 mt-4 mb-2 lg:mt-0 lg:mb-0 flex flex-col items-center gap-1 md:gap-1.5 z-10">
                <p className="text-white/30 text-[9px] md:text-xs tracking-wider">
                    © {new Date().getFullYear()} بروكر سيتي العقارية
                </p>
                <div className="flex gap-1">
                    <span className="w-1 h-1 rounded-full bg-white/20"></span>
                    <span className="w-1 h-1 rounded-full bg-white/20"></span>
                    <span className="w-1 h-1 rounded-full bg-white/20"></span>
                </div>
            </div>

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
                @keyframes wave-drift {
                    from { transform: translateX(0); }
                    to   { transform: translateX(-50%); }
                }
                @keyframes wave-bob {
                    0%, 100% { transform: translateY(0px); }
                    50%      { transform: translateY(-18px); }
                }
                @keyframes float-slow {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-30px) rotate(-5deg); }
                }
                @keyframes float-slow-delay {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-25px) rotate(5deg); }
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
                @keyframes gradient-x {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                .animate-float-slow { animation: float-slow 20s ease-in-out infinite; }
                .animate-float-slow-delay { animation: float-slow-delay 25s ease-in-out infinite; }
                .animate-pulse-slow { animation: pulse-slow 4s ease-in-out infinite; }
                .animate-shimmer { animation: shimmer 3s ease-in-out infinite; }
                .animate-scale-in { animation: scale-in 0.6s ease-out; }
                .animate-slide-down { animation: slide-down 0.4s ease-out; }
                .animate-gradient-x { background-size: 200% 100%; animation: gradient-x 3s ease-in-out infinite; }
                .delay-1500 { animation-delay: 1.5s; }
                .delay-750 { animation-delay: 0.75s; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
            `}</style>
        </div>
    );
}

export default Login;




// Lines	What it is
// 32–98	The wave code itself, added just above function Login().
// 659–660	The place where the waves are drawn on the page: <HeroWaves />.
// 1172–1179	The two animations, wave-drift (sideways) and wave-bob (up and down).

// Lines 32–98 in detail

// 32–42: the comment and the two helpers that draw the wave line and its filled area (waveLine, waveArea).
// 44–50: WAVE_LAYERS, the settings for the four waves. This is where you change speed, height and colors.
// amp is the wave height.
// drift is the sideways speed in seconds.
// bob is the up-and-down speed in seconds.
// fill and stroke are the colors.
// 52–98: the HeroWaves component, which draws the layers.


// import { useState, useRef, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import { saveTokens } from "../../utils/auth";
// import logo from "../../assets/images/white-logo.png";
// import background from "../../assets/images/background1.jpeg";
// import {
//     FaEye,
//     FaEyeSlash,
//     FaBuilding,
//     FaShieldAlt,
//     FaUserTie,
//     FaBalanceScale,
//     FaChartLine,
//     FaUsers,
//     FaTasks,
//     FaEnvelope,
//     FaUser,
// } from "react-icons/fa";
// import { FaLanguage } from "react-icons/fa6";
// import {
//     IoSparkles,
//     IoShield,
//     IoBusiness,
//     IoPeople,
//     IoMegaphoneOutline,
// } from "react-icons/io5";
// import { GiCrown } from "react-icons/gi";
// import { MdOutlineRealEstateAgent } from "react-icons/md";
// import { usePermissions } from "../../pages/context/PermissionsContext";

// function Login() {
//     const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

//     const [view, setView] = useState("login"); // "login" | "signup"

//     const [form, setForm] = useState({ email: "", password: "" });
//     const [loginMode, setLoginMode] = useState(null);
//     const [msg, setMsg] = useState("");
//     const [isLoggingIn, setIsLoggingIn] = useState(false);
//     const [isFocused, setIsFocused] = useState(false);
//     const navigate = useNavigate();

//     const { refresh: refreshPermissions } = usePermissions();

//     const [showPassword, setShowPassword] = useState(false);
//     const passwordRef = useRef(null);

//     const loginTimeoutRef = useRef(null);
//     const isLoggingInRef = useRef(false);
//     const userInteractedRef = useRef(false);

//     // ✅ blocks auto-submit after a failed attempt until the user edits a field again
//     const autoSubmitBlockedRef = useRef(false);

//     useEffect(() => {
//         isLoggingInRef.current = isLoggingIn;
//     }, [isLoggingIn]);

//     const [signupForm, setSignupForm] = useState({
//         username: "",
//         email: "",
//         password: "",
//         password2: "",
//         role: "user",
//     });
//     const [signupMsg, setSignupMsg] = useState("");
//     const [isSigningUp, setIsSigningUp] = useState(false);
//     const [showSignupPassword, setShowSignupPassword] = useState(false);

//     useEffect(() => {
//         if (loginTimeoutRef.current) {
//             clearTimeout(loginTimeoutRef.current);
//             loginTimeoutRef.current = null;
//         }

//         if (
//             !autoSubmitBlockedRef.current &&
//             userInteractedRef.current &&
//             form.email &&
//             form.password &&
//             form.password.length >= 4 &&
//             !isLoggingIn
//         ) {
//             loginTimeoutRef.current = setTimeout(() => {
//                 if (!isLoggingInRef.current && !autoSubmitBlockedRef.current) handleSubmit();
//             }, 600);
//         }

//         return () => {
//             if (loginTimeoutRef.current) {
//                 clearTimeout(loginTimeoutRef.current);
//                 loginTimeoutRef.current = null;
//             }
//         };
//     }, [form.password, form.email, loginMode, isLoggingIn]);

//     const handleChange = (e) => {
//         userInteractedRef.current = true;
//         autoSubmitBlockedRef.current = false;
//         setForm({ ...form, [e.target.name]: e.target.value });
//         if (msg) setMsg("");
//     };

//     const handleUserLogin = (email) => {
//         if (loginTimeoutRef.current) {
//             clearTimeout(loginTimeoutRef.current);
//             loginTimeoutRef.current = null;
//         }
//         userInteractedRef.current = true;
//         autoSubmitBlockedRef.current = false;
//         setLoginMode(email);
//         setForm({ email: email, password: "" });
//         setMsg("");
//         setIsLoggingIn(false);
//         setTimeout(() => passwordRef.current?.focus(), 100);
//     };

//     const handleNormalLogin = () => {
//         if (loginTimeoutRef.current) {
//             clearTimeout(loginTimeoutRef.current);
//             loginTimeoutRef.current = null;
//         }
//         userInteractedRef.current = false;
//         autoSubmitBlockedRef.current = false;
//         setLoginMode(null);
//         setForm({ email: "", password: "" });
//         setMsg("");
//         setIsLoggingIn(false);
//     };

//     const handleSubmit = async (e) => {
//         if (e?.preventDefault) e.preventDefault();
//         if (isLoggingInRef.current) return;

//         if (!form.email) {
//             setMsg("يرجى إدخال البريد الإلكتروني");
//             return;
//         }
//         if (form.password.length < 4) {
//             setMsg("يجب أن تتكون كلمة المرور من 4 أحرف على الأقل");
//             passwordRef.current?.focus();
//             return;
//         }

//         setMsg("");
//         isLoggingInRef.current = true;
//         setIsLoggingIn(true);

//         try {
//             const response = await fetch(`${BASE}/api/login/`, {
//                 method: "POST",
//                 headers: { "Content-Type": "application/json" },
//                 body: JSON.stringify({
//                     email: form.email,
//                     password: form.password,
//                 }),
//             });

//             let data = {};
//             try {
//                 data = await response.json();
//             } catch (jsonError) {
//                 console.error("Failed to parse login response:", jsonError);
//             }

//             if (response.ok) {
//                 autoSubmitBlockedRef.current = false;
//                 saveTokens(data);
//                 const savedAccessToken = localStorage.getItem("access_token");
//                 const savedRefreshToken = localStorage.getItem("refresh_token");

//                 if (!savedAccessToken || !savedRefreshToken) {
//                     setMsg("⚠️ تم تسجيل الدخول بنجاح ولكن تعذر حفظ الرموز.");
//                     isLoggingInRef.current = false;
//                     setIsLoggingIn(false);
//                     return;
//                 }

//                 if (data.user) {
//                     localStorage.setItem("user", JSON.stringify(data.user));
//                 }

//                 try {
//                     await refreshPermissions();
//                 } catch (err) {
//                     console.error("Failed to refresh permissions after login:", err);
//                 }

//                 setMsg("✅ تم تسجيل الدخول بنجاح! جاري التحويل...");
//                 setTimeout(() => navigate("/ar-dashboard"), 600);
//             } else {
//                 autoSubmitBlockedRef.current = true;
//                 const errMsg =
//                     data?.detail ||
//                     data?.non_field_errors?.[0] ||
//                     data?.email?.[0] ||
//                     "❌ فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.";
//                 setMsg(errMsg);
//                 isLoggingInRef.current = false;
//                 setIsLoggingIn(false);
//                 passwordRef.current?.focus();
//                 passwordRef.current?.select();
//             }
//         } catch (error) {
//             console.error("Login error:", error);
//             autoSubmitBlockedRef.current = true;
//             setMsg("⚠️ حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.");
//             isLoggingInRef.current = false;
//             setIsLoggingIn(false);
//         }
//     };

//     const handleKeyDown = (e) => {
//         if (e.key === "Enter" && form.password && !isLoggingIn) {
//             e.preventDefault();
//             handleSubmit(e);
//         }
//     };

//     const handleSignupChange = (e) => {
//         setSignupForm({ ...signupForm, [e.target.name]: e.target.value });
//         if (signupMsg) setSignupMsg("");
//     };

//     const handleSignupSubmit = async (e) => {
//         e.preventDefault();
//         if (signupForm.password !== signupForm.password2) {
//             setSignupMsg("⚠️ كلمتا المرور غير متطابقتين");
//             return;
//         }
//         if (signupForm.password.length < 8) {
//             setSignupMsg("⚠️ كلمة المرور يجب أن تكون 8 أحرف على الأقل");
//             return;
//         }

//         setIsSigningUp(true);
//         setSignupMsg("");

//         try {
//             const res = await fetch(`${BASE}/api/register/`, {
//                 method: "POST",
//                 headers: { "Content-Type": "application/json" },
//                 body: JSON.stringify(signupForm),
//             });

//             let data = {};
//             try {
//                 data = await res.json();
//             } catch {}

//             if (res.ok) {
//                 setSignupMsg("✅ تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.");
//                 setSignupForm({
//                     username: "",
//                     email: "",
//                     password: "",
//                     password2: "",
//                     role: "user",
//                 });
//                 setTimeout(() => {
//                     setView("login");
//                     setSignupMsg("");
//                 }, 1500);
//             } else {
//                 const errs = data?.errors || data;
//                 let firstError = "❌ فشل إنشاء الحساب";
//                 if (typeof errs === "object" && errs !== null) {
//                     const k = Object.keys(errs)[0];
//                     const v = errs[k];
//                     firstError = Array.isArray(v) ? v[0] : String(v);
//                 }
//                 setSignupMsg(firstError);
//             }
//         } catch (err) {
//             console.error("Signup error:", err);
//             setSignupMsg("⚠️ حدث خطأ أثناء إنشاء الحساب");
//         } finally {
//             setIsSigningUp(false);
//         }
//     };

//     const userRoles = {
//         manager: {
//             title: "المدير العام",
//             icon: IoShield,
//             color: "from-white/20 to-white/5",
//             bgColor: "bg-white/10",
//             borderColor: "border-white/30",
//             badgeColor: "bg-white/15 text-white",
//             glowColor: "shadow-white/20",
//             gradient: "from-white/15 via-white/5 to-transparent",
//             emoji: "👑",
//             subtitle: "الاداره العليا",
//             email: "manager@example.com",
//         },
//         muhsin: {
//             title: "مدير إداري",
//             icon: FaUserTie,
//             color: "from-white/20 to-white/5",
//             bgColor: "bg-white/10",
//             borderColor: "border-white/30",
//             badgeColor: "bg-white/15 text-white",
//             glowColor: "shadow-white/20",
//             gradient: "from-white/15 via-white/5 to-transparent",
//             emoji: "📋",
//             subtitle: "إدارة العمليات",
//             email: "muhsin@brokercity.com",
//         },
//         ghada: {
//             title: "مدير الموارد البشرية",
//             icon: FaUsers,
//             color: "from-white/20 to-white/5",
//             bgColor: "bg-white/10",
//             borderColor: "border-white/30",
//             badgeColor: "bg-white/15 text-white",
//             glowColor: "shadow-white/20",
//             gradient: "from-white/15 via-white/5 to-transparent",
//             emoji: "👥",
//             subtitle: "الموارد البشرية",
//             email: "ghada@brokercity.com",
//         },
//         muhammed: {
//             title: "مدير التسويق",
//             icon: FaChartLine,
//             color: "from-white/20 to-white/5",
//             bgColor: "bg-white/10",
//             borderColor: "border-white/30",
//             badgeColor: "bg-white/15 text-white",
//             glowColor: "shadow-white/20",
//             gradient: "from-white/15 via-white/5 to-transparent",
//             emoji: "📈",
//             subtitle: "استراتيجية التسويق",
//             email: "muhammed@brokercity.com",
//         },
//         pro: {
//             title: "مدير العلاقات العامة",
//             icon: IoMegaphoneOutline,
//             color: "from-white/20 to-white/5",
//             bgColor: "bg-white/10",
//             borderColor: "border-white/30",
//             badgeColor: "bg-white/15 text-white",
//             glowColor: "shadow-white/20",
//             gradient: "from-white/15 via-white/5 to-transparent",
//             emoji: "📢",
//             subtitle: "اداره العلاقات العامة",
//             email: "brokercity71@gmail.com",
//         },
//         abubakr: {
//             title: "المستشار القانوني",
//             icon: FaBalanceScale,
//             color: "from-white/20 to-white/5",
//             bgColor: "bg-white/10",
//             borderColor: "border-white/30",
//             badgeColor: "bg-white/15 text-white",
//             glowColor: "shadow-white/20",
//             gradient: "from-white/15 via-white/5 to-transparent",
//             emoji: "⚖️",
//             subtitle: "الشؤون القانونية",
//             email: "abubakr@brokercity.com",
//         },
//     };

//     const particles = Array.from({ length: 20 }, (_, i) => ({
//         id: i,
//         size: Math.random() * 4 + 2,
//         x: Math.random() * 100,
//         y: Math.random() * 100,
//         duration: Math.random() * 20 + 10,
//         delay: Math.random() * 10,
//         opacity: Math.random() * 0.3 + 0.1,
//     }));

//     const sharedInputClass =
//         "w-full rounded-2xl border-b-2 border-[#a47d52] bg-white/10 backdrop-blur-md px-4 md:px-5 py-3 md:py-3 outline-none focus:ring-4 focus:ring-white/25 focus:border-white/60 text-white placeholder:text-white/45 transition-all duration-300 text-right text-sm md:text-base";

//     const renderRoleCard = (key, role, isManager = false) => {
//         const Icon = role.icon;

//         if (isManager) {
//             return (
//                 <button
//                     key={key}
//                     type="button"
//                     onClick={() => handleUserLogin(role.email)}
//                     className="
//                         relative w-full h-16 sm:h-20 md:h-18
//                         bg-gradient-to-r from-white/25 via-white/15 to-white/25
//                         bg-[length:200%_100%] hover:bg-[length:100%_100%]
//                         py-1.5 sm:py-2 px-2.5 sm:px-3 md:px-4 rounded-2xl
//                         transition-all duration-500 cursor-pointer
//                         shadow-lg hover:shadow-2xl hover:scale-[1.02]
//                         group overflow-hidden border-b-4 border-[#a47d52]
//                         hover:border-white/70 animate-gradient-x
//                         backdrop-blur-md
//                     "
//                 >
//                     <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/25 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
//                     <div className="absolute -inset-1 bg-white/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

//                     <div className="flex items-center gap-1.5 sm:gap-2 justify-between relative z-10 pointer-events-none h-full">
//                         <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5 min-w-0">
//                             <div className="relative shrink-0">
//                                 <div className="absolute -inset-1 bg-white/30 rounded-full blur-sm animate-pulse"></div>
//                                 <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full bg-white/25 border border-white/40 flex items-center justify-center relative">
//                                     <GiCrown className="text-white text-sm sm:text-base md:text-lg animate-pulse" />
//                                 </div>
//                             </div>

//                             <div className="text-right min-w-0">
//                                 <span className="font-bold text-[10px] sm:text-xs md:text-sm text-white block drop-shadow truncate">
//                                     {role.title}
//                                 </span>
//                                 <span className="text-[8px] md:text-[10px] text-white/70 block truncate">
//                                     {role.subtitle}
//                                 </span>
//                             </div>
//                         </div>

//                         <div className="flex items-center gap-1 sm:gap-2 shrink-0">
//                             <div className="px-1.5 sm:px-2 md:px-2.5 py-0.5 md:py-1 rounded-full bg-white/20 text-[8px] md:text-[10px] font-bold text-white border border-white/40 backdrop-blur-sm">
//                                 👑
//                             </div>
//                         </div>
//                     </div>
//                 </button>
//             );
//         }

//         return (
//             <button
//                 key={key}
//                 type="button"
//                 onClick={() => handleUserLogin(role.email)}
//                 className={`
//                     relative w-full h-16 sm:h-20 md:h-[73px]
//                     bg-gradient-to-r ${role.color}
//                     bg-[length:200%_100%] hover:bg-[length:100%_100%]
//                     py-1 px-2 md:px-3 rounded-2xl
//                     transition-all duration-500 cursor-pointer
//                     shadow-lg hover:shadow-2xl hover:scale-[1.02]
//                     group overflow-hidden
//                     border-b-4 border-[#a47d52]
//                     hover:border-white/60
//                     backdrop-blur-md
//                     animate-gradient-x
//                 `}
//             >
//                 <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
//                 <div className="absolute -inset-1 bg-white/15 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

//                 <div className="flex items-center gap-1.5 sm:gap-2 justify-between relative z-10 pointer-events-none h-full">
//                     <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
//                         <div
//                             className={`w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 rounded-full ${role.badgeColor} border border-white/30 flex items-center justify-center backdrop-blur-sm flex-shrink-0`}
//                         >
//                             <Icon className="text-white text-[10px] sm:text-xs md:text-sm" />
//                         </div>

//                         <div className="text-right flex flex-col gap-0 min-w-0">
//                             <span className="font-bold text-[9px] sm:text-[10px] md:text-xs text-white block drop-shadow leading-tight truncate">
//                                 {role.title}
//                             </span>
//                             <span className="text-[7px] md:text-[9px] text-white/70 leading-tight truncate">
//                                 {role.subtitle}
//                             </span>
//                         </div>
//                     </div>

//                     <div className="text-white text-xs sm:text-sm md:text-base flex-shrink-0">
//                         {role.emoji}
//                     </div>
//                 </div>
//             </button>
//         );
//     };

//     const LogoSection = () => (
//         <div className="flex flex-col items-center justify-center mb-4 sm:mb-5 md:mb-6 relative flex-shrink-0">
//             {/* ✅ Mobile-safe spacing — old `sm:mt-[400px]` pushed content off phones */}
//             <div
//                 className="
//                     flex flex-col justify-center md:flex md:flex-row md:justify-between
//                     items-center w-full gap-2 sm:gap-3
//                     mt-2 sm:mt-6 md:mt-[100px] lg:mt-16 xl:mt-[60px] 2xl:mt-0
//                 "
//             >
//                 <div className="relative group order-2 md:order-2 pointer-events-none">
//                     <img
//                         src={logo}
//                         alt="شعار بروكر سيتي"
//                         className="
//                             w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-8
//                             object-contain rounded-2xl
//                             mb-1 sm:mb-2 md:mb-0 md:ml-14
//                             relative z-10 shadow-2xl
//                             group-hover:ring-white/60
//                             transition-all duration-500
//                             group-hover:scale-105 scale-200 sm:scale-250 md:scale-300
//                         "
//                     />
//                 </div>

//                 <div className="text-center md:text-right relative order-1 md:order-1">
//                     <h1 className="text-lg sm:text-xl md:text-3xl lg:text-4xl font-extrabold text-white mb-1 drop-shadow-lg tracking-wide">
//                         بروكر سيتي العقارية
//                     </h1>

//                     <div className="flex items-center justify-center md:justify-end gap-2">
//                         <MdOutlineRealEstateAgent className="text-white/80 text-sm sm:text-base md:text-lg" />
//                         <div className="w-10 sm:w-12 md:w-16 h-0.5 bg-gradient-to-l from-white/80 to-transparent"></div>
//                     </div>
//                 </div>
//             </div>

//             <div className="flex items-center justify-between w-full mt-3 sm:mt-4 md:mt-5">
//                 <div className="flex items-center gap-2">
//                     <p className="text-white/85 text-[10px] sm:text-xs md:text-sm font-light">
//                         منصة عقارية متكاملة
//                     </p>
//                     <div className="flex gap-1">
//                         {[...Array(3)].map((_, i) => (
//                             <span
//                                 key={i}
//                                 className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-white/80 animate-pulse"
//                                 style={{ animationDelay: `${i * 0.3}s` }}
//                             ></span>
//                         ))}
//                     </div>
//                 </div>

//                 <button
//                     type="button"
//                     className="
//                         flex flex-row items-center gap-1 sm:gap-1.5
//                         px-2 sm:px-2.5 md:px-3 py-1 md:py-1.5
//                         rounded-full bg-white/10
//                         hover:bg-white/20 transition-colors
//                         duration-300 cursor-pointer
//                         border border-white/30
//                         hover:border-white/60 hover:shadow-lg
//                         group relative overflow-hidden backdrop-blur-md
//                         select-none
//                     "
//                     onClick={() => navigate("/login")}
//                     aria-label="Switch to English"
//                     style={{ pointerEvents: "auto" }}
//                 >
//                     <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none"></div>
//                     <FaLanguage className="text-white w-3 h-3 sm:w-3.5 sm:h-3.5 relative z-10 pointer-events-none" />
//                     <p className="text-white text-[10px] sm:text-xs md:text-sm font-medium m-0 p-0 relative z-10 pointer-events-none">
//                         EN
//                     </p>
//                     <span className="text-white/80 text-[10px] sm:text-xs relative z-10 pointer-events-none">
//                         ←
//                     </span>
//                 </button>
//             </div>
//         </div>
//     );

//     return (
//         // ✅ min-h-screen on mobile so content can scroll; fixed viewport only from lg up
//         <div
//             dir="rtl"
//             className="w-full min-h-screen lg:h-screen lg:max-h-screen flex flex-col lg:flex-row items-center justify-center p-2 sm:p-3 md:p-4 lg:p-8 bg-slate-900 relative lg:overflow-hidden"
//         >
//             <div
//                 className="absolute inset-0 z-[1] bg-cover bg-center bg-no-repeat"
//                 style={{ backgroundImage: `url(${background})` }}
//             />
//             <div className="absolute inset-0 z-[1] bg-gradient-to-br from-black/75 via-black/30 to-black/75"></div>

//             <div className="absolute inset-0 z-[2] overflow-hidden pointer-events-none">
//                 {particles.map((p) => (
//                     <div
//                         key={p.id}
//                         className="absolute rounded-full bg-white/20"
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

//             <div className="absolute top-10 right-10 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-pulse-slow hidden 2xl:block z-[2] pointer-events-none"></div>
//             <div className="absolute bottom-10 left-10 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse-slow delay-1500 hidden 2xl:block z-[2] pointer-events-none"></div>
//             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-white/5 rounded-full blur-3xl animate-pulse-slow delay-750 hidden 2xl:block z-[2] pointer-events-none"></div>

//             <div className="absolute top-1/4 right-1/4 animate-float-slow opacity-20 text-8xl hidden 2xl:block z-[2] pointer-events-none">💎</div>
//             <div className="absolute bottom-1/4 right-1/4 animate-float-slow-delay opacity-20 text-8xl hidden 2xl:block z-[2] pointer-events-none">✨</div>

//             <div className="relative z-10 w-full max-w-7xl flex flex-col lg:flex-row items-center justify-center gap-4 sm:gap-6 lg:gap-12 2xl:gap-20 lg:h-full lg:max-h-full lg:overflow-hidden">
//                 {/* ✅ Form card — scrollable content on mobile, height-constrained only on lg+ */}
//                 <div className="relative w-full max-w-lg lg:max-w-xl xl:max-w-2xl flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden bg-transparent backdrop-blur-2xl backdrop-saturate-150 border border-white/30 shadow-[0_30px_80px_rgba(0,0,0,0.4)] transition-all duration-500 hover:shadow-[0_40px_100px_rgba(255,255,255,0.15)] animate-scale-in lg:order-1 lg:max-h-[92vh] no-scrollbar">
//                     <div className="h-1 sm:h-1.5 bg-gradient-to-r from-[#a47d52] via-white to-[#8a6a44] relative overflow-hidden flex-shrink-0">
//                         <div className="absolute inset-0 bg-gradient-to-r from-[#d4a574] via-white to-[#b88d63] animate-shimmer pointer-events-none"></div>
//                     </div>

//                     <div className="w-full bg-transparent px-3 sm:px-5 md:px-8 lg:px-10 pt-4 sm:pt-6 md:pt-8 lg:pt-10 pb-4 sm:pb-5 md:pb-7 lg:pb-8 flex flex-col justify-center relative lg:overflow-y-auto no-scrollbar lg:flex-1">
//                         <div className="absolute top-0 left-0 w-32 h-32 overflow-hidden opacity-10 pointer-events-none">
//                             <div className="w-full h-full bg-gradient-to-br from-white to-transparent transform rotate-45 -translate-x-8 -translate-y-8"></div>
//                         </div>
//                         <div className="absolute bottom-0 right-0 w-32 h-32 overflow-hidden opacity-10 pointer-events-none">
//                             <div className="w-full h-full bg-gradient-to-tl from-white to-transparent transform rotate-45 translate-x-8 translate-y-8"></div>
//                         </div>

//                         <LogoSection />

//                         {view === "login" && (
//                             <>
//                                 {!loginMode && (
//                                     <div className="mb-3 md:mb-4 flex-shrink-0">
//                                         <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-2.5 md:mb-3">
//                                             <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/40"></div>
//                                             <div className="flex items-center gap-1.5 sm:gap-2">
//                                                 <IoSparkles className="text-white/90 text-[10px] sm:text-xs md:text-sm" />
//                                                 <span className="text-[9px] sm:text-[10px] md:text-xs text-white font-medium tracking-wider">
//                                                     الاداره
//                                                 </span>
//                                                 <IoSparkles className="text-white/90 text-[10px] sm:text-xs md:text-sm" />
//                                             </div>
//                                             <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/40"></div>
//                                         </div>

//                                         <div className="flex flex-col gap-1.5 sm:gap-2 md:gap-2.5">
//                                             <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:gap-2.5">
//                                                 {renderRoleCard("manager", userRoles.manager, true)}
//                                                 {renderRoleCard("muhsin", userRoles.muhsin)}
//                                             </div>

//                                             <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:gap-2.5">
//                                                 {Object.entries(userRoles)
//                                                     .filter(([key]) => !["manager", "muhsin"].includes(key))
//                                                     .map(([key, role]) => renderRoleCard(key, role))}
//                                             </div>
//                                         </div>
//                                     </div>
//                                 )}

//                                 {loginMode && (
//                                     <div className="mb-3 md:mb-4 rounded-2xl bg-white/10 border border-white/30 px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 md:py-3.5 text-center relative overflow-hidden shadow-inner flex-shrink-0 backdrop-blur-md">
//                                         <div className="absolute inset-0 bg-gradient-to-r from-white/5 via-transparent to-white/5 pointer-events-none"></div>
//                                         <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer pointer-events-none"></div>

//                                         <div className="relative z-10">
//                                             <div className="flex items-center justify-center gap-1.5 sm:gap-2 md:gap-3 flex-wrap">
//                                                 <div className="flex items-center gap-1 md:gap-2">
//                                                     <span className="text-[9px] sm:text-[10px] md:text-xs text-white/75">
//                                                         المستخدم:
//                                                     </span>
//                                                     <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse"></div>
//                                                 </div>

//                                                 <span className="text-[10px] sm:text-xs md:text-sm font-bold text-white max-w-[55vw] sm:max-w-none truncate" dir="ltr">
//                                                     {loginMode}
//                                                 </span>

//                                                 <div className="w-px h-3 md:h-4 bg-white/30"></div>

//                                                 <div className="flex items-center gap-1">
//                                                     <IoSparkles className="text-white/80 text-[9px] md:text-xs" />
//                                                     <span className="text-[8px] md:text-[10px] text-green-400">
//                                                         متصل
//                                                     </span>
//                                                 </div>
//                                             </div>

//                                             {isLoggingIn && (
//                                                 <div className="flex items-center justify-center gap-2 mt-1">
//                                                     <svg
//                                                         className="animate-spin h-3 w-3 md:h-3.5 md:w-3.5 text-white"
//                                                         xmlns="http://www.w3.org/2000/svg"
//                                                         fill="none"
//                                                         viewBox="0 0 24 24"
//                                                     >
//                                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                                     </svg>
//                                                     <p className="text-[9px] sm:text-[10px] md:text-xs text-white font-medium">
//                                                         جاري تسجيل الدخول...
//                                                     </p>
//                                                 </div>
//                                             )}
//                                         </div>
//                                     </div>
//                                 )}

//                                 <form onSubmit={handleSubmit} autoComplete="off" className="space-y-2.5 sm:space-y-3 md:space-y-4 flex-1">
//                                     {!loginMode && (
//                                         <div className="flex-shrink-0">
//                                             <label className="block text-[11px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
//                                                 <span className="flex items-center gap-1.5 sm:gap-2">
//                                                     <FaEnvelope className="text-white/80 text-[10px] md:text-xs" />
//                                                     البريد الإلكتروني
//                                                 </span>
//                                             </label>

//                                             <div className="relative group">
//                                                 <input
//                                                     name="email"
//                                                     type="email"
//                                                     value={form.email}
//                                                     onChange={handleChange}
//                                                     placeholder="أدخل البريد الإلكتروني"
//                                                     required
//                                                     autoComplete="off"
//                                                     className={sharedInputClass + " pl-10 sm:pl-11 md:pl-12 group-hover:border-white/50"}
//                                                 />

//                                                 <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-white/50 group-focus-within:text-white transition-colors duration-300 pointer-events-none">
//                                                     <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
//                                                     </svg>
//                                                 </div>
//                                             </div>
//                                         </div>
//                                     )}

//                                     <div className="flex-shrink-0">
//                                         <label className="block text-[11px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
//                                             <span className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
//                                                 <FaShieldAlt className="text-white/80 text-[10px] md:text-xs" />
//                                                 كلمة المرور
//                                                 {loginMode && (
//                                                     <span className="text-[8px] sm:text-[9px] md:text-xs text-white/90 mr-1 sm:mr-2 font-normal bg-white/15 border border-white/25 px-2 py-0.5 rounded-full">
//                                                         دخول تلقائي
//                                                     </span>
//                                                 )}
//                                             </span>
//                                         </label>

//                                         <div className="relative group">
//                                             <input
//                                                 ref={passwordRef}
//                                                 name="password"
//                                                 type={showPassword ? "text" : "password"}
//                                                 value={form.password}
//                                                 onChange={handleChange}
//                                                 onKeyDown={handleKeyDown}
//                                                 onFocus={() => setIsFocused(true)}
//                                                 onBlur={() => setIsFocused(false)}
//                                                 placeholder="أدخل كلمة المرور"
//                                                 required
//                                                 disabled={isLoggingIn}
//                                                 autoComplete="new-password"
//                                                 className={`
//                                                     w-full rounded-2xl border-b-2
//                                                     ${form.password.length >= 4 && !isLoggingIn
//                                                         ? "border-emerald-300/60 bg-emerald-500/10"
//                                                         : form.password.length > 0 && form.password.length < 4
//                                                         ? "border-yellow-300/60 bg-yellow-500/10"
//                                                         : "border-[#a47d52] bg-white/10"}
//                                                     backdrop-blur-md px-4 md:px-5 py-3 md:py-3 pl-10 sm:pl-11 md:pl-12
//                                                     outline-none focus:ring-4 focus:ring-white/25 focus:border-white/60
//                                                     transition-all duration-300 text-white placeholder:text-white/45
//                                                     disabled:opacity-60 disabled:cursor-not-allowed
//                                                     group-hover:border-white/50 text-right text-sm md:text-base
//                                                 `}
//                                             />

//                                             {form.password.length > 0 && (
//                                                 <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 pointer-events-none">
//                                                     <div className={`w-2 h-2 rounded-full ${form.password.length >= 4 ? "bg-emerald-400 animate-pulse" : "bg-yellow-400"}`}></div>
//                                                 </div>
//                                             )}

//                                             <button
//                                                 type="button"
//                                                 onClick={() => setShowPassword((prev) => !prev)}
//                                                 className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer transition-all duration-300 p-2 rounded-xl hover:bg-white/10 hover:scale-110"
//                                                 aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
//                                                 disabled={isLoggingIn}
//                                             >
//                                                 {showPassword ? <FaEyeSlash size={14} className="md:w-[18px] md:h-[18px]" /> : <FaEye size={14} className="md:w-[18px] md:h-[18px]" />}
//                                             </button>

//                                             {isFocused && (
//                                                 <div className="absolute -inset-0.5 bg-gradient-to-r from-white/20 to-white/10 rounded-2xl blur-sm -z-10 animate-pulse pointer-events-none"></div>
//                                             )}
//                                         </div>

//                                         {loginMode && form.password.length === 0 && (
//                                             <p className="text-[10px] md:text-xs text-white/60 mt-2 flex items-center gap-1.5">
//                                                 <span className="text-base md:text-lg">🔑</span>
//                                                 أدخل كلمة المرور للدخول التلقائي
//                                             </p>
//                                         )}
//                                         {loginMode && form.password.length > 0 && form.password.length < 4 && (
//                                             <p className="text-[10px] md:text-xs text-yellow-200 mt-2 flex items-center gap-1.5">
//                                                 <span className="text-base md:text-lg">⚠️</span>
//                                                 كلمة المرور قصيرة جداً (الحد الأدنى 4 أحرف)
//                                             </p>
//                                         )}
//                                         {loginMode && form.password.length >= 4 && (
//                                             <p className="text-[10px] md:text-xs text-emerald-200 mt-2 flex items-center gap-1.5 animate-pulse">
//                                                 <span className="text-base md:text-lg">✅</span>
//                                                 كلمة المرور جاهزة - الدخول التلقائي مفعل
//                                             </p>
//                                         )}
//                                     </div>

//                                     <button type="submit" disabled={isLoggingIn} className="sr-only" aria-hidden="true" tabIndex={-1}>
//                                         Sign In
//                                     </button>

//                                     {isLoggingIn && (
//                                         <div className="relative mt-2 w-full rounded-2xl overflow-hidden bg-white/10 border border-white/30 px-3 sm:px-5 md:px-6 py-2.5 sm:py-3 md:py-3.5 animate-slide-down flex-shrink-0 backdrop-blur-md">
//                                             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full animate-shimmer pointer-events-none"></div>
//                                             <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-3">
//                                                 <div className="relative shrink-0">
//                                                     <div className="absolute -inset-1.5 bg-white/25 rounded-full blur-md animate-pulse"></div>
//                                                     <svg className="relative animate-spin h-5 w-5 md:h-6 md:w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                                     </svg>
//                                                 </div>
//                                                 <div className="flex flex-col text-right">
//                                                     <span className="text-[11px] sm:text-xs md:text-sm font-bold text-white">
//                                                         تمت عملية تسجيل الدخول بنجاح
//                                                     </span>
//                                                     <span className="text-[9px] md:text-[10px] text-white/60">
//                                                         Please wait a moment
//                                                     </span>
//                                                 </div>
//                                                 <div className="flex gap-1">
//                                                     {[0, 1, 2].map((i) => (
//                                                         <span key={i} className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-white animate-pulse" style={{ animationDelay: `${i * 0.2}s` }}></span>
//                                                     ))}
//                                                 </div>
//                                             </div>
//                                         </div>
//                                     )}
//                                 </form>

//                                 {loginMode && (
//                                     <button
//                                         type="button"
//                                         onClick={handleNormalLogin}
//                                         disabled={isLoggingIn}
//                                         className="w-full mt-2.5 sm:mt-3 md:mt-4 text-[11px] sm:text-xs md:text-sm text-white/90 hover:text-white transition-all duration-300 cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed py-2.5 md:py-2.5 rounded-xl hover:bg-white/10 hover:scale-[1.02] border border-white/20 hover:border-white/40 flex items-center justify-center gap-2 flex-shrink-0"
//                                     >
//                                         <span>→</span>
//                                         العودة إلى تسجيل الدخول العادي
//                                     </button>
//                                 )}

//                                 {msg && (
//                                     <div className={`mt-2.5 sm:mt-3 md:mt-4 rounded-2xl px-3 sm:px-5 md:px-6 py-2.5 sm:py-3 md:py-3.5 text-center border-2 animate-slide-down backdrop-blur-md ${msg.includes("✅") ? "bg-emerald-500/15 border-emerald-300/50 text-emerald-100" : "bg-amber-500/15 border-amber-300/50 text-amber-100"} flex items-center gap-2 justify-center flex-shrink-0`}>
//                                         <p className="text-[11px] sm:text-xs md:text-sm font-medium">{msg}</p>
//                                     </div>
//                                 )}

//                                 {!loginMode && (
//                                     <div className="mt-2.5 sm:mt-3 md:mt-4 text-center text-[11px] sm:text-xs md:text-sm flex-shrink-0">
//                                         <span className="text-white/70">ليس لديك حساب؟</span>
//                                         <button
//                                             type="button"
//                                             onClick={() => {
//                                                 setView("signup");
//                                                 setMsg("");
//                                                 setSignupMsg("");
//                                             }}
//                                             className="mr-1 sm:mr-2 font-semibold text-white hover:text-white/80 transition-all duration-300 underline-offset-4 hover:underline hover:scale-105 inline-block cursor-pointer bg-transparent border-none p-0"
//                                         >
//                                             <span className="ml-1">✨</span>
//                                             إنشاء حساب جديد
//                                         </button>
//                                     </div>
//                                 )}
//                             </>
//                         )}

//                         {view === "signup" && (
//                             <>
//                                 <div className="mb-3 sm:mb-4 text-center flex-shrink-0">
//                                     <h2 className="text-base sm:text-lg md:text-2xl font-extrabold text-white mb-1">
//                                         إنشاء حساب جديد
//                                     </h2>
//                                     <p className="text-[11px] sm:text-xs md:text-sm text-white/70">
//                                         أدخل بياناتك للانضمام إلى المنصة
//                                     </p>
//                                 </div>

//                                 <form onSubmit={handleSignupSubmit} autoComplete="off" className="space-y-2.5 sm:space-y-3 md:space-y-4 flex-1">
//                                     <div>
//                                         <label className="block text-[11px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
//                                             <span className="flex items-center gap-1.5 sm:gap-2">
//                                                 <FaUser className="text-white/80 text-[10px] md:text-xs" />
//                                                 اسم المستخدم
//                                             </span>
//                                         </label>
//                                         <input
//                                             name="username"
//                                             type="text"
//                                             value={signupForm.username}
//                                             onChange={handleSignupChange}
//                                             placeholder="أدخل اسم المستخدم"
//                                             required
//                                             disabled={isSigningUp}
//                                             autoComplete="off"
//                                             className={sharedInputClass}
//                                         />
//                                     </div>

//                                     <div>
//                                         <label className="block text-[11px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
//                                             <span className="flex items-center gap-1.5 sm:gap-2">
//                                                 <FaEnvelope className="text-white/80 text-[10px] md:text-xs" />
//                                                 البريد الإلكتروني
//                                             </span>
//                                         </label>
//                                         <input
//                                             name="email"
//                                             type="email"
//                                             value={signupForm.email}
//                                             onChange={handleSignupChange}
//                                             placeholder="example@brokercity.com"
//                                             required
//                                             disabled={isSigningUp}
//                                             autoComplete="off"
//                                             className={sharedInputClass}
//                                         />
//                                     </div>

//                                     <div>
//                                         <label className="block text-[11px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
//                                             <span className="flex items-center gap-1.5 sm:gap-2">
//                                                 <FaShieldAlt className="text-white/80 text-[10px] md:text-xs" />
//                                                 كلمة المرور
//                                             </span>
//                                         </label>
//                                         <div className="relative">
//                                             <input
//                                                 name="password"
//                                                 type={showSignupPassword ? "text" : "password"}
//                                                 value={signupForm.password}
//                                                 onChange={handleSignupChange}
//                                                 placeholder="8 أحرف على الأقل"
//                                                 required
//                                                 minLength={8}
//                                                 disabled={isSigningUp}
//                                                 autoComplete="new-password"
//                                                 className={sharedInputClass + " pl-10 sm:pl-11 md:pl-12"}
//                                             />
//                                             <button
//                                                 type="button"
//                                                 onClick={() => setShowSignupPassword((p) => !p)}
//                                                 className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer transition-all duration-300 p-2 rounded-xl hover:bg-white/10"
//                                                 aria-label="إظهار/إخفاء كلمة المرور"
//                                                 disabled={isSigningUp}
//                                             >
//                                                 {showSignupPassword ? <FaEyeSlash size={14} className="md:w-[18px] md:h-[18px]" /> : <FaEye size={14} className="md:w-[18px] md:h-[18px]" />}
//                                             </button>
//                                         </div>
//                                     </div>

//                                     <div>
//                                         <label className="block text-[11px] sm:text-xs md:text-sm font-medium text-white/90 mb-1.5 sm:mb-2">
//                                             <span className="flex items-center gap-1.5 sm:gap-2">
//                                                 <FaShieldAlt className="text-white/80 text-[10px] md:text-xs" />
//                                                 تأكيد كلمة المرور
//                                             </span>
//                                         </label>
//                                         <input
//                                             name="password2"
//                                             type="password"
//                                             value={signupForm.password2}
//                                             onChange={handleSignupChange}
//                                             placeholder="أعد كتابة كلمة المرور"
//                                             required
//                                             minLength={8}
//                                             disabled={isSigningUp}
//                                             autoComplete="new-password"
//                                             className={sharedInputClass}
//                                         />
//                                     </div>

//                                     {/* ✅ Blue theme button on mobile/tablet (matches app theme) */}
//                                     <button
//                                         type="submit"
//                                         disabled={isSigningUp}
//                                         className="w-full mt-2 py-3 rounded-2xl bg-[#1e3a8a] hover:bg-[#172554] text-white font-extrabold text-xs sm:text-sm md:text-base transition-all duration-300 hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-md"
//                                     >
//                                         {isSigningUp ? (
//                                             <>
//                                                 <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                                                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                                                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                                                 </svg>
//                                                 جاري إنشاء الحساب...
//                                             </>
//                                         ) : (
//                                             <>
//                                                 <span>✨</span>
//                                                 إنشاء الحساب
//                                             </>
//                                         )}
//                                     </button>

//                                     {signupMsg && (
//                                         <div className={`mt-2.5 sm:mt-3 rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-center border-2 backdrop-blur-md text-[11px] sm:text-xs md:text-sm animate-slide-down ${signupMsg.includes("✅") ? "bg-emerald-500/15 border-emerald-300/50 text-emerald-100" : "bg-amber-500/15 border-amber-300/50 text-amber-100"}`}>
//                                             {signupMsg}
//                                         </div>
//                                     )}
//                                 </form>

//                                 <button
//                                     type="button"
//                                     onClick={() => {
//                                         setView("login");
//                                         setSignupMsg("");
//                                     }}
//                                     disabled={isSigningUp}
//                                     className="w-full mt-2.5 sm:mt-3 text-[11px] sm:text-xs md:text-sm text-white/90 hover:text-white transition-all duration-300 cursor-pointer font-medium py-2.5 md:py-2.5 rounded-xl hover:bg-white/10 hover:scale-[1.02] border border-white/20 hover:border-white/40 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
//                                 >
//                                     <span>→</span>
//                                     العودة إلى تسجيل الدخول
//                                 </button>
//                             </>
//                         )}
//                     </div>

//                     <div className="h-1 sm:h-1.5 bg-gradient-to-r from-[#d4a574] via-white to-[#b88d63] relative overflow-hidden flex-shrink-0">
//                         <div className="absolute inset-0 bg-gradient-to-r from-[#8a6a44] via-white/60 to-transparent animate-shimmer pointer-events-none"></div>
//                     </div>
//                 </div>

//                 {/* Desktop-only marketing column — unchanged */}
//                 <div
//                     dir="rtl"
//                     className="hidden lg:flex flex-col items-center justify-center text-white px-6 xl:px-10 2xl:px-14 lg:order-2 flex-shrink-0"
//                     style={{ animation: "fadeInUp 0.8s ease-out both", animationDelay: "50ms" }}
//                 >
//                     <div className="relative">
//                         <div className="absolute -inset-6 bg-white/5 rounded-full blur-3xl animate-pulse-slow pointer-events-none"></div>
//                         <img
//                             src={logo}
//                             alt="بروكر سيتي"
//                             className="relative w-32 xl:w-40 2xl:w-48 h-auto mb-6 xl:mb-8 2xl:mb-10 drop-shadow-2xl transition-transform duration-500 hover:scale-105 scale-220 rounded-2xl"
//                         />
//                     </div>

//                     <h1 className="text-3xl xl:text-4xl 2xl:text-5xl font-extrabold text-center mb-3 xl:mb-4 drop-shadow-lg tracking-wide">
//                         بروكر سيتي العقارية
//                     </h1>

//                     <div className="w-24 h-0.5 bg-gradient-to-r from-[#b88d63] via-white/80 to-[#b88d63] mb-4 xl:mb-5"></div>

//                     <p className="text-base xl:text-lg 2xl:text-xl text-center text-white/85 leading-relaxed max-w-md">
//                         منصتك العقارية الرقمية المتكاملة
//                     </p>

//                     <div className="mt-8 xl:mt-10 2xl:mt-12 grid grid-cols-3 gap-5 xl:gap-6 2xl:gap-8 w-full max-w-md xl:max-w-lg">
//                         {[
//                             { Icon: IoBusiness, label: "العقارات" },
//                             { Icon: IoPeople, label: "العملاء" },
//                             { Icon: FaTasks, label: "الإدارة" },
//                         ].map(({ Icon, label }, i) => (
//                             <div
//                                 key={label}
//                                 style={{ animation: "fadeInUp 0.6s ease-out both", animationDelay: `${300 + i * 120}ms` }}
//                                 className="bg-white/10 backdrop-blur-md rounded-sm p-5 xl:p-7 2xl:p-8 text-center border border-white/25 transition-all duration-500 hover:bg-white/20 hover:border-white/50 hover:-translate-y-1.5 hover:shadow-[0_15px_40px_-10px_rgba(255,255,255,0.35)] cursor-default border-b-5 group"
//                             >
//                                 <Icon className="text-2xl xl:text-3xl 2xl:text-4xl mx-auto mb-2 xl:mb-3 text-white/95 transition-all duration-300 group-hover:scale-110 group-hover:text-white" />
//                                 <span className="text-xs xl:text-sm text-white/90 font-medium">{label}</span>
//                             </div>
//                         ))}
//                     </div>
//                 </div>
//             </div>

//             {/* ✅ Footer — in-flow on mobile so it can't overlap the card; absolute only from lg up */}
//             <div className="lg:absolute lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2 mt-4 lg:mt-0 flex flex-col items-center gap-1 md:gap-1.5 z-10">
//                 <p className="text-white/30 text-[9px] md:text-xs tracking-wider">
//                     © {new Date().getFullYear()} بروكر سيتي العقارية
//                 </p>
//                 <div className="flex gap-1">
//                     <span className="w-1 h-1 rounded-full bg-white/20"></span>
//                     <span className="w-1 h-1 rounded-full bg-white/20"></span>
//                     <span className="w-1 h-1 rounded-full bg-white/20"></span>
//                 </div>
//             </div>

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
//                 @keyframes float-slow {
//                     0%, 100% { transform: translateY(0px) rotate(0deg); }
//                     50% { transform: translateY(-30px) rotate(-5deg); }
//                 }
//                 @keyframes float-slow-delay {
//                     0%, 100% { transform: translateY(0px) rotate(0deg); }
//                     50% { transform: translateY(-25px) rotate(5deg); }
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
//                 @keyframes gradient-x {
//                     0% { background-position: 0% 50%; }
//                     50% { background-position: 100% 50%; }
//                     100% { background-position: 0% 50%; }
//                 }
//                 .animate-float-slow { animation: float-slow 20s ease-in-out infinite; }
//                 .animate-float-slow-delay { animation: float-slow-delay 25s ease-in-out infinite; }
//                 .animate-pulse-slow { animation: pulse-slow 4s ease-in-out infinite; }
//                 .animate-shimmer { animation: shimmer 3s ease-in-out infinite; }
//                 .animate-scale-in { animation: scale-in 0.6s ease-out; }
//                 .animate-slide-down { animation: slide-down 0.4s ease-out; }
//                 .animate-gradient-x { background-size: 200% 100%; animation: gradient-x 3s ease-in-out infinite; }
//                 .delay-1500 { animation-delay: 1.5s; }
//                 .delay-750 { animation-delay: 0.75s; }
//                 .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
//                 .no-scrollbar::-webkit-scrollbar { display: none; }
//             `}</style>
//         </div>
//     );
// }

// export default Login;

