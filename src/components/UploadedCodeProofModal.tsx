import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  FileCode,
  Copy,
  Check,
  Download,
  Zap,
  Cpu,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface UploadedCodeProofData {
  name: string;
  code: string;
  chip: string;
  sourceLabel: string;
  timestamp: string;
  chatId?: string;
  chatTitle?: string;
}

interface UploadedCodeProofModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: UploadedCodeProofData | null;
  onNavigateToStudio?: () => void;
}

export const UploadedCodeProofModal: React.FC<UploadedCodeProofModalProps> = ({
  isOpen,
  onClose,
  data,
  onNavigateToStudio,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !data) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(data.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement("a");
    const file = new Blob([data.code], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = data.name.endsWith(".ino") ? data.name : `${data.name}.ino`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const lineCount = data.code.split("\n").length;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
        {/* Backdrop for closing by clicking outside */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        />

        {/* Right-Side Pop-up Panel */}
        <motion.div
          initial={{ x: "100%", opacity: 0.5 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="relative w-full max-w-lg bg-white shadow-2xl border-l border-gray-200 flex flex-col h-full z-10 font-sans"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-gray-200 bg-gradient-to-r from-emerald-50 via-teal-50/40 to-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                <CheckCircle2 className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-gray-900">
                    Uploaded Code Proof
                  </h3>
                  <span className="px-2 py-0.5 text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full uppercase">
                    Stage Verified
                  </span>
                </div>
                <p className="text-[11px] text-gray-500">
                  Firmware sketch uploaded & ready for microcontroller flashing
                </p>
              </div>
            </div>

            {/* Close Button on Right Side */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              title="Close Proof Pop-up"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50/40">
            {/* Verification Proof Summary Card */}
            <div className="p-3.5 bg-white border border-emerald-200 rounded-xl shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-emerald-600" />
                  <span className="font-mono text-xs font-bold text-gray-900 truncate max-w-[240px]">
                    {data.name}
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 font-mono">
                  {data.timestamp}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-gray-100">
                <div className="flex items-center gap-1.5 text-gray-600">
                  <Cpu className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Target: <strong className="text-gray-900 uppercase">{data.chip}</strong></span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                  <span>Lines: <strong className="text-gray-900">{lineCount} LOC</strong></span>
                </div>
              </div>

              <div className="text-[10px] text-gray-600 bg-gray-50 p-2 rounded-lg border border-gray-200 truncate">
                <span className="font-semibold text-gray-700">Origin: </span>
                {data.sourceLabel || "VELOCIT AI Hardware Generator"}
              </div>
            </div>

            {/* Code Display */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                  <FileCode className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Installed C++ Source Code</span>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>

              {/* Code Box: syntax highlighted */}
              <div className="relative bg-gray-950 text-emerald-400 font-mono text-xs rounded-xl overflow-hidden border border-gray-800 shadow-inner">
                <div className="flex items-center justify-between px-3.5 py-2 bg-gray-900 text-gray-400 border-b border-gray-800 text-[10px]">
                  <span>sketch.ino / main.cpp</span>
                  <span className="text-gray-400 font-bold">Arduino / C++ Framework</span>
                </div>

                <pre className="p-3.5 overflow-x-auto leading-relaxed max-h-[380px] select-text">
                  <code>
                    {data.code.split("\n").map((line, i) => (
                      <div key={i} className="table-row">
                        <span className="table-cell pr-3 text-right select-none text-gray-600 w-6">
                          {i + 1}
                        </span>
                        <span className="table-cell text-gray-100 whitespace-pre">
                          {line}
                        </span>
                      </div>
                    ))}
                  </code>
                </pre>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-gray-200 bg-white flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4 text-gray-600" />
              <span>Download .ino</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2.5 text-gray-600 hover:text-gray-900 text-xs font-semibold rounded-xl hover:bg-gray-100 transition-colors"
              >
                Close
              </button>

              {onNavigateToStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateToStudio();
                    onClose();
                  }}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>Flash Studio</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
