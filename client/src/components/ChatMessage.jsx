import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, User, Lightbulb, Copy, Check, Volume2, StopCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import useTextToSpeech from '../hooks/useTextToSpeech';

const ChatMessage = ({ msg }) => {
    const isUser = msg.role === 'user';
    const [copied, setCopied] = React.useState(false);
    const { speak, stop, isSpeaking } = useTextToSpeech();

    const handleCopy = () => {
        navigator.clipboard.writeText(msg.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} mb-6`}
        >
            <div className={`flex max-w-[85%] md:max-w-[75%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start gap-3`}>

                {/* Avatar */}
                <div className={clsx(
                    "flex-shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shadow-sm",
                    isUser ? "bg-gradient-to-tr from-primary-600 to-indigo-600" : "bg-white border border-gray-100"
                )}>
                    {isUser ? <User className="w-5 h-5 text-white" /> : <Bot className="w-6 h-6 text-primary-600" />}
                </div>

                {/* Bubble */}
                <div className={clsx(
                    "relative p-4 md:p-6 rounded-2xl shadow-sm text-sm md:text-base transition-all duration-300",
                    isUser
                        ? "bg-gradient-to-tr from-primary-600 to-indigo-600 text-white rounded-tr-sm shadow-primary-500/20 shadow-lg"
                        : "bg-white/80 backdrop-blur-xl border border-white/40 text-gray-800 rounded-tl-sm shadow-xl shadow-gray-200/40"
                )}>

                    {/* Content */}
                    <div className={clsx("markdown-body leading-relaxed", isUser ? "text-white" : "text-gray-700")}>
                        {isUser ? (
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    ul: ({ node, ...props }) => <ul className="list-disc ml-5 my-2 space-y-1" {...props} />,
                                    ol: ({ node, ...props }) => <ol className="list-decimal ml-5 my-2 space-y-1" {...props} />,
                                    li: ({ node, ...props }) => <li className="pl-1" {...props} />,
                                    strong: ({ node, ...props }) => <strong className="font-bold text-indigo-700" {...props} />,
                                    a: ({ node, ...props }) => <a className="text-blue-500 underline hover:text-blue-700 transition-colors" {...props} />,
                                    h3: ({ node, ...props }) => <h3 className="text-lg font-bold mt-4 mb-2 text-gray-900" {...props} />,
                                    code: ({ node, inline, ...props }) => (
                                        inline
                                            ? <code className="bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded text-xs font-mono" {...props} />
                                            : <code className="block bg-gray-50 p-2 rounded-lg text-xs font-mono my-2 overflow-x-auto" {...props} />
                                    )
                                }}
                            >
                                {msg.content}
                            </ReactMarkdown>
                        )}
                    </div>

                    {/* Sources (Bot Only) */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            className="mt-4 pt-3 border-t border-gray-100/50"
                        >
                            <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-2 flex items-center gap-1">
                                <Lightbulb className="w-3 h-3 text-amber-500" />
                                Sources
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {msg.sources.map((src, idx) => (
                                    <span
                                        key={idx}
                                        className={`text-[10px] px-2 py-1 rounded-md border transition-all cursor-help
                                            ${src.category === 'CACHE'
                                                ? 'bg-amber-50 text-amber-700 border-amber-200 font-bold'
                                                : 'bg-white/50 hover:bg-white text-gray-500 border-gray-100 backdrop-blur-sm'}`}
                                        title={`Score: ${(src.score * 100).toFixed(1)}%`}
                                    >
                                        {src.category === 'CACHE' ? '⚡ Instant Memory' : (src.title || src.category)}
                                    </span>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Copy Button (Bot Only) */}
                    {!isUser && (
                        <button
                            onClick={handleCopy}
                            className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Copy response"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                    )}

                    {/* Speaker Button (Bot Only) */}
                    {!isUser && (
                        <button
                            onClick={() => isSpeaking ? stop() : speak(msg.content)}
                            className={`absolute top-2 right-10 p-1.5 rounded-lg transition-all opacity-0 group-hover:opacity-100 ${isSpeaking ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'}`}
                            title={isSpeaking ? "Stop Speaking" : "Read Aloud"}
                        >
                            {isSpeaking ? <StopCircle className="w-4 h-4 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default ChatMessage;
