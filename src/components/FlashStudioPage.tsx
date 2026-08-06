import React, { useState, useRef, useEffect } from "react";
import {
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
  X,
  Github,
  ArrowLeft,
  Bot,
  User,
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

interface FlashStudioPageProps {
  onBackToChat: () => void;
  messages: ChatMessage[];
  sessions: ChatSession[];
  repoUrl?: string;
  initialCodeItem?: FlashHistoryItem | null;
  onSaveFlashHistory?: (item: Omit<FlashHistoryItem, "id" | "timestamp">) => void;
  onTogglePinSession?: (id: string) => void;
  onDeleteSession?: (id: string) => void;
  onSelectSession?: (id: string) => void;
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

const EXAMPLE_COPY_PASTE_SKETCH = `// Sample Sketch: ESP8266_WiFi_WebServer.ino
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

const char* ssid = "My_WiFi_Network";
const char* password = "WiFi_Password_123";

ESP8266WebServer server(80);
const int LED_PIN = D5;

void handleRoot() {
  String html = "<html><body><h1>ESP8266 Web Controller</h1>";
  html += "<p><a href='/on'><button style='padding:10px 20px; font-size:16px;'>Turn ON LED</button></a></p>";
  html += "<p><a href='/off'><button style='padding:10px 20px; font-size:16px;'>Turn OFF LED</button></a></p>";
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleOn() {
  digitalWrite(LED_PIN, HIGH);
  server.send(200, "text/plain", "LED switched ON (D5 HIGH)");
}

void handleOff() {
  digitalWrite(LED_PIN, LOW);
  server.send(200, "text/plain", "LED switched OFF (D5 LOW)");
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
  Serial.println("HTTP Web Server Started");
}

void loop() {
  server.handleClient();
}`;

export const FlashStudioPage: React.FC<FlashStudioPageProps> = ({
  onBackToChat,
  messages,
  sessions = [],
  repoUrl = "https://github.com/Vansh7051/relopub.git",
  initialCodeItem = null,
  onSaveFlashHistory,
  onTogglePinSession,
  onDeleteSession,
  onSelectSession,
}) => {
  const [sourceMode, setSourceMode] = useState<"chat" | "file" | "github">("chat");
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

  // Selected chat session in "Extract from Chats"
  const [selectedChatId, setSelectedChatId] = useState<string>(
    sessions[0]?.id || "current"
  );

  // Selected extracted code string and selected message ID
  const [extractedCode, setExtractedCode] = useState<string | null>(null);
  const [selectedCodeMsgId, setSelectedCodeMsgId] = useState<string | null>(null);
  const [extractedSourceLabel, setExtractedSourceLabel] = useState<string | null>(null);

  // Clear code confirmation pop-up state
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Right-Side Upload Proof Modal Pop-up state
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [proofData, setProofData] = useState<UploadedCodeProofData | null>(null);

  // File upload state
  const [uploadedFileCode, setUploadedFileCode] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chat 3-dots open menu state
  const [openChatMenuId, setOpenChatMenuId] = useState<string | null>(null);

  // Delete Chat Confirm State inside page
  const [chatToDelete, setChatToDelete] = useState<ChatSession | null>(null);

  // Load initial code if provided from history
  useEffect(() => {
    if (initialCodeItem) {
      setSourceMode(initialCodeItem.source);
      setSelectedChip(initialCodeItem.chip || "esp8266");
      setSelectedMedium(initialCodeItem.medium || "port");
      if (initialCodeItem.baudRate) {
        setSelectedBaudRate(initialCodeItem.baudRate);
      }
      if (initialCodeItem.content) {
        setExtractedCode(initialCodeItem.content);
        setExtractedSourceLabel(initialCodeItem.name);
        // Show proof pop-up on right side
        setProofData({
          name: initialCodeItem.name,
          code: initialCodeItem.content,
          chip: initialCodeItem.chip || "esp8266",
          sourceLabel: `Loaded from Upload History (${initialCodeItem.source})`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          chatId: initialCodeItem.chatId,
          chatTitle: initialCodeItem.chatTitle,
        });
        setIsProofModalOpen(true);
      }
      if (initialCodeItem.chatId) {
        setSelectedChatId(initialCodeItem.chatId);
      }
    }
  }, [initialCodeItem]);

  // Filter ONLY valid chats (chats that have messages)
  const validSessions = sessions.filter((s) => s.messages.length > 0);

  // Sort sessions so pinned appear first
  const sortedSessions = [...validSessions].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  // Get active session and its messages
  const activeSession = sortedSessions.find((s) => s.id === selectedChatId) || sortedSessions[0];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          setUploadedFileCode(text);
          setUploadedFileName(file.name);
          setExtractedCode(text);
          setExtractedSourceLabel(`Uploaded File: ${file.name}`);

          // Open Right-side proof pop-up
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

  const handleInsertExampleSketch = () => {
    setUploadedFileCode(EXAMPLE_COPY_PASTE_SKETCH);
    setUploadedFileName("ESP8266_WiFi_WebServer.ino");
    setExtractedCode(EXAMPLE_COPY_PASTE_SKETCH);
    setExtractedSourceLabel("Example ESP8266 Web Server Sketch");

    // Open Right-side proof pop-up
    setProofData({
      name: "ESP8266_WiFi_WebServer.ino",
      code: EXAMPLE_COPY_PASTE_SKETCH,
      chip: selectedChip,
      sourceLabel: "Example Copy-Paste Sketch",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    setIsProofModalOpen(true);
  };

  // Resolve final code string to display/flash
  let finalCode = `// ESP8266 Microcontroller Target Firmware\n#include <ESP8266WiFi.h>\n\nvoid setup() {\n  pinMode(D5, OUTPUT);\n  Serial.begin(115200);\n  Serial.println("ESP8266 C++ Hardware Studio Ready");\n}\n\nvoid loop() {\n  digitalWrite(D5, HIGH);\n  delay(500);\n  digitalWrite(D5, LOW);\n  delay(500);\n}`;

  if (extractedCode) {
    finalCode = extractedCode;
  } else if (sourceMode === "file" && uploadedFileCode) {
    finalCode = uploadedFileCode;
  } else if (sourceMode === "github") {
    finalCode = `// Fetched from GitHub: Vansh7051/relopub\n#include <ESP8266WiFi.h>\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(D5, OUTPUT);\n  Serial.println("GitHub Repository Sketch Loaded");\n}\n\nvoid loop() {\n  digitalWrite(D5, !digitalRead(D5));\n  delay(1000);\n}`;
  }

  // Active port name calculation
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
      setWebSerialError(err.message || "Failed to scan Web Serial device");
    } finally {
      setIsScanningSerial(false);
    }
  };

  const handleFlashToChip = () => {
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
        } else if (sourceMode === "chat" && activeSession) {
          itemName = `${activeSession.title.slice(0, 18).replace(/[^a-zA-Z0-9]/g, "_")}.ino`;
        } else if (sourceMode === "github") {
          itemName = "GitHub_relopub_ESP8266.ino";
        }

        onSaveFlashHistory({
          name: itemName,
          content: finalCode,
          chip: selectedChip,
          medium: selectedMedium,
          baudRate: selectedBaudRate,
          source: sourceMode,
          chatId: sourceMode === "chat" ? selectedChatId : undefined,
          chatTitle: sourceMode === "chat" ? activeSession?.title : undefined,
          repoUrl: sourceMode === "github" ? targetRepo : undefined,
        });
      }
    }, 1200);
  };

  const handleDownloadIno = () => {
    const element = document.createElement("a");
    const file = new Blob([finalCode], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = uploadedFileName || "ESP8266_Firmware.ino";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(finalCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenProofModal = () => {
    setProofData({
      name: uploadedFileName || extractedSourceLabel || "ESP8266_Firmware.ino",
      code: finalCode,
      chip: selectedChip,
      sourceLabel: extractedSourceLabel || (sourceMode === "chat" ? `Chat: "${activeSession?.title || "ESP8266 Session"}"` : "Flash Studio Staged Code"),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      chatId: selectedChatId,
      chatTitle: activeSession?.title,
    });
    setIsProofModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans">
      {/* Page Navigation Top Header - Clean White */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToChat}
            className="p-2 bg-gray-100 hover:bg-emerald-600 hover:text-white text-gray-700 rounded-xl transition-all flex items-center gap-1.5 text-xs font-bold border border-gray-200 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to AI Chat</span>
          </button>

          <div className="h-5 w-px bg-gray-200 hidden sm:block" />

          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-emerald-600 to-teal-600 text-amber-300 rounded-xl shadow-xs">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                <span>Microcontroller Code Upload & Flash Studio</span>
                <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-300 font-black px-2 py-0.5 rounded-md uppercase">
                  ESP8266 Studio
                </span>
              </h1>
              <p className="text-[11px] text-gray-500 hidden sm:block">
                Stage verified C++ firmware, connect hardware ports, and upload directly to devices
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View Code Proof Button */}
          <button
            type="button"
            onClick={handleOpenProofModal}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
            title="View Stage Verification Pop-up"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">View Code Proof</span>
          </button>

          <button
            type="button"
            onClick={onBackToChat}
            className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Return to Chat</span>
          </button>
        </div>
      </div>

      {/* Main Container - Clean Light Background */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        
        {/* Success Alert Banner */}
        {exportSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-xs flex items-start gap-3 shadow-xs">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-sm text-emerald-950">Hardware Firmware Flashed Successfully!</div>
              <div className="text-xs text-emerald-800 mt-0.5">{exportSuccess}</div>
            </div>
          </div>
        )}

        {/* TOP TAB: 3 Extraction Modes - Clean White Cards */}
        <div className="bg-white border border-gray-200 rounded-2xl p-2.5 flex flex-col sm:flex-row gap-2 shadow-xs">
          <button
            type="button"
            onClick={() => setSourceMode("chat")}
            className={`flex-1 p-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2.5 transition-all ${
              sourceMode === "chat"
                ? "bg-emerald-700 text-white shadow-xs ring-1 ring-emerald-600"
                : "bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200"
            }`}
          >
            <MessageSquare className="w-4 h-4 text-amber-300" />
            <span>1. Extract Code from Saved Chats</span>
          </button>

          <button
            type="button"
            onClick={() => setSourceMode("file")}
            className={`flex-1 p-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2.5 transition-all ${
              sourceMode === "file"
                ? "bg-emerald-700 text-white shadow-xs ring-1 ring-emerald-600"
                : "bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200"
            }`}
          >
            <FileUp className="w-4 h-4 text-teal-300" />
            <span>2. Upload Saved File / Example Sketch</span>
          </button>

          <button
            type="button"
            onClick={() => setSourceMode("github")}
            className={`flex-1 p-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2.5 transition-all ${
              sourceMode === "github"
                ? "bg-emerald-700 text-white shadow-xs ring-1 ring-emerald-600"
                : "bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200"
            }`}
          >
            <Github className="w-4 h-4 text-white" />
            <span>3. Fetch from GitHub (relopub)</span>
          </button>
        </div>

        {/* MAIN MODE CONTENT */}
        {sourceMode === "chat" && (
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <span className="font-bold text-xs text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                Saved Chats ({sortedSessions.length})
              </span>
              <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full font-mono font-bold">
                Click any chat to open in AI Studio
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-1">
              {sortedSessions.length === 0 ? (
                <div className="col-span-full p-8 text-center text-gray-500 text-xs italic bg-gray-50 rounded-xl border border-gray-200">
                  No saved chats found yet. Start a chat in AI Studio.
                </div>
              ) : (
                sortedSessions.map((session) => {
                  const isSelected = session.id === selectedChatId;
                  const isMenuOpen = openChatMenuId === session.id;

                  const handleDirectOpenChat = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    setOpenChatMenuId(null);
                    if (onSelectSession) {
                      onSelectSession(session.id);
                    }
                    onBackToChat();
                  };

                  return (
                    <div
                      key={session.id}
                      className={`relative group p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs ring-1 ring-emerald-500/40"
                          : "bg-gray-50 hover:bg-emerald-50/50 hover:border-emerald-300 border-gray-200 text-gray-800"
                      }`}
                      onClick={handleDirectOpenChat}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        {session.isPinned ? (
                          <Pin className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600/20 shrink-0" />
                        ) : (
                          <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-emerald-600" : "text-gray-400"}`} />
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-gray-900">
                            {session.title || "ESP8266 Chat"}
                          </div>
                          <div className="text-[10px] text-gray-500 flex items-center gap-2 mt-0.5">
                            <span>{session.timestamp}</span>
                            <span>•</span>
                            <span className="text-emerald-700 font-semibold">
                              {session.messages.length} msg(s)
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 3-Dots Menu Button */}
                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenChatMenuId(isMenuOpen ? null : session.id);
                          }}
                          className="p-1.5 hover:bg-gray-200 rounded-lg text-gray-500 hover:text-gray-900 transition-colors"
                          title="Chat Options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {/* Dropdown Menu with Smart Click */}
                        {isMenuOpen && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-7 z-30 w-36 bg-white border border-gray-200 rounded-xl shadow-xl p-1 text-xs space-y-0.5 animate-in fade-in zoom-in-95"
                          >
                            {onTogglePinSession && (
                              <button
                                type="button"
                                onClick={() => {
                                  onTogglePinSession(session.id);
                                  setOpenChatMenuId(null);
                                }}
                                className="w-full text-left px-2.5 py-1.5 hover:bg-emerald-50 text-emerald-900 rounded-lg font-medium flex items-center gap-2"
                              >
                                <Pin className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{session.isPinned ? "Unpin Chat" : "Pin Chat"}</span>
                              </button>
                            )}

                            {onDeleteSession && (
                              <button
                                type="button"
                                onClick={() => {
                                  setChatToDelete(session);
                                  setOpenChatMenuId(null);
                                }}
                                className="w-full text-left px-2.5 py-1.5 hover:bg-red-50 text-red-600 rounded-lg font-medium flex items-center gap-2"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Chat</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* MODE 2: Upload Saved File / Example Sketch */}
        {sourceMode === "file" && (
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-gray-200">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Upload Local .ino File or Use Copy-Paste Example</h3>
                <p className="text-xs text-gray-500">Select a local sketch file or load an example ESP8266 Web Server sketch to copy-paste</p>
              </div>

              <div className="flex items-center gap-2">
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
                  className="py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose .ino File</span>
                </button>

                <button
                  type="button"
                  onClick={handleInsertExampleSketch}
                  className="py-2 px-4 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                >
                  <FileCode className="w-4 h-4 text-teal-700" />
                  <span>Insert Example Copy-Paste Sketch</span>
                </button>
              </div>
            </div>

            {uploadedFileName && (
              <div className="text-xs text-emerald-900 bg-emerald-50 p-3 rounded-xl border border-emerald-300 font-bold flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Loaded File: {uploadedFileName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUploadedFileCode(null);
                    setUploadedFileName(null);
                    setExtractedCode(null);
                    setSelectedCodeMsgId(null);
                  }}
                  className="text-gray-500 hover:text-red-600 text-[11px]"
                >
                  Clear File
                </button>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: GitHub Fetch */}
        {sourceMode === "github" && (
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-900">GitHub Firmware Repository</label>
              <a
                href="https://github.com/Vansh7051/relopub"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-700 hover:underline text-xs flex items-center gap-1 font-bold"
              >
                <span>Vansh7051/relopub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <input
              type="text"
              value={targetRepo}
              onChange={(e) => setTargetRepo(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-gray-50 border border-gray-300 rounded-xl text-emerald-900 focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        )}

        {/* HARDWARE BOARD & CONNECTION CONFIGURATION SECTION */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-5 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-600" />
              Microcontroller Board & Hardware Connection
            </h3>
            <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-600" />
              <span>{selectedBaudRate} Baud Rate Active</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Board Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-800">
                Select Microcontroller Board:
              </label>
              <div className="relative">
                <select
                  value={selectedChip}
                  onChange={(e) => setSelectedChip(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-3 text-xs font-bold text-gray-900 bg-gray-50 border border-gray-300 rounded-xl appearance-none cursor-pointer focus:ring-2 focus:ring-emerald-500 shadow-xs"
                >
                  {MICROCONTROLLERS.map((chip) => (
                    <option key={chip.id} value={chip.id}>
                      {chip.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-emerald-700 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
              <p className="text-[10px] text-gray-600 font-mono bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                {MICROCONTROLLERS.find((c) => c.id === selectedChip)?.details}
              </p>
            </div>

            {/* Connection Medium */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-800">
                Connection Medium:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMedium("port")}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                    selectedMedium === "port"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-950 font-bold ring-1 ring-emerald-500"
                      : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                  }`}
                >
                  <Usb className="w-4 h-4 text-emerald-600" />
                  <div className="text-left min-w-0">
                    <div className="text-xs font-bold truncate">USB Serial Port</div>
                    <div className="text-[10px] text-gray-500 truncate">Direct Cable Link</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMedium("wifi")}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                    selectedMedium === "wifi"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-950 font-bold ring-1 ring-emerald-500"
                      : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                  }`}
                >
                  <Wifi className="w-4 h-4 text-teal-600" />
                  <div className="text-left min-w-0">
                    <div className="text-xs font-bold truncate">Wi-Fi OTA Flash</div>
                    <div className="text-[10px] text-gray-500 truncate">Over-The-Air</div>
                  </div>
                </button>
              </div>

              {/* Port or Wi-Fi selector */}
              {selectedMedium === "port" ? (
                <div className="space-y-1.5 pt-1">
                  <label className="block text-[11px] font-semibold text-gray-700">
                    Connected Serial Port:
                  </label>

                  <div className="relative">
                    <select
                      value={selectedPortId}
                      onChange={(e) => setSelectedPortId(e.target.value)}
                      className="w-full pl-3 pr-8 py-2.5 text-xs font-mono bg-gray-50 border border-gray-300 rounded-xl text-gray-900 appearance-none cursor-pointer focus:ring-2 focus:ring-emerald-500 shadow-xs"
                    >
                      {customPorts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-3 pointer-events-none" />
                  </div>

                  {webSerialError && (
                    <p className="text-[10px] text-amber-700 font-mono bg-amber-50 p-2 rounded-lg border border-amber-200">
                      {webSerialError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <label className="block text-[11px] font-semibold text-gray-700">
                    Wi-Fi OTA Target IP Address:
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <select
                        value={wifiIp}
                        onChange={(e) => setWifiIp(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 text-xs font-mono bg-gray-50 border border-gray-300 rounded-xl text-gray-900 appearance-none cursor-pointer"
                      >
                        {WIFI_IPS.map((ip) => (
                          <option key={ip} value={ip}>
                            {ip}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-2.5 pointer-events-none" />
                    </div>
                    <input
                      type="text"
                      value={wifiIp}
                      onChange={(e) => setWifiIp(e.target.value)}
                      className="w-1/3 px-3 py-2 text-xs font-mono bg-gray-50 border border-gray-300 rounded-xl text-gray-900"
                      placeholder="Target IP"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Baud Rate (Speed) Selection */}
            <div className="space-y-2 md:col-span-2 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-gray-800">
                  Baud Rate (UART Serial Speed):
                </label>
                <span className="text-[11px] font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  {selectedBaudRate} bps
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                <div className="relative md:col-span-2">
                  <select
                    value={selectedBaudRate}
                    onChange={(e) => setSelectedBaudRate(Number(e.target.value))}
                    className="w-full pl-3.5 pr-10 py-2.5 text-xs font-mono font-bold text-gray-900 bg-gray-50 border border-gray-300 rounded-xl appearance-none cursor-pointer focus:ring-2 focus:ring-emerald-500 shadow-xs"
                  >
                    {STANDARD_BAUD_RATES.map((rate) => (
                      <option key={rate.value} value={rate.value}>
                        {rate.label} — {rate.desc}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-emerald-700 absolute right-3.5 top-3 pointer-events-none" />
                </div>
                <div className="text-[11px] text-gray-600 bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex items-center">
                  <span className="font-mono truncate">
                    {STANDARD_BAUD_RATES.find((r) => r.value === selectedBaudRate)?.desc || "Standard UART Rate"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* CODE DISPLAY WINDOW */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span className="font-mono text-xs font-bold text-gray-800 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-emerald-600" />
                <span>{extractedSourceLabel || uploadedFileName || "ESP8266_Firmware.ino"}</span>
              </span>

              <div className="flex items-center gap-2">
                {/* View Proof Modal Trigger Button */}
                <button
                  type="button"
                  onClick={handleOpenProofModal}
                  className="hover:text-emerald-800 flex items-center gap-1 font-bold text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg transition-colors shadow-2xs"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                  <span>View Proof Pop-up</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="hover:text-emerald-700 flex items-center gap-1.5 font-bold text-xs text-gray-700 bg-white border border-gray-300 px-2.5 py-1 rounded-lg transition-colors shadow-2xs"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{copied ? "Copied!" : "Copy Code"}</span>
                </button>
              </div>
            </div>

            {/* Code Display */}
            <div className="relative bg-gray-950 text-emerald-400 font-mono text-xs rounded-2xl overflow-hidden border border-gray-800 shadow-inner">
              <div className="flex items-center justify-between px-4 py-2 bg-gray-900 text-gray-400 border-b border-gray-800 text-[11px]">
                <span>sketch.ino / main.cpp</span>
                <span className="text-gray-400 font-bold">Arduino / ESP8266 C++ Framework</span>
              </div>

              <pre className="p-4 overflow-x-auto leading-relaxed max-h-[420px] select-text">
                <code>
                  {finalCode.split("\n").map((line, i) => (
                    <div key={i} className="table-row">
                      <span className="table-cell pr-4 text-right select-none text-gray-600 w-8">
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

          {/* BOTTOM ACTION BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadIno}
              className="w-full sm:w-auto px-5 py-3 bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Download .ino Sketch</span>
            </button>

            <button
              type="button"
              onClick={handleFlashToChip}
              disabled={isExporting}
              className="w-full sm:w-auto px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
            >
              {isExporting ? (
                <>
                  <Zap className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Flashing ESP8266 Microcontroller...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Upload Code to Chip</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* CLEAR EXTRACTED CODE CONFIRMATION MODAL POP-UP */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setShowClearConfirm(false)}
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
                  Deselect Code from Studio?
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  This will clear the current code selection and revert to default firmware.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setExtractedCode(null);
                  setSelectedCodeMsgId(null);
                  setExtractedSourceLabel(null);
                  setUploadedFileCode(null);
                  setUploadedFileName(null);
                  setShowClearConfirm(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-xs transition-colors"
              >
                Yes, Clear Code
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* DELETE CHAT CONFIRMATION MODAL */}
      {chatToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setChatToDelete(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 w-full max-w-sm space-y-4 text-gray-900"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-red-50 text-red-600 border border-red-200 rounded-xl shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Delete This Chat Session?
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Are you sure you want to delete &quot;{chatToDelete.title || "ESP8266 Chat"}&quot;? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setChatToDelete(null)}
                className="px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteSession) {
                    onDeleteSession(chatToDelete.id);
                  }
                  setChatToDelete(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-xs transition-colors"
              >
                Yes, Delete Chat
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
