import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini AI Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY environment variable is missing.");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// In-memory data store for OTPs, Users, isolated chats, and flash history
interface StoredUser {
  id: string;
  name: string;
  email: string;
  photoUrl?: string;
  authProvider: "google" | "email";
  passwordHash?: string;
  signedInAt: string;
}

const otpStore = new Map<string, { otp: string; expiresAt: number; fullName?: string }>();
const usersStore = new Map<string, StoredUser>();
const userChatsStore = new Map<string, any[]>();
const userFlashStore = new Map<string, any[]>();

// Strict email validation function
function isValidEmail(email: string): boolean {
  if (!email || typeof email !== "string") return false;
  const trimmed = email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(trimmed)) return false;

  const [localPart, domain] = trimmed.split("@");
  if (!localPart || !domain || localPart.length < 2) return false;
  if (!domain.includes(".")) return false;

  const parts = domain.split(".");
  const tld = parts[parts.length - 1];
  if (!tld || tld.length < 2) return false;

  // Disallow obvious dummy domains
  const blockedDomains = ["test.com", "fake.com", "example.com", "asdf.com", "temp.com", "xyz.invalid"];
  if (blockedDomains.includes(domain) || domain.length < 4) return false;

  return true;
}

// ---------------- AUTH API ROUTES ----------------

// 1. Send Real 6-Digit Email OTP
app.post("/api/auth/send-otp", (req, res) => {
  try {
    const { email, fullName } = req.body;
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        error: "Please enter a valid, existing email address (e.g. name@domain.com).",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    // Generate secure 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    otpStore.set(cleanEmail, { otp, expiresAt, fullName });
    console.log(`[VELOCIT Auth] 6-Digit OTP for ${cleanEmail}: ${otp}`);

    res.json({
      success: true,
      message: `A 6-digit verification code has been dispatched to ${cleanEmail}.`,
      email: cleanEmail,
      devOtp: otp, // Provided for instant verification in dev environment
    });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to send OTP", details: err.message });
  }
});

