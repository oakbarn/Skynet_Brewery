// ESP32_Skynet - the Skynet firmware for an ESP32 board on its own. What it does: see ESP32_Skynet.ino and docs/DEVICE_PROTOCOL.md.
// MIT License Granted - Copyright (c) OakBarn Brewery 2026
#include <Arduino.h>
#include <WiFi.h>
#include <ETH.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <WiFiUdp.h>
#include <Preferences.h>
#include <SPI.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Adafruit_MAX31865.h>
#include <Adafruit_MAX31856.h>
#include <Adafruit_MAX31855.h>

const char* FIRMWARE = "esp32-1.0";
const uint16_t PORT = 4100, FIND_PORT = 4101;
// One program, built once for each chip (the Load firmware page picks the files for the chip it finds).
#if CONFIG_IDF_TARGET_ESP32
const char* CHIP = "esp32";
#elif CONFIG_IDF_TARGET_ESP32S2
const char* CHIP = "esp32s2";
#elif CONFIG_IDF_TARGET_ESP32S3
const char* CHIP = "esp32s3";
#elif CONFIG_IDF_TARGET_ESP32C3
const char* CHIP = "esp32c3";
#elif CONFIG_IDF_TARGET_ESP32C6
const char* CHIP = "esp32c6";
#else
#error "Skynet: this chip is not supported (the ESP32-H2 has no WiFi)"
#endif
String boardKind;                                        // the Interface's Board, sent by the Brain (CFG BOARD): "esp32" / "esp32evb" (Olimex ESP32-EVB) on an ESP32, else the chip's own name
bool evb() { return boardKind == "esp32evb"; }
bool boardOk(const String& b) { return !strcmp(CHIP, "esp32") ? (b == "esp32" || b == "esp32evb") : b == CHIP; }
const bool RELAY_ACTIVE_LOW = true;                      // DO 1 drives the pin LOW, the same as the Mega and the Pi (most relay boards);
                                                         // a board whose relays switch ON with HIGH uses Invert on the Device
String deviceName;
unsigned long watchdogMs = 10000;                        // the panel sends CFG WD <s> S

