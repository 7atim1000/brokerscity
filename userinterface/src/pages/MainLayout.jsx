import { useState, useCallback } from "react";
import { Outlet } from "react-router-dom";

// ✅ Import Arabic Components
import NavbarAr from "../components/ar/shared/Navbar";
import SidebarAr from "../components/ar/shared/Sidebar";

// ✅ Import English Components (Adjust paths if your folders differ)
import NavbarEn from "../components/en/shared/Navbar";
import SidebarEn from "../components/en/shared/Sidebar";

import bgImage from '../assets/images/background1.jpeg';

/* ============================================================
   Animated hero waves (decorative, hidden for reduced-motion users)
   Each layer: outer div bobs up/down, inner svg drifts sideways.
   The path is two identical periods wide, so the drift loops seamlessly.
============================================================ */
// open wave line (stroke)
const waveLine = (amp, base = 110) =>
    `M0 ${base} Q180 ${base - amp} 360 ${base} T720 ${base} T1080 ${base} T1440 ${base} ` +
    `T1800 ${base} T2160 ${base} T2520 ${base} T2880 ${base}`;
// same line closed to the bottom (fill)
const waveArea = (amp, base = 110) => `${waveLine(amp, base)} V260 H0 Z`;

const WAVE_LAYERS = [
    // amp = wave height, drift/bob = seconds, rev = drift direction
    { amp: 70, top: "0%",  drift: 38, bob: 7,  delay: 0,  fill: "rgba(255,255,255,0.10)", stroke: "rgba(255,255,255,0.35)", rev: false },
    { amp: 90, top: "14%", drift: 30, bob: 9,  delay: -2, fill: "rgba(164,125,82,0.20)",  stroke: "rgba(212,165,116,0.55)", rev: true  },
    { amp: 60, top: "28%", drift: 24, bob: 6,  delay: -4, fill: "rgba(255,255,255,0.09)", stroke: "rgba(255,255,255,0.28)", rev: false },
    { amp: 80, top: "42%", drift: 46, bob: 11, delay: -1, fill: "rgba(138,106,68,0.22)",  stroke: "rgba(184,141,99,0.45)",  rev: true  },
];

function HeroWaves() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-0 h-64 overflow-hidden opacity-65 motion-reduce:hidden sm:h-96 md:h-[28rem]"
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

const MainLayout = ({ lang = "ar" }) => {
    const [sidebarExpanded, setSidebarExpanded] = useState(false);

    // ✅ Dynamically determine direction and margin classes
    const isRTL = lang === "ar";
    const dirAttr = isRTL ? "rtl" : "ltr";

    // ✅ MOBILE-FIRST margin:
    //    - Mobile (< lg): 0 margin (sidebar is overlay drawer → takes no space)
    //    - Desktop (lg+): sidebar margin appears (mr-16 when collapsed / mr-64 when expanded)
    //
    // In Tailwind: `mr-0 lg:mr-16` = 0 on mobile, 16 (4rem) at lg+
    const marginClass = sidebarExpanded
        ? (isRTL ? "mr-0 lg:mr-64" : "ml-0 lg:ml-64")
        : (isRTL ? "mr-0 lg:mr-16 xl:mr-14 2xl:mr-16" : "ml-0 lg:ml-16 xl:ml-14 2xl:ml-16");

    const handleSidebarHover = useCallback((expanded) => {
        setSidebarExpanded(expanded);
    }, []);

    return (
        <div dir={dirAttr} className="relative min-h-screen">

            {/* ===== FIXED BACKGROUND LAYER ===== */}
            <div
                className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
                style={{
                    backgroundImage: `url(${bgImage})`,
                }}
            />

            {/* ===== OPTIONAL TRANSPARENT OVERLAY ===== */}
            <div className="fixed inset-0 -z-10 bg-black/40 backdrop-blur-sm" />

            {/* ===== ANIMATED WAVES (decorative, behind the content) ===== */}
            <HeroWaves />

            {/* ===== CONDITIONAL SIDEBAR ===== */}
            {lang === "ar" ? (
                <SidebarAr onHoverChange={handleSidebarHover} lang={lang} />
            ) : (
                <SidebarEn onHoverChange={handleSidebarHover} lang={lang} />
            )}

            {/* Main Content Area */}
            <div
                className={`
                    relative
                    w-full
                    transition-all
                    duration-300
                    ease-in-out
                    ${marginClass}
                `}
            >
                {/* ===== CONDITIONAL NAVBAR ===== */}
                {lang === "ar" ? (
                    <NavbarAr lang={lang} />
                ) : (
                    <NavbarEn lang={lang} />
                )}

                {/* Selected Page — ✅ full-width on mobile, padded on all screens */}
                <main className="pt-12 px-3 sm:px-4 lg:p-4 w-full">
                    <Outlet />
                </main>
            </div>

            {/* Wave keyframes */}
            <style>{`
                @keyframes wave-drift {
                    from { transform: translateX(0); }
                    to   { transform: translateX(-50%); }
                }
                @keyframes wave-bob {
                    0%, 100% { transform: translateY(0px); }
                    50%      { transform: translateY(-18px); }
                }
            `}</style>
        </div>
    );
};

