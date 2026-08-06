import React, { useState, useEffect } from "react";
import {
  X,
  Copy,
  Check,
  Download,
  Cpu,
  Zap,
  ShieldCheck,
  Layers,
  Play,
  Pause,
  RefreshCw,
  Upload,
  FileSpreadsheet,
} from "lucide-react";
import { AIResponseData } from "../types";

interface CodeInspectorModalProps {
  data: AIResponseData;
  isOpen: boolean;
  onClose: () => void;
  onUploadCode?: (code: string) => void;
}

export const CodeInspectorModal: React.FC<CodeInspectorModalProps> = ({
  data,
  isOpen,
  onClose,
  onUploadCode,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedModules, setCopiedModules] = useState(false);
  const [activeTab, setActiveTab] = useState<"code" | "diagram" | "waveform" | "parts">("code");
  const [simPlaying, setSimPlaying] = useState(true);
  const [simTime, setSimTime] = useState(0);

  // Waveform simulator loop for 5s ON / 2s OFF or standard timing
  useEffect(() => {
    let interval: any;
    if (simPlaying && isOpen) {
      interval = setInterval(() => {
        setSimTime((prev) => (prev + 0.2) % 7); // 7 second cycle (5s + 2s)
      }, 200);
    }
    return () => clearInterval(interval);
  }, [simPlaying, isOpen]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(data.cppCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadCode = () => {
    const element = document.createElement("a");
    const file = new Blob([data.cppCode], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = "firmware_sketch.ino";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Formatted copy of module list as clean markdown / tabular format
  const getFormattedModuleText = () => {
    let text = `# VELOCIT Hardware BOM & Module Specification\n\n`;
    text += `| Module # | Component Name | Quantity | Wiring / Notes |\n`;
    text += `| :--- | :--- | :--- | :--- |\n`;
    data.hardwareComponents.forEach((item) => {
      text += `| Mod #${item.moduleNumber} | ${item.component} | ${item.quantity} | ${item.details} |\n`;
    });
    text += `\n## Circuit Pinout Connections:\n\`\`\`\n${data.connectionDiagram}\n\`\`\`\n`;
    if (data.safetyTips && data.safetyTips.length > 0) {
      text += `\n## Safety Tips:\n`;
      data.safetyTips.forEach((tip) => {
        text += `- ${tip}\n`;
      });
    }
    return text;
  };

  const handleCopyModules = () => {
    const formatted = getFormattedModuleText();
    navigator.clipboard.writeText(formatted);
    setCopiedModules(true);
    setTimeout(() => setCopiedModules(false), 2000);
  };

  const handleDownloadChipFile = () => {
    const formatted = getFormattedModuleText();
    const element = document.createElement("a");
    const file = new Blob([formatted], { type: "text/markdown;charset=utf-8" });
    element.href = URL.createObjectURL(file);
    element.download = "chip_hardware_bom_spec.md";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleTriggerUpload = () => {
    if (onUploadCode) {
      onUploadCode(data.cppCode);
    }
    onClose();
  };

  const isD5Timing = simTime < 5; // 0 to 5s = HIGH, 5 to 7s = LOW

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto font-sans"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs shrink-0">
              <Cpu className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 truncate">
                  VELOCIT C++ Hardware Code Workbench
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300 uppercase">
                  Verified
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate">
                {data.confirmationSummary || "Generated Microcontroller C++ Code & Circuit Wiring"}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Upload Code Button */}
            <button
              type="button"
              onClick={handleTriggerUpload}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-all shadow-xs"
              title="Upload code to Flash Studio"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Code</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white hover:bg-gray-100 text-gray-700 rounded-lg transition-colors border border-gray-300"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? "Copied" : "Copy Code"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCode}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-gray-900 hover:bg-black text-white rounded-lg transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .INO</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-gray-200 bg-white overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("code")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "code"
                ? "border-emerald-600 text-emerald-800 bg-emerald-50/60 rounded-t-lg"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Cpu className="w-4 h-4 text-emerald-600" />
            <span>C++ Source Code</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("waveform")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "waveform"
                ? "border-emerald-600 text-emerald-800 bg-emerald-50/60 rounded-t-lg"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Zap className="w-4 h-4 text-amber-500" />
            <span>Live Signal Waveform</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("diagram")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "diagram"
                ? "border-emerald-600 text-emerald-800 bg-emerald-50/60 rounded-t-lg"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Layers className="w-4 h-4 text-teal-600" />
            <span>Pin Connection Diagram</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("parts")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "parts"
                ? "border-emerald-600 text-emerald-800 bg-emerald-50/60 rounded-t-lg"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Required Modules ({data.hardwareComponents?.length || 0})</span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-gray-50/50">
          {/* TAB 1: C++ CODE (Clean without 3 boxes as requested in Point 7) */}
          {activeTab === "code" && (
            <div className="space-y-4">
              {/* Code Box */}
              <div className="relative bg-gray-950 text-emerald-400 font-mono text-xs rounded-xl overflow-hidden border border-gray-800 shadow-inner">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-900 text-gray-400 border-b border-gray-800 text-[11px]">
                  <span>sketch.ino / main.cpp</span>
                  <span className="text-gray-400 font-bold">Arduino / ESP8266 C++ Framework</span>
                </div>
                <pre className="p-4 overflow-x-auto leading-relaxed max-h-[520px]">
                  <code>
                    {data.cppCode.split("\n").map((line, i) => (
                      <div key={i} className="table-row">
                        <span className="table-cell pr-4 text-right select-none text-gray-600 w-8">{i + 1}</span>
                        <span className="table-cell text-gray-100">{line}</span>
                      </div>
                    ))}
                  </code>
                </pre>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE WAVEFORM SIMULATION */}
          {activeTab === "waveform" && (
            <div className="space-y-6 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">GPIO Digital Signal Timing Simulator</h3>
                  <p className="text-xs text-gray-500">Simulating Pin D5 logic state: 5.0 seconds HIGH (+5V) followed by 2.0 seconds LOW (0V)</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSimPlaying(!simPlaying)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-black"
                  >
                    {simPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{simPlaying ? "Pause Waveform" : "Resume"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimTime(0)}
                    className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs"
                    title="Reset Time"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Status Indicator */}
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full ${isD5Timing ? "bg-emerald-500 animate-ping" : "bg-gray-400"}`} />
                  <div>
                    <div className="text-xs font-bold text-gray-900">
                      Pin State: <span className={isD5Timing ? "text-emerald-600" : "text-gray-500"}>{isD5Timing ? "HIGH (+5V / RUNNING)" : "LOW (0V / WAITING)"}</span>
                    </div>
                    <div className="text-[11px] text-gray-500">Current Cycle Time: {simTime.toFixed(1)}s / 7.0s</div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold bg-gray-200 text-gray-800 px-2.5 py-1 rounded-md">
                    {isD5Timing ? "Run Phase (5s)" : "Wait Phase (2s)"}
                  </span>
                </div>
              </div>

              {/* Visual Waveform Canvas Graph */}
              <div className="relative h-44 bg-gray-950 rounded-xl overflow-hidden p-4 border border-gray-800 flex flex-col justify-between">
                <div className="absolute left-2 top-3 text-[10px] text-emerald-400 font-mono font-bold">HIGH (+5V)</div>
                <div className="absolute left-2 bottom-3 text-[10px] text-gray-500 font-mono">LOW (0V)</div>

                <div className="absolute inset-x-0 top-8 border-b border-gray-800 border-dashed" />
                <div className="absolute inset-x-0 bottom-8 border-b border-gray-800 border-dashed" />

                <svg className="w-full h-full overflow-visible" viewBox="0 0 700 100" preserveAspectRatio="none">
                  <path
                    d="M 0,20 L 500,20 L 500,80 L 700,80"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3"
                  />
                  <path
                    d="M 0,20 L 500,20 L 500,80 L 700,80 L 700,100 L 0,100 Z"
                    fill="rgba(16, 185, 129, 0.1)"
                  />
                  <line
                    x1={(simTime / 7) * 700}
                    y1="0"
                    x2={(simTime / 7) * 700}
                    y2="100"
                    stroke="#f59e0b"
                    strokeWidth="2"
                    strokeDasharray="4"
                  />
                </svg>

                <div className="flex justify-between text-[10px] text-gray-400 font-mono pt-2 border-t border-gray-800">
                  <span>0.0s (Start)</span>
                  <span>2.5s (ON)</span>
                  <span className="text-amber-400 font-bold">5.0s (Switch to LOW)</span>
                  <span>7.0s (Loop Reset)</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: WIRING DIAGRAM */}
          {activeTab === "diagram" && (
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-xl border border-gray-200">
                <h3 className="text-sm font-bold text-gray-900 mb-2">Hardware Wiring & Pinout Guide</h3>
                <p className="text-xs text-gray-600 mb-4">Follow this exact physical connection layout on your breadboard:</p>
                <div className="bg-gray-900 text-gray-100 font-mono text-xs p-4 rounded-xl overflow-x-auto whitespace-pre leading-relaxed border border-gray-800 shadow-sm">
                  {data.connectionDiagram}
                </div>
              </div>

              {data.safetyTips && data.safetyTips.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-900 text-xs space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-amber-800">
                    <ShieldCheck className="w-4 h-4 text-amber-600" /> Electrical Safety & Voltage Warning
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-amber-900/90 pl-1">
                    {data.safetyTips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: REQUIRED MODULES (Enhanced with Copy & Download Chip File - Point 8) */}
          {activeTab === "parts" && (
            <div className="space-y-4">
              {/* Header Action Bar */}
              <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-gray-200 flex-wrap gap-2 shadow-2xs">
                <div>
                  <h3 className="text-xs font-bold text-gray-900">
                    Bill of Materials (BOM) & Hardware Checklist
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Formatted component specifications and pin allocations.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyModules}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-900 border border-gray-300 rounded-lg transition-colors"
                  >
                    {copiedModules ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedModules ? "Copied Formatted BOM" : "Copy Modules"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadChipFile}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-300" />
                    <span>Download Chip File</span>
                  </button>
                </div>
              </div>

              {/* Modules List */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                <div className="divide-y divide-gray-200">
                  {data.hardwareComponents.map((item, index) => (
                    <div key={index} className="p-4 flex items-center justify-between text-xs hover:bg-gray-50/80">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-900">{item.component}</span>
                        <div className="text-gray-500">{item.details}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 bg-gray-100 text-gray-700 font-mono rounded-md border border-gray-200">
                          Mod #{item.moduleNumber}
                        </span>
                        <span className="px-2 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-md">
                          Qty: {item.quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Formatted Chip File Card Display at Bottom */}
              <div className="bg-gray-900 text-gray-200 p-4 rounded-xl border border-gray-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-400 border-b border-gray-800 pb-2">
                  <div className="flex items-center gap-1.5 font-mono text-emerald-400 font-bold">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Formatted Chip Specification (chip_hardware_bom_spec.md)</span>
                  </div>
                  <span className="text-[10px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded font-mono">Ready to Export</span>
                </div>
                <div className="font-mono text-[11px] text-gray-300 max-h-40 overflow-y-auto whitespace-pre leading-relaxed bg-black/40 p-3 rounded-lg border border-gray-800">
                  {getFormattedModuleText()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs text-gray-500">
          <span>AI Generator Engine: <strong>VELOCIT C++ Firmware Engine</strong></span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg transition-colors"
          >
            Close Workbench
          </button>
        </div>
      </div>
    </div>
  );
};