// ---- pins ----
// OUT_OK: pins that may be outputs (and inputs). IN_ONLY: inputs only. ANALOG_GPIO: A0..A7 (ADC1 only: ADC2 stops while WiFi is on; 255 = none).
// Left out on every chip: the flash memory pins, the USB pins and the UART0 pins (the USB link on boards with a USB-serial chip).
#if CONFIG_IDF_TARGET_ESP32
const uint8_t OUT_OK[] = {0, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33};   // 3: the USB receive line, only when the Brain is on WiFi / Ethernet
const uint8_t IN_ONLY[] = {34, 35, 36, 39};              // inputs only, and no pull-up inside
const uint8_t ANALOG_GPIO[8] = {36, 255, 255, 39, 32, 33, 34, 35};   // A1 and A2 are not brought out
const uint8_t UART_TX = 1, UART_RX = 3, USB_DM = 255, USB_DP = 255;
#elif CONFIG_IDF_TARGET_ESP32S2
// 22-25 do not exist, 26-32 flash, 45 sets the flash voltage at start, 46 input only; 19/20 USB, 43/44 UART0
const uint8_t OUT_OK[] = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42};
const uint8_t IN_ONLY[] = {46};
const uint8_t ANALOG_GPIO[8] = {1, 2, 3, 4, 5, 6, 7, 8};
const uint8_t UART_TX = 43, UART_RX = 44, USB_DM = 19, USB_DP = 20;
#elif CONFIG_IDF_TARGET_ESP32S3
// 22-25 do not exist, 26-32 flash, 33-37 memory (PSRAM) on most S3 modules, 45 flash voltage; 19/20 USB, 43/44 UART0
const uint8_t OUT_OK[] = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 38, 39, 40, 41, 42, 46, 47, 48};
const uint8_t IN_ONLY[] = {255};
const uint8_t ANALOG_GPIO[8] = {1, 2, 3, 4, 5, 6, 7, 8};
const uint8_t UART_TX = 43, UART_RX = 44, USB_DM = 19, USB_DP = 20;
#elif CONFIG_IDF_TARGET_ESP32C3
// 11-17 flash, 18/19 USB, 20/21 UART0; A5 (GPIO5) is ADC2, so not read
const uint8_t OUT_OK[] = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
const uint8_t IN_ONLY[] = {255};
const uint8_t ANALOG_GPIO[8] = {0, 1, 2, 3, 4, 255, 255, 255};
const uint8_t UART_TX = 21, UART_RX = 20, USB_DM = 18, USB_DP = 19;
#elif CONFIG_IDF_TARGET_ESP32C6
// 24-30 flash, 12/13 USB, 16/17 UART0
const uint8_t OUT_OK[] = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 18, 19, 20, 21, 22, 23};
const uint8_t IN_ONLY[] = {255};
const uint8_t ANALOG_GPIO[8] = {0, 1, 2, 3, 4, 5, 6, 255};
const uint8_t UART_TX = 16, UART_RX = 17, USB_DM = 12, USB_DP = 13;
#endif
const int MAX_GPIO = 49;
// The plain ESP32: GPIO3 (RX0) may be a Port when the Brain talks over WiFi or Ethernet (as BruControl allows). The Panel never offers it on a
// USB Interface. When the Brain gives it a job, USB listening stops (the chip's own loader still works for Load firmware). It is never set up
// at start: it waits for the Brain, so USB works until then.
#if CONFIG_IDF_TARGET_ESP32
const bool RX_PIN_OK = true;
#else
const bool RX_PIN_OK = false;
#endif
bool usbRxOff = false;
void freeRxPin(int p) { if (RX_PIN_OK && p == UART_RX && !usbRxOff) { usbRxOff = true; Serial.flush(); Serial.end(); } }   // USB stops: the Brain is on the network
bool inList(const uint8_t* l, uint8_t n, int p) { for (uint8_t i = 0; i < n; i++) if (l[i] == p) return true; return false; }
// Olimex ESP32-EVB: its Ethernet chip (LAN8710) uses these pins, and its two relays (GPIO32, GPIO33) switch ON with HIGH
const uint8_t EVB_ETH[] = {0, 18, 19, 21, 22, 23, 25, 26, 27};
bool ethPin(int p) { return evb() && inList(EVB_ETH, sizeof(EVB_ETH), p); }
bool canOut(int p) { return inList(OUT_OK, sizeof(OUT_OK), p) && !ethPin(p); }
bool canIn(int p) { return canOut(p) || inList(IN_ONLY, sizeof(IN_ONLY), p); }
#if CONFIG_ETH_USE_ESP32_EMAC
bool ethUp() { return evb() && ETH.linkUp() && ETH.localIP() != IPAddress(0, 0, 0, 0); }
#else
bool ethUp() { return false; }                           // the newer chips have no Ethernet inside
#endif
const char* whyNot(int p) {
  if (p == UART_TX || (p == UART_RX && !RX_PIN_OK)) return "is the USB link (TX0 / RX0)";
  if (p == USB_DM || p == USB_DP) return "is the USB link (USB D- / D+)";
  if (ethPin(p)) return "is used by the board's Ethernet";
#if CONFIG_IDF_TARGET_ESP32
  if (p >= 6 && p <= 11) return "is used by the board's own flash memory";
#elif CONFIG_IDF_TARGET_ESP32S2 || CONFIG_IDF_TARGET_ESP32S3
  if (p >= 26 && p <= 32) return "is used by the board's own flash memory";
  if (p == 45) return "sets the flash memory voltage when the board starts";
#if CONFIG_IDF_TARGET_ESP32S3
  if (p >= 33 && p <= 37) return "is used by the memory (PSRAM) on most ESP32-S3 modules";
#endif
#elif CONFIG_IDF_TARGET_ESP32C3
  if (p >= 11 && p <= 17) return "is used by the board's own flash memory";
#elif CONFIG_IDF_TARGET_ESP32C6
  if (p >= 24 && p <= 30) return "is used by the board's own flash memory";
#endif
  if (inList(IN_ONLY, sizeof(IN_ONLY), p)) return "is an input only";
  return "is not a GPIO on this chip";
}

uint64_t outs = 0, pwms = 0, ins = 0, taken = 0;         // bit n = GPIO n; taken = any job (analog is skipped there)
#define BIT(p) (1ULL << (p))
Preferences prefs;

