import { useState, useEffect, useCallback, useRef } from 'react';

const useTextToSpeech = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voices, setVoices] = useState([]);
    const [selectedVoice, setSelectedVoice] = useState(null);
    const synth = useRef(window.speechSynthesis);

    useEffect(() => {
        const updateVoices = () => {
            const allVoices = synth.current.getVoices();
            setVoices(allVoices);

            // Logic to pick a "good" default voice
            // Prefer Google voices if on Chrome, or high quality ones
            const preferred =
                allVoices.find(v => v.name.includes('Google US English')) ||
                allVoices.find(v => v.name.includes('Google UK English Female')) ||
                allVoices.find(v => v.lang === 'en-US') ||
                allVoices[0];

            if (preferred) {
                setSelectedVoice(preferred);
            }
        };

        updateVoices();

        // Chrome loads voices asynchronously
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = updateVoices;
        }

        return () => {
            if (synth.current) synth.current.cancel();
        };
    }, []);

    const speak = useCallback((text, voice = null, rate = 1, pitch = 1) => {
        if (!synth.current) return;

        // Stop any previous speech
        synth.current.cancel();

        if (!text) return;

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice || selectedVoice || voices[0];
        utterance.rate = rate;
        utterance.pitch = pitch;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = (e) => {
            console.error("TTS Error:", e);
            setIsSpeaking(false);
        };

        synth.current.speak(utterance);
    }, [voices, selectedVoice]);

    const stop = useCallback(() => {
        if (synth.current) {
            synth.current.cancel();
            setIsSpeaking(false);
        }
    }, []);

    const pause = useCallback(() => {
        if (synth.current) synth.current.pause();
    }, []);

    const resume = useCallback(() => {
        if (synth.current) synth.current.resume();
    }, []);

    return {
        isSpeaking,
        speak,
        stop,
        pause,
        resume,
        voices,
        selectedVoice,
        setSelectedVoice
    };
};

export default useTextToSpeech;
