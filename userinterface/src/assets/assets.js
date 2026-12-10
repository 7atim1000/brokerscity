import { BsCalendar2DateFill } from "react-icons/bs";
import { GrTransaction } from "react-icons/gr";
import { PiBankBold } from "react-icons/pi";
import { GiMoneyStack } from "react-icons/gi";
import { FaAmazonPay } from "react-icons/fa";
import { CiCircleList } from "react-icons/ci";

import { ImCalculator } from "react-icons/im";
import { CiCalculator2 } from "react-icons/ci";

import { CgTwilio } from "react-icons/cg";
import { FaWhatsapp } from "react-icons/fa";
import { RiDashboardFill } from "react-icons/ri";
import { SiGmail } from "react-icons/si";
import { FaRegBuilding } from "react-icons/fa";
import { FaUsers } from "react-icons/fa";
import { ImUsers } from "react-icons/im";
import { GiTempleGate } from "react-icons/gi";
import { FaCalculator } from "react-icons/fa6";
import { GrVmMaintenance } from "react-icons/gr";
import { TbBuildingCommunity } from "react-icons/tb";
import { RiConnectorFill } from "react-icons/ri";
import { BsBrowserEdge } from "react-icons/bs";
import { SiGooglechrome } from "react-icons/si";

import ChromeLogo from "../components/ar/shared/ChromeLogo";
import { MdOutlineMarkEmailUnread } from "react-icons/md";
import { MdLocalOffer } from "react-icons/md";

import { MdOutlineMonitor } from "react-icons/md";
import { FaUsersGear } from "react-icons/fa6";
import { RiCustomerService2Line } from "react-icons/ri";
import { VscCopilotInProgress } from "react-icons/vsc";
import { MdOutlineRealEstateAgent } from "react-icons/md";
import { TbBuildingSkyscraper } from "react-icons/tb";

import { FaIdCard } from "react-icons/fa6";

import { FaUserTie, FaBuilding } from "react-icons/fa"; 
import { GiArchiveRegister } from "react-icons/gi";

import DistributionIcon from "./DistributionIcon"; 

import { FaMapLocationDot } from "react-icons/fa6";

// function DistributionIcon({ className = "h-6 w-6" }) {
//   return (
//     <span className={`relative inline-block ${className}`}>
//       {/* back card 1 */}
//       <GiCard3Spades
//         className="absolute inset-0 h-full w-full -rotate-12 -translate-x-1 text-current opacity-60"
//         aria-hidden="true"
//       />
//       {/* back card 2 */}
//       <GiCard3Spades
//         className="absolute inset-0 h-full w-full rotate-12 translate-x-1 text-current opacity-60"
//         aria-hidden="true"
//       />
//       {/* front card (the real icon) */}
//       <GiCard3Spades className="relative h-full w-full text-current" />
//     </span>
//   );
// }