bool activeLow(int p) { return !(evb() && (p == 32 || p == 33)); }
void writeOut(int p, bool on) { digitalWrite(p, (on ^ activeLow(p)) ? HIGH : LOW); }
void allOff() {
  for (int p = 0; p < MAX_GPIO; p++) {
    if (outs & BIT(p)) writeOut(p, false);
    if (pwms & BIT(p)) analogWrite(p, 0);
  }
}
void remember() { prefs.putULong64("outs", outs); prefs.putULong64("pwms", pwms); }

// ---- the links ----
WiFiServer server(PORT);
WiFiClient client;
String usbLine, uartLine, netLine;
void out(const String& s) {
  if (!usbRxOff) Serial.println(s);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial0.println(s);
#endif
  if (client && client.connected()) client.println(s); }
void say(const char* cmd, int pin, long v) { out(String(cmd) + ' ' + pin + ' ' + v); }

// ---- inputs ----
struct In { uint8_t pin; int last, cand; unsigned long since; uint16_t debounce; };
In inp[24]; uint8_t nIn = 0;
volatile uint32_t pulses[8]; uint8_t flowPin[8]; uint8_t nFlow = 0;
void IRAM_ATTR onPulse(void* arg) { pulses[(uint32_t)arg]++; }
OneWire* owBus[4]; DallasTemperature* owProbes[4]; uint8_t owPin[4]; uint8_t nOw = 0;
Adafruit_MAX31865* rtd[6]; uint8_t rtdCs[6]; uint8_t nRtd = 0;
struct Tc { uint8_t cs; Adafruit_MAX31856* a; Adafruit_MAX31855* b; };
Tc tcs[6]; uint8_t nTc = 0;

void reportInputs() { for (uint8_t i = 0; i < nIn; i++) { int v = digitalRead(inp[i].pin) == LOW ? 1 : 0; inp[i].last = v; say("DI", inp[i].pin, v); } }
void reportFast() {
  for (uint8_t a = 0; a < 8; a++) { uint8_t g = ANALOG_GPIO[a]; if (g != 255 && !(taken & BIT(g))) say("A", a, analogRead(g) >> 2); }   // 0-4095 -> 0-1023
  for (uint8_t i = 0; i < nFlow; i++) say("P", flowPin[i], pulses[i]);
  for (uint8_t i = 0; i < nRtd; i++) {
    uint16_t raw = rtd[i]->readRTD();
    if (rtd[i]->readFault()) { rtd[i]->clearFault(); out(String("RTD ") + rtdCs[i] + " NAN"); } else say("RTD", rtdCs[i], raw);
  }
  for (uint8_t i = 0; i < nTc; i++) {
    double c; bool bad;
    if (tcs[i].a) { c = tcs[i].a->readThermocoupleTemperature(); bad = tcs[i].a->readFault(); }
    else { c = tcs[i].b->readCelsius(); bad = isnan(c); }
    out(String("TC ") + tcs[i].cs + ' ' + (bad ? String("NAN") : String(c, 2)));
  }
}
void sendTemps() {                                       // T <ROM id> <°F> <1-Wire pin>
  DeviceAddress a;
  for (uint8_t c = 0; c < nOw; c++) {
    uint8_t n = owProbes[c]->getDeviceCount();
    for (uint8_t i = 0; i < n; i++) {
      if (!owProbes[c]->getAddress(a, i)) continue;
      float f = owProbes[c]->getTempF(a);
      if (f < -100) continue;                            // disconnected probe
      String s = "T ";
      for (uint8_t b = 0; b < 8; b++) { if (a[b] < 16) s += '0'; s += String(a[b], HEX); }
      s.toUpperCase();
      out(s + ' ' + String(f, 2) + ' ' + owPin[c]);
    }
  }
}

// a pin may have only one job (Rule 6.1): refuse a second one
bool claim(int p, const char* job, bool output) {
  if (output ? !canOut(p) : !canIn(p)) { out(String("ERR GPIO") + p + " " + whyNot(p) + ", so it cannot be " + job); return false; }
  freeRxPin(p);
  return true;
}

