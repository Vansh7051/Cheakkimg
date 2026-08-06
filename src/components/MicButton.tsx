import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, X, Check, Radio } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface MicButtonProps {
  onTranscript: (text: string) => void;
  currentInputText?: string;
  disabled?: boolean;
}

export const MicButton: React.FC<MicButtonProps> = ({
  onTranscript,
  currentInputText = "",
  disabled,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<any>(null);
  const baseTextRef = useRef<string>("");
  const isManuallyStoppedRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      stopRecordingCleanup();
    };
  }, []);

  const stopRecordingCleanup = () => {
    isManuallyStoppedRef.current = true;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const cleanDeduplicatedText = (text: string): string => {
    if (!text) return "";
    const words = text.trim().split(/\s+/);
    const cleaned: string[] = [];

    for (let i = 0; i < words.length; i++) {
      const current = words[i];
      const prev1 = cleaned[cleaned.length - 1];
      const prev2 = cleaned[cleaned.length - 2];

      // Prevent 2+ consecutive identical words (e.g. "so so so" -> "so")
      if (
        prev1 &&
        current.toLowerCase() === prev1.toLowerCase() &&
        prev2 &&
        current.toLowerCase() === prev2.toLowerCase()
      ) {
        continue;
      }
      cleaned.push(current);
    }
    return cleaned.join(" ");
  };

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech Recognition is not supported on this browser. Please type your request directly!"
      );
      return;
    }

    stopRecordingCleanup();
    isManuallyStoppedRef.current = false;
    setErrorMsg(null);
    setLiveTranscript("");
    setRecordSeconds(0);
    baseTextRef.current = currentInputText.trim();

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event: any) => {
        let finalStr = "";
        let interimStr = "";

        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const chunk = res[0].transcript;
          if (res.isFinal) {
            finalStr += chunk + " ";
          } else {
            interimStr += chunk;
          }
        }

        const combinedRaw = (finalStr + interimStr).trim();
        const cleanText = cleanDeduplicatedText(combinedRaw);
        setLiveTranscript(cleanText);

        // Update the main input text field live in real-time
        if (cleanText) {
          const combinedOutput = baseTextRef.current
            ? `${baseTextRef.current} ${cleanText}`
            : cleanText;
          onTranscript(combinedOutput);
        }
      };

      rec.onerror = (event: any) => {
        console.warn("Speech recognition error event:", event.error);
        if (event.error === "not-allowed") {
          setErrorMsg("Microphone permission denied.");
          stopRecordingCleanup();
        } else if (event.error === "no-speech") {
          // Keep listening softly
        }
      };

      rec.onend = () => {
        // Auto-restart if user has not manually stopped recording yet
        if (!isManuallyStoppedRef.current && recognitionRef.current) {
          try {
            rec.start();
          } catch {}
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);

      // Timer counter
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setErrorMsg("Failed to start mic.");
      stopRecordingCleanup();
    }
  };

  const handleFinishAndConvert = () => {
    const finalSpeechText = liveTranscript.trim();
    stopRecordingCleanup();

    if (finalSpeechText) {
      const combinedOutput = baseTextRef.current
        ? `${baseTextRef.current} ${finalSpeechText}`
        : finalSpeechText;
      onTranscript(combinedOutput);
    }
  };

  const handleCancelRecording = () => {
    stopRecordingCleanup();
    setLiveTranscript("");
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="relative inline-flex items-center">
      {/* Primary Mic Button */}
      <button
        type="button"
        onClick={isListening ? handleFinishAndConvert : startListening}
        disabled={disabled}
        title={
          isListening
            ? "Recording... Click to convert voice to text"
            : "Click to start Voice Recording"
        }
        className={`p-2.5 rounded-full transition-all duration-200 flex items-center justify-center shadow-sm relative ${
          isListening
            ? "bg-red-500 text-white ring-4 ring-red-200 shadow-red-200"
            : "bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 hover:border-gray-400"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        {isListening ? (
          <Square className="w-4 h-4 fill-current animate-pulse" />
        ) : (
          <Mic className="w-5 h-5" />
        )}
      </button>

      {/* Live Voice Recording Animated Popover */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-14 left-0 sm:-left-2 z-50 bg-gray-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-gray-800 w-80 sm:w-96"
          >
            {/* Header: Status + Waveform + Timer */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
                <span className="text-xs font-bold text-red-400 tracking-wide uppercase">
                  Recording Voice
                </span>
                <span className="text-xs font-mono text-gray-400 bg-gray-800 px-2 py-0.5 rounded-md">
                  {formatTimer(recordSeconds)}
                </span>
              </div>

              {/* Animated Waveform Bars */}
              <div className="flex items-center gap-1 h-4">
                <motion.div
                  animate={{ height: [4, 16, 6, 14, 4] }}
                  transition={{ repeat: Infinity, duration: 0.6 }}
                  className="w-1 bg-red-400 rounded-full"
                />
                <motion.div
                  animate={{ height: [8, 4, 18, 6, 8] }}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  className="w-1 bg-emerald-400 rounded-full"
                />
                <motion.div
                  animate={{ height: [6, 14, 4, 16, 6] }}
                  transition={{ repeat: Infinity, duration: 0.7 }}
                  className="w-1 bg-teal-400 rounded-full"
                />
                <motion.div
                  animate={{ height: [12, 6, 16, 4, 12] }}
                  transition={{ repeat: Infinity, duration: 0.4 }}
                  className="w-1 bg-red-400 rounded-full"
                />
              </div>
            </div>

            {/* Live Transcript Stream */}
            <div className="py-2.5 min-h-[50px] max-h-24 overflow-y-auto text-xs text-gray-200 leading-relaxed font-sans">
              {liveTranscript ? (
                <p className="bg-gray-800/60 p-2 rounded-lg border border-gray-700/50">
                  "{liveTranscript}"
                </p>
              ) : (
                <p className="text-gray-500 italic flex items-center gap-2">
                  <Radio className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  Listening... speak clearly into your microphone
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-800 text-xs">
              <button
                type="button"
                onClick={handleCancelRecording}
                className="flex items-center gap-1 text-gray-400 hover:text-white px-2 py-1 rounded-md hover:bg-gray-800 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>

              <button
                type="button"
                onClick={handleFinishAndConvert}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-3 py-1.5 rounded-lg shadow-sm transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                Done & Convert
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Toast */}
      {errorMsg && (
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-red-900 text-white text-[11px] px-2.5 py-1 rounded-md whitespace-nowrap shadow-md">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