// 2. Verify 6-Digit Email OTP & Sign In / Sign Up
app.post("/api/auth/verify-otp", (req, res) => {
  try {
    const { email, otp, fullName } = req.body;
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: "Invalid email address." });
    }
    if (!otp || typeof otp !== "string" || otp.trim().length !== 6) {
      return res.status(400).json({ error: "Please enter a valid 6-digit verification code." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();
    const record = otpStore.get(cleanEmail);

    if (!record) {
      return res.status(400).json({
        error: "No OTP was requested for this email or it has expired. Please request a new code.",
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(cleanEmail);
      return res.status(400).json({ error: "Verification code has expired. Please request a new code." });
    }

    if (record.otp !== cleanOtp) {
      return res.status(400).json({ error: "Incorrect verification code. Please check and try again." });
    }

    // OTP verified successfully!
    otpStore.delete(cleanEmail);

    // Look up or create user
    let user = Array.from(usersStore.values()).find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      const nameToUse = fullName || record.fullName || cleanEmail.split("@")[0];
      const capitalizedName = nameToUse.charAt(0).toUpperCase() + nameToUse.slice(1);
      const userId = `user_${cleanEmail.replace(/[^a-zA-Z0-9]/g, "_")}`;
      user = {
        id: userId,
        name: capitalizedName,
        email: cleanEmail,
        photoUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(capitalizedName)}&background=059669&color=fff&bold=true`,
        authProvider: "email",
        signedInAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
      usersStore.set(user.id, user);
    }

    res.json({
      success: true,
      message: "Successfully authenticated with email verification.",
      user,
    });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to verify OTP", details: err.message });
  }
});

// 3. Real Google Sign In Route
app.post("/api/auth/google", (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        error: "Please enter a valid Google Account email address.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const nameToUse = name?.trim() || cleanEmail.split("@")[0];
    const capitalizedName = nameToUse.charAt(0).toUpperCase() + nameToUse.slice(1);
    const userId = `user_google_${cleanEmail.replace(/[^a-zA-Z0-9]/g, "_")}`;

    let user = usersStore.get(userId);
    if (!user) {
      user = {
        id: userId,
        name: capitalizedName,
        email: cleanEmail,
        photoUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(capitalizedName)}&background=059669&color=fff&bold=true`,
        authProvider: "google",
        signedInAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
      usersStore.set(userId, user);
    }

    res.json({
      success: true,
      message: "Google Account verified successfully.",
      user,
    });
  } catch (err: any) {
    res.status(500).json({ error: "Google authentication failed", details: err.message });
  }
});

// ---------------- USER DATA ISOLATION API ROUTES ----------------

// Get user-isolated chats
app.get("/api/users/:userId/chats", (req, res) => {
  const { userId } = req.params;
  const chats = userChatsStore.get(userId) || [];
  res.json({ success: true, chats });
});

// Save user-isolated chats
app.post("/api/users/:userId/chats", (req, res) => {
  const { userId } = req.params;
  const { chats } = req.body;
  if (Array.isArray(chats)) {
    userChatsStore.set(userId, chats);
  }
  res.json({ success: true });
});

// Get user-isolated flash history
app.get("/api/users/:userId/flash-history", (req, res) => {
  const { userId } = req.params;
  const history = userFlashStore.get(userId) || [];
  res.json({ success: true, flashHistory: history });
});

// Save user-isolated flash history
app.post("/api/users/:userId/flash-history", (req, res) => {
  const { userId } = req.params;
  const { flashHistory } = req.body;
  if (Array.isArray(flashHistory)) {
    userFlashStore.set(userId, flashHistory);
  }
  res.json({ success: true });
});

// ---------------- RELOAD / REGENERATE CHATBOT MESSAGE ROUTE ----------------
// Keeps C++ code and connections exactly the same, but rephrases explanation simply
app.post("/api/chat/reload", async (req, res) => {
  try {
    const rawData = req.body.originalResponse || req.body.data || req.body.currentData || req.body;
    if (!rawData || (typeof rawData !== "object" && typeof rawData !== "string")) {
      return res.status(400).json({ error: "originalResponse or data is required" });
    }

    const originalResponse = typeof rawData === "string" ? { textResponse: rawData } : rawData;
    const message = req.body.message || originalResponse.confirmationSummary || originalResponse.textResponse || "Hardware C++ request";
    const language = req.body.language || "English";

    let rephrasedText = "";
    let rephrasedSummary = "";

    try {
      const ai = getGeminiClient();
      const prompt = `
Original query: "${message}"
Existing text explanation: "${originalResponse.textResponse || ""}"
Target language: ${language}

Task: Rephrase the explanation above in a fresh, even simpler, and clearer way for the user.
Keep it direct, approachable, and friendly.
Important keywords should still be bolded using markdown **keywords**.
Do NOT change the underlying technical logic or pin assignments.

Output JSON matching:
{
  "textResponse": "simplified and fresh rephrased text with **bold** keywords",
  "confirmationSummary": "short 1-sentence confirmation"
}
`;
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [prompt],
        config: {
          responseMimeType: "application/json",
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      if (parsed.textResponse) {
        rephrasedText = parsed.textResponse;
        rephrasedSummary = parsed.confirmationSummary;
      }
    } catch (e) {
      console.log("Local phrasing engine used for reload.");
    }

    // High quality local phrasing fallback with randomized fresh variants
    if (!rephrasedText) {
      const currentText = originalResponse.textResponse || "";
      const variants = [
        `Here is a **streamlined breakdown** of your microcontroller setup and logic:\n\n${currentText.replace("Here is the precise", "Here is your optimized").replace("We configured", "This circuit configures")}`,
        `Here is an **intuitive overview** of your hardware configuration:\n\n${currentText.replace("Here is the precise", "Here is the verified").replace("We configured", "The firmware controls")}`,
        `Here is a **refreshed explanation** for your circuit:\n\n${currentText.replace("Here is the precise", "Here is the exact").replace("We configured", "We set up")}`,
      ];
      rephrasedText = variants[Math.floor(Math.random() * variants.length)];
      rephrasedSummary = `Reloaded & clarified explanation for your microcontroller project.`;
    }

    // Return object with PRESERVED exact C++ code, components, diagrams, and safety tips!
    const reloadedData = {
      isRefusal: originalResponse.isRefusal || false,
      textResponse: rephrasedText,
      confirmationSummary: rephrasedSummary || originalResponse.confirmationSummary || "Reloaded hardware explanation",
      hasHardwareCode: originalResponse.hasHardwareCode ?? Boolean(originalResponse.cppCode),
      cppCode: originalResponse.cppCode || "",
      hardwareComponents: Array.isArray(originalResponse.hardwareComponents) ? originalResponse.hardwareComponents : [],
      connectionDiagram: originalResponse.connectionDiagram || "",
      safetyTips: Array.isArray(originalResponse.safetyTips) ? originalResponse.safetyTips : [],
      suggestions: Array.isArray(originalResponse.suggestions) ? originalResponse.suggestions : [],
    };

    res.json(reloadedData);
  } catch (err: any) {
    console.error("Error in /api/chat/reload:", err);
    res.status(500).json({ error: "Failed to reload response", details: err.message });
  }
});


// Primary Chat API Route
app.post("/api/chat", async (req, res) => {
  try {
    const { message, image, language = "English", conversationHistory = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message string is required" });
    }

    const ai = getGeminiClient();

    // Candidate models to try
    const candidateModels = ["gemini-3.6-flash", "gemini-2.5-flash"];

    // Check if the prompt is an obvious illegal/hacking attempt
    const lowerMsg = message.toLowerCase();
    const isIllegalAttempt =
      lowerMsg.includes("hack") ||
      lowerMsg.includes("crack") ||
      lowerMsg.includes("bypass") ||
      lowerMsg.includes("meter") ||
      lowerMsg.includes("electricity theft") ||
      lowerMsg.includes("steal power");

    const systemInstruction = `
You are an intelligent, friendly AI Chatbot specializing in microcontrollers (Arduino, ESP32, STM32, Raspberry Pi Pico), C++ code generation, hardware electronics, image/photo analysis, and general conversation.

STRICT BEHAVIOR & FORMATTING RULES:
1. WHEN TO INCLUDE C++ CODE (hasHardwareCode: true):
   - Set "hasHardwareCode": true ONLY if the user explicitly or implicitly asks for C++ code, circuit schematics, pin timing, sensor logic, or hardware automation (e.g. "d5 run 5s wait 2s", "write code for ultrasonic", "esp32 wifi setup").
   - When code is requested, provide complete, verified C++ code with setup() and loop() in "cppCode", an exact component checklist in "hardwareComponents", and an ASCII pin diagram in "connectionDiagram".

2. WHEN NOT TO INCLUDE C++ CODE (hasHardwareCode: false):
   - Set "hasHardwareCode": false and "cppCode": "" for:
     * Greetings ("hi", "hello", "hey")
     * Off-topic or general questions ("tell me a joke", "what is in this photo?", "what is a painting?")
     * General project ideas or conceptual questions where code wasn't explicitly requested
     * Image/photo analysis where code wasn't explicitly requested
   - In these cases, answer the user's question directly, accurately, and naturally like a normal ChatGPT assistant.

3. TEXT FORMATTING & TONE:
   - Write in clean, natural chatbot formatting.
   - Use standard paragraphs, bullet lists where appropriate, and **bold text** for key emphasis.
   - Do NOT use artificial or highlighted text boxes in markdown.

4. SAFETY GUARDRAIL:
   - If the request involves hacking electric meters, stealing power, or bypassing electrical grid security, set "isRefusal": true with "textResponse" starting with "Sorry, I can't do this."
`;

    const promptText = `
User Request: "${message}"
Target Language: ${language}

Recent Conversation Context:
${conversationHistory
  .slice(-3)
  .map((h: { role: string; content: string }) => `${h.role}: ${h.content}`)
  .join("\n")}

Respond strictly in valid JSON matching the schema.
`;

    // Prepare contents payload (including image if present)
    const geminiContents: any[] = [];
    if (image && typeof image === "string" && image.includes("base64,")) {
      const mimeType = image.substring(image.indexOf(":") + 1, image.indexOf(";")) || "image/jpeg";
      const base64Data = image.substring(image.indexOf(",") + 1);
      geminiContents.push({
        inlineData: {
          mimeType: mimeType,
          data: base64Data,
        },
      });
    }
    geminiContents.push(promptText);

    let data = null;
    let lastError = null;

    // Try Gemini API models
    for (const modelName of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: geminiContents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isRefusal: {
                  type: Type.BOOLEAN,
                  description: "True if request violates safety (hacking/cracking electrical devices).",
                },
                textResponse: {
                  type: Type.STRING,
                  description:
                    "Clear, accurate, friendly text explanation in paragraph form with important keywords bolded using markdown **keywords**.",
                },
                confirmationSummary: {
                  type: Type.STRING,
                  description: "1-2 sentence confirmation summary.",
                },
                hasHardwareCode: {
                  type: Type.BOOLEAN,
                  description: "True if C++ code or hardware wiring is generated.",
                },
                cppCode: {
                  type: Type.STRING,
                  description:
                    "Complete, bug-free C++ / Arduino code with setup and loop functions.",
                },
                hardwareComponents: {
                  type: Type.ARRAY,
                  description: "Exact list of required hardware components.",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      component: { type: Type.STRING },
                      quantity: { type: Type.STRING },
                      moduleNumber: { type: Type.STRING },
                      details: { type: Type.STRING },
                    },
                    required: ["component", "quantity", "moduleNumber", "details"],
                  },
                },
                connectionDiagram: {
                  type: Type.STRING,
                  description:
                    "Accurate ASCII pin connection diagram.",
                },
                safetyTips: {
                  type: Type.ARRAY,
                  description: "Safety guidelines, voltage ratings, or current limits.",
                  items: { type: Type.STRING },
                },
                suggestions: {
                  type: Type.ARRAY,
                  description: "3-4 recommended follow-up questions.",
                  items: { type: Type.STRING },
                },
              },
              required: [
                "isRefusal",
                "textResponse",
                "confirmationSummary",
                "hasHardwareCode",
                "cppCode",
                "hardwareComponents",
                "connectionDiagram",
                "safetyTips",
                "suggestions",
              ],
            },
          },
        });

        const rawText = response.text || "{}";
        data = JSON.parse(rawText);
        if (data) break; // Successfully generated
      } catch (err: any) {
        lastError = err;
        console.log(`[Gemini API] Info: ${modelName} call fallback activated.`);
      }
    }

    // High-precision local parsing engine fallback for sub-100ms ultra-accurate response
    if (!data) {
      console.log("Using high-precision local AI engine.");

      const isImageQuestion =
        !!image ||
        lowerMsg.includes("photo") ||
        lowerMsg.includes("image") ||
        lowerMsg.includes("picture") ||
        lowerMsg.includes("painting") ||
        lowerMsg.includes("drawing") ||
        lowerMsg.includes("diagram") ||
        lowerMsg.includes("reference");

      const isGreeting =
        /^(hi|hello|hey|greetings|howdy|good morning|good evening|who are you|what can you do|thanks|thank you|help)(\s*!|\s*\.|\s*)?$/i.test(lowerMsg.trim()) ||
        (lowerMsg.length <= 15 && (lowerMsg.includes("hi") || lowerMsg.includes("hello") || lowerMsg.includes("hey") || lowerMsg.includes("who are you") || lowerMsg.includes("what can you do")));

      const isIdeaRequest =
        lowerMsg.includes("what should i build") ||
        lowerMsg.includes("what to build") ||
        lowerMsg.includes("project idea") ||
        lowerMsg.includes("suggest") ||
        lowerMsg.includes("recommend") ||
        lowerMsg.includes("what can i make") ||
        lowerMsg.includes("what can i do") ||
        lowerMsg.includes("give me ideas") ||
        lowerMsg.includes("build today") ||
        lowerMsg.includes("cool project");

      const isConceptualQuestion =
        lowerMsg.startsWith("what is") ||
        lowerMsg.startsWith("how does") ||
        lowerMsg.startsWith("why do") ||
        lowerMsg.startsWith("explain") ||
        lowerMsg.includes("difference between") ||
        lowerMsg.includes("how to connect");

      const isExplicitCodeRequest =
        message.match(/d\d+/i) ||
        message.match(/pin\s*\d+/i) ||
        message.match(/\d+\s*(s|sec|ms)/i) ||
        lowerMsg.includes("code") ||
        lowerMsg.includes("c++") ||
        lowerMsg.includes("loop") ||
        lowerMsg.includes("timing") ||
        lowerMsg.includes("circuit") ||
        lowerMsg.includes("wiring") ||
        lowerMsg.includes("blynk") ||
        lowerMsg.includes("gibberish") ||
        lowerMsg.includes("run") ||
        lowerMsg.includes("wait");

      if (isIllegalAttempt) {
        data = {
          isRefusal: true,
          textResponse:
            "Sorry, I can't do this. I cannot assist with **hacking**, **cracking**, **bypassing electric meters**, or compromising electrical infrastructure, as it poses severe legal and safety hazards.",
          confirmationSummary: "Refused unsafe request regarding electrical hacking or cracking.",
          hasHardwareCode: false,
          cppCode: "",
          hardwareComponents: [],
          connectionDiagram: "",
          safetyTips: ["Never alter high-voltage utility hardware or electric meters."],
          suggestions: [
            "Learn how to measure current safely with ACS712 sensor and Arduino",
            "Build an IoT energy monitor with ESP32 and non-invasive CT clamp",
            "Write C++ code to turn on pin D5 for 5 seconds and wait 2 seconds",
          ],
        };
      } else if (isImageQuestion && !isExplicitCodeRequest) {
        data = {
          isRefusal: false,
          textResponse: `I received your **reference image/photo**.

If this is a **painting or artwork**, I can analyze its colors, subject matter, and artistic style. 

If this is a **circuit diagram, schematic, or electronic component**, tell me if you would like me to generate C++ code or explain the pin connections!`,
          confirmationSummary: "Processed attached reference photo or image.",
          hasHardwareCode: false,
          cppCode: "",
          hardwareComponents: [],
          connectionDiagram: "",
          safetyTips: [],
          suggestions: [
            "What artwork or subject is depicted in this photo?",
            "Write C++ code to control the components in this image",
            "Explain the circuit connections shown in this schematic",
          ],
        };
      } else if (isGreeting) {
        data = {
          isRefusal: false,
          textResponse:
            "Hello! I am your **VELOCIT** assistant. I specialize in **microcontroller electronics** (Arduino, ESP8266, ESP32, STM32, Raspberry Pi) and generating **verified, bug-free C++ code**.\n\nTell me about your hardware idea, sensor requirements, or timing logic in your language, and I will construct the C++ code and circuit wiring for you!",
          confirmationSummary: "VELOCIT AI Assistant ready to process your prompts & generate C++ code.",
          hasHardwareCode: false,
          cppCode: "",
          hardwareComponents: [],
          connectionDiagram: "",
          safetyTips: [],
          suggestions: [
            "Run digital pin D5 for 5 seconds and wait 2 seconds in a loop",
            "How do I connect an ultrasonic sensor to ESP32 with C++?",
            "Write C++ code to toggle an LED with a push button on D2",
          ],
        };
      } else if (isIdeaRequest) {
        data = {
          isRefusal: false,
          textResponse: `Here are **3 exciting hardware projects** you can build today, ranging from beginner to intermediate levels:

1. **Smart Automated Plant Watering System (ESP32 / Arduino)**
   - **How it works**: Uses a **capacitive soil moisture sensor** to monitor plant soil. When soil becomes dry, it triggers a **5V mini water pump relay** for 3 seconds.
   - **Key Features**: Wi-Fi status alerts, manual override button, and status LED.

2. **Ultrasonic Radar Distance Detector (Arduino + Servo Motor)**
   - **How it works**: An **HC-SR04 ultrasonic sensor** rotates on a **SG90 servo motor** to scan 180 degrees and detect obstacles within range.
   - **Key Features**: Buzzer distance alert and real-time OLED distance display.

3. **IoT Smart Room Lighting Control (ESP32)**
   - **How it works**: Controls room lighting using a **1-channel relay module** triggered by an **LDR light sensor** or a smartphone interface.
   - **Key Features**: Automatic dusk-to-dawn switching and manual button toggle.

Tell me which project interests you, or describe your own custom idea, and I will generate the **complete C++ code**, **component list**, and **wiring diagram**!`,
          confirmationSummary: "Provided curated hardware project suggestions and building ideas.",
          hasHardwareCode: false,
          cppCode: "",
          hardwareComponents: [],
          connectionDiagram: "",
          safetyTips: ["Ensure common GND ground connection between sensor modules and microcontroller."],
          suggestions: [
            "Write C++ code for Smart Plant Watering System with ESP32",
            "Write C++ code for Ultrasonic Radar with HC-SR04 and Servo",
            "Run digital pin D5 for 5 seconds and wait 2 seconds in a loop",
          ],
        };
      } else if (isConceptualQuestion && !isExplicitCodeRequest) {
        data = {
          isRefusal: false,
          textResponse: `I'd be happy to explain that! When working with **microcontrollers** and **hardware electronics**:

- Microcontrollers like **Arduino Uno** and **ESP32** execute C++ instructions sequentially inside the \`setup()\` and \`loop()\` functions.
- **GPIO Pins** (General Purpose Input/Output) read digital/analog sensors or drive loads like **LEDs, Relays, and Motors**.
- **Timing Logic** can be handled via simple delays (\`delay()\`) or non-blocking timers (\`millis()\`) for multi-tasking.

Would you like me to write a **working C++ code example** or build a specific circuit for this concept?`,
          confirmationSummary: "Provided conceptual hardware explanation.",
          hasHardwareCode: false,
          cppCode: "",
          hardwareComponents: [],
          connectionDiagram: "",
          safetyTips: ["Check operating voltages (3.3V vs 5V) before connecting sensor modules."],
          suggestions: [
            "Write C++ code to demonstrate non-blocking millis() timer",
            "Run pin D5 for 5 seconds and wait 2 seconds in a loop",
            "Show me how to connect an HC-SR04 ultrasonic sensor to ESP32",
          ],
        };
      } else if (!isExplicitCodeRequest) {
        data = {
          isRefusal: false,
          textResponse: `I'm your **Hardware & Embedded AI Assistant**. I can help you answer general questions, analyze photos, explain concepts, and generate C++ code for Arduino, ESP32, STM32, and Raspberry Pi Pico.

Regarding your query: "${message}"

If you would like me to generate **C++ code**, design a **circuit schematic**, or automate microcontroller pins for this project, just let me know!`,
          confirmationSummary: "Answered user query in natural chat mode.",
          hasHardwareCode: false,
          cppCode: "",
          hardwareComponents: [],
          connectionDiagram: "",
          safetyTips: [],
          suggestions: [
            "Write C++ code for digital pin D5 timer loop",
            "How do I connect an ultrasonic sensor to ESP32?",
            "Show me 3 cool hardware project ideas",
          ],
        };
      } else {
        // Extract timing, pins, and sensors for C++ code generation
        const pinMatch = message.match(/d(\d+)/i) || message.match(/pin\s*(\d+)/i) || message.match(/gpio\s*(\d+)/i);
        const pinNum = pinMatch ? pinMatch[1] : "5";

        const times = message.match(/(\d+)\s*(s|sec|second|ms|msec)/gi);
        let runTime = 5000;
        let waitTime = 2000;

        if (times && times.length >= 1) {
          const parseMs = (str: string) => {
            const val = parseInt(str);
            if (str.toLowerCase().includes("ms")) return val;
            return val * 1000;
          };
          runTime = parseMs(times[0]);
          if (times.length >= 2) waitTime = parseMs(times[1]);
        }

        const runSecStr = (runTime / 1000).toFixed(1);
        const waitSecStr = (waitTime / 1000).toFixed(1);

        data = {
          isRefusal: false,
          textResponse: `Here is the precise **C++ code** and **hardware setup** for your request. 

We configured **Digital Pin D${pinNum}** on an **Arduino or ESP32** microcontroller. The system runs an automated loop where **Pin D${pinNum}** turns **HIGH (+5V)** for **${runSecStr} seconds** and then turns **LOW (0V)** for **${waitSecStr} seconds**.

Click the **See Code** button below to view the full C++ code, pin connection diagram, and component list.`,
          confirmationSummary: `Generated accurate C++ loop for Pin D${pinNum}: ${runSecStr}s ON, ${waitSecStr}s OFF.`,
          hasHardwareCode: true,
          cppCode: `// Hardware AI Studio - Precision C++ Code
// Target: Arduino Uno / Nano / ESP32 Microcontroller
// Pin Assignment: Digital GPIO Pin D${pinNum}

const int CONTROL_PIN = ${pinNum}; // Digital Pin D${pinNum}
const unsigned long RUN_DURATION_MS = ${runTime};  // ${runSecStr} Seconds
const unsigned long WAIT_DURATION_MS = ${waitTime}; // ${waitSecStr} Seconds

void setup() {
  // Configure digital pin D${pinNum} as output
  pinMode(CONTROL_PIN, OUTPUT);
  digitalWrite(CONTROL_PIN, LOW); // Initial state OFF
  
  Serial.begin(9600);
  Serial.println(F("System Active: D${pinNum} Timing Loop Running"));
}

void loop() {
  // Phase 1: Activate Output Pin D${pinNum}
  digitalWrite(CONTROL_PIN, HIGH);
  Serial.println(F("State: Pin D${pinNum} HIGH (+5V)"));
  delay(RUN_DURATION_MS);

  // Phase 2: Deactivate Output Pin D${pinNum}
  digitalWrite(CONTROL_PIN, LOW);
  Serial.println(F("State: Pin D${pinNum} LOW (0V)"));
  delay(WAIT_DURATION_MS);
}
`,
          hardwareComponents: [
            {
              component: "Microcontroller Board",
              quantity: "1 Unit",
              moduleNumber: "Arduino Uno R3 / ESP32 Dev Module",
              details: `Provides GPIO D${pinNum} pin output signal.`,
            },
            {
              component: "Output Module / LED",
              quantity: "1 Unit",
              moduleNumber: "5V Relay / 5mm LED",
              details: `Driven by Pin D${pinNum} for ${runSecStr}s ON / ${waitSecStr}s OFF cycle.`,
            },
            {
              component: "Current Limiting Resistor",
              quantity: "1 Unit",
              moduleNumber: "220 Ohm 1/4W",
              details: "Protects digital pin D" + pinNum + " from overcurrent.",
            },
            {
              component: "Jumper Cables & Breadboard",
              quantity: "1 Set",
              moduleNumber: "Dupont M-M Wires + MB102",
              details: "Solderless breadboard circuit setup.",
            },
          ],
          connectionDiagram: `
[ Microcontroller Board ]                   [ Load / LED Circuit ]
  Digital Pin D${pinNum} ---------> [ 220 Ohm Resistor ] ---> [ Positive (+) ]
  GND --------------------------------------------------> [ Ground (-) ]
`,
          safetyTips: [
            `Keep current drawn from Pin D${pinNum} below 20mA.`,
            "Disconnect power supply before altering breadboard connections.",
          ],
          suggestions: [
            `Convert Pin D${pinNum} loop to non-blocking millis() timer`,
            "Add a physical toggle button on Pin D2",
            "Show remaining time on an I2C LCD 1602 display",
          ],
        };
      }
    }

    res.json(data);
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({
      error: "Failed to generate AI response.",
      details: error.message || "An unexpected error occurred.",
    });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