long argN(const String& s, uint8_t n) { int at = 0; for (uint8_t i = 0; i < n; i++) { at = s.indexOf(' ', at); if (at < 0) return 0; at++; } return s.substring(at).toInt(); }
String fromHex(const String& h) { String s; for (unsigned i = 0; i + 1 < h.length(); i += 2) s += (char)strtol(h.substring(i, i + 2).c_str(), nullptr, 16); return s; }

void configure(const String& kind, int pin, const String& v) {
  if (kind == "WD") { watchdogMs = constrain(pin, 3, 600) * 1000UL; return; }
  if (kind == "DI") {                                    // CFG DI <pin> <PULLUP|NOPULL> <ms>
    if (!claim(pin, "an input", false)) return;
    bool pull = !v.startsWith("NOPULL");
    if (pull && inList(IN_ONLY, sizeof(IN_ONLY), pin)) { out(String("ERR GPIO") + pin + " has no pull-up inside: wire a 10k resistor from it to 3.3 V"); pull = false; }
    pinMode(pin, pull ? INPUT_PULLUP : INPUT);
    uint8_t i = 0; while (i < nIn && inp[i].pin != pin) i++;
    if (i == nIn) { if (nIn >= 24) { out("ERR too many inputs"); return; } inp[nIn++] = {(uint8_t)pin, -1, -1, 0, 20}; }
    int sp = v.indexOf(' '); if (sp > 0) inp[i].debounce = constrain(v.substring(sp + 1).toInt(), 0, 5000);
    ins |= BIT(pin); taken |= BIT(pin);
    return;
  }
  if (kind == "FLOW") {                                  // CFG FLOW <pin> S
    if (!claim(pin, "a flow meter", false)) return;
    for (uint8_t i = 0; i < nFlow; i++) if (flowPin[i] == pin) return;
    if (nFlow >= 8) { out("ERR too many flow meters (8 at most)"); return; }
    pinMode(pin, inList(IN_ONLY, sizeof(IN_ONLY), pin) ? INPUT : INPUT_PULLUP);
    flowPin[nFlow] = pin; pulses[nFlow] = 0;
    attachInterruptArg(digitalPinToInterrupt(pin), onPulse, (void*)(uint32_t)nFlow, FALLING);
    nFlow++; taken |= BIT(pin);
    return;
  }
  if (kind == "OW") {                                    // CFG OW <pin> <9-12 bits>
    if (!claim(pin, "a 1-Wire bus", true)) return;
    uint8_t i = 0; while (i < nOw && owPin[i] != pin) i++;
    if (i == nOw) {
      if (nOw >= 4) { out("ERR too many 1-Wire circuits (4 at most)"); return; }
      owBus[i] = new OneWire(pin); owProbes[i] = new DallasTemperature(owBus[i]); owProbes[i]->begin();
      owProbes[i]->setWaitForConversion(false); owPin[i] = pin; nOw++; taken |= BIT(pin);
    }
    owProbes[i]->setResolution(constrain(v.toInt(), 9, 12));
    return;
  }
  if (kind == "RTD") {                                   // CFG RTD <cs> <2|3|4>, SPI on GPIO18 clock, 19 MISO, 23 MOSI
    if (!claim(pin, "an RTD chip-select", true)) return;
    uint8_t i = 0; while (i < nRtd && rtdCs[i] != pin) i++;
    if (i == nRtd) { if (nRtd >= 6) { out("ERR too many RTD boards"); return; } rtd[i] = new Adafruit_MAX31865(pin); rtdCs[i] = pin; nRtd++; taken |= BIT(pin); }
    rtd[i]->begin(v == "4" ? MAX31865_4WIRE : v == "2" ? MAX31865_2WIRE : MAX31865_3WIRE);
    return;
  }
  if (kind == "TC") {                                    // CFG TC <cs> <K|J|T|N|E|R|S|B>: a MAX31856 if it answers, else a MAX31855 (K only)
    if (!claim(pin, "a thermocouple chip-select", true)) return;
    const char* names = "BEJKNRST";
    const char* at = strchr(names, v.charAt(0));
    if (!at || v.length() < 1) { out(String("ERR thermocouple type ") + v); return; }
    uint8_t i = 0; while (i < nTc && tcs[i].cs != pin) i++;
    if (i == nTc) { if (nTc >= 6) { out("ERR too many thermocouple boards"); return; } tcs[i] = {(uint8_t)pin, nullptr, nullptr}; nTc++; taken |= BIT(pin); }
    if (!tcs[i].a && !tcs[i].b) {
      Adafruit_MAX31856* a = new Adafruit_MAX31856(pin); a->begin();
      a->setThermocoupleType(MAX31856_TCTYPE_K);
      if (a->getThermocoupleType() == MAX31856_TCTYPE_K) { a->setConversionMode(MAX31856_CONTINUOUS); tcs[i].a = a; }
      else { delete a; tcs[i].b = new Adafruit_MAX31855(pin); tcs[i].b->begin(); }
    }
    if (tcs[i].a) tcs[i].a->setThermocoupleType((max31856_thermocoupletype_t)(at - names));
    else if (v.charAt(0) != 'K') out("ERR MAX31855 boards are type K only");
    return;
  }
  if (kind == "STEP" || kind == "STEP4" || kind == "HOME" || kind == "HX") { out(String("ERR CFG ") + kind + ": not in the ESP32 firmware yet (use a Mega for it)"); return; }
  out(String("ERR CFG ") + kind + ": unknown");
}

