import React, { useRef, useEffect, useState } from 'react';
import { Send, Sparkles, X, Mic, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useSpeechToText from '../hooks/useSpeechToText';

const SUGGESTIONS = [
    "Exam Schedule 2026",
    "Scholarship Rules",
    "Placement Policy",
    "Holiday List"
];

const ChatInput = ({ inputText, setInputText, handleSend, isLoading }) => {
    const inputRef = useRef(null);
    const { isListening, transcript, startListening, stopListening, resetTranscript, hasRecognitionSupport } = useSpeechToText();
    const originalTextRef = useRef('');

    const handleMicClick = () => {
        // Stop any active TTS when user wants to speak
        window.speechSynthesis.cancel();

        originalTextRef.current = inputText;
        resetTranscript();
        startListening();
    };

    useEffect(() => {
        if (isListening || transcript) {
            const prefix = originalTextRef.current ? originalTextRef.current + ' ' : '';
            setInputText(prefix + transcript);
        }
    }, [transcript, isListening, setInputText]);

    const handleSubmit = (e) => {
        e.preventDefault();
        stopListening();
        handleSend();
    };

    return (
        <div className="fixed bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-gray-50 via-gray-50/80 to-transparent z-20">
            <div className="max-w-4xl mx-auto space-y-4">

                {/* Suggestions */}
                <motion.div
                    layout
                    className="flex overflow-x-auto gap-2 pb-2 scrollbar-none mask-fade-sides"
                >
                    <AnimatePresence>
                        {SUGGESTIONS.map((s, i) => (
                            <motion.button
                                key={s}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ delay: i * 0.1 }}
                                onClick={() => handleSend(s)}
                                disabled={isLoading}
                                className="flex-shrink-0 px-4 py-2 bg-white/80 backdrop-blur-md hover:bg-white text-gray-600 hover:text-primary-600 text-sm font-medium rounded-full border border-gray-200/50 hover:border-primary-200 shadow-sm hover:shadow-md transition-all duration-300 whitespace-nowrap transform hover:-translate-y-0.5"
                            >
                                <Sparkles className="w-3 h-3 inline-block mr-2 text-amber-400" />
                                {s}
                            </motion.button>
                        ))}
                    </AnimatePresence>
                </motion.div>

                {/* Input Bar */}
                <motion.form
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    onSubmit={handleSubmit}
                    className="relative group"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-primary-400 to-indigo-400 rounded-full blur opacity-20 group-hover:opacity-30 transition-opacity duration-300"></div>
                    <div className="relative flex items-center bg-white/90 backdrop-blur-xl border border-white/50 shadow-2xl rounded-full p-2 transition-all duration-300 focus-within:ring-2 focus-within:ring-primary-500/20 focus-within:border-primary-300">
                        <input
                            ref={inputRef}
                            type="text"
                            className="w-full pl-6 pr-12 py-3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-gray-700 placeholder-gray-400 font-medium font-sans text-base"
                            placeholder={isListening ? "Listening... (Speak now)" : "Ask about syllabus, exams, or notices..."}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            disabled={isLoading}
                        />
                        {/* Mic Button */}
                        <div className="flex items-center gap-1 pr-2">
                            {hasRecognitionSupport && (
                                <button
                                    type="button"
                                    onClick={isListening ? stopListening : handleMicClick}
                                    className={`p-2 rounded-full transition-all duration-300 ${isListening ? 'bg-red-50 text-red-500 listening-ring' : 'hover:bg-gray-100 text-gray-400 hover:text-indigo-600'}`}
                                    title={isListening ? "Stop Listening" : "Speak"}
                                >
                                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={isLoading || !inputText.trim()}
                                className="p-3 bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-full shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 active:scale-95"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </motion.form>

                <div className="text-center">
                    <p className="text-[10px] text-gray-400 font-medium tracking-wide">
                        AI can make mistakes. Verify important info.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ChatInput;