export default MainLayout;
//BC-S-L176  Ccommerial, Resedential 


// import { useState, useCallback } from "react";
// import { Outlet } from "react-router-dom";

// // ✅ Import Arabic Components
// import NavbarAr from "../components/ar/shared/Navbar";
// import SidebarAr from "../components/ar/shared/Sidebar";

// // ✅ Import English Components (Adjust paths if your folders differ)
// import NavbarEn from "../components/en/shared/Navbar";
// import SidebarEn from "../components/en/shared/Sidebar";

// import bgImage from '../assets/images/background1.jpeg';

// const MainLayout = ({ lang = "ar" }) => {
//     const [sidebarExpanded, setSidebarExpanded] = useState(false);

//     // ✅ Dynamically determine direction and margin classes
//     const isRTL = lang === "ar";
//     const dirAttr = isRTL ? "rtl" : "ltr";

//     // ✅ MOBILE-FIRST margin:
//     //    - Mobile (< lg): 0 margin (sidebar is overlay drawer → takes no space)
//     //    - Desktop (lg+): sidebar margin appears (mr-16 when collapsed / mr-64 when expanded)
//     //
//     // In Tailwind: `mr-0 lg:mr-16` = 0 on mobile, 16 (4rem) at lg+
//     const marginClass = sidebarExpanded
//         ? (isRTL ? "mr-0 lg:mr-64" : "ml-0 lg:ml-64")
//         : (isRTL ? "mr-0 lg:mr-16 xl:mr-14 2xl:mr-16" : "ml-0 lg:ml-16 xl:ml-14 2xl:ml-16");

//     const handleSidebarHover = useCallback((expanded) => {
//         setSidebarExpanded(expanded);
//     }, []);

//     return (
//         <div dir={dirAttr} className="relative min-h-screen">

//             {/* ===== FIXED BACKGROUND LAYER ===== */}
//             <div
//                 className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
//                 style={{
//                     backgroundImage: `url(${bgImage})`,
//                 }}
//             />

//             {/* ===== OPTIONAL TRANSPARENT OVERLAY ===== */}
//             <div className="fixed inset-0 -z-10 bg-black/40 backdrop-blur-sm" />

//             {/* ===== CONDITIONAL SIDEBAR ===== */}
//             {lang === "ar" ? (
//                 <SidebarAr onHoverChange={handleSidebarHover} lang={lang} />
//             ) : (
//                 <SidebarEn onHoverChange={handleSidebarHover} lang={lang} />
//             )}

//             {/* Main Content Area */}
//             <div
//                 className={`
//                     relative
//                     w-full
//                     transition-all
//                     duration-300
//                     ease-in-out
//                     ${marginClass}
//                 `}
//             >
//                 {/* ===== CONDITIONAL NAVBAR ===== */}
//                 {lang === "ar" ? (
//                     <NavbarAr lang={lang} />
//                 ) : (
//                     <NavbarEn lang={lang} />
//                 )}

//                 {/* Selected Page — ✅ full-width on mobile, padded on all screens */}
//                 <main className="pt-12 px-3 sm:px-4 lg:p-4 w-full">
//                     <Outlet />
//                 </main>
//             </div>
//         </div>
//     );
// };

// export default MainLayout;


