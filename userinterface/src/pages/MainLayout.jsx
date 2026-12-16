import { useState, useCallback } from "react";
import { Outlet } from "react-router-dom";

// ✅ Import Arabic Components
import NavbarAr from "../components/ar/shared/Navbar";
import SidebarAr from "../components/ar/shared/Sidebar";

// ✅ Import English Components (Adjust paths if your folders differ)
import NavbarEn from "../components/en/shared/Navbar";
import SidebarEn from "../components/en/shared/Sidebar";

import bgImage from '../assets/images/background1.jpeg';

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
        </div>
    );
};

export default MainLayout;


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
    
//     const marginClass = sidebarExpanded 
//         ? (isRTL ? "mr-64" : "ml-64") 
//         : (isRTL ? "mr-16 sm:mr-14 md:mr-16" : "ml-16 sm:ml-14 md:ml-16");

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

//                 {/* Selected Page */}
//                 <main className="pt-12 p-4">
//                     <Outlet />
//                 </main>
//             </div>
//         </div>
//     );
// };

// export default MainLayout;


