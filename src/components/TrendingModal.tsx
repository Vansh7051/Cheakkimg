import React from "react";
import { X, Sparkles, Cpu, Activity, Radio, Wifi, ShieldAlert, ArrowRight } from "lucide-react";
import { TRENDING_PROMPTS } from "../data/trendingPrompts";
import { TrendingPrompt } from "../types";

interface TrendingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (promptText: string) => void;
}

export const TrendingModal: React.FC<TrendingModalProps> = ({ isOpen, onClose, onSelectPrompt }) => {
  if (!isOpen) return null;

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case "Cpu":
        return <Cpu className="w-5 h-5 text-emerald-600" />;
      case "Sparkles":
        return <Sparkles className="w-5 h-5 text-amber-500" />;
      case "Activity":
        return <Activity className="w-5 h-5 text-blue-600" />;
      case "Radio":
        return <Radio className="w-5 h-5 text-purple-600" />;
      case "Wifi":
        return <Wifi className="w-5 h-5 text-cyan-600" />;
      case "ShieldAlert":
        return <ShieldAlert className="w-5 h-5 text-red-500" />;
      default:
        return <Cpu className="w-5 h-5 text-gray-600" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
              <Sparkles className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Top 5 Popular Hardware Module Prompts</h2>
              <p className="text-xs text-gray-500">Select any popular real-world module project to generate C++ firmware.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Prompts List */}
        <div className="p-6 overflow-y-auto space-y-3 bg-gray-50/50">
          {TRENDING_PROMPTS.map((item: TrendingPrompt) => (
            <button
              key={item.id}
              onClick={() => {
                onSelectPrompt(item.prompt);
                onClose();
              }}
              className="w-full text-left p-4 bg-white rounded-xl border border-gray-200 hover:border-emerald-500 hover:shadow-md transition-all group flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-gray-50 rounded-xl shrink-0 group-hover:bg-emerald-50 transition-colors">
                {getCategoryIcon(item.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                    {item.title}
                  </h3>
                  <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1">{item.description}</p>
                <div className="text-[11px] font-mono text-gray-400 mt-2 truncate bg-gray-50 p-2 rounded-lg border border-gray-100">
                  "{item.prompt}"
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all self-center" />
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs text-gray-500">
          <span>Tip: Click any prompt to run it through the Gemini C++ engine.</span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