// ---- WiFi ----
DNSServer dns; WebServer web(80); WiFiUDP udp;
bool setupMode = false; unsigned long wifiSince = 0;
String ipText() { return ethUp() ? ETH.localIP().toString() : WiFi.status() == WL_CONNECTED ? WiFi.localIP().toString() : String("none"); }
bool netUp() { return ethUp() || WiFi.status() == WL_CONNECTED; }
String netText() { return "NET " + ipText() + (ethUp() ? " ETH" : WiFi.status() == WL_CONNECTED ? " WIFI" : ""); }   // NET <address|none> [ETH|WIFI]

// Ethernet (Olimex ESP32-EVB): on by itself when the cable is in. A fixed address is set like the WiFi one: ETHIP <address|DHCP>
void startEth() {
#if CONFIG_ETH_USE_ESP32_EMAC
  if (!evb()) return;
  delay(2000);                                           // Olimex: wait before starting the Ethernet chip, or it can fail after a reset ("init phy failed")
  ETH.begin(ETH_PHY_LAN8720, 0, 23, 18, -1, ETH_CLOCK_GPIO0_IN);
  IPAddress ip, gw, mask, d;
  if (ip.fromString(prefs.getString("eip", "")) && gw.fromString(prefs.getString("egw", "")) && mask.fromString(prefs.getString("emask", ""))) {
    d.fromString(prefs.getString("edns", "")); ETH.config(ip, gw, mask, d);
  }
#endif
}

bool joinWifi(const String& ssid, const String& pass, const String& fixed, String& why) {
  WiFi.disconnect(false, false); delay(100);
  WiFi.config(INADDR_NONE, INADDR_NONE, INADDR_NONE);   // DHCP first: learns the gateway, mask and DNS of this network
  WiFi.begin(ssid.c_str(), pass.c_str());
  unsigned long t = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t < 20000) {
    if (WiFi.status() == WL_CONNECT_FAILED) break;
    delay(200);
  }
  if (WiFi.status() != WL_CONNECTED) {
    why = WiFi.status() == WL_NO_SSID_AVAIL ? "WiFi name not found (the ESP32 only sees 2.4 GHz WiFi)" : "could not join (check the password)";
    return false;
  }
  IPAddress ip;
  if (fixed.length() && ip.fromString(fixed)) {
    IPAddress gw = WiFi.gatewayIP(), mask = WiFi.subnetMask(), d = WiFi.dnsIP();
    prefs.putString("gw", gw.toString()); prefs.putString("mask", mask.toString()); prefs.putString("dns", d.toString());
    WiFi.disconnect(false, false); delay(100);
    WiFi.config(ip, gw, mask, d);
    WiFi.begin(ssid.c_str(), pass.c_str());
    t = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - t < 20000) delay(200);
    if (WiFi.status() != WL_CONNECTED) { why = "joined, but not at the fixed address " + fixed; return false; }
  }
  prefs.putString("ssid", ssid); prefs.putString("pass", pass); prefs.putString("ip", fixed);
  return true;
}

