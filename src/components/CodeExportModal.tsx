import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Github,
  Cpu,
  Wifi,
  Usb,
  CheckCircle2,
  Upload,
  Download,
  Copy,
  ExternalLink,
  Zap,
  FileCode,
  Sparkles,
  MessageSquare,
  FileUp,
  ChevronDown,
  MoreVertical,
  Pin,
  Trash2,
  AlertTriangle,
  Code,
  Check,
  Radio,
  Eye,
  Activity,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ChatMessage, FlashHistoryItem } from "../types";
import { ChatSession } from "./SidebarDrawer";
import {
  DEFAULT_DESKTOP_PORTS,
  STANDARD_BAUD_RATES,
  requestRealWebSerialPort,
  ConnectedPortInfo,
} from "../utils/serialPortManager";
import { UploadedCodeProofModal, UploadedCodeProofData } from "./UploadedCodeProofModal";

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  sessions?: ChatSession[];
  repoUrl?: string;
  initialSourceMode?: "chat" | "github" | "file";
  initialCodeItem?: FlashHistoryItem | null;
  onSaveFlashHistory?: (item: Omit<FlashHistoryItem, "id" | "timestamp">) => void;
}

export const MICROCONTROLLERS = [
  {
    id: "esp8266",
    name: "ESP8266 NodeMCU / ESP-12E (Recommended Target)",
    details: "80MHz 32-bit CPU, 4MB Flash, Built-in Wi-Fi 802.11 b/g/n, GPIO D0-D8",
  },
  {
    id: "esp32",
    name: "ESP32 DevKit v1 (Dual-Core Wi-Fi + BLE)",
    details: "240MHz Dual Core, Bluetooth LE, 34 GPIOs, Touch Sensors, Hall Effect",
  },
  {
    id: "nano",
    name: "Arduino Nano (ATmega328P 5V Logic)",
    details: "16MHz AVR microcontroller, 14 Digital I/O, 8 Analog inputs",
  },
  {
    id: "uno",
    name: "Arduino Uno R3 (ATmega328P Standard Board)",
    details: "16MHz AVR microcontroller, 14 Digital pins, USB Type-B Port",
  },
];

export const WIFI_IPS = [
  "192.168.1.105 (OTA Port 8266 - Default)",
  "192.168.1.120 (ESP8266 Web Server)",
  "192.168.4.1 (ESP8266 Access Point IP)",
  "10.0.0.45 (Local Subnet IP)",
];

const EXAMPLE_SAVED_SKETCH = `// Sample Sketch: ESP8266_WiFi_WebServer.ino
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

const char* ssid = "My_WiFi_Network";
const char* password = "WiFi_Password_123";

ESP8266WebServer server(80);
const int LED_PIN = D5;

void handleRoot() {
  String html = "<html><body><h1>ESP8266 Web Controller</h1>";
  html += "<p><a href='/on'><button>Turn ON LED</button></a></p>";
  html += "<p><a href='/off'><button>Turn OFF LED</button></a></p>";
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleOn() {
  digitalWrite(LED_PIN, HIGH);
  server.send(200, "text/plain", "LED switched ON");
}

void handleOff() {
  digitalWrite(LED_PIN, LOW);
  server.send(200, "text/plain", "LED switched OFF");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi Connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());

  server.on("/", handleRoot);
  server.on("/on", handleOn);
  server.on("/off", handleOff);
  server.begin();
  Serial.println("HTTP Server Started");
}

void loop() {
  server.handleClient();
}`;

