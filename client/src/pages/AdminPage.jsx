import React, { useState, useEffect, useRef } from 'react';
import { uploadManualData, uploadPdf, uploadImage, purgeSystemData } from '../services/api';
import toast from 'react-hot-toast';
import { BookOpen, FileText, Upload, CheckCircle, AlertCircle, ArrowLeft, Image as ImageIcon, Loader2, ShieldCheck, RefreshCw, Terminal, X, Sparkles, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import KnowledgeInspector from '../components/KnowledgeInspector';

const CATEGORIES = [
    'SSIPMT_INFO',
    'CSVTU_ACADEMICS',
    'DTE_ADMISSION',
    'AICTE_RULES',
    'ACCREDITATION',
    'PLACEMENT_CELL',
    'SCHOLARSHIPS',
    'STUDENT_HANDBOOK'
];

const AdminPage = () => {
    const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'pdf' | 'image'
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Purge State
    const [showPurgeModal, setShowPurgeModal] = useState(false);
    const [purgeInput, setPurgeInput] = useState('');

    // Sync State
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [syncLogs, setSyncLogs] = useState([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const logsEndRef = useRef(null);

    // Form Data States
    const [manualData, setManualData] = useState({ title: '', category: CATEGORIES[0], content: '' });
    const [pdfData, setPdfData] = useState({ title: '', category: CATEGORIES[0], file: null });
    const [imageData, setImageData] = useState({ file: null });

    // Auto-scroll logs
    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [syncLogs]);

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        navigate('/login');
        toast.success("Logged out securely");
    };

    const handleSync = () => {
        setShowSyncModal(true);
        setSyncLogs([]);
        setIsSyncing(true);
        const token = localStorage.getItem('adminToken');

        if (!token) {
            setSyncLogs([{ type: 'ERROR', message: '❌ Authentication Error: Please Re-Login.' }]);
            setIsSyncing(false);
            return;
        }

        const eventSource = new EventSource(`/api/admin/sync-stream?token=${token}`);
        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'DONE') {
                    eventSource.close();
                    setIsSyncing(false);
                }
                setSyncLogs(prev => [...prev, data]);
            } catch (e) {
                console.error('Parse Error', e);
            }
        };
        eventSource.onerror = (err) => {
            eventSource.close();
            setIsSyncing(false);
            setSyncLogs(prev => [...prev, { type: 'ERROR', message: 'Connection lost. Please check server.' }]);
        };
    };

    // --- Submits ---
    const handleManualSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await uploadManualData(manualData);
            toast.success('Knowledge Injected Successfully!');
            setManualData({ title: '', category: CATEGORIES[0], content: '' });
        } catch (error) {
            toast.error('Failed to teach bot.');
        } finally { setLoading(false); }
    };

    const handlePdfSubmit = async (e) => {
        e.preventDefault();
        if (!pdfData.file) return toast.error('select PDF file');
        setLoading(true);
        const formData = new FormData();
        formData.append('title', pdfData.title);
        formData.append('category', pdfData.category);
        formData.append('file', pdfData.file);
        try {
            await uploadPdf(formData);
            toast.success('File Uploaded!');
            setPdfData({ title: '', category: CATEGORIES[0], file: null });
        } catch (error) {
            toast.error('Upload Failed');
        } finally { setLoading(false); }
    };

    const handleImageSubmit = async (e) => {
        e.preventDefault();
        if (!imageData.file) return toast.error('select Image file');
        setLoading(true);
        const formData = new FormData();
        formData.append('file', imageData.file);
        try {
            await uploadImage(formData);
            toast.success('OCR Complete!');
            setImageData({ file: null });
        } catch (error) {
            toast.error('OCR Failed');
        } finally { setLoading(false); }
    };

    const handlePurge = async () => {
        if (purgeInput !== 'DELETE') return;
        setLoading(true);
        try {
            await purgeSystemData();
            toast.success('System Wiped Successfully');
            setShowPurgeModal(false);
            setPurgeInput('');
        } catch (error) {
            toast.error('Purge Failed');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-800 relative overflow-hidden">
            {/* Background Ambience */}
            <div className="absolute inset-0 pointer-events-none fixed">
                <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-200/20 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[10%] left-[-10%] w-[40%] h-[40%] bg-purple-200/20 rounded-full blur-[100px]"></div>
            </div>

            {/* Navbar */}
            <header className="sticky top-0 z-30 px-6 py-4">
                <nav className="bg-white/70 backdrop-blur-xl border border-white/40 shadow-sm rounded-2xl px-5 py-3 flex justify-between items-center max-w-6xl mx-auto">
                    <div className="flex items-center gap-4">
                        <Link to="/" className="p-2 bg-white hover:bg-indigo-50 rounded-full border border-gray-100 transition-colors shadow-sm">
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </Link>
                        <div className="flex items-center gap-2">
                            <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-1.5 rounded-lg shadow-md md:block hidden">
                                <ShieldCheck className="w-5 h-5 text-white" />
                            </div>
                            <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-700">
                                Admin<span className="text-indigo-600">Dashboard</span>
                            </h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleSync}
                            disabled={isSyncing}
                            className="bg-gray-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-2 transition-all shadow-lg shadow-gray-900/20 disabled:opacity-70"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                            {isSyncing ? 'Syncing...' : 'Sync Data'}
                        </button>
                        <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-red-500 transition-colors" title="Logout">
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </nav>
            </header>

            <main className="relative z-10 max-w-4xl mx-auto px-6 py-8">

                {/* Tab Switcher */}
                <div className="flex p-1 bg-white/60 backdrop-blur-md rounded-xl border border-white/50 mb-8 w-fit mx-auto shadow-sm">
                    {['manual', 'pdf', 'image', 'inspector'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`relative px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 capitalize flex items-center gap-2 ${activeTab === tab ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-900'
                                }`}
                        >
                            {activeTab === tab && (
                                <motion.div
                                    layoutId="activeTab"
                                    className="absolute inset-0 bg-white shadow-sm border border-gray-100 rounded-lg"
                                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                                />
                            )}
                            <span className="relative z-10 flex items-center gap-2">
                                {tab === 'manual' && <BookOpen className="w-4 h-4" />}
                                {tab === 'pdf' && <FileText className="w-4 h-4" />}
                                {tab === 'image' && <ImageIcon className="w-4 h-4" />}
                                {tab === 'inspector' && <ShieldCheck className="w-4 h-4" />}
                                {tab === 'pdf' ? 'PDF Upload' : tab === 'image' ? 'Image OCR' : tab === 'inspector' ? 'Inspector' : 'Manual Entry'}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Content Card */}
                <motion.div
                    layout
                    className="bg-white/80 backdrop-blur-2xl border border-white/60 shadow-xl shadow-indigo-100/50 rounded-3xl p-8 md:p-10"
                >
                    <AnimatePresence mode="wait">

                        {/* MANUAL FORM */}
                        {activeTab === 'manual' && (
                            <motion.form
                                key="manual"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                                onSubmit={handleManualSubmit}
                                className="space-y-6"
                            >
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Notice Title</label>
                                        <input
                                            type="text"
                                            required
                                            className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium text-gray-700"
                                            placeholder="e.g. Scholarship Rules 2026"
                                            value={manualData.title}
                                            onChange={e => setManualData({ ...manualData, title: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Category</label>
                                        <div className="relative">
                                            <select
                                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition appearance-none font-medium text-gray-700"
                                                value={manualData.category}
                                                onChange={e => setManualData({ ...manualData, category: e.target.value })}
                                            >
                                                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>)}
                                            </select>
                                            <div className="absolute right-3 top-3.5 pointer-events-none text-gray-400">▼</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Content</label>
                                    <textarea
                                        required
                                        rows="6"
                                        className="w-full p-4 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium text-gray-700 placeholder-gray-400"
                                        placeholder="Paste the full text content of the notice here..."
                                        value={manualData.content}
                                        onChange={e => setManualData({ ...manualData, content: e.target.value })}
                                    ></textarea>
                                </div>
                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all flex justify-center items-center gap-2 group disabled:opacity-70"
                                    >
                                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5 group-hover:scale-110 transition-transform" />}
                                        {loading ? 'Teaching...' : 'Teach Knowledge'}
                                    </button>
                                </div>
                            </motion.form>
                        )}

                        {/* PDF FORM */}
                        {activeTab === 'pdf' && (
                            <motion.form
                                key="pdf"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                                onSubmit={handlePdfSubmit}
                                className="space-y-6"
                            >
                                <div className="border-2 border-dashed border-gray-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:bg-indigo-50/50 hover:border-indigo-300 transition-all group cursor-pointer relative">
                                    <input
                                        type="file"
                                        accept="application/pdf"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={e => setPdfData({ ...pdfData, file: e.target.files[0] })}
                                    />
                                    <div className="bg-indigo-100 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
                                        <Upload className="w-8 h-8 text-indigo-600" />
                                    </div>
                                    <h3 className="text-gray-800 font-bold text-lg mb-1">
                                        {pdfData.file ? pdfData.file.name : "Click to upload PDF"}
                                    </h3>
                                    <p className="text-sm text-gray-500">Supported files: .pdf (Max 10MB)</p>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6">
                                    <input
                                        type="text"
                                        required
                                        className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                        placeholder="Document Title"
                                        value={pdfData.title}
                                        onChange={e => setPdfData({ ...pdfData, title: e.target.value })}
                                    />
                                    <select
                                        className="w-full p-3 bg-white border border-gray-200 rounded-xl bg-transparent outline-none"
                                        value={pdfData.category}
                                        onChange={e => setPdfData({ ...pdfData, category: e.target.value })}
                                    >
                                        {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>)}
                                    </select>
                                </div>
                                <button type="submit" disabled={loading} className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-lg transition-all flex justify-center items-center gap-2">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                                    <span>Upload & Process PDF</span>
                                </button>
                            </motion.form>
                        )}

                        {/* IMAGE FORM */}
                        {activeTab === 'image' && (
                            <motion.form
                                key="image"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                                onSubmit={handleImageSubmit}
                                className="space-y-6"
                            >
                                <div className="border-2 border-dashed border-gray-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:bg-pink-50/50 hover:border-pink-300 transition-all group cursor-pointer relative">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onChange={e => setImageData({ ...imageData, file: e.target.files[0] })}
                                    />
                                    <div className="bg-pink-100 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
                                        <ImageIcon className="w-8 h-8 text-pink-600" />
                                    </div>
                                    <h3 className="text-gray-800 font-bold text-lg mb-1">
                                        {imageData.file ? imageData.file.name : "Upload Notice Image"}
                                    </h3>
                                    <p className="text-sm text-gray-500">Supported files: PNG, JPG, JPEG</p>
                                </div>
                                <button type="submit" disabled={loading} className="w-full py-3.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-bold shadow-lg transition-all flex justify-center items-center gap-2">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                    <span>Extract Text from Image (OCR)</span>
                                </button>
                            </motion.form>
                        )}

                        {/* KNOWLEDGE INSPECTOR */}
                        {activeTab === 'inspector' && (
                            <motion.div
                                key="inspector"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.3 }}
                            >
                                <KnowledgeInspector />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                {/* DANGER ZONE */}
                <div className="mt-12 border border-red-200 rounded-3xl p-8 bg-red-50/50 backdrop-blur-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-full h-1 bg-red-400 opacity-20 group-hover:opacity-100 transition-opacity"></div>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
                        <div>
                            <h3 className="text-xl font-bold text-red-900 flex items-center gap-2">
                                <AlertCircle className="w-6 h-6 text-red-600" />
                                Danger Zone
                            </h3>
                            <p className="text-red-700/80 mt-2 text-sm max-w-lg">
                                Irreversible actions. This will wipe all knowledge from MongoDB and Vector DB.
                            </p>
                        </div>

                        <div className="flex flex-col md:flex-row gap-4">


                            <button
                                onClick={() => setShowPurgeModal(true)}
                                className="px-6 py-3 bg-white border border-red-200 text-red-600 font-bold rounded-xl shadow-sm hover:bg-red-600 hover:text-white hover:border-red-600 transition-all flex items-center gap-2"
                            >
                                <span className="text-lg">🗑️</span> Delete All Data
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {/* SYNC MODAL */}
            <AnimatePresence>
                {showSyncModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                            onClick={() => !isSyncing && setShowSyncModal(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                            className="relative w-full max-w-2xl bg-[#0d1117] rounded-xl shadow-2xl overflow-hidden border border-gray-800 flex flex-col max-h-[80vh]"
                        >
                            <div className="bg-[#161b22] px-5 py-3 flex items-center justify-between border-b border-gray-800">
                                <div className="flex items-center gap-2 text-gray-300">
                                    <Terminal className="w-4 h-4 text-green-400" />
                                    <span className="font-mono text-sm font-bold">system_sync_terminal.exe</span>
                                    !</div>
                                <button onClick={() => !isSyncing && setShowSyncModal(false)} disabled={isSyncing} className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white p-1 rounded-md transition disabled:opacity-0">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-5 font-mono text-xs space-y-1.5 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
                                {syncLogs.map((log, i) => (
                                    <div key={i} className={`${log.type === 'ERROR' ? 'text-red-400' : log.type === 'SECTION_START' ? 'text-yellow-300 font-bold mt-2' : log.type === 'DONE' ? 'text-green-300 bg-green-900/20 p-1.5 rounded' : 'text-gray-400'}`}>
                                        <span className="opacity-40 mr-2 select-none">›</span>{log.message}
                                    </div>
                                ))}
                                <div ref={logsEndRef} />
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* PURGE CONFIRMATION MODAL */}
            <AnimatePresence>
                {showPurgeModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-red-900/40 backdrop-blur-md"
                            onClick={() => setShowPurgeModal(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border-2 border-red-100"
                        >
                            <div className="p-6 text-center space-y-4">
                                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                    <AlertCircle className="w-8 h-8 text-red-600" />
                                    import {purgeSystemData} from '../services/api';
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">Are you absolutely sure?</h2>
                                <p className="text-gray-500 text-sm leading-relaxed">
                                    This action will <span className="font-bold text-red-600">permanently delete</span> all notices and vector embeddings. This cannot be undone.
                                </p>

                                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-left space-y-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Type "DELETE" to confirm</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none font-bold text-gray-800 placeholder-gray-300 transition"
                                        placeholder="DELETE"
                                        value={purgeInput}
                                        onChange={(e) => setPurgeInput(e.target.value)}
                                        autoFocus
                                    />
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        onClick={() => setShowPurgeModal(false)}
                                        className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        disabled={purgeInput !== 'DELETE' || loading}
                                        onClick={handlePurge}
                                        className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition flex justify-center items-center gap-2"
                                    >
                                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Purge'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminPage;