void startWifi() {
  String ssid = prefs.getString("ssid", ""), fixed = prefs.getString("ip", "");
  WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true); WiFi.setSleep(false);
  if (!ssid.length()) return;
  IPAddress ip, gw, mask, d;
  if (fixed.length() && ip.fromString(fixed) && gw.fromString(prefs.getString("gw", "")) && mask.fromString(prefs.getString("mask", ""))) {
    d.fromString(prefs.getString("dns", "")); WiFi.config(ip, gw, mask, d);
  }
  WiFi.begin(ssid.c_str(), prefs.getString("pass", "").c_str());
}

String esc(const String& s) { String o; for (char c : s) { if (c == '<') o += "&lt;"; else if (c == '>') o += "&gt;"; else if (c == '&') o += "&amp;"; else if (c == '"') o += "&quot;"; else o += c; } return o; }
void setupPage() {
  int n = WiFi.scanNetworks();
  String opts;
  for (int i = 0; i < n; i++) { String s = esc(WiFi.SSID(i)); if (s.length() && opts.indexOf("\"" + s + "\"") < 0) opts += "<option value=\"" + s + "\">" + s + "</option>"; }
  web.send(200, "text/html",
    "<!DOCTYPE html><meta name=viewport content='width=device-width'><title>Skynet Setup</title>"
    "<body style='font-family:sans-serif;background:#d2b48c;color:#000;max-width:420px;margin:auto;padding:12px'>"
    "<h2>Skynet ESP32 " + esc(deviceName) + "</h2><form method=post action=/save>"
    "<p>Brewery WiFi<br><select name=s style='width:100%'>" + opts + "</select></p>"
    "<p>or type its name<br><input name=t style='width:100%'></p>"
    "<p>Password<br><input name=p type=password style='width:100%'></p>"
    "<p>Fixed address (leave blank if not sure)<br><input name=i style='width:100%' placeholder='192.168.1.60'></p>"
    "<p><button style='font-size:1.2em'>Save</button></p></form>"
    "<p>The ESP32 only sees 2.4 GHz WiFi.</p></body>");
}
void savePage() {
  String ssid = web.arg("t").length() ? web.arg("t") : web.arg("s"), why;
  web.send(200, "text/html", "<!DOCTYPE html><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;background:#d2b48c'>"
    "<h2>Joining " + esc(ssid) + " ...</h2><p>This WiFi goes away when it works. In Skynet, add an Interface with Board ESP32, Connection WiFi, and the address the board shows.</p></body>");
  delay(500);
  WiFi.mode(WIFI_AP_STA);
  if (joinWifi(ssid, web.arg("p"), web.arg("i"), why)) { delay(1500); ESP.restart(); }
}
void startSetupMode() {
  if (setupMode) return;
  setupMode = true;
  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP(("Skynet-Setup-" + deviceName.substring(deviceName.length() - 4)).c_str());
  dns.start(53, "*", WiFi.softAPIP());
  web.on("/", setupPage); web.on("/save", HTTP_POST, savePage); web.onNotFound(setupPage);
  web.begin();
  Serial.println("ERR no WiFi yet: join the WiFi named Skynet-Setup-" + deviceName.substring(deviceName.length() - 4) + " with a phone to set it");
}

// ---- commands ----
unsigned long lastRx = 0, lastReport = 0, lastFast = 0, lastTemp = 0;
bool tempRequested = false, watchdogTripped = false;

