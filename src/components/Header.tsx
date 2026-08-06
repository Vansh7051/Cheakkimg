import React from "react";
import { Cpu, Sparkles, Globe, Menu, Zap, MessageSquare } from "lucide-react";

interface HeaderProps {
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  onOpenTrending: () => void;
  onClearChat?: () => void;
  onToggleSidebar: () => void;
  activePage?: "chat" | "flash_studio";
  onNavigateToFlashStudio?: () => void;
  onNavigateToChat?: () => void;
  hasGeneratedCode?: boolean;
}

export const LANGUAGES = [
  { code: "English", name: "English (US)" },
  { code: "Spanish", name: "Español" },
  { code: "French", name: "Français" },
  { code: "German", name: "Deutsch" },
  { code: "Hindi", name: "Hindi (हिंदी)" },
  { code: "Japanese", name: "Japanese (日本語)" },
  { code: "Chinese", name: "Chinese (中文)" },
];

export const Header: React.FC<HeaderProps> = ({
  selectedLanguage,
  onLanguageChange,
  onOpenTrending,
  onClearChat,
  onToggleSidebar,
  activePage = "chat",
  onNavigateToFlashStudio,
  onNavigateToChat,
  hasGeneratedCode = false,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 px-4 py-2.5 sm:px-6 shadow-xs font-sans">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        
        {/* Hamburger + Brand / Logo */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-2.5">
            {/* Hamburger Drawer Button */}
            <button
              type="button"
              onClick={onToggleSidebar}
              className="p-2.5 bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 text-gray-700 rounded-xl border border-gray-200 hover:border-emerald-300 transition-all flex items-center justify-center group shadow-xs active:scale-95 cursor-pointer"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </button>

            <div className="p-2.5 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-xl shadow-xs">
              <Cpu className="w-5 h-5" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-gray-900 tracking-tight">
                  VELOCIT
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-800 rounded-full border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  ESP8266 & Devices
                </span>
              </div>
              <p className="text-xs text-gray-500 hidden sm:block">
                your Chat • Hardware C++ Generator • ESP8266 Device Hub
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {/* Page Switcher Button (Point 1: Green/Clickable only when code generated; Grey/Non-Clickable otherwise) */}
          {activePage === "chat" ? (
            <button
              type="button"
              disabled={!hasGeneratedCode}
              onClick={() => {
                if (hasGeneratedCode && onNavigateToFlashStudio) {
                  onNavigateToFlashStudio();
                }
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                hasGeneratedCode
                  ? "bg-emerald-700 hover:bg-emerald-800 text-white active:scale-95 cursor-pointer ring-1 ring-emerald-600"
                  : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed opacity-60"
              }`}
              title={
                hasGeneratedCode
                  ? "Open Microcontroller Code Upload & Flash Studio Page"
                  : "Generate C++ code in chat to enable Flash Studio Page"
              }
            >
              <Zap
                className={`w-3.5 h-3.5 ${
                  hasGeneratedCode ? "text-amber-300 animate-pulse" : "text-gray-400"
                }`}
              />
              <span>Flash Studio Page</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateToChat}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>AI Chat View</span>
            </button>
          )}

          {/* Language Selector */}
          <div className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 px-2.5 py-1.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 transition-colors">
            <Globe className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-transparent border-none outline-none font-semibold text-gray-800 cursor-pointer pr-1 text-xs"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Trending Button */}
          <button
            type="button"
            onClick={onOpenTrending}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">Top 5 Prompts</span>
          </button>
        </div>

      </div>
    </header>
  );
};
