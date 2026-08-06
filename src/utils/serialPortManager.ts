/**
 * Microcontroller Serial Port & Web Serial Manager
 * Handles USB Serial Ports and Web Serial API connections with authentic Baud Rates
 */

export interface ConnectedPortInfo {
  id: string;
  name: string;
  isRealHardware: boolean;
  isMobileOTG: boolean;
  vendorId?: string;
  productId?: string;
  baudRate: number;
}

export interface BaudRateOption {
  value: number;
  label: string;
  desc: string;
}

export const STANDARD_BAUD_RATES: BaudRateOption[] = [
  { value: 115200, label: "115200 Baud", desc: "Default / ESP8266 & ESP32 standard" },
  { value: 9600, label: "9600 Baud", desc: "Standard Arduino Uno / Nano default" },
  { value: 57600, label: "57600 Baud", desc: "AVR Optiboot / Legacy bootloaders" },
  { value: 74880, label: "74880 Baud", desc: "ESP8266 Boot Diagnostic ROM rate" },
  { value: 230400, label: "230400 Baud", desc: "High-speed serial communication" },
  { value: 460800, label: "460800 Baud", desc: "Fast ESP firmware flashing" },
  { value: 921600, label: "921600 Baud", desc: "Ultra fast ESP32 / ESP8266 flashing" },
  { value: 38400, label: "38400 Baud", desc: "Bluetooth HC-05 / HC-06 default" },
  { value: 19200, label: "19200 Baud", desc: "Legacy UART serial rate" },
  { value: 4800, label: "4800 Baud", desc: "GPS NMEA receiver rate" },
];

export function detectIsMobile(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const isTouch = navigator.maxTouchPoints && navigator.maxTouchPoints > 1;
  const isSmallScreen = window.innerWidth <= 768;
  return isMobileUA || (isTouch && isSmallScreen);
}

export const DEFAULT_DESKTOP_PORTS: ConnectedPortInfo[] = [
  {
    id: "com3-cp2102",
    name: "COM3 (Silicon Labs CP2102 USB to UART)",
    isRealHardware: false,
    isMobileOTG: false,
    baudRate: 115200,
  },
  {
    id: "com4-ch340",
    name: "COM4 (WCH CH340G USB Serial Port)",
    isRealHardware: false,
    isMobileOTG: false,
    baudRate: 115200,
  },
  {
    id: "com5-ftdi",
    name: "COM5 (FTDI FT232R USB UART Bridge)",
    isRealHardware: false,
    isMobileOTG: false,
    baudRate: 115200,
  },
  {
    id: "tty-usb0",
    name: "/dev/ttyUSB0 (Linux USB Serial Driver)",
    isRealHardware: false,
    isMobileOTG: false,
    baudRate: 115200,
  },
  {
    id: "tty-slab",
    name: "/dev/tty.SLAB_USBtoUART (macOS Driver)",
    isRealHardware: false,
    isMobileOTG: false,
    baudRate: 115200,
  },
];

// Helper to look up known USB Vendor IDs for common microcontrollers
function lookupUsbDeviceName(vid?: number, pid?: number): string {
  if (!vid) return "Connected USB Microcontroller";
  const hexVid = vid.toString(16).padStart(4, "0").toUpperCase();
  const hexPid = pid ? pid.toString(16).padStart(4, "0").toUpperCase() : "????";

  if (hexVid === "10C4") return `Silicon Labs CP2102 / NodeMCU ESP8266 (VID: 0x${hexVid}, PID: 0x${hexPid})`;
  if (hexVid === "1A86") return `WCH CH340G Serial / NodeMCU ESP8266 (VID: 0x${hexVid}, PID: 0x${hexPid})`;
  if (hexVid === "0403") return `FTDI FT232R USB UART Bridge (VID: 0x${hexVid}, PID: 0x${hexPid})`;
  if (hexVid === "2341") return `Arduino Official Board (VID: 0x${hexVid}, PID: 0x${hexPid})`;
  if (hexVid === "303A") return `Espressif ESP32-S2/S3 Native USB (VID: 0x${hexVid}, PID: 0x${hexPid})`;

  return `USB Serial Device (VID: 0x${hexVid}, PID: 0x${hexPid})`;
}

/**
 * Request real hardware connection using browser Web Serial API
 */
export async function requestRealWebSerialPort(baudRate = 115200): Promise<ConnectedPortInfo | null> {
  if (typeof navigator === "undefined" || !("serial" in navigator)) {
    throw new Error("Web Serial API is not supported in this browser. Please use Google Chrome, Edge, or Opera on desktop.");
  }

  try {
    const serial = (navigator as any).serial;
    const port = await serial.requestPort();
    const info = port.getInfo ? port.getInfo() : {};

    const deviceName = lookupUsbDeviceName(info.usbVendorId, info.usbProductId);
    const hexVid = info.usbVendorId ? info.usbVendorId.toString(16) : undefined;
    const hexPid = info.usbProductId ? info.usbProductId.toString(16) : undefined;

    return {
      id: `live-serial-${Date.now()}`,
      name: `Live Connected: ${deviceName}`,
      isRealHardware: true,
      isMobileOTG: false,
      vendorId: hexVid,
      productId: hexPid,
      baudRate: baudRate,
    };
  } catch (err: any) {
    if (err.name === "NotFoundError" || err.message?.includes("No port selected")) {
      return null; // User cancelled the selection dialog
    }
    throw err;
  }
}