void handle(String cmd) {
  cmd.trim();
  if (!cmd.length()) return;
  lastRx = millis();
  if (watchdogTripped) { watchdogTripped = false; out("ERR watchdog cleared"); }
  if (cmd == "PING") return;
  if (cmd == "HELLO") { out("HELLO " + deviceName + ' ' + FIRMWARE); out(netText()); reportInputs(); reportFast(); return; }
  if (cmd == "NET") { out(netText()); return; }
  if (cmd.startsWith("CFG BOARD ")) {                   // CFG BOARD <board>: which board this is (the Interface's Board)
    String b = cmd.substring(10); b.trim(); b.toLowerCase();
    if (!boardOk(b)) { out("ERR CFG BOARD " + b + ": this board's chip is an " + String(CHIP) + ", so pick that Board on the Interface"); return; }
    if (b == boardKind) return;
    prefs.putString("board", b);
    allOff(); out("BOARD " + b + " (restarting to use it)");
    delay(300); ESP.restart();
  }
  if (cmd.startsWith("ETHIP")) {                         // ETHIP <fixed address> or ETHIP DHCP
    if (!evb()) { out("ETHIP FAIL this board has no Ethernet"); return; }
    String a = cmd.substring(5); a.trim();
    IPAddress ip;
    if (!a.length() || a.equalsIgnoreCase("DHCP")) { prefs.remove("eip"); out("ETHIP OK DHCP (restarting)"); delay(300); ESP.restart(); }
    if (!ip.fromString(a)) { out("ETHIP FAIL not an address: " + a); return; }
    if (!ethUp()) { out("ETHIP FAIL plug in the Ethernet cable first"); return; }
#if CONFIG_ETH_USE_ESP32_EMAC
    prefs.putString("egw", ETH.gatewayIP().toString()); prefs.putString("emask", ETH.subnetMask().toString()); prefs.putString("edns", ETH.dnsIP().toString());
#endif
    prefs.putString("eip", a);
    out("ETHIP OK " + a + " (restarting)"); delay(300); ESP.restart();
  }
  int s1 = cmd.indexOf(' '), s2 = cmd.indexOf(' ', s1 + 1);
  String op = s1 < 0 ? cmd : cmd.substring(0, s1);
  if (op == "WIFI") {                                    // WIFI <ssid hex> <password hex> [fixed address]
    int s3 = cmd.indexOf(' ', s2 + 1);
    String ssid = fromHex(cmd.substring(s1 + 1, s2 < 0 ? cmd.length() : s2));
    String pass = s2 < 0 ? "" : fromHex(cmd.substring(s2 + 1, s3 < 0 ? cmd.length() : s3));
    String fixed = s3 < 0 ? "" : cmd.substring(s3 + 1), why;
    fixed.trim();
    if (!ssid.length()) { out("WIFI FAIL no WiFi name"); return; }
    if (joinWifi(ssid, pass, fixed, why)) {
      out("WIFI OK " + WiFi.localIP().toString());
      if (setupMode) { delay(300); ESP.restart(); }
    } else out("WIFI FAIL " + why);
    return;
  }
  if (op == "DO" || op == "PWM" || op == "AO") {         // DO <pin> <0|1>, PWM <pin> <0-255>, AO <pin> <0-1000>
    int pin = cmd.substring(s1 + 1, s2).toInt(); long v = cmd.substring(s2 + 1).toInt();
    if (!canOut(pin)) { out(String("ERR GPIO") + pin + " " + whyNot(pin) + ", so it cannot be an output"); return; }
    if ((ins | (taken & ~(outs | pwms))) & BIT(pin)) { out(String("ERR GPIO") + pin + " already has another job"); return; }
    freeRxPin(pin);
    if (op == "DO") {
      if (pwms & BIT(pin)) { analogWrite(pin, 0); pwms &= ~BIT(pin); }
      if (!(outs & BIT(pin))) { pinMode(pin, OUTPUT); outs |= BIT(pin); remember(); }
      writeOut(pin, v == 1);
      say("DO", pin, v == 1 ? 1 : 0);
    } else {
      bool pwm = op == "PWM";
      if (outs & BIT(pin)) outs &= ~BIT(pin);
      if (!(pwms & BIT(pin))) { pinMode(pin, OUTPUT); pwms |= BIT(pin); remember(); }
      v = constrain(v, 0, pwm ? 255 : 1000);
      analogWrite(pin, pwm ? v : v * 255 / 1000);
      say(pwm ? "PWM" : "AO", pin, v);
    }
    taken |= BIT(pin);
    return;
  }
  if (op == "CFG") {
    int s3 = cmd.indexOf(' ', s2 + 1);
    configure(cmd.substring(s1 + 1, s2), cmd.substring(s2 + 1, s3 < 0 ? cmd.length() : s3).toInt(), s3 < 0 ? String("") : cmd.substring(s3 + 1));
    return;
  }
  if (op == "GO" || op == "RUN" || op == "STOP" || op == "ZERO" || op == "HOME" || op == "EN") { out("ERR stepper motors are not in the ESP32 firmware yet (use a Mega for them)"); return; }
  out("ERR unknown command: " + cmd);
}

