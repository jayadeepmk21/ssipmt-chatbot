import { useState, useEffect, useRef, useCallback } from 'react';

const useSpeechToText = (options = {}) => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [interimTranscript, setInterimTranscript] = useState('');
    const [error, setError] = useState(null);

    const recognitionRef = useRef(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setError('Browser does not support Speech Recognition.');
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = options.continuous ?? true; // Default to true for better UX
        recognition.interimResults = options.interimResults ?? true;
        recognition.lang = options.lang || 'en-US';

        recognition.onstart = () => {
            setIsListening(true);
            setError(null);
        };

        recognition.onresult = (event) => {
            let final = '';
            let interim = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    final += event.results[i][0].transcript;
                } else {
                    interim += event.results[i][0].transcript;
                }
            }

            setInterimTranscript(interim);
            if (final) {
                // Determine if we should append with a space
                setTranscript(prev => {
                    const cleanFinal = final.trim();
                    if (!prev) return cleanFinal;
                    return prev + ' ' + cleanFinal;
                });
            }
        };

        recognition.onerror = (event) => {
            // Ignore 'no-speech' errors as they are common when silence occurs
            if (event.error === 'no-speech') {
                return;
            }
            console.error('Speech recognition error:', event.error);
            setError(event.error);
            if (event.error === 'not-allowed') {
                setIsListening(false);
            }
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognitionRef.current = recognition;

        // Cleanup
        return () => {
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.stop();
                } catch (e) { /* ignore */ }
            }
        };
    }, [options.lang]); // Re-create if language changes

    const startListening = useCallback(() => {
        if (recognitionRef.current && !isListening) {
            try {
                // Clear old transcripts on new start if desired, or keep them. 
                // Let's keep them and let user manually clear.
                recognitionRef.current.start();
            } catch (e) {
                console.error("Start error:", e);
            }
        }
    }, [isListening]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current && isListening) {
            try {
                recognitionRef.current.stop();
            } catch (e) {
                console.error("Stop error:", e);
            }
        }
    }, [isListening]);

    const resetTranscript = useCallback(() => {
        setTranscript('');
        setInterimTranscript('');
    }, []);

    return {
        isListening,
        transcript,
        interimTranscript,
        error,
        startListening,
        stopListening,
        resetTranscript,
        hasRecognitionSupport: !!(window.SpeechRecognition || window.webkitSpeechRecognition)
    };
};

export default useSpeechToText;
