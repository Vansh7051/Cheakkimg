/**
 * VELOCIT - Hardware C++ AI Studio
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Send, Cpu, Image as ImageIcon, X, Sparkles, Loader2 } from "lucide-react";
import { Header } from "./components/Header";
import { MessageItem } from "./components/MessageItem";
import { CodeInspectorModal } from "./components/CodeInspectorModal";
import { TrendingModal } from "./components/TrendingModal";
import { MicButton } from "./components/MicButton";
import { AttachmentMenu } from "./components/AttachmentMenu";
import { SidebarDrawer, ChatSession } from "./components/SidebarDrawer";
import { CodeExportModal } from "./components/CodeExportModal";
import { FlashStudioPage } from "./components/FlashStudioPage";
import { AuthModal } from "./components/AuthModal";
import { LogoutConfirmModal } from "./components/LogoutConfirmModal";
import { UploadedCodeProofModal, UploadedCodeProofData } from "./components/UploadedCodeProofModal";
import { ChatMessage, AIResponseData, UserProfile, FlashHistoryItem } from "./types";

export default function App() {
  // User Account State with persistent LocalStorage
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem("velocit_user_session");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved user session", e);
      }
    }
    return null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  // Chat sessions state with per-user LocalStorage isolation
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const savedUser = localStorage.getItem("velocit_user_session");
    const userId = savedUser ? JSON.parse(savedUser)?.id : "guest";
    const saved = localStorage.getItem(`velocit_chats_${userId}`) || localStorage.getItem("velocit_chats");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Failed to parse saved chats", e);
      }
    }
    return [
      {
        id: "session-default",
        title: "ESP8266 Microcontroller Chat",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        messages: [],
      },
    ];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(
    sessions[0]?.id || "session-default"
  );

  useEffect(() => {
    const userKey = currentUser?.id ? `velocit_chats_${currentUser.id}` : "velocit_chats_guest";
    localStorage.setItem(userKey, JSON.stringify(sessions));
  }, [sessions, currentUser?.id]);

  // Real Uploaded Code History State with per-user isolation
  const [flashHistory, setFlashHistory] = useState<FlashHistoryItem[]>(() => {
    const savedUser = localStorage.getItem("velocit_user_session");
    const userId = savedUser ? JSON.parse(savedUser)?.id : "guest";
    const saved = localStorage.getItem(`velocit_flash_history_${userId}`) || localStorage.getItem("velocit_flash_history");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.error("Failed to parse flash history", e);
      }
    }
    return [
      {
        id: "flash-1",
        name: "ESP8266_Blink_D5.ino",
        content: `// ESP8266 LED Blink D5 Sketch\n#include <ESP8266WiFi.h>\n\nvoid setup() {\n  pinMode(D5, OUTPUT);\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  digitalWrite(D5, HIGH);\n  delay(500);\n  digitalWrite(D5, LOW);\n  delay(500);\n}`,
        chip: "esp8266",
        medium: "port",
        source: "chat",
        chatId: "session-default",
        chatTitle: "ESP8266 Microcontroller Chat",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ];
  });

  useEffect(() => {
    const userKey = currentUser?.id ? `velocit_flash_history_${currentUser.id}` : "velocit_flash_history_guest";
    localStorage.setItem(userKey, JSON.stringify(flashHistory));
  }, [flashHistory, currentUser?.id]);

  // Sync with backend on user login
  useEffect(() => {
    if (currentUser?.id) {
      fetch(`/api/users/${currentUser.id}/chats`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data?.chats) && data.chats.length > 0) {
            setSessions(data.chats);
            setActiveSessionId(data.chats[0].id);
          } else if (Array.isArray(data) && data.length > 0) {
            setSessions(data);
            setActiveSessionId(data[0].id);
          }
        })
        .catch((err) => console.error("Error fetching user chats:", err));

      fetch(`/api/users/${currentUser.id}/flash-history`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data?.flashHistory) && data.flashHistory.length > 0) {
            setFlashHistory(data.flashHistory);
          } else if (Array.isArray(data) && data.length > 0) {
            setFlashHistory(data);
          }
        })
        .catch((err) => console.error("Error fetching user flash history:", err));
    }
  }, [currentUser?.id]);

  const [selectedFlashItem, setSelectedFlashItem] = useState<FlashHistoryItem | null>(null);

  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [reloadingMsgId, setReloadingMsgId] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  // Page Routing State: 'chat' | 'flash_studio'
  const [activePage, setActivePage] = useState<"chat" | "flash_studio">("chat");

  // Drawers and Modals state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isTrendingOpen, setIsTrendingOpen] = useState(false);
  const [inspectorData, setInspectorData] = useState<AIResponseData | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  // Right-Side Uploaded Code Proof Modal state
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [proofData, setProofData] = useState<UploadedCodeProofData | null>(null);

  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Active session messages helper
  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const messages = activeSession ? activeSession.messages : [];

  // Point 1: Code generation status flag for Flash Studio button
  const hasGeneratedCode = messages.some(
    (m) =>
      m.parsedResponse?.hasHardwareCode ||
      Boolean(m.parsedResponse?.cppCode) ||
      m.content.includes("```") ||
      m.content.includes("#include")
  );

  const messagesLength = messages.length;
  useEffect(() => {
    if (messagesLength > 0 || isLoading) {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messagesLength, isLoading]);

  const handleSignInSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    localStorage.setItem("velocit_user_session", JSON.stringify(user));
    setIsAuthModalOpen(false);

    // Load user-isolated chats
    const userChatKey = `velocit_chats_${user.id}`;
    const savedChats = localStorage.getItem(userChatKey);
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
        }
      } catch (e) {
        console.error("Failed to parse user chats", e);
      }
    } else {
      const initialChat: ChatSession = {
        id: `session-${Date.now()}`,
        title: "ESP8266 Microcontroller Chat",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        messages: [],
      };
      setSessions([initialChat]);
      setActiveSessionId(initialChat.id);
    }

    // Load user-isolated flash history
    const userFlashKey = `velocit_flash_history_${user.id}`;
    const savedFlash = localStorage.getItem(userFlashKey);
    if (savedFlash) {
      try {
        const parsed = JSON.parse(savedFlash);
        if (Array.isArray(parsed)) {
          setFlashHistory(parsed);
        }
      } catch (e) {
        console.error("Failed to parse user flash history", e);
      }
    } else {
      setFlashHistory([]);
    }
  };

  const handleConfirmLogout = () => {
    localStorage.removeItem("velocit_user_session");
    setCurrentUser(null);
    setIsLogoutConfirmOpen(false);
    
    // Reset to clean guest state
    const cleanSession: ChatSession = {
      id: "session-default",
      title: "ESP8266 Microcontroller Chat",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      messages: [],
    };
    setSessions([cleanSession]);
    setActiveSessionId("session-default");
    setFlashHistory([]);
    setIsAuthModalOpen(true);
  };

  const handleSaveFlashHistory = (newItem: Omit<FlashHistoryItem, "id" | "timestamp">) => {
    const formattedItem: FlashHistoryItem = {
      ...newItem,
      id: `flash-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    // Deduplicate by content or name so duplicate uploads update existing records cleanly
    setFlashHistory((prev) => [
      formattedItem,
      ...prev.filter((p) => p.content !== newItem.content && p.name !== newItem.name),
    ]);

    if (currentUser?.id) {
      fetch(`/api/users/${currentUser.id}/flash-history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formattedItem),
      }).catch((e) => console.error("Error saving flash item to backend:", e));
    }
  };

  const handleLoadFlashItem = (item: FlashHistoryItem) => {
    setSelectedFlashItem(item);
    setIsExportModalOpen(true);
  };

  const handleLinkFlashItem = (item: FlashHistoryItem) => {
    if (item.source === "chat" && item.chatId) {
      const targetSession = sessions.find((s) => s.id === item.chatId);
      if (targetSession) {
        setActiveSessionId(targetSession.id);
      }
    } else if (item.source === "github" && item.repoUrl) {
      window.open(item.repoUrl, "_blank");
    } else {
      setSelectedFlashItem(item);
      setIsExportModalOpen(true);
    }
  };

  const handleDeleteFlashItem = (idToDelete: string) => {
    setFlashHistory((prev) => prev.filter((item) => item.id !== idToDelete));
  };

  // Helper function to generate transparent, concise AI titles
  const generateTransparentChatTitle = (userText: string): string => {
    const clean = userText.replace(/[\n\r]+/g, " ").trim();
    if (!clean) return "Hardware C++ Session";

    const lower = clean.toLowerCase();
    if (lower.includes("blink") || lower.includes("led")) return "ESP8266 LED Blink Routine";
    if (lower.includes("wifi") || lower.includes("server") || lower.includes("web")) return "ESP8266 Wi-Fi Web Server";
    if (lower.includes("oled") || lower.includes("i2c") || lower.includes("display")) return "OLED I2C Display Sketch";
    if (lower.includes("sensor") || lower.includes("dht") || lower.includes("temp")) return "Sensor Monitor Sketch";
    if (lower.includes("servo") || lower.includes("motor")) return "Motor Driver Routine";
    if (lower.includes("blynk") || lower.includes("iot")) return "Blynk IoT Controller";

    const words = clean.split(/\s+/).slice(0, 5);
    let title = words.join(" ");
    if (title.length > 26) title = title.slice(0, 26) + "...";
    return title.charAt(0).toUpperCase() + title.slice(1);
  };

  const updateActiveSessionMessages = (
    updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])
  ) => {
    setSessions((prevSessions) => {
      const updated = prevSessions.map((session) => {
        if (session.id === activeSessionId) {
          const newMsgs = typeof updater === "function" ? updater(session.messages) : updater;
          
          let newTitle = session.title;
          const isGenericTitle =
            !session.title ||
            session.title === "ESP8266 Microcontroller Chat" ||
            session.title === "ESP8266 Hardware Chat" ||
            session.title === "New Hardware Chat";

          if (newMsgs.length > 0 && isGenericTitle) {
            const firstUserMsg = newMsgs.find((m) => m.role === "user");
            if (firstUserMsg) {
              newTitle = generateTransparentChatTitle(firstUserMsg.content);
            }
          }
          const updatedSession = { ...session, messages: newMsgs, title: newTitle };

          if (currentUser?.id) {
            fetch(`/api/users/${currentUser.id}/chats/${session.id}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(updatedSession),
            }).catch((e) => console.error("Error saving chat session to backend:", e));
          }

          return updatedSession;
        }
        return session;
      });
      return updated;
    });
  };

  const handleStartNewChat = () => {
    const currentActiveSession = sessions.find((s) => s.id === activeSessionId);
    if (currentActiveSession && currentActiveSession.messages.length === 0) {
      setInputText("");
      setAttachedImage(null);
      return;
    }

    const newId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: "New Hardware Chat",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      messages: [],
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newId);
    setInputText("");
    setAttachedImage(null);
  };

  const handleTogglePinSession = (idToToggle: string) => {
    setSessions((prevSessions) =>
      prevSessions.map((s) =>
        s.id === idToToggle ? { ...s, isPinned: !s.isPinned } : s
      )
    );
  };

  const handleRenameSession = (idToRename: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setSessions((prevSessions) =>
      prevSessions.map((s) =>
        s.id === idToRename ? { ...s, title: trimmed } : s
      )
    );
  };

  const handleDeleteSession = (idToDelete: string) => {
    if (sessions.length <= 1) {
      handleClearChat();
      return;
    }
    const filtered = sessions.filter((s) => s.id !== idToDelete);
    setSessions(filtered);
    if (activeSessionId === idToDelete) {
      setActiveSessionId(filtered[0].id);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const prompt = (textToSend || inputText).trim();
    if ((!prompt && !attachedImage) || isLoading) return;

    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }

    const imageToUpload = attachedImage;
    const fullUserText = imageToUpload
      ? prompt
        ? `${prompt} [Attached photo]`
        : "[Attached photo]"
      : prompt;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: fullUserText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    updateActiveSessionMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt || "Analyze this reference photo or hardware code.",
          image: imageToUpload,
          language: selectedLanguage,
          conversationHistory: messages.map((m) => ({
            role: m.role,
            content: m.content || m.parsedResponse?.textResponse || "",
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data: AIResponseData = await response.json();

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: data.textResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        parsedResponse: data,
      };

      updateActiveSessionMessages((prev) => [...prev, aiMessage]);
    } catch (error: any) {
      console.error("Failed to send message:", error);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content: "Sorry, I ran into an issue generating the response. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isError: true,
      };
      updateActiveSessionMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Reload / Rephrase handler connecting to `/api/chat/reload`
  const handleReloadMessage = async (messageId: string, currentData: AIResponseData) => {
    if (reloadingMsgId) return;
    setReloadingMsgId(messageId);

    try {
      const res = await fetch("/api/chat/reload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: currentData,
          language: selectedLanguage,
        }),
      });

      if (!res.ok) throw new Error("Reload failed");
      const updatedData: AIResponseData = await res.json();

      updateActiveSessionMessages((prev) =>
        prev.map((msg) => {
          if (msg.id === messageId) {
            return {
              ...msg,
              content: updatedData.textResponse,
              parsedResponse: updatedData,
            };
          }
          return msg;
        })
      );
    } catch (err) {
      console.error("Failed to reload response:", err);
    } finally {
      setReloadingMsgId(null);
    }
  };

  const handleClearChat = () => {
    updateActiveSessionMessages([]);
  };

  const handleOpenInspector = (data: AIResponseData) => {
    setInspectorData(data);
    setIsInspectorOpen(true);
  };

  if (activePage === "flash_studio") {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900 font-sans antialiased">
        <FlashStudioPage
          onBackToChat={() => setActivePage("chat")}
          messages={messages}
          sessions={sessions}
          onSelectSession={(id) => {
            setActiveSessionId(id);
            setActivePage("chat");
          }}
          repoUrl="https://github.com/Vansh7051/relopub.git"
          initialCodeItem={selectedFlashItem}
          onSaveFlashHistory={handleSaveFlashHistory}
          onTogglePinSession={handleTogglePinSession}
          onDeleteSession={handleDeleteSession}
        />

        {/* Hamburger Sliding Drawer */}
        <SidebarDrawer
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          currentUser={currentUser}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenLogoutConfirm={() => setIsLogoutConfirmOpen(true)}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={(id) => {
            setActiveSessionId(id);
            setActivePage("chat");
          }}
          onNewChat={() => {
            handleStartNewChat();
            setActivePage("chat");
          }}
          onTogglePinSession={handleTogglePinSession}
          onDeleteSession={handleDeleteSession}
          onOpenExportModal={() => {
            setSelectedFlashItem(null);
            setActivePage("flash_studio");
          }}
          flashHistory={flashHistory}
          onLoadFlashItem={(item) => {
            handleLoadFlashItem(item);
            setActivePage("flash_studio");
          }}
          onLinkFlashItem={(item) => {
            handleLinkFlashItem(item);
            setActivePage("chat");
          }}
          onDeleteFlashItem={handleDeleteFlashItem}
        />

        {/* Persistent Sign In Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSignInSuccess={handleSignInSuccess}
          canDismiss={currentUser !== null}
        />

        {/* Logout & Switch Account Confirm Modal */}
        <LogoutConfirmModal
          isOpen={isLogoutConfirmOpen}
          onClose={() => setIsLogoutConfirmOpen(false)}
          onConfirmLogout={handleConfirmLogout}
          user={currentUser}
        />

        {/* Trending Prompts Modal */}
        <TrendingModal
          isOpen={isTrendingOpen}
          onClose={() => setIsTrendingOpen(false)}
          onSelectPrompt={(p) => {
            setActivePage("chat");
            handleSendMessage(p);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white text-gray-900 font-sans antialiased overflow-hidden">
      {/* Header Bar */}
      <Header
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        onOpenTrending={() => setIsTrendingOpen(true)}
        onClearChat={handleClearChat}
        onToggleSidebar={() => setIsSidebarOpen(true)}
        activePage={activePage}
        onNavigateToFlashStudio={() => setActivePage("flash_studio")}
        onNavigateToChat={() => setActivePage("chat")}
        hasGeneratedCode={hasGeneratedCode}
      />

      {/* Main Container */}
      <main className="flex-1 overflow-y-auto pb-36">
        {/* BLANK LANDING STATE (Like ChatGPT) */}
        {messages.length === 0 ? (
          <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center max-w-2xl mx-auto my-auto space-y-6">
            <div className="p-4 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100 shadow-xs inline-flex items-center justify-center">
              <Cpu className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                What hardware or C++ project are we building today?
              </h2>
              <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                Describe your circuit, timing loop, or microcontroller task in your language.
                Upload reference photos or export your ESP8266 code directly to devices.
              </p>
            </div>
          </div>
        ) : (
          /* CONVERSATION MESSAGES STREAM */
          <div className="divide-y divide-gray-100">
            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                onOpenCodeInspector={handleOpenInspector}
                onSelectSuggestion={(sug) => handleSendMessage(sug)}
                onReloadMessage={handleReloadMessage}
                isReloading={reloadingMsgId === msg.id}
              />
            ))}

            {/* Loading Skeleton */}
            {isLoading && (
              <div className="py-6 px-4 sm:px-6 bg-gray-50/70 border-y border-gray-100">
                <div className="max-w-4xl mx-auto flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="text-xs font-bold text-gray-900 flex items-center gap-2">
                      <span>VELOCIT</span>
                      <span className="text-[11px] text-emerald-600 font-semibold animate-pulse">
                        Analyzing request & compiling response...
                      </span>
                    </div>
                    <div className="h-4 bg-gray-200/80 rounded-md w-3/4 animate-pulse" />
                    <div className="h-4 bg-gray-200/80 rounded-md w-1/2 animate-pulse" />
                  </div>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>
        )}
      </main>

      {/* Fixed Bottom Input Dock */}
      <div className="fixed bottom-0 inset-x-0 bg-gradient-to-t from-white via-white/95 to-transparent pt-4 pb-4 px-4 sm:px-6 z-30">
        <div className="max-w-4xl mx-auto space-y-2">
          {/* Image Attachment Preview Badge */}
          {attachedImage && (
            <div className="flex items-center gap-2 bg-gray-100 border border-gray-300 px-3 py-1.5 rounded-xl w-fit text-xs font-medium text-gray-800 shadow-2xs">
              <ImageIcon className="w-4 h-4 text-emerald-600" />
              <span>Reference Photo Attached</span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                className="p-0.5 hover:bg-gray-200 rounded-full text-gray-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Input Form Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="relative flex items-center bg-white rounded-2xl border border-gray-300 shadow-md focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-200/80 transition-all p-1.5"
          >
            {/* Attachment Menu with Animated Options */}
            <AttachmentMenu
              attachedImage={attachedImage}
              onImageSelected={(base64Img) => setAttachedImage(base64Img)}
              onCodeTextLoaded={(codeText, filename) => {
                setInputText((prev) =>
                  prev
                    ? `${prev}\n\n[File: ${filename}]\n\`\`\`\n${codeText}\n\`\`\``
                    : `[File: ${filename}]\n\`\`\`\n${codeText}\n\`\`\``
                );
              }}
              onPresetSelected={(prompt) => {
                setInputText(prompt);
              }}
              onClearImage={() => setAttachedImage(null)}
            />

            {/* Mic Voice Input Button */}
            <MicButton
              currentInputText={inputText}
              onTranscript={(transcript) => {
                setInputText(transcript);
              }}
              disabled={isLoading}
            />

            {/* Input Field */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask anything or describe your hardware idea..."
              disabled={isLoading}
              className="w-full px-3 py-2 text-sm text-gray-900 placeholder-gray-400 bg-transparent border-none outline-none font-sans"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={(!inputText.trim() && !attachedImage) || isLoading}
              className={`p-2.5 rounded-xl transition-all duration-150 flex items-center justify-center shrink-0 cursor-pointer ${
                (inputText.trim() || attachedImage) && !isLoading
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              }`}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>

          {/* Footer Disclaimer */}
          <div className="flex items-center justify-between text-[11px] text-gray-400 px-1">
            <span>VELOCIT • your Chat & C++ Generator</span>
            <span className="hidden sm:inline">Output Language: {selectedLanguage}</span>
          </div>
        </div>
      </div>

      {/* Hamburger Sliding Drawer */}
      <SidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenLogoutConfirm={() => setIsLogoutConfirmOpen(true)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => setActiveSessionId(id)}
        onNewChat={handleStartNewChat}
        onTogglePinSession={handleTogglePinSession}
        onRenameSession={handleRenameSession}
        onDeleteSession={handleDeleteSession}
        onOpenExportModal={() => {
          setSelectedFlashItem(null);
          setActivePage("flash_studio");
        }}
        flashHistory={flashHistory}
        onLoadFlashItem={(item) => {
          handleLoadFlashItem(item);
          setActivePage("flash_studio");
        }}
        onLinkFlashItem={handleLinkFlashItem}
        onDeleteFlashItem={handleDeleteFlashItem}
      />

      {/* Device & GitHub Code Export Modal */}
      <CodeExportModal
        isOpen={isExportModalOpen}
        onClose={() => {
          setIsExportModalOpen(false);
          setSelectedFlashItem(null);
        }}
        messages={messages}
        sessions={sessions}
        repoUrl="https://github.com/Vansh7051/relopub.git"
        initialCodeItem={selectedFlashItem}
        onSaveFlashHistory={handleSaveFlashHistory}
      />

      {/* Persistent Sign In Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSignInSuccess={handleSignInSuccess}
        canDismiss={currentUser !== null}
      />

      {/* Logout & Switch Account Confirm Modal */}
      <LogoutConfirmModal
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirmLogout={handleConfirmLogout}
        user={currentUser}
      />

      {/* Trending Prompts Modal */}
      <TrendingModal
        isOpen={isTrendingOpen}
        onClose={() => setIsTrendingOpen(false)}
        onSelectPrompt={(p) => handleSendMessage(p)}
      />

      {/* C++ Code Inspector Workbench Modal */}
      {inspectorData && (
        <CodeInspectorModal
          data={inspectorData}
          isOpen={isInspectorOpen}
          onClose={() => setIsInspectorOpen(false)}
          onUploadCode={(code) => {
            const itemName = "Extracted_ESP8266_Firmware.ino";
            const flashItem: FlashHistoryItem = {
              id: `flash-${Date.now()}`,
              name: itemName,
              content: code,
              chip: "esp8266",
              medium: "port",
              source: "chat",
              chatId: activeSessionId,
              chatTitle: activeSession?.title,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            };
            setSelectedFlashItem(flashItem);
            setFlashHistory((prev) => [flashItem, ...prev.filter((p) => p.content !== code)]);
            setProofData({
              name: itemName,
              code: code,
              chip: "esp8266",
              sourceLabel: `Chat: "${activeSession?.title || "ESP8266 Project"}"`,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              chatId: activeSessionId,
              chatTitle: activeSession?.title,
            });
            setIsProofModalOpen(true);
            setActivePage("flash_studio");
          }}
        />
      )}

      {/* Right-Side Uploaded Code Proof Modal */}
      <UploadedCodeProofModal
        isOpen={isProofModalOpen}
        onClose={() => setIsProofModalOpen(false)}
        data={proofData}
      />
    </div>
  );
}
