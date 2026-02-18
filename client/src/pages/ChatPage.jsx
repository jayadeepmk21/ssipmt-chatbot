import React, { useState, useRef, useEffect } from 'react';
import { sendMessage, searchNotices } from '../services/api';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import ChatMessage from '../components/ChatMessage';
import ChatInput from '../components/ChatInput';

import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const ChatPage = () => {
    const [messages, setMessages] = useState([
        {
            role: 'bot',
            content: 'Namaste! I am the SSIPMT AI Assistant. Ask me anything about exams, notices, or scholarships!',
            sources: []
        }
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSend = async (text = inputText) => {
        if (!text.trim()) return;

        const userMsgContent = text;
        setMessages((prev) => [...prev, { role: 'user', content: userMsgContent }]);
        setInputText('');
        setIsLoading(true);

        try {
            const { data } = await sendMessage(userMsgContent);

            setMessages((prev) => [...prev, {
                role: 'bot',
                content: data.answer,
                sources: data.sources || []
            }]);
        } catch (error) {
            console.error(error);

            let errorMessage = 'Sorry,, I encountered an error. Please try again later.';

            // Handle Rate Limit Specific Error (503)
            if (error.response && error.response.status === 503) {
                errorMessage = "⚠️ AI System is currently busy (Rate Limit). Please wait 1 minute and try again.";
                toast.error('Rate Limit Reached ⏳');
            } else {
                toast.error('Failed to get response.');
            }

            setMessages((prev) => [...prev, { role: 'bot', content: errorMessage }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="relative min-h-screen bg-gray-50 font-sans selection:bg-primary-100 selection:text-primary-900 overflow-hidden">

            {/* Background Ambience */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-200/20 blur-[120px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-primary-200/20 blur-[120px]"></div>
                <div className="absolute top-[40%] left-[40%] w-[30%] h-[30%] rounded-full bg-purple-200/20 blur-[100px] animate-pulse-slow"></div>
            </div>

            <Header />

            <main className="relative z-10 max-w-4xl mx-auto h-screen flex flex-col pt-24 pb-32 px-4 md:px-6">



                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto scrollbar-hide pr-2">
                    {messages.map((msg, index) => (
                        <ChatMessage key={index} msg={msg} />
                    ))}

                    {/* Loading Indicator */}
                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex justify-start mb-6"
                        >
                            <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl rounded-tl-sm shadow-sm border border-white/50 flex items-center gap-3">
                                <div className="bg-indigo-50 p-2 rounded-full">
                                    <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                                </div>
                                <span className="text-sm text-gray-400 font-medium tracking-wide">Thinking...</span>
                            </div>
                        </motion.div>
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                </div>

            </main>

            <ChatInput
                inputText={inputText}
                setInputText={setInputText}
                handleSend={handleSend}
                isLoading={isLoading}
            />
        </div>
    );
};

export default ChatPage;