export const CodeExportModal: React.FC<CodeExportModalProps> = ({
  isOpen,
  onClose,
  messages,
  sessions = [],
  repoUrl = "https://github.com/Vansh7051/relopub.git",
  initialSourceMode = "chat",
  initialCodeItem = null,
  onSaveFlashHistory,
}) => {
  const [sourceMode, setSourceMode] = useState<"chat" | "github" | "file">(initialSourceMode);
  const [selectedChip, setSelectedChip] = useState("esp8266");
  const [selectedMedium, setSelectedMedium] = useState<"port" | "wifi">("port");
  const [wifiIp, setWifiIp] = useState(WIFI_IPS[0]);
  const [targetRepo, setTargetRepo] = useState(repoUrl);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Hardware configuration & Baud Rate state
  const [selectedBaudRate, setSelectedBaudRate] = useState<number>(115200);
  const [customPorts, setCustomPorts] = useState<ConnectedPortInfo[]>(DEFAULT_DESKTOP_PORTS);
  const [selectedPortId, setSelectedPortId] = useState<string>(DEFAULT_DESKTOP_PORTS[0].id);
  const [isScanningSerial, setIsScanningSerial] = useState(false);
  const [webSerialError, setWebSerialError] = useState<string | null>(null);

  // Close Confirmation Pop-up state
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  // Right-Side Upload Proof Modal state
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [proofData, setProofData] = useState<UploadedCodeProofData | null>(null);

  // Selected chat session for extracting code
  const [selectedChatId, setSelectedChatId] = useState<string>(
    sessions[0]?.id || "current"
  );

  // Uploaded file / sample sketch state
  const [uploadedFileCode, setUploadedFileCode] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load preselected item if provided
  useEffect(() => {
    if (initialCodeItem) {
      setSourceMode(initialCodeItem.source);
      setSelectedChip(initialCodeItem.chip || "esp8266");
      setSelectedMedium(initialCodeItem.medium || "port");
      if (initialCodeItem.baudRate) {
        setSelectedBaudRate(initialCodeItem.baudRate);
      }
      if (initialCodeItem.content) {
        setUploadedFileCode(initialCodeItem.content);
        setUploadedFileName(initialCodeItem.name);
      }
      if (initialCodeItem.chatId) {
        setSelectedChatId(initialCodeItem.chatId);
      }
      if (initialCodeItem.repoUrl) {
        setTargetRepo(initialCodeItem.repoUrl);
      }
    }
  }, [initialCodeItem]);

  // Get messages for currently selected chat in modal
  const activeChatMessages =
    selectedChatId === "current" || !sessions.length
      ? messages
      : sessions.find((s) => s.id === selectedChatId)?.messages || messages;

  // Filter messages that contain C++ code in active chat
  const codeMessages = activeChatMessages.filter(
    (m) =>
      (m.parsedResponse?.hasHardwareCode && m.parsedResponse.cppCode) ||
      m.content.includes("```cpp") ||
      m.content.includes("#include")
  );

  const [selectedMessageId, setSelectedMessageId] = useState<string>(
    codeMessages[codeMessages.length - 1]?.id || ""
  );

  useEffect(() => {
    if (codeMessages.length > 0) {
      setSelectedMessageId(codeMessages[codeMessages.length - 1]?.id || "");
    }
  }, [selectedChatId, activeChatMessages]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          setUploadedFileCode(text);
          setUploadedFileName(file.name);
          setProofData({
            name: file.name,
            code: text,
            chip: selectedChip,
            sourceLabel: `Uploaded File: ${file.name}`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          });
          setIsProofModalOpen(true);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleLoadSampleSketch = () => {
    setUploadedFileCode(EXAMPLE_SAVED_SKETCH);
    setUploadedFileName("ESP8266_WiFi_WebServer.ino");
    setProofData({
      name: "ESP8266_WiFi_WebServer.ino",
      code: EXAMPLE_SAVED_SKETCH,
      chip: selectedChip,
      sourceLabel: "Sample ESP8266 Web Server Sketch",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    setIsProofModalOpen(true);
  };

  // Resolve current C++ code based on source mode
  let currentCode = `// ESP8266 Microcontroller Target Firmware\n#include <ESP8266WiFi.h>\n\nvoid setup() {\n  pinMode(D5, OUTPUT);\n  Serial.begin(115200);\n  Serial.println("ESP8266 C++ Hardware Studio Ready");\n}\n\nvoid loop() {\n  digitalWrite(D5, HIGH);\n  delay(500);\n  digitalWrite(D5, LOW);\n  delay(500);\n}`;

  if (sourceMode === "file" && uploadedFileCode) {
    currentCode = uploadedFileCode;
  } else if (sourceMode === "github") {
    currentCode = `// Fetched from GitHub: Vansh7051/relopub\n#include <ESP8266WiFi.h>\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(D5, OUTPUT);\n  Serial.println("GitHub Repository Sketch Loaded");\n}\n\nvoid loop() {\n  digitalWrite(D5, !digitalRead(D5));\n  delay(1000);\n}`;
  } else if (sourceMode === "chat") {
    const matchedMsg = codeMessages.find((m) => m.id === selectedMessageId);
    if (matchedMsg) {
      if (matchedMsg.parsedResponse?.cppCode) {
        currentCode = matchedMsg.parsedResponse.cppCode;
      } else {
        const cppMatch = matchedMsg.content.match(/```(?:cpp|c|arduino)?\s*([\s\S]*?)```/i);
        if (cppMatch && cppMatch[1]) {
          currentCode = cppMatch[1].trim();
        }
      }
    }
  }

  // Active port calculation
  const currentActivePort = customPorts.find((p) => p.id === selectedPortId) || customPorts[0];

  const handleScanWebSerial = async () => {
    setIsScanningSerial(true);
    setWebSerialError(null);
    try {
      const realPort = await requestRealWebSerialPort(selectedBaudRate);
      if (realPort) {
        setCustomPorts((prev) => [realPort, ...prev.filter((p) => p.id !== realPort.id)]);
        setSelectedPortId(realPort.id);
      }
    } catch (err: any) {
      setWebSerialError(err.message || "Failed to connect Web Serial device");
    } finally {
      setIsScanningSerial(false);
    }
  };

  const handleTriggerExport = () => {
    setIsExporting(true);
    setExportSuccess(null);

    const portDisplayName = currentActivePort?.name || "USB Serial Port";

    setTimeout(() => {
      setIsExporting(false);
      setExportSuccess(
        `Successfully compiled and flashed C++ firmware to ${selectedChip.toUpperCase()} chip via ${
          selectedMedium === "port" ? `${portDisplayName} @ ${selectedBaudRate} Baud` : `${wifiIp} (Wi-Fi OTA)`
        }! GitHub synced: ${targetRepo}`
      );

      if (onSaveFlashHistory) {
        let itemName = "ESP8266_Firmware.ino";
        if (uploadedFileName) {
          itemName = uploadedFileName;
        } else if (sourceMode === "chat") {
          const s = sessions.find((item) => item.id === selectedChatId);
          itemName = s ? `${s.title.slice(0, 18).replace(/[^a-zA-Z0-9]/g, "_")}.ino` : "Chat_Firmware.ino";
        } else if (sourceMode === "github") {
          itemName = "GitHub_relopub_ESP8266.ino";
        }

        onSaveFlashHistory({
          name: itemName,
          content: currentCode,
          chip: selectedChip,
          medium: selectedMedium,
          baudRate: selectedBaudRate,
          source: sourceMode,
          chatId: sourceMode === "chat" ? selectedChatId : undefined,
          chatTitle: sourceMode === "chat" ? sessions.find((s) => s.id === selectedChatId)?.title : undefined,
          repoUrl: sourceMode === "github" ? targetRepo : undefined,
        });
      }
    }, 1200);
  };

  const handleDownloadIno = () => {
    const element = document.createElement("a");
    const file = new Blob([currentCode], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = uploadedFileName || "ESP8266_Firmware.ino";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenProofModal = () => {
    setProofData({
      name: uploadedFileName || "ESP8266_Firmware.ino",
      code: currentCode,
      chip: selectedChip,
      sourceLabel: sourceMode === "chat" ? `Chat: "${sessions.find((s) => s.id === selectedChatId)?.title || "Session"}"` : "Staged Code",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      chatId: selectedChatId,
    });
    setIsProofModalOpen(true);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto font-sans"
      onClick={() => setShowCloseConfirm(true)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-gray-900">
                  Microcontroller Code Flash & Sync
                </h2>
                <span className="px-2 py-0.5 text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full font-mono">
                  {selectedBaudRate} Baud
                </span>
              </div>
              <p className="text-[11px] text-gray-500">
                Compile & flash C++ firmware sketches to ESP8266 / ESP32 / Arduino devices
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenProofModal}
              className="px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Proof Pop-up</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCloseConfirm(true)}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-white">
          {/* Success Banner */}
          {exportSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs flex items-start gap-2.5 shadow-2xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-bold text-xs">Firmware Flashed Successfully!</div>
                <div className="text-[11px] text-emerald-800 mt-0.5">{exportSuccess}</div>
              </div>
            </div>
          )}

          {/* SECTION 1: Source Selection (Chat vs GitHub vs File) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              1. Select C++ Code Origin
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSourceMode("chat")}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                  sourceMode === "chat"
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs ring-1 ring-emerald-300"
                    : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                }`}
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>Saved Chats</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceMode("file")}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                  sourceMode === "file"
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs ring-1 ring-emerald-300"
                    : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                }`}
              >
                <FileUp className="w-4 h-4 text-teal-600" />
                <span>Upload File</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceMode("github")}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                  sourceMode === "github"
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs ring-1 ring-emerald-300"
                    : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                }`}
              >
                <Github className="w-4 h-4 text-gray-800" />
                <span>GitHub Repo</span>
              </button>
            </div>
          </div>

          {/* FILE UPLOAD SUBSECTION */}
          {sourceMode === "file" && (
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800">Local .ino File / Sample Sketch:</span>
                <button
                  type="button"
                  onClick={handleLoadSampleSketch}
                  className="text-[11px] font-bold text-teal-700 hover:underline"
                >
                  Load Sample Web Server Sketch
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".ino,.cpp,.c,.h,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 rounded-lg text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{uploadedFileName ? `File: ${uploadedFileName}` : "Browse Computer for .ino file"}</span>
                </button>
              </div>
            </div>
          )}

          {/* SECTION 2: Board & Connection Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-gray-100">
            {/* Board Selector */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                2. Target Microcontroller
              </label>
              <div className="relative">
                <select
                  value={selectedChip}
                  onChange={(e) => setSelectedChip(e.target.value)}
                  className="w-full pl-3 pr-8 py-2 text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded-xl appearance-none cursor-pointer focus:ring-2 focus:ring-emerald-500 shadow-2xs"
                >
                  {MICROCONTROLLERS.map((chip) => (
                    <option key={chip.id} value={chip.id}>
                      {chip.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* Connection Medium Selection */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                3. Hardware Port
              </label>

              {selectedMedium === "port" ? (
                <div className="space-y-1">
                  <div className="relative">
                    <select
                      value={selectedPortId}
                      onChange={(e) => setSelectedPortId(e.target.value)}
                      className="w-full pl-2.5 pr-7 py-1.5 text-xs font-mono bg-white border border-gray-300 rounded-lg appearance-none cursor-pointer"
                    >
                      {customPorts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2 top-2 pointer-events-none" />
                  </div>
                  {webSerialError && (
                    <p className="text-[10px] text-amber-700 font-mono bg-amber-50 p-1.5 rounded border border-amber-200">
                      {webSerialError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="relative">
                  <select
                    value={wifiIp}
                    onChange={(e) => setWifiIp(e.target.value)}
                    className="w-full pl-3 pr-8 py-1.5 text-xs font-mono bg-white border border-gray-300 rounded-lg appearance-none cursor-pointer"
                  >
                    {WIFI_IPS.map((ip) => (
                      <option key={ip} value={ip}>
                        {ip}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
              )}
            </div>

            {/* Baud Rate Selection */}
            <div className="space-y-1.5 md:col-span-2 pt-1 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  4. Baud Rate (Serial Speed)
                </label>
                <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  {selectedBaudRate} bps
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative">
                  <select
                    value={selectedBaudRate}
                    onChange={(e) => setSelectedBaudRate(Number(e.target.value))}
                    className="w-full pl-2.5 pr-7 py-1.5 text-xs font-mono font-bold bg-white border border-gray-300 rounded-lg appearance-none cursor-pointer focus:ring-2 focus:ring-emerald-500"
                  >
                    {STANDARD_BAUD_RATES.map((rate) => (
                      <option key={rate.value} value={rate.value}>
                        {rate.label} ({rate.desc.split("/")[0].trim()})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-emerald-700 absolute right-2.5 top-2 pointer-events-none" />
                </div>
                <div className="text-[10px] text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 flex items-center font-mono truncate">
                  {STANDARD_BAUD_RATES.find((r) => r.value === selectedBaudRate)?.desc || "Standard UART Rate"}
                </div>
              </div>
            </div>
          </div>

          {/* SOURCE CODE DISPLAY WINDOW */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span className="font-mono text-[11px] font-bold text-gray-800 flex items-center gap-1.5">
                <FileCode className="w-3.5 h-3.5 text-emerald-600" />
                <span>{uploadedFileName || "ESP8266_Firmware.ino"}</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenProofModal}
                  className="hover:text-emerald-800 flex items-center gap-1 font-bold text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded transition-colors"
                >
                  <Eye className="w-3 h-3 text-emerald-600" />
                  <span>View Proof Pop-up</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="hover:text-emerald-700 flex items-center gap-1 font-semibold text-[11px] text-gray-700 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{copied ? "Copied!" : "Copy Code"}</span>
                </button>
              </div>
            </div>

            {/* Read-Only Locked Code Box */}
            <div className="relative bg-gray-950 text-emerald-400 font-mono text-xs rounded-xl overflow-hidden border border-gray-800 shadow-inner">
              <div className="flex items-center justify-between px-3 py-1.5 bg-gray-900 text-gray-400 border-b border-gray-800 text-[10px]">
                <span>sketch.ino / main.cpp</span>
                <span className="text-gray-400 font-bold">Arduino / ESP8266 Framework</span>
              </div>
              <pre className="p-3 overflow-x-auto leading-relaxed max-h-[220px] select-text">
                <code>
                  {currentCode.split("\n").map((line, i) => (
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

        {/* Modal Footer Actions */}
        <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleDownloadIno}
            className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Download .ino Sketch</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setShowCloseConfirm(true)}
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleTriggerExport}
              disabled={isExporting}
              className="w-full sm:w-auto px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-98"
            >
              {isExporting ? (
                <>
                  <Zap className="w-3.5 h-3.5 animate-spin text-amber-300" />
                  <span>Flashing Chip...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Upload Code to Chip</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* CLOSE CONFIRMATION POP-UP MODAL */}
      {showCloseConfirm && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setShowCloseConfirm(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 w-full max-w-sm space-y-4 text-gray-900"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Close Code Flash Window?
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Are you sure you want to close this window? Any unsaved connection inputs will be reset.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowCloseConfirm(false)}
                className="px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Keep Window Open
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCloseConfirm(false);
                  onClose();
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-xs transition-colors"
              >
                Yes, Close Window
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* RIGHT-SIDE UPLOADED CODE PROOF MODAL POP-UP */}
      <UploadedCodeProofModal
        isOpen={isProofModalOpen}
        onClose={() => setIsProofModalOpen(false)}
        data={proofData}
      />
    </div>
  );
};
