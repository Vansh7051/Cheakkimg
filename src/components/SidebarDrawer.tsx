import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  MessageSquare,
  Sparkles,
  Zap,
  Trash2,
  Cpu,
  CheckCircle,
  History,
  FileCode,
  LogOut,
  User,
  ExternalLink,
  CornerDownRight,
  Pin,
  MoreVertical,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Edit3,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile, FlashHistoryItem, ChatSession } from "../types";

export type { ChatSession };

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onOpenAuthModal: () => void;
  onOpenLogoutConfirm: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onTogglePinSession: (id: string) => void;
  onRenameSession?: (id: string, newTitle: string) => void;
  onDeleteSession: (id: string) => void;
  onOpenExportModal: () => void;
  flashHistory: FlashHistoryItem[];
  onLoadFlashItem: (item: FlashHistoryItem) => void;
  onLinkFlashItem: (item: FlashHistoryItem) => void;
  onDeleteFlashItem: (id: string) => void;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  isOpen,
  onClose,
  currentUser,
  onOpenAuthModal,
  onOpenLogoutConfirm,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onTogglePinSession,
  onRenameSession,
  onDeleteSession,
  onOpenExportModal,
  flashHistory = [],
  onLoadFlashItem,
  onLinkFlashItem,
  onDeleteFlashItem,
}) => {
  // State for 3-dots open dropdown session ID
  const [openMenuSessionId, setOpenMenuSessionId] = useState<string | null>(null);

  // State for Uploaded Code History toggle expansion (defaults to collapsed with down arrow)
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  // State for Rename Chat modal
  const [sessionToRename, setSessionToRename] = useState<ChatSession | null>(null);
  const [renameInputValue, setRenameInputValue] = useState("");

  // State for Delete Chat confirmation modal (Point 10)
  const [sessionToDelete, setSessionToDelete] = useState<ChatSession | null>(null);

  // State for Delete Flash History Item confirmation modal (Point 10)
  const [flashItemToDelete, setFlashItemToDelete] = useState<FlashHistoryItem | null>(null);

  // Close 3-dots menu on outside touch/click anywhere in window
  useEffect(() => {
    const handleGlobalClick = () => {
      if (openMenuSessionId) {
        setOpenMenuSessionId(null);
      }
    };
    if (openMenuSessionId) {
      window.addEventListener("click", handleGlobalClick);
    }
    return () => window.removeEventListener("click", handleGlobalClick);
  }, [openMenuSessionId]);

  // Filter sessions: only show sessions that have messages OR is the currently active session
  const validSessions = sessions.filter(
    (s) => s.messages.length > 0 || s.id === activeSessionId
  );

  // Sort sessions so pinned ones appear first
  const sortedSessions = [...validSessions].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex font-sans">
          {/* Backdrop Overlay with smart click to close */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setOpenMenuSessionId(null);
              onClose();
            }}
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs cursor-pointer"
          />

          {/* Sliding Drawer Panel */}
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 220 }}
            onClick={(e) => {
              // Clicking inside panel closes any floating 3-dot menus
              e.stopPropagation();
              if (openMenuSessionId) setOpenMenuSessionId(null);
            }}
            className="relative w-84 sm:w-92 bg-white text-gray-900 h-full flex flex-col shadow-2xl z-10 border-r border-gray-200"
          >
            {/* Drawer Top Header */}
            <div className="p-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900 tracking-tight">
                    VELOCIT
                  </h2>
                  <p className="text-[11px] text-gray-500 font-medium">Hardware C++ AI Studio</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 hover:bg-gray-200/80 rounded-full text-gray-500 hover:text-gray-900 transition-colors"
                title="Close Sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Top Action: Start New Chat */}
            <div className="p-3 border-b border-gray-100 bg-white">
              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="w-full py-2 px-3 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center justify-between transition-all shadow-xs active:scale-98 group"
              >
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-400 group-hover:rotate-90 transition-transform" />
                  <span>Start New Chat</span>
                </div>
                <span className="text-[10px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded-md font-mono">
                  ⌘N
                </span>
              </button>
            </div>

            {/* Scrollable Main Area */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
              
              {/* HARDWARE TOOLS SECTION */}
              <div className="space-y-3">
                <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] px-1">
                  Hardware Code & Flashing Studio
                </span>

                {/* 1. UPLOAD CODE TO CHIP CARD */}
                <div className="p-2.5 bg-gradient-to-br from-emerald-50 via-teal-50/30 to-white border border-emerald-200/90 rounded-xl shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="p-1 bg-emerald-600 text-white rounded-md shadow-2xs">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                      </div>
                      <div className="font-bold text-xs text-gray-900">Upload Code to Chip</div>
                    </div>
                    <span className="text-[8px] bg-emerald-600 text-white px-1.5 py-0.5 rounded-md font-black tracking-wide uppercase">
                      Studio
                    </span>
                  </div>

                  <p className="text-[10px] text-gray-600 leading-tight">
                    Compile and flash C++ sketches directly to ESP8266, ESP32 & Arduino chips.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenExportModal();
                      onClose();
                    }}
                    className="w-full py-1.5 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-95"
                  >
                    <Zap className="w-3 h-3 text-amber-300" />
                    <span>Open Upload & Flash Studio</span>
                  </button>
                </div>

                {/* 2. UPLOADED CODE HISTORY CARD WITH ANIMATED DOWN ARROW & SMOOTH SLIDE */}
                <div className="bg-gradient-to-br from-teal-50/80 via-gray-50 to-white border border-teal-200/80 rounded-xl shadow-2xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
                    className="w-full p-2.5 flex items-center justify-between cursor-pointer hover:bg-teal-100/50 transition-colors select-none group text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <div className="p-1 bg-teal-700 text-white rounded-md shadow-2xs">
                        <History className="w-3.5 h-3.5 text-emerald-200" />
                      </div>
                      <div className="font-bold text-xs text-gray-900">Uploaded Code History</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] bg-teal-100 text-teal-800 font-extrabold px-1.5 py-0.5 rounded-md">
                        {flashHistory.length} Saved
                      </span>
                      <motion.div
                        animate={{ rotate: isHistoryExpanded ? 180 : 0 }}
                        transition={{ duration: 0.24, ease: "easeInOut" }}
                        className="flex items-center justify-center"
                      >
                        <ChevronDown className="w-4 h-4 text-teal-700 group-hover:text-teal-900 transition-colors" />
                      </motion.div>
                    </div>
                  </button>

                  {/* Smooth Collapsible Sliding History items list */}
                  <AnimatePresence initial={false}>
                    {isHistoryExpanded && (
                      <motion.div
                        key="uploaded-history-panel"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.04, 0.62, 0.23, 0.98] }}
                        className="overflow-hidden"
                      >
                        <div className="p-2.5 pt-1 border-t border-teal-100/60">
                          {flashHistory.length === 0 ? (
                            <div className="p-2.5 bg-white/80 border border-dashed border-gray-200 rounded-lg text-center text-gray-400 text-[10px]">
                              No uploaded code history yet.
                            </div>
                          ) : (
                            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5 mt-1">
                              {flashHistory.map((item) => (
                                <div
                                  key={item.id}
                                  className="p-2 bg-white border border-gray-200 rounded-lg space-y-1.5 hover:border-teal-300 transition-all shadow-2xs"
                                >
                                  {/* File Title & Delete with confirmation trigger */}
                                  <div className="flex items-start justify-between gap-1">
                                    <div className="min-w-0">
                                      <div className="font-bold text-[11px] text-gray-900 truncate flex items-center gap-1">
                                        <FileCode className="w-3 h-3 text-teal-600 shrink-0" />
                                        <span className="truncate">{item.name}</span>
                                      </div>
                                      <div className="text-[9px] text-gray-500 mt-0.5 flex items-center gap-1">
                                        <span className="font-semibold text-teal-700 uppercase">{item.chip}</span>
                                        <span>•</span>
                                        <span>{item.medium === "port" ? "USB Serial" : "Wi-Fi OTA"}</span>
                                        {item.baudRate && (
                                          <>
                                            <span>•</span>
                                            <span className="font-mono text-emerald-700 font-semibold">{item.baudRate}</span>
                                          </>
                                        )}
                                        <span>•</span>
                                        <span>{item.timestamp}</span>
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setFlashItemToDelete(item);
                                      }}
                                      className="p-1 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors shrink-0"
                                      title="Delete record"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {/* Source origin badge */}
                                  <div className="text-[9px] bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded text-gray-600 truncate flex items-center gap-1">
                                    <CornerDownRight className="w-2.5 h-2.5 text-teal-600 shrink-0" />
                                    <span className="truncate">
                                      {item.source === "chat"
                                        ? `Chat: "${item.chatTitle || "Hardware Session"}"`
                                        : item.source === "github"
                                        ? `GitHub: ${item.repoUrl || "relopub"}`
                                        : "Uploaded Local Sketch"}
                                    </span>
                                  </div>

                                  {/* Action buttons: Link & Load */}
                                  <div className="grid grid-cols-2 gap-1 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onLinkFlashItem(item);
                                        onClose();
                                      }}
                                      className="py-1 px-1.5 bg-gray-100 hover:bg-teal-50 hover:text-teal-900 border border-gray-200 text-gray-700 rounded-md font-bold text-[10px] flex items-center justify-center gap-1 transition-colors"
                                    >
                                      <ExternalLink className="w-2.5 h-2.5 text-teal-600" />
                                      <span>Link</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        onLoadFlashItem(item);
                                        onClose();
                                      }}
                                      className="py-1 px-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-bold text-[10px] flex items-center justify-center gap-1 shadow-2xs transition-colors"
                                    >
                                      <Zap className="w-2.5 h-2.5 text-amber-300" />
                                      <span>Load</span>
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* SAVED CHATS SECTION (Points 2, 3, 4, 5 Cleaned up) */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between px-1">
                  <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    Saved Chats ({sortedSessions.length})
                  </span>
                </div>

                <div className="space-y-1">
                  {sortedSessions.length === 0 ? (
                    <div className="p-3 text-center text-gray-400 text-xs italic bg-gray-50 rounded-xl border border-gray-200">
                      No saved chats yet. Type a prompt to save your session.
                    </div>
                  ) : (
                    sortedSessions.map((session) => {
                      const isActive = session.id === activeSessionId;
                      const isMenuOpen = openMenuSessionId === session.id;

                      return (
                        <div
                          key={session.id}
                          className={`relative group flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                            isActive
                              ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold shadow-2xs"
                              : "bg-white hover:bg-gray-100/80 border-gray-200 text-gray-700"
                          }`}
                          onClick={() => {
                            setOpenMenuSessionId(null);
                            onSelectSession(session.id);
                            onClose();
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-1">
                            {session.isPinned ? (
                              <Pin className="w-3.5 h-3.5 text-emerald-700 fill-emerald-100 shrink-0" />
                            ) : (
                              <MessageSquare
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive ? "text-emerald-600" : "text-gray-400"
                                }`}
                              />
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-gray-900 flex items-center gap-1">
                                <span className="truncate">{session.title || "ESP8266 Chat"}</span>
                              </div>
                              <div className="text-[10px] text-gray-400">
                                {session.timestamp}
                              </div>
                            </div>
                          </div>

                          {/* Right side: 3-Dots Menu Button */}
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuSessionId(isMenuOpen ? null : session.id);
                              }}
                              className="p-1 opacity-80 group-hover:opacity-100 hover:bg-gray-200/80 rounded-lg text-gray-500 hover:text-gray-900 transition-all"
                              title="Chat Options"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>

                            {/* Dropdown Menu (Upload/Flash removed as per Point 2, smart click outside to close) */}
                            {isMenuOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-6 z-20 w-36 bg-white border border-gray-200 rounded-xl shadow-xl p-1 text-xs space-y-0.5 animate-in fade-in zoom-in-95 duration-100"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    onTogglePinSession(session.id);
                                    setOpenMenuSessionId(null);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 hover:bg-emerald-50 text-gray-700 hover:text-emerald-900 rounded-lg font-medium flex items-center gap-2 transition-colors"
                                >
                                  <Pin className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>{session.isPinned ? "Unpin Chat" : "Pin Chat"}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setSessionToRename(session);
                                    setRenameInputValue(session.title || "ESP8266 Chat");
                                    setOpenMenuSessionId(null);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50 text-gray-700 hover:text-blue-900 rounded-lg font-medium flex items-center gap-2 transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Rename Chat</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setSessionToDelete(session);
                                    setOpenMenuSessionId(null);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 hover:bg-red-50 text-red-600 rounded-lg font-medium flex items-center gap-2 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete Chat</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>

            {/* USER SIGN-IN SYSTEM FOOTER */}
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              {currentUser ? (
                <div className="flex items-center justify-between bg-white p-2 rounded-xl border border-gray-200 shadow-2xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={currentUser.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=059669&color=fff&bold=true`}
                      alt={currentUser.name}
                      className="w-7 h-7 rounded-full border border-emerald-200 shrink-0 object-cover bg-emerald-100"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 flex items-center gap-1 truncate">
                        <span className="truncate">{currentUser.name}</span>
                        <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">
                        {currentUser.email}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenLogoutConfirm();
                    }}
                    className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                    title="Switch Account / Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuthModal();
                  }}
                  className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <User className="w-4 h-4" />
                  <span>Sign In & Save Session</span>
                </button>
              )}
            </div>
          </motion.div>

          {/* RENAME CHAT MODAL POP-UP */}
          {sessionToRename && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-2xs"
              onClick={() => setSessionToRename(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 w-full max-w-sm space-y-4 text-gray-900"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl shrink-0">
                    <Edit3 className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-gray-900">Rename Chat</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Give this conversation a custom name for easy reference.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Chat Name:
                  </label>
                  <input
                    type="text"
                    value={renameInputValue}
                    onChange={(e) => setRenameInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && renameInputValue.trim()) {
                        if (onRenameSession) {
                          onRenameSession(sessionToRename.id, renameInputValue.trim());
                        }
                        setSessionToRename(null);
                      } else if (e.key === "Escape") {
                        setSessionToRename(null);
                      }
                    }}
                    autoFocus
                    placeholder="Enter chat title..."
                    className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 font-medium"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setSessionToRename(null)}
                    className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!renameInputValue.trim()}
                    onClick={() => {
                      if (renameInputValue.trim() && onRenameSession) {
                        onRenameSession(sessionToRename.id, renameInputValue.trim());
                      }
                      setSessionToRename(null);
                    }}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                  >
                    Save Name
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {/* DELETE CHAT CONFIRMATION MODAL POP-UP (Point 10) */}
          {sessionToDelete && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-2xs"
              onClick={() => setSessionToDelete(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 w-full max-w-sm space-y-4 text-gray-900"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-red-100 text-red-600 rounded-xl shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">Delete Saved Chat Session?</h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Are you sure you want to delete <strong className="text-gray-800">"{sessionToDelete.title}"</strong>? All conversation messages in this chat will be permanently removed.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setSessionToDelete(null)}
                    className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSession(sessionToDelete.id);
                      setSessionToDelete(null);
                    }}
                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                  >
                    Delete Chat
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {/* DELETE FLASH HISTORY ITEM CONFIRMATION MODAL (Point 10) */}
          {flashItemToDelete && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-2xs"
              onClick={() => setFlashItemToDelete(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 w-full max-w-sm space-y-4 text-gray-900"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-red-100 text-red-600 rounded-xl shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">Delete Uploaded Code History?</h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Are you sure you want to remove <strong className="text-gray-800">"{flashItemToDelete.name}"</strong> from your saved firmware history?
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setFlashItemToDelete(null)}
                    className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteFlashItem(flashItemToDelete.id);
                      setFlashItemToDelete(null);
                    }}
                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                  >
                    Delete Record
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
