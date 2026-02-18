
import React, { useEffect, useState } from 'react';
import { getFilters } from '../services/api';
import { motion } from 'framer-motion';
import { Filter, Tag } from 'lucide-react';

const SmartFilters = ({ onFilterSelect }) => {
    const [filters, setFilters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        const fetchFilters = async () => {
            try {
                const { data } = await getFilters();
                // Merge static filters if API return is empty initially
                const defaults = ['Exam', 'Scholarship', 'Holiday', 'Result'];
                const merged = [...new Set([...defaults, ...data.types])];
                setFilters(merged);
            } catch (error) {
                console.error("Filter Load Failed", error);
            } finally {
                setLoading(false);
            }
        };
        fetchFilters();
    }, []);

    const handleSelect = (filter) => {
        // Toggle
        const newValue = selected === filter ? null : filter;
        setSelected(newValue);
        onFilterSelect(newValue); // Notify parent (ChatPage)
    };

    if (loading) return <div className="h-10 w-full bg-gray-100 animate-pulse rounded-full mb-4"></div>;

    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 overflow-x-auto pb-4 pt-2 -mx-4 px-6 md:mx-0 md:px-0 scrollbar-hide"
        >
            <div className="flex items-center gap-1 text-xs font-bold text-gray-400 uppercase tracking-widest mr-2">
                <Filter className="w-3 h-3" />
                Quick Filter:
            </div>

            {filters.map((filter) => (
                <button
                    key={filter}
                    onClick={() => handleSelect(filter)}
                    className={`
                        whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-all border
                        ${selected === filter
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-200'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:text-indigo-600'}
                    `}
                >
                    {filter}
                </button>
            ))}
        </motion.div>
    );
};

export default SmartFilters;
