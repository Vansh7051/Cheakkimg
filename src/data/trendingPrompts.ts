import { TrendingPrompt } from "../types";

export const TRENDING_PROMPTS: TrendingPrompt[] = [
  {
    id: "esp8266-wifi-relay",
    title: "ESP8266 Wi-Fi Web Server & 2-Channel Relay Controller",
    icon: "Wifi",
    category: "Wireless & IoT Modules",
    description: "Host an interactive web server on ESP8266 NodeMCU to toggle 2-channel relay switches (D1 & D2) with live status updates.",
    prompt: "Write a complete ESP8266 NodeMCU C++ sketch in Arduino IDE to connect to local Wi-Fi and host an HTTP web server that controls a 2-channel relay module connected to pins D1 and D2 with real-time feedback.",
  },
  {
    id: "oled-dht11-weather",
    title: "SSD1306 OLED Display & DHT11 Weather Station",
    icon: "Sparkles",
    category: "Sensors & Displays",
    description: "Interface a 0.96\" I2C OLED display with a DHT11 temperature and humidity sensor for live environmental monitoring.",
    prompt: "Create an ESP8266 sketch using an Adafruit SSD1306 I2C OLED display and a DHT11 sensor on pin D4 to read and display live ambient temperature (°C) and humidity (%) with continuous visual updates.",
  },
  {
    id: "hc-sr04-distance-leds",
    title: "HC-SR04 Ultrasonic Distance Meter with 3-LED Indicator Bar",
    icon: "Radio",
    category: "Sensors & Actuators",
    description: "Measure obstacle distances using an HC-SR04 ultrasonic sensor and display proximity alerts via Green, Yellow, and Red LEDs.",
    prompt: "Write C++ Arduino firmware for an HC-SR04 ultrasonic sensor (Trigger D5, Echo D6) to measure range in centimeters and illuminate Green (safe >20cm), Yellow (caution 10-20cm), or Red LED (danger <10cm).",
  },
  {
    id: "servo-potentiometer-sweep",
    title: "SG90 Servo Motor Control via Analog Potentiometer",
    icon: "Cpu",
    category: "Motors & PWM Control",
    description: "Map analog voltage readings from an A0 potentiometer to smoothly position an SG90 Servo motor between 0° and 180°.",
    prompt: "Develop an ESP8266 / Arduino C++ program that reads an analog potentiometer on pin A0 and maps the 0-1023 input to control an SG90 servo motor angle from 0 to 180 degrees on pin D2 using PWM.",
  },
  {
    id: "blynk-iot-telemetry",
    title: "Blynk IoT Cloud Sensor Logger & Push Alert Trigger",
    icon: "Activity",
    category: "Cloud IoT Applications",
    description: "Stream analog sensor telemetry to Blynk Cloud dashboard and trigger automatic notifications on threshold breach.",
    prompt: "Write an ESP8266 C++ program integrating the Blynk library to upload analog sensor readings to Virtual Pin V1 and trigger an automated push notification whenever sensor values exceed the safety threshold.",
  },
];
