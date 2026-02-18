import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';

const Header = () => {
    return (
        <header className="fixed top-0 left-0 right-0 z-50 px-4 py-3 md:py-4 transition-all duration-300">
            <div className="max-w-7xl mx-auto">
                <nav className="bg-white/70 backdrop-blur-xl border border-white/40 shadow-sm shadow-gray-200/50 rounded-2xl px-4 py-3 flex justify-between items-center">

                    {/* Brand */}
                    <div className="flex items-center space-x-3 group cursor-default">
                        <div className="relative">
                            <div className="absolute inset-0 bg-indigo-500 rounded-xl blur opacity-20 group-hover:opacity-40 transition-opacity"></div>
                            <div className="relative bg-gradient-to-tr from-primary-600 to-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20 group-hover:rotate-3 transition-transform duration-300">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 tracking-tight">
                                SSIPMT <span className="text-primary-600">Assistant</span>
                            </h1>
                            <div className="flex items-center space-x-1.5">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                </span>
                                <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider">Online</span>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <Link
                        to="/login"
                        className="group flex items-center gap-2 px-4 py-2 bg-gray-50/50 hover:bg-indigo-50 text-gray-400 hover:text-indigo-600 rounded-xl border border-transparent hover:border-indigo-100 transition-all duration-300"
                        title="Admin Login"
                    >
                        <span className="text-xs font-semibold hidden md:block group-hover:translate-x-0.5 transition-transform">Admin</span>
                        <ShieldCheck className="w-5 h-5 transition-transform group-hover:scale-110" />
                    </Link>
                </nav>
            </div>
        </header>
    );
};

export default Header;
