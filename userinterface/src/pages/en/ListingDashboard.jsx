import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom"; // ✅ Added for navigation
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
    FaFileAlt, FaCheckCircle, FaEdit, FaTag, FaExchangeAlt,
    FaHome, FaBuilding, FaIndustry, FaTractor, FaChartLine,
    FaSyncAlt, FaLock, FaListUl, FaUserTie
} from "react-icons/fa";

import { usePermissions } from "../context/PermissionsContext"; // Adjust path if needed

const BASE = import.meta.env.VITE_DJANGO_BASE_URL;

const ListingDashboard = () => {
    const { permissions } = usePermissions();
    
    // Determine endpoint based on permissions
    const canViewAll = permissions?.dashboard_all_listing === true;
    const canViewMy = permissions?.dashboard_my_listing === true;
    const canViewDashboard = canViewAll || canViewMy;

    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    /* --------------------------------------------------------
       FETCH STATS
    -------------------------------------------------------- */
    const fetchStats = useCallback(async () => {
        if (!canViewDashboard) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(false);

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                window.location.href = "/login";
                return;
            }

            // Determine which endpoint to use
            const endpoint = canViewAll ? "/listing_dashboard/" : "/listing_dashboard/my/";
            
            const response = await fetch(`${BASE}/api${endpoint}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (response.status === 401) {
                localStorage.removeItem("access_token");
                window.location.href = "/login";
                return;
            }

            if (!response.ok) {
                throw new Error("Failed to load dashboard statistics");
            }

            const data = await response.json();
            setStats(data);
        } catch (err) {
            console.error("Dashboard statistics error:", err);
            setError(true);
            toast.error("Failed to load dashboard statistics");
        } finally {
            setLoading(false);
        }
    }, [BASE, canViewAll, canViewDashboard]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    /* --------------------------------------------------------
       PERMISSION GATE
    -------------------------------------------------------- */
    if (!canViewDashboard) {
        return (
            <div dir="ltr" className="min-h-screen bg-[#f8f7f5] flex items-center justify-center p-6">
                <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-10 max-w-md text-center">
                    <FaLock className="mx-auto text-red-500 mb-4" size={40} />
                    <h2 className="text-xl font-extrabold text-gray-800 mb-2">Access Denied</h2>
                    <p className="text-sm text-gray-500">
                        You do not have permission to view the Listing Dashboard.
                    </p>
                </div>
            </div>
        );
    }

    /* --------------------------------------------------------
       DATA MAPPING (Fallback to 0 if missing)
    -------------------------------------------------------- */
    const total = stats?.total || 0;
    const status = stats?.status || {};
    const offer = stats?.offer || {};
    const category = stats?.category || {};

    return (
        <div dir="ltr" className="min-h-screen bg-[#f8f7f5] py-6 px-3 sm:py-10 sm:px-5 md:px-8 font-sans">
            <ToastContainer position="top-right" theme="light" />

            <div className="max-w-7xl mx-auto">
                
                {/* ================= HEADER ================= */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6">
                    
                    {/* Title */}
                    <div>
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-800 flex items-center gap-3">
                            <FaFileAlt className="text-[#1e3a8a]" /> Listing Dashboard
                        </h1>
                        <p className="text-sm sm:text-base text-gray-500 mt-1">
                            Overview of property listings {canViewAll ? "across the system" : "assigned to you"}
                        </p>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                        <Link
                            to="/en/listing"
                            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 hover:text-[#1e3a8a] transition-all shadow-sm cursor-pointer whitespace-nowrap"
                        >
                            <FaListUl /> My Listings
                        </Link>
                        <Link
                            to="/en/listing"
                            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 hover:text-[#1e3a8a] transition-all shadow-sm cursor-pointer whitespace-nowrap"
                        >
                            <FaListUl /> All Listings
                        </Link>
                        
                        <Link
                            to="/en/landlord"
                            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 hover:text-[#1e3a8a] transition-all shadow-sm cursor-pointer whitespace-nowrap"
                        >
                            <FaUserTie /> Landlords
                        </Link>

                        <button
                            onClick={fetchStats}
                            disabled={loading}
                            className="w-full lg:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1e3a8a] text-white font-bold text-sm hover:bg-[#172554] transition-all disabled:opacity-60 shadow-sm cursor-pointer whitespace-nowrap"
                        >
                            <FaSyncAlt className={loading ? "animate-spin" : ""} />
                            Refresh Data
                        </button>
                    </div>
                </div>

                {/* ================= MAIN CONTENT ================= */}
                {loading ? (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-4">
                        <div className="w-10 h-10 border-4 border-[#f8f7f5] border-t-[#1e3a8a] rounded-full animate-spin"></div>
                        <p className="text-[#1e3a8a] font-bold">Loading statistics...</p>
                    </div>
                ) : error ? (
                    <div className="bg-white rounded-2xl border border-red-100 p-10 text-center shadow-sm">
                        <p className="text-red-500 font-bold mb-4">Failed to load statistics</p>
                        <button
                            onClick={fetchStats}
                            className="px-6 py-2.5 bg-[#1e3a8a] text-white rounded-lg font-bold hover:bg-[#172554] transition-colors cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                ) : (
                    <div className="space-y-8">
                        
                        {/* TOTAL CARD */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row items-center justify-between p-6 sm:p-8">
                            <div className="flex items-center gap-5">
                                <div className="w-16 h-16 rounded-2xl bg-[#1e3a8a]/10 flex items-center justify-center text-[#1e3a8a]">
                                    <FaHome size={32} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-gray-600">Total Listings</h2>
                                    <p className="text-4xl sm:text-5xl font-extrabold text-gray-800 tabular-nums">
                                        {total.toLocaleString("en-US")}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 md:mt-0 text-sm text-gray-500 font-medium bg-gray-50 px-4 py-2 rounded-lg">
                                {canViewAll ? "Global Records" : "My Records"}
                            </div>
                        </div>

                        {/* GRID: STATUS & OFFER */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            {/* STATUS */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h3 className="text-lg font-extrabold text-gray-800 mb-5 flex items-center gap-2 border-b border-gray-100 pb-3">
                                    <FaCheckCircle className="text-[#1e3a8a]" /> By Status
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                                            <FaEdit size={12} /> Draft
                                        </div>
                                        <div className="text-2xl font-extrabold text-gray-800">
                                            {(status.draft || 0).toLocaleString("en-US")}
                                        </div>
                                    </div>
                                    <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                                        <div className="text-xs font-bold text-emerald-600 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                                            <FaCheckCircle size={12} /> Live
                                        </div>
                                        <div className="text-2xl font-extrabold text-emerald-700">
                                            {(status.live || 0).toLocaleString("en-US")}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* OFFER */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h3 className="text-lg font-extrabold text-gray-800 mb-5 flex items-center gap-2 border-b border-gray-100 pb-3">
                                    <FaTag className="text-[#1e3a8a]" /> By Offer
                                </h3>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                                        <div className="text-[11px] font-bold text-blue-600 uppercase mb-1">Sale</div>
                                        <div className="text-xl font-extrabold text-blue-800">
                                            {(offer.sale || 0).toLocaleString("en-US")}
                                        </div>
                                    </div>
                                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                                        <div className="text-[11px] font-bold text-amber-600 uppercase mb-1">Rent</div>
                                        <div className="text-xl font-extrabold text-amber-800">
                                            {(offer.rent || 0).toLocaleString("en-US")}
                                        </div>
                                    </div>
                                    <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                                        <div className="text-[11px] font-bold text-purple-600 uppercase mb-1">Both</div>
                                        <div className="text-xl font-extrabold text-purple-800">
                                            {(offer.rent_and_sale || 0).toLocaleString("en-US")}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* CATEGORY */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-extrabold text-gray-800 mb-5 flex items-center gap-2 border-b border-gray-100 pb-3">
                                <FaBuilding className="text-[#1e3a8a]" /> By Property Category
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                                {/* Residential */}
                                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3">
                                        <FaHome size={20} />
                                    </div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Residential</div>
                                    <div className="text-2xl font-extrabold text-gray-800">
                                        {(category.residential || 0).toLocaleString("en-US")}
                                    </div>
                                </div>

                                {/* Commercial */}
                                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
                                        <FaBuilding size={20} />
                                    </div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Commercial</div>
                                    <div className="text-2xl font-extrabold text-gray-800">
                                        {(category.commercial || 0).toLocaleString("en-US")}
                                    </div>
                                </div>

                                {/* Agricultural */}
                                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
                                        <FaTractor size={20} />
                                    </div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Agricultural</div>
                                    <div className="text-2xl font-extrabold text-gray-800">
                                        {(category.agricultural || 0).toLocaleString("en-US")}
                                    </div>
                                </div>

                                {/* Industrial */}
                                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center mb-3">
                                        <FaIndustry size={20} />
                                    </div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Industrial</div>
                                    <div className="text-2xl font-extrabold text-gray-800">
                                        {(category.industrial || 0).toLocaleString("en-US")}
                                    </div>
                                </div>

                                {/* Investment */}
                                <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="w-10 h-10 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                                        <FaChartLine size={20} />
                                    </div>
                                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Investment</div>
                                    <div className="text-2xl font-extrabold text-gray-800">
                                        {(category.investment || 0).toLocaleString("en-US")}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* ================= FOOTER ================= */}
                <div className="text-center border-t border-gray-200 pt-6 mt-10">
                    <p className="text-xs text-gray-400">
                        © {new Date().getFullYear()} Broker City Properties — All rights reserved
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ListingDashboard;