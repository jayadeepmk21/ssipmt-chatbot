import React, { useState, useEffect } from 'react';
import { fetchKnowledge, reprocessItem, deleteItem, fetchStats } from '../services/api';
import { Loader2, RefreshCw, Trash2, Search, Eye, AlertTriangle, Database, FileText, CheckCircle, BrainCircuit } from 'lucide-react';
import toast from 'react-hot-toast';

const KnowledgeInspector = () => {
    // Data States
    const [data, setData] = useState([]);
    const [stats, setStats] = useState({ mongoCount: 0, pineconeCount: 0 });
    const [loading, setLoading] = useState(true);

    // Filter States
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({});
    const [filterType, setFilterType] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    // Action States
    const [reprocessingId, setReprocessingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [viewItem, setViewItem] = useState(null); // For Modal

    // Load Data & Stats
    const loadAll = async () => {
        setLoading(true);
        try {
            const [dataRes, statsRes] = await Promise.all([
                fetchKnowledge(page, filterType, searchQuery),
                fetchStats()
            ]);

            setData(dataRes.data.data || []);
            setPagination(dataRes.data.pagination || {});
            setStats(statsRes.data || { mongoCount: 0, pineconeCount: 0 });
        } catch (error) {
            console.error(error); // Log for debugging
            toast.error("Failed to load knowledge base");
            setData([]); // Fallback to avoid map error
        } finally {
            setLoading(false);
        }
    };

    // Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => {
            loadAll();
        }, 500);
        return () => clearTimeout(timer);
    }, [page, filterType, searchQuery]);

    // Handlers
    const handleReprocess = async (id) => {
        setReprocessingId(id);
        const toastId = toast.loading("Re-analyzing with AI...");
        try {
            await reprocessItem(id);
            toast.success("Intelligence Updated!", { id: toastId });
            loadAll();
        } catch (error) {
            toast.error("Analysis Failed", { id: toastId });
        } finally {
            setReprocessingId(null);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure? This will delete the Notice and its AI Memory forever.")) return;

        setDeletingId(id);
        const toastId = toast.loading("Deleting...");
        try {
            await deleteItem(id);
            toast.success("Deleted Successfully", { id: toastId });
            loadAll();
        } catch (error) {
            toast.error("Delete Failed", { id: toastId });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="space-y-6">

            {/* 1. Stats Widget (Phase 9) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/60 p-4 rounded-2xl border border-white/50 shadow-sm flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg"><Database className="w-5 h-5 text-blue-600" /></div>
                    <div>
                        <p className="text-xs text-gray-500 font-bold uppercase">Total Notices</p>
                        <h3 className="text-xl font-bold text-gray-800">{stats?.mongoCount || 0}</h3>
                    </div>
                </div>
                <div className="bg-white/60 p-4 rounded-2xl border border-white/50 shadow-sm flex items-center gap-3">
                    <div className="bg-purple-100 p-2 rounded-lg"><BrainCircuit className="w-5 h-5 text-purple-600" /></div>
                    <div>
                        <p className="text-xs text-gray-500 font-bold uppercase">AI Memories</p>
                        <h3 className="text-xl font-bold text-gray-800">{stats?.pineconeCount || 0}</h3>
                    </div>
                </div>
            </div>

            {/* 2. Main Explorer Card */}
            <div className="bg-white/90 backdrop-blur-xl border border-white/60 shadow-xl rounded-3xl p-6 relative">

                {/* Header & Controls (Phase 5) */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <Search className="w-5 h-5 text-indigo-600" />
                            Knowledge Explorer
                        </h2>
                        <p className="text-sm text-gray-500">Search, Manage, and Refine your Data.</p>
                    </div>

                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                        <input
                            type="text"
                            placeholder="Search titles or content..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                            className="p-2 px-3 border rounded-lg text-sm bg-gray-50 min-w-[200px] flex-grow focus:ring-2 focus:ring-indigo-100 outline-none"
                        />

                        <select
                            value={filterType}
                            onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
                            className="p-2 border rounded-lg text-sm bg-white"
                        >
                            <option value="">All Types</option>
                            <option value="General">General (Unsorted)</option>
                            <option value="Exam">Exam</option>
                            <option value="Scholarship">Scholarship</option>
                            <option value="Placement">Placement</option>
                            <option value="Holiday">Holiday</option>
                        </select>

                        <button onClick={loadAll} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition">
                            <RefreshCw className={`w-4 h-4 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>

                {/* Advanced Table (Phase 6) */}
                <div className="overflow-x-auto rounded-xl border border-gray-100 shadow-sm bg-white">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/50 text-gray-500 font-bold uppercase text-xs">
                            <tr>
                                <th className="px-4 py-3">Tag</th>
                                <th className="px-4 py-3">Title</th>
                                <th className="px-4 py-3">Details</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan="4" className="p-12 text-center text-gray-400">Loading Intelligence...</td></tr>
                            ) : Array.isArray(data) && data.length === 0 ? (
                                <tr><td colSpan="4" className="p-12 text-center text-gray-400">No records found matching your query.</td></tr>
                            ) : (
                                Array.isArray(data) && data.map((item) => (
                                    <tr key={item._id} className="hover:bg-indigo-50/30 transition-colors group">
                                        <td className="px-4 py-3 w-32">
                                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold border flex items-center justify-center gap-1 w-fit ${item.extractedData?.event_type === 'General'
                                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                }`}>
                                                {item.extractedData?.event_type === 'General' && <AlertTriangle className="w-3 h-3" />}
                                                {item.extractedData?.event_type || 'Unknown'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-medium text-gray-800 max-w-xs truncate">
                                            {item.title}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-gray-500 max-w-sm truncate">
                                            {item.extractedData?.summary_short || 'No Summary'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2 opacity-100">
                                                <button
                                                    onClick={() => setViewItem(item)}
                                                    className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-md transition" title="View Content"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>

                                                <button
                                                    onClick={() => handleReprocess(item._id)}
                                                    disabled={reprocessingId === item._id}
                                                    className={`p-1.5 rounded-md transition ${reprocessingId === item._id ? 'bg-indigo-50 text-indigo-600' : 'text-blue-500 hover:bg-blue-50'}`}
                                                    title="Re-Analyze"
                                                >
                                                    {reprocessingId === item._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                                </button>

                                                <button
                                                    onClick={() => handleDelete(item._id)}
                                                    disabled={deletingId === item._id}
                                                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition" title="Delete"
                                                >
                                                    {deletingId === item._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex justify-between items-center mt-4">
                    <span className="text-xs text-gray-400">
                        Page {page} of {pagination.pages || 1}
                    </span>
                    <div className="flex gap-2">
                        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 text-xs border rounded hover:bg-gray-50 disabled:opacity-50">Prev</button>
                        <button disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 text-xs border rounded hover:bg-gray-50 disabled:opacity-50">Next</button>
                    </div>
                </div>
            </div>

            {/* View Full Content Modal (Phase 7) */}
            {viewItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden animate-fade-in-up">
                        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-lg text-gray-800 truncate pr-4">{viewItem.title}</h3>
                            <button onClick={() => setViewItem(null)} className="text-gray-500 hover:text-gray-800">Close</button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <div className="mb-4">
                                <span className="text-xs font-bold text-gray-400 uppercase">AI Extracted Data</span>
                                <pre className="mt-1 p-3 bg-gray-50 rounded-lg text-xs font-mono text-gray-600 overflow-x-auto border border-gray-100">
                                    {JSON.stringify(viewItem.extractedData, null, 2)}
                                </pre>
                            </div>
                            <div>
                                <span className="text-xs font-bold text-gray-400 uppercase">Full Content</span>
                                <p className="mt-1 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{viewItem.content}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default KnowledgeInspector;