void readLink(Stream& s, String& buf) {
  while (s.available()) {
    char c = s.read();
    if (c == '\n') { handle(buf); buf = ""; }
    else if (c != '\r' && buf.length() < 200) buf += c;
  }
}

void setup() {
  prefs.begin("skynet", false);
  boardKind = prefs.getString("board", CHIP);
  if (!boardOk(boardKind)) boardKind = CHIP;
  outs = prefs.getULong64("outs", 0); pwms = prefs.getULong64("pwms", 0);
  outs &= ~(BIT(UART_TX) | BIT(UART_RX)); pwms &= ~(BIT(UART_TX) | BIT(UART_RX));   // GPIO3 waits for the Brain (USB works until then)
  for (int p = 0; p < MAX_GPIO; p++) {                         // outputs used before: OFF at once
    if ((outs & BIT(p)) && canOut(p)) { writeOut(p, false); pinMode(p, OUTPUT); writeOut(p, false); taken |= BIT(p); }
    if ((pwms & BIT(p)) && canOut(p)) { pinMode(p, OUTPUT); analogWrite(p, 0); taken |= BIT(p); }
  }
  Serial.begin(115200);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial0.begin(115200);                                 // the newer chips: Serial is the chip's own USB port, Serial0 the USB-serial chip (boards may have either or both)
#endif
  uint64_t mac = ESP.getEfuseMac();
  char id[5]; snprintf(id, sizeof id, "%04X", (unsigned)((mac >> 32) & 0xFFFF));
  deviceName = String("ESP32-") + id;
  analogReadResolution(12);
  if (evb()) SPI.begin(14, 15, 2); else SPI.begin(SCK, MISO, MOSI);   // RTD / thermocouple boards (the EVB: its UEXT SPI pins; else the chip's usual SPI pins)
  startEth();
  startWifi();
  server.begin(); server.setNoDelay(true);
  udp.begin(FIND_PORT);
  wifiSince = millis();
  lastRx = millis();
  if (!prefs.getString("ssid", "").length() && !evb()) startSetupMode();   // an ESP32-EVB waits 2 minutes for its Ethernet cable first
}

void loop() {
  if (server.hasClient()) {                              // newest connection wins
    if (client && client.connected()) client.stop();
    client = server.accept(); client.setNoDelay(true); netLine = "";
  }
  if (!usbRxOff) readLink(Serial, usbLine);
#if ARDUINO_USB_CDC_ON_BOOT
  readLink(Serial0, uartLine);
#endif
  if (client && client.connected()) readLink(client, netLine);
  if (setupMode) { dns.processNextRequest(); web.handleClient(); }
  else if (netUp()) wifiSince = millis();
  else if (millis() - wifiSince > 120000) startSetupMode();     // no network for 2 minutes: offer the setup WiFi too
  int n = udp.parsePacket();
  if (n > 0) {
    char b[16] = {0}; udp.read(b, sizeof b - 1);
    if (!strncmp(b, "SKYNET?", 7)) { udp.beginPacket(udp.remoteIP(), udp.remotePort()); udp.print("SKYNET " + deviceName + ' ' + ipText() + ' ' + FIRMWARE); udp.endPacket(); }
  }
  unsigned long now = millis();
  if (!watchdogTripped && now - lastRx > watchdogMs) { allOff(); watchdogTripped = true; out("ERR watchdog: no messages, all outputs OFF"); }
  for (uint8_t i = 0; i < nIn; i++) {
    int v = digitalRead(inp[i].pin) == LOW ? 1 : 0;
    if (v != inp[i].cand) { inp[i].cand = v; inp[i].since = now; }
    else if (v != inp[i].last && now - inp[i].since >= inp[i].debounce) { inp[i].last = v; say("DI", inp[i].pin, v); }
  }
  if (now - lastReport > 5000) { lastReport = now; reportInputs(); }
  if (now - lastFast > 1000) { lastFast = now; reportFast(); }
  if (!tempRequested && now - lastTemp > 2000) { for (uint8_t c = 0; c < nOw; c++) owProbes[c]->requestTemperatures(); tempRequested = true; lastTemp = now; }
  if (tempRequested && now - lastTemp > 800) { sendTemps(); tempRequested = false; }
  delay(1);
}