export const SidebarMenuLinks = [
    // ==========================================
    // ✅ MOVED TO TOP: CRM & LISTING
    // ==========================================
    {
        name: "CRM",
        path: "", 
        icon: RiCustomerService2Line,
        isExpanded: false,
        permission: "leads", // Shows the group if user has the main "leads" permission
        subItems: [
            {
                name: "جميع الليدز", 
                path: "/ar/crm/leads", // ✅ Updated to match App.jsx routes
                icon: FaUsers, 
                permission: "view_all_lead",
            },
            {
                name: "الليدز الخاصة بي",
                path: "/ar/crm/my-leads", // ✅ Updated to match App.jsx routes
                icon: FaUsersGear,
                permission: "view_my_lead",
            },
            {
                name: "إدارة الصلاحيات", 
                path: "/ar/permissions",
                icon: FaUsersGear,
                permission: "can_manage_permissions",
            }
        ]
    },

       {
        name: "PM listing",
        path: "", 
        icon: TbBuildingSkyscraper,
        isExpanded: false,
        // ✅ Added the "my" permissions here as well
        permission: ["view_all_listing", "view_my_listing", "view_all_listing_owners", "view_my_listing_owners", 
            "dashboard_all_listing", "dashboard_my_listing",
        ], 
        subItems: [
            {
                name: "اداره الملاك", 
                path: "/ar/landlord", 
                icon: FaUserTie, 
                permission: ["view_all_listing_owners", "view_my_listing_owners"],
            },
            {
                name: "اداره العقارات",
                path: "/ar/listing", 
                icon: TbBuildingSkyscraper,
                permission: ["view_all_listing", "view_my_listing"],
            },
            {
                name: "Areas",
                path: "/ar/areas", 
                icon: TbBuildingSkyscraper,
                permission: ["view_all_AdZone", "view_all_area", "view_all_zone", "view_all_sector"],
            },
            {
                name: "OwnerShip",
                path: "/ar/ownership", 
                icon: TbBuildingSkyscraper,
                permission: ["view_all_ownership"],
            },
            {
                name: "الارشيف",
                path: "/ar/archive", 
                icon: GiArchiveRegister,
                // permission: ["view_all_listing", "view_my_listing"],
                permission: ["view_all_archive_owners", "view_my_archive_owners"],
            },
            {
                name: "التوزيع اليومي",
                path: "/ar/distribution", 
                icon:  DistributionIcon,
                permission: ["view_all_archive_properties", "view_my_archive_properties"],
            },
            {
                name: "Inqueries",
                path: "/ar/agent-listing", 
                icon:  GiArchiveRegister,
                permission: ["view_all_agent_listing"],
            },
            {
                name: "Summary",
                path: "/ar/listing-summary", 
                icon:  GiArchiveRegister,
                permission: ["view_all_agent_listing"],
            },
        ]
    },
    

    {
        name: "PRO",
        path: "/ar/listingdashboard", 
        icon: FaIdCard,
        permission: ["dashboard_all_listing", "dashboard_my_listing"],
    },

    // ==========================================
    // STANDARD SECTIONS
    // ==========================================
    {
        name: "الرئيسية",
        path: "/ar/dashboard", 
        icon: RiDashboardFill,
    },
    {
        name: "ادارة المستخدمين",
        path: "/ar/users", 
        icon: FaUsersGear,
        permission: "can_view_users", 
    },
    {
        name: "شؤون الموظفين",
        path: "/ar/attendance", 
        icon: FaUsers,
        permission: "ListWorkLog", 
    },
    {
        name: "ادارة العقارات",
        path: "/ar/pm-dashboard", 
        icon: FaRegBuilding,
        permission: "property_management", 
    },

    // {
    //     name: "إدارة العقارات",
    //     path: "",
    //     icon: FaRegBuilding,
    //     isExpanded: false,
    //     permission: "property_management", 
    //     subItems: [
    //         {
    //             name: "ادارة الملاك",
    //             path: "/ar/owner", 
    //             icon: TbBuildingCommunity,
    //             permission: "property_management",
    //         },
    //         {
    //             name: "ادارة الوحدات",
    //             path: "/ar/unit", 
    //             icon: TbBuildingCommunity,
    //             permission: "property_management",
    //         },
    //         {
    //             name: "المستأجرين",
    //             path: "/ar/rentals", 
    //             icon: ImUsers,
    //             permission: "property_management",
    //         },
    //         {
    //             name: "إدارةالعقود",
    //             path: "/ar/rent", 
    //             icon: BsCalendar2DateFill,
    //             permission: "property_management",
    //         },
    //         {
    //             name: "إدارة التحصيل",
    //             path: "/ar/monthly-payment", 
    //             icon: FaCalculator,
    //             permission: "property_management",
    //         },
    //         {
    //             name: "الصيانة",
    //             path: "/ar-maintenance", 
    //             icon: GrVmMaintenance,
    //             permission: "property_management",
    //         },
    //     ],
    // },
    {
        name: "الشئون المالية",
        path: "/ar/tr-dashboard",
        icon: CiCalculator2,
        isExpanded: false,
        permission: "financials",
        subItems: [
            {
                name: "الحركه اليوميه",
                path: "/ar/transaction", 
                icon: GrTransaction,
                permission: "financials",
            },
            {
                name: "إدارة تعريف الحسابات",
                path: "/ar/accounts", 
                icon: CiCircleList,
                permission: "financials",
            },
            {
                name: "إدارة البنوك",
                path: "/ar/bank", 
                icon: PiBankBold,
                permission: "financials",
            },
            {
                name: "الخزينه النقديه",
                path: "/ar/cash", 
                icon: GiMoneyStack,
                permission: "financials",
            },
        ],
    },
    {
        name: "قسم المراقبة",
        path: "/ar/monitor", 
        icon: MdOutlineMonitor,
        permission: "monitoring",
    },
    {
        name: "الموقع اللاكتروني",
        path: "/ar/website", 
        icon: ChromeLogo,
        permission: "can_manage_permissions",
    },
    {
        name: "WhatsApp",
        path: "/ar-whatsapp", 
        icon: FaWhatsapp,
    },
    {
        name: "Email",
        path: "/email",
        icon: SiGmail,
    },
];

