import React, { useState, useRef } from "react";
import {
  Paperclip,
  Image as ImageIcon,
  FileCode,
  Sparkles,
  X,
  ChevronRight,
  FileText,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AttachmentMenuProps {
  onImageSelected: (base64Image: string) => void;
  onCodeTextLoaded: (content: string, filename: string) => void;
  onPresetSelected: (promptText: string) => void;
  attachedImage: string | null;
  onClearImage: () => void;
}

export const AttachmentMenu: React.FC<AttachmentMenuProps> = ({
  onImageSelected,
  onCodeTextLoaded,
  onPresetSelected,
  attachedImage,
  onClearImage,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          onImageSelected(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    setIsOpen(false);
    setShowPresets(false);
  };

  const handleCodeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          onCodeTextLoaded(text, file.name);
        }
      };
      reader.readAsText(file);
    }
    setIsOpen(false);
    setShowPresets(false);
  };

  const presetTemplates = [
    {
      title: "Digital Pin D5 Timer Loop",
      desc: "Turn Pin D5 HIGH for 5.0 seconds and LOW for 2.0 seconds",
      prompt: "Write C++ code to turn on pin D5 for 5 seconds and wait 2 seconds in an automated loop.",
    },
    {
      title: "ESP32 Ultrasonic Sensor",
      desc: "HC-SR04 distance measurement with LED threshold alert",
      prompt: "How do I connect an HC-SR04 ultrasonic distance sensor to ESP32? Provide full C++ code with trigger and echo pins.",
    },
    {
      title: "Smart Plant Watering System",
      desc: "Soil moisture sensor triggering a 5V mini water pump relay",
      prompt: "Write C++ code for an automated plant watering system using a soil moisture sensor and relay module on ESP32.",
    },
    {
      title: "Push Button LED Toggle",
      desc: "Toggle digital output pin state with debounced button press",
      prompt: "Write C++ code to toggle an LED on Pin D13 using a push button on Pin D2 with debounce protection.",
    },
  ];

  return (
    <div className="relative inline-block">
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={imageInputRef}
        accept="image/*"
        onChange={handleImageFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={codeInputRef}
        accept=".cpp,.ino,.c,.h,.txt,.json,.md,.py"
        onChange={handleCodeFileChange}
        className="hidden"
      />

      {/* Primary Toggle Attachment Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          setShowPresets(false);
        }}
        title="Add Photos, Code Files, or Hardware Templates"
        className={`p-2.5 rounded-full transition-all duration-200 flex items-center justify-center shadow-sm ${
          isOpen
            ? "bg-emerald-600 text-white rotate-45"
            : "bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 hover:border-gray-400"
        }`}
      >
        <Paperclip className="w-5 h-5 transition-transform duration-200" />
      </button>

      {/* Animated Popover Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute bottom-14 left-0 z-50 w-72 sm:w-80 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/90 p-2.5 space-y-1 font-sans"
          >
            <div className="px-3 py-1.5 border-b border-gray-100 flex items-center justify-between text-xs font-bold text-gray-800">
              <span className="flex items-center gap-1.5 text-emerald-700 uppercase tracking-wider text-[11px]">
                <Zap className="w-3.5 h-3.5" />
                Add Attachments & Code
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {!showPresets ? (
              <div className="space-y-1 pt-1">
                {/* Option 1: Photos & Circuit Diagrams */}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-emerald-50/80 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-gray-900 group-hover:text-emerald-900">
                      Photo or Circuit Diagram
                    </div>
                    <div className="text-[11px] text-gray-500 truncate">
                      Upload schematic, PCB, or reference photo
                    </div>
                  </div>
                </button>

                {/* Option 2: Code or Document File */}
                <button
                  type="button"
                  onClick={() => codeInputRef.current?.click()}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-teal-50/80 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                    <FileCode className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-gray-900 group-hover:text-teal-900">
                      C++ or Code File
                    </div>
                    <div className="text-[11px] text-gray-500 truncate">
                      Upload .cpp, .ino, .h, or text file
                    </div>
                  </div>
                </button>

                {/* Option 3: Quick Hardware Presets */}
                <button
                  type="button"
                  onClick={() => setShowPresets(true)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-amber-50/80 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-gray-900 group-hover:text-amber-900 flex items-center justify-between">
                      <span>Quick Project Presets</span>
                      <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <div className="text-[11px] text-gray-500 truncate">
                      Ready-to-use C++ & hardware templates
                    </div>
                  </div>
                </button>

                {/* Attached Image Status if active */}
                {attachedImage && (
                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between px-2 bg-emerald-50/50 p-2 rounded-xl border border-emerald-200/50">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                      <ImageIcon className="w-4 h-4 text-emerald-600" />
                      <span>Photo Attached</span>
                    </div>
                    <button
                      type="button"
                      onClick={onClearImage}
                      className="text-xs text-red-600 hover:underline flex items-center gap-1 font-medium"
                    >
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Presets Submenu */
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between px-1 pb-1">
                  <button
                    type="button"
                    onClick={() => setShowPresets(false)}
                    className="text-xs text-emerald-700 hover:underline font-semibold flex items-center gap-1"
                  >
                    ← Back
                  </button>
                  <span className="text-[11px] text-gray-400">Select Template</span>
                </div>

                <div className="space-y-1 max-h-56 overflow-y-auto pr-0.5">
                  {presetTemplates.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onPresetSelected(item.prompt);
                        setIsOpen(false);
                        setShowPresets(false);
                      }}
                      className="w-full p-2 rounded-xl hover:bg-emerald-50 border border-gray-100 hover:border-emerald-200 transition-all text-left space-y-0.5"
                    >
                      <div className="text-xs font-bold text-gray-800 flex items-center justify-between">
                        <span>{item.title}</span>
                        <Zap className="w-3 h-3 text-amber-500" />
                      </div>
                      <div className="text-[11px] text-gray-500 leading-tight">
                        {item.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
