export interface HardwareComponent {
  component: string;
  quantity: string;
  moduleNumber: string;
  details: string;
}

export interface AIResponseData {
  isRefusal: boolean;
  textResponse: string;
  confirmationSummary: string;
  hasHardwareCode: boolean;
  cppCode: string;
  hardwareComponents: HardwareComponent[];
  connectionDiagram: string;
  safetyTips: string[];
  suggestions: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  parsedResponse?: AIResponseData;
  isError?: boolean;
}

export interface TrendingPrompt {
  id: string;
  title: string;
  icon: string;
  category: "Timing & Loops" | "Sensors & Displays" | "Wireless & IoT" | "Wireless & IoT Modules" | "Sensors & Actuators" | "Motors & PWM Control" | "Cloud IoT Applications" | "Refusal Guardrail";
  description: string;
  prompt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl?: string;
  authProvider: "google" | "email";
  signedInAt: string;
}

export interface FlashHistoryItem {
  id: string;
  name: string;
  content: string;
  chip: string;
  medium: "port" | "wifi";
  baudRate?: number;
  source: "chat" | "file" | "github";
  chatId?: string;
  chatTitle?: string;
  repoUrl?: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: string;
  messages: ChatMessage[];
  isPinned?: boolean;
}
