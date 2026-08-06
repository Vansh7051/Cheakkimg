import React, { useState } from "react";
import {
  Cpu,
  User,
  ShieldAlert,
  Code2,
  ArrowUpRight,
  Copy,
  Check,
  RotateCw,
} from "lucide-react";
import { ChatMessage, AIResponseData } from "../types";
import { MarkdownViewer } from "./MarkdownViewer";

interface MessageItemProps {
  message: ChatMessage;
  onOpenCodeInspector: (data: AIResponseData) => void;
  onSelectSuggestion?: (text: string) => void;
  onReloadMessage?: (messageId: string, currentData: AIResponseData) => void;
  isReloading?: boolean;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  onOpenCodeInspector,
  onSelectSuggestion,
  onReloadMessage,
  isReloading = false,
}) => {
  const isUser = message.role === "user";
  const res = message.parsedResponse;
  const [copied, setCopied] = useState(false);

  const handleCopyText = () => {
    const textToCopy = res ? res.textResponse : message.content;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`py-6 px-4 sm:px-6 transition-colors ${
        isUser ? "bg-white" : "bg-gray-50/70 border-y border-gray-100"
      }`}
    >
      <div className="max-w-4xl mx-auto flex gap-4">
        {/* Avatar */}
        <div className="shrink-0 pt-0.5">
          {isUser ? (
            <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <User className="w-4 h-4" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <Cpu className="w-4 h-4" />
            </div>
          )}
        </div>

        {/* Message Content */}
        <div className="flex-1 space-y-3 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-900">
              {isUser ? "You" : "VELOCIT"}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-400">{message.timestamp}</span>

              {/* Copy & Reload Actions for AI message */}
              {!isUser && (
                <div className="flex items-center gap-1 ml-2">
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="p-1 hover:bg-gray-200/80 text-gray-400 hover:text-gray-700 rounded-md transition-colors"
                    title="Copy response"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {onReloadMessage && (
                    <button
                      type="button"
                      disabled={isReloading}
                      onClick={() => {
                        const dataToReload: AIResponseData = res || {
                          isRefusal: false,
                          textResponse: message.content,
                          confirmationSummary: "Reloaded hardware explanation",
                          hasHardwareCode: Boolean(
                            message.content.includes("#include") ||
                            message.content.includes("void setup") ||
                            message.content.includes("```cpp")
                          ),
                          cppCode: "",
                          hardwareComponents: [],
                          connectionDiagram: "",
                          safetyTips: [],
                          suggestions: [],
                        };
                        onReloadMessage(message.id, dataToReload);
                      }}
                      className="p-1 hover:bg-gray-200/80 text-gray-400 hover:text-gray-700 rounded-md transition-colors"
                      title="Rephrase & reload response"
                    >
                      <RotateCw
                        className={`w-3.5 h-3.5 ${isReloading ? "animate-spin text-emerald-600" : ""}`}
                      />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* User Message */}
          {isUser && (
            <p className="text-gray-900 text-[15px] leading-relaxed whitespace-pre-wrap font-sans">
              {message.content}
            </p>
          )}

          {/* AI Response Block */}
          {!isUser && res && (
            <div className="space-y-4">
              {/* Refusal Policy Alert */}
              {res.isRefusal ? (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-900 space-y-3">
                  <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <span>Safety & Security Notice</span>
                  </div>
                  <p className="text-sm font-semibold text-red-950">
                    Sorry, I can't do this.
                  </p>
                  <p className="text-xs text-red-800 leading-relaxed">
                    I cannot assist with hacking, cracking, bypassing security, or tampering with electrical devices.
                  </p>

                  {/* Suggestions */}
                  {res.suggestions && res.suggestions.length > 0 && (
                    <div className="pt-2 border-t border-red-200/60">
                      <span className="text-xs font-bold text-red-900 block mb-2">Safe Recommendations:</span>
                      <div className="flex flex-wrap gap-2">
                        {res.suggestions.map((sug, i) => (
                          <button
                            key={i}
                            onClick={() => onSelectSuggestion?.(sug)}
                            className="text-xs bg-white text-red-800 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors text-left cursor-pointer"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Standard Clean AI Response */
                <div className="space-y-4">
                  {/* Text Paragraphs with Bold Keywords */}
                  <MarkdownViewer content={res.textResponse} />

                  {/* "See Code" Button when code is generated */}
                  {res.hasHardwareCode && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenCodeInspector(res)}
                        className="inline-flex items-center gap-2.5 px-4 py-2.5 bg-gray-900 hover:bg-black text-white font-semibold text-xs rounded-xl shadow-xs transition-all border border-gray-800 group cursor-pointer"
                      >
                        <Code2 className="w-4 h-4 text-emerald-400" />
                        <span>See Code</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-white transition-colors" />
                      </button>
                    </div>
                  )}

                  {/* Suggested follow-up prompts */}
                  {res.suggestions && res.suggestions.length > 0 && (
                    <div className="pt-2">
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-2">
                        Suggested Follow-ups:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {res.suggestions.map((sug, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => onSelectSuggestion?.(sug)}
                            className="text-xs bg-gray-100 hover:bg-emerald-50 hover:text-emerald-800 text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 transition-colors text-left cursor-pointer"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Fallback Text */}
          {!isUser && !res && (
            <p className="text-gray-800 text-sm">{message.content}</p>
          )}
        </div>
      </div>
    </div>
  );
};
