// ESP32_Skynet - the Skynet firmware for an ESP32 board on its own. What it does: see ESP32_Skynet.ino and docs/DEVICE_PROTOCOL.md.
// MIT License Granted - Copyright (c) OakBarn Brewery 2026
#include <Arduino.h>
#include <WiFi.h>
#include <ETH.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <WiFiUdp.h>
#include <Preferences.h>
#include <LittleFS.h>
#include <SPI.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Adafruit_MAX31865.h>
#include <Adafruit_MAX31856.h>
#include <Adafruit_MAX31855.h>
#include <HX711.h>
#include <AccelStepper.h>

const char* FIRMWARE = "esp32-1.6";      // 1.6: CFG KEEP (forgets an output pin no Device uses any more); 1.5: SYNC (lost-line check) and a 1 KB USB receive buffer; 1.1: the fermentation log (CFG TIME, LOG?, LOG CLEAR); 1.2: GPIO3 on WiFi / Ethernet (CFG U3); 1.3: HX711 scales and stepper motors; 1.4: the fermentor hold (CFG HOLD)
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
// High = On (Skynet standard, every board): DO 1 drives the pin HIGH. A relay board that switches ON with LOW uses Invert on the Device.
String deviceName;
unsigned long watchdogMs = 10000;                        // the panel sends CFG WD <s> S

// ---- pins ----
// OUT_OK: pins that may be outputs (and inputs). IN_ONLY: inputs only. ANALOG_GPIO: A0..A7 (ADC1 only: ADC2 stops while WiFi is on; 255 = none).
// Left out on every chip: the flash memory pins, the USB pins and the UART0 pins (the USB link on boards with a USB-serial chip).
#if CONFIG_IDF_TARGET_ESP32
const uint8_t OUT_OK[] = {0, 2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33};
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
bool inList(const uint8_t* l, uint8_t n, int p) { for (uint8_t i = 0; i < n; i++) if (l[i] == p) return true; return false; }
// Olimex ESP32-EVB: its Ethernet chip (LAN8710) uses these pins, and its two relays (GPIO32, GPIO33) switch ON with HIGH
const uint8_t EVB_ETH[] = {0, 18, 19, 21, 22, 23, 25, 26, 27};
bool ethPin(int p) { return evb() && inList(EVB_ETH, sizeof(EVB_ETH), p); }
// GPIO3 on a classic ESP32 (OakBarn Brewery, 2026-12-24, Rule 6.34): the USB receive line (RX0), kept for a Device a BruControl import
// already had on it, and only while the board talks to the Brain by WiFi or Ethernet. The Brain says so after every connect (CFG U3 1);
// the board then stops listening on USB (it still writes there) and GPIO3 takes its job. CFG U3 0 gives GPIO3 back to USB. Kept in flash,
// so after a restart GPIO3 is set Off before anything else and never handed back to USB by itself (a relay there would switch on).
bool u3 = false;                                         // GPIO3 is a Port (CFG U3 1), not the USB receive line
bool fromNet = false;                                    // the command being handled came over WiFi / Ethernet (not USB)
#if CONFIG_IDF_TARGET_ESP32
bool u3Port(int p) { return u3 && p == UART_RX; }
#else
bool u3Port(int p) { return false; }                     // the newer chips: Skynet never offers their UART0 pins
#endif
bool canOut(int p) { return (inList(OUT_OK, sizeof(OUT_OK), p) || u3Port(p)) && !ethPin(p); }
bool canIn(int p) { return canOut(p) || inList(IN_ONLY, sizeof(IN_ONLY), p); }
#if CONFIG_ETH_USE_ESP32_EMAC
bool ethUp() { return evb() && ETH.linkUp() && ETH.localIP() != IPAddress(0, 0, 0, 0); }
#else
bool ethUp() { return false; }                           // the newer chips have no Ethernet inside
#endif
const char* whyNot(int p) {
#if CONFIG_IDF_TARGET_ESP32
  if (p == UART_RX) return "is the USB receive line (RX0): Skynet uses it only for a Device your import had on it, with the board on WiFi or Ethernet";
#endif
  if (p == UART_TX || p == UART_RX) return "is the USB link (TX0 / RX0)";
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

uint64_t outs = 0, pwms = 0, ins = 0, taken = 0, inv = 0;   // inv: Invert on that output (CFG INV): its Off level is the other one         // bit n = GPIO n; taken = any job (analog is skipped there)
#define BIT(p) (1ULL << (p))
Preferences prefs;

void writeOut(int p, bool on) { digitalWrite(p, on ? HIGH : LOW); }   // High = On; Invert is already in the Brain's DO
void haltMotors();                                       // stepper motors stop with every other output (below)
void allOff() {
  haltMotors();
  for (int p = 0; p < MAX_GPIO; p++) {
    if (outs & BIT(p)) writeOut(p, inv & BIT(p));      // the Brain's Off: DO 0, or DO 1 on an inverted pin
    if (pwms & BIT(p)) analogWrite(p, 0);
  }
}
void remember() { prefs.putULong64("outs", outs); prefs.putULong64("pwms", pwms); prefs.putULong64("inv", inv); }

// ---- the links ----
WiFiServer server(PORT);
WiFiClient client;
String usbLine, uartLine, netLine;
void out(const String& s) {
  Serial.println(s);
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
// HX711 load-cell boards (a Scale, Rule 6.50; OakBarn Brewery, 2026-12-24: "Build both the steeper and the scale onto the ESP-32"):
// CFG HX <DT pin> <SCK pin>, read whenever a board is ready (never waits), reported as the average since the last report: W <DT pin> <raw>
HX711 hx[4]; uint8_t hxDt[4], hxSckPin[4]; long hxSum[4]; uint8_t hxN[4]; uint8_t nHx = 0;

void reportInputs() { for (uint8_t i = 0; i < nIn; i++) { int v = digitalRead(inp[i].pin) == LOW ? 1 : 0; inp[i].last = v; say("DI", inp[i].pin, v); } }
void reportFast() {
  for (uint8_t a = 0; a < 8; a++) { uint8_t g = ANALOG_GPIO[a]; if (g != 255 && !(taken & BIT(g))) say("A", a, analogRead(g) >> 2); }   // 0-4095 -> 0-1023
  for (uint8_t i = 0; i < nFlow; i++) say("P", flowPin[i], pulses[i]);
  for (uint8_t i = 0; i < nHx; i++) if (hxN[i]) { say("W", hxDt[i], hxSum[i] / hxN[i]); hxSum[i] = 0; hxN[i] = 0; }   // the average since the last report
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

// ---- the fermentation log (OakBarn Brewery, 2026-12-22: "state that an ESP-32 will log Fermentation every 15 minutes for a minimum of
// one month if the connection is lost to the Brain as long as the ESP-32 is Powered"; "store date time in 2 sequence, and reset when re
// connected") ----
// While the Brain is away (the lost link delay has passed), every probe on this board is written to the board's own flash every 15
// minutes: 1-Wire probes (°F) and RTD / thermocouple boards. Two files take turns, 256 KB each, so at least 16,000 readings (a month of
// 5 probes) are always kept. The date and time come from the Brain (CFG TIME); the board saves it in two copies that take turns (one is
// always whole if the power fails while saving one) and, after a power cut with no Brain, goes on from the newest good copy; those
// readings are marked as estimated times. When the Brain is back it asks for the log (LOG?), sets the clock again (the readings since
// the power cut are moved by the difference) and only when it has every reading clears the log (LOG CLEAR).
const unsigned long LOG_EVERY_MS = 15UL * 60UL * 1000UL;
const size_t LOG_HALF = 256UL * 1024UL;                  // bytes per file
struct LogRec { uint32_t t; uint8_t kind; uint8_t boot; int16_t v; uint8_t id[8]; };   // 16 bytes; kind: 'T', 'R', 'C' (+128 = estimated time)
bool fsOk = false;
uint8_t bootNo = 0;
uint32_t epochAt = 0; unsigned long millisAt = 0;        // the date and time (Unix seconds) at millis() = millisAt; 0 = not known
bool clockEst = true;                                    // this boot's time is a guess (from a saved copy, or none)
int32_t corr = 0;                                        // seconds to add to this boot's estimated readings (found when the Brain sets the clock)
bool haveCorr = false;
unsigned long lastLog = 0, lastSave = 0; bool logging = false;
uint32_t timeNow() { return epochAt + (millis() - millisAt) / 1000UL; }
struct TimeCopy { uint32_t seq, t, check; };
uint32_t timeSeq = 0;
void saveTime() {                                        // two copies that take turns ("2 sequence")
  TimeCopy c = { ++timeSeq, timeNow(), 0 }; c.check = c.seq ^ c.t ^ 0x5A5A1234UL;
  prefs.putBytes((timeSeq & 1) ? "tA" : "tB", &c, sizeof c);
}
void loadTime() {
  TimeCopy a = {0, 0, 1}, b = {0, 0, 1}, *best = nullptr;
  prefs.getBytes("tA", &a, sizeof a); prefs.getBytes("tB", &b, sizeof b);
  bool okA = a.check == (a.seq ^ a.t ^ 0x5A5A1234UL) && a.seq, okB = b.check == (b.seq ^ b.t ^ 0x5A5A1234UL) && b.seq;
  if (okA) best = &a;
  if (okB && (!best || b.seq > best->seq)) best = &b;
  if (best) { timeSeq = best->seq; epochAt = best->t; millisAt = millis(); }
  clockEst = true;
}
const char* logFile(uint8_t i) { return i ? "/flogB" : "/flogA"; }
uint8_t logNow() { return prefs.getUChar("flog", 0); }
void logWrite(char kind, const uint8_t* id, long v) {      // v: tenths of a degree, or an RTD board's raw count
  if (!fsOk) return;
  uint8_t i = logNow();
  File f = LittleFS.open(logFile(i), "a");
  if (f && f.size() + sizeof(LogRec) > LOG_HALF) { f.close(); i ^= 1; prefs.putUChar("flog", i); f = LittleFS.open(logFile(i), "w"); }   // the other file starts over
  if (!f) return;
  LogRec r; r.t = timeNow(); r.kind = (uint8_t)kind | (clockEst ? 128 : 0); r.boot = bootNo;
  r.v = (int16_t)constrain(v, -32768L, 32767L); memcpy(r.id, id, 8);
  f.write((const uint8_t*)&r, sizeof r); f.close();
}
void logProbes() {
  DeviceAddress a; uint8_t id[8];
  for (uint8_t c = 0; c < nOw; c++) {
    uint8_t n = owProbes[c]->getDeviceCount();
    for (uint8_t i = 0; i < n; i++) { if (!owProbes[c]->getAddress(a, i)) continue; float f = owProbes[c]->getTempF(a); if (f > -100) logWrite('T', a, lroundf(f * 10.0f)); }
  }
  for (uint8_t i = 0; i < nRtd; i++) { uint16_t raw = rtd[i]->readRTD(); if (rtd[i]->readFault()) { rtd[i]->clearFault(); continue; } memset(id, 0, 8); id[0] = rtdCs[i]; logWrite('R', id, raw & 0x7FFF); }
  for (uint8_t i = 0; i < nTc; i++) {
    double c; bool bad;
    if (tcs[i].a) { c = tcs[i].a->readThermocoupleTemperature(); bad = tcs[i].a->readFault(); } else { c = tcs[i].b->readCelsius(); bad = isnan(c); }
    if (!bad) { memset(id, 0, 8); id[0] = tcs[i].cs; logWrite('C', id, lround(c * 10.0)); }
  }
}
// LOG <Unix seconds> <0|1 estimated> T <ROM id> <°F> | RTD <chip-select> <raw> | TC <chip-select> <°C>, then LOG END <count>
void sendLog() {
  uint32_t n = 0;
  for (uint8_t k = 0; k < 2 && fsOk; k++) {
    File f = LittleFS.open(logFile(logNow() ^ 1 ^ k), "r");      // the older file first
    if (!f) continue;
    LogRec r;
    while (f.read((uint8_t*)&r, sizeof r) == sizeof r) {
      bool est = r.kind & 128; char kind = r.kind & 127; uint32_t t = r.t;
      if (est && r.boot == bootNo && haveCorr) { t += corr; est = false; }      // this boot's guess, put right by the Brain's clock
      String s = String("LOG ") + t + ' ' + (est ? 1 : 0) + ' ';
      if (kind == 'T') { s += "T "; for (uint8_t b = 0; b < 8; b++) { if (r.id[b] < 16) s += '0'; s += String(r.id[b], HEX); } s.toUpperCase(); s += ' ' + String(r.v / 10.0f, 1); }
      else if (kind == 'R') s += String("RTD ") + r.id[0] + ' ' + (uint16_t)r.v;
      else s += String("TC ") + r.id[0] + ' ' + String(r.v / 10.0f, 1);
      out(s); n++;
      if ((n & 31) == 0) delay(2);
    }
    f.close();
  }
  out(String("LOG END ") + n);
}
void clearLog() { if (fsOk) { LittleFS.remove("/flogA"); LittleFS.remove("/flogB"); prefs.putUChar("flog", 0); } haveCorr = false; out("LOG CLEARED"); }
void setClock(uint32_t t) {                              // CFG TIME <Unix seconds>: the Brain's clock
  if (clockEst && !haveCorr) { corr = (int32_t)(t - timeNow()); haveCorr = true; }
  epochAt = t; millisAt = millis(); clockEst = false; saveTime();
}

void setU3(bool on) {
#if CONFIG_IDF_TARGET_ESP32
  if (on == u3) { out(String("U3 ") + (u3 ? 1 : 0)); return; }
  if (on && !fromNet) { out("ERR CFG U3 1: GPIO3 is the USB receive line, so it can be a Port only while the board is on WiFi or Ethernet"); return; }
  if (on) { u3 = true; prefs.putUChar("u3", 1); }                       // the job given to GPIO3 next (pinMode) takes it from the USB link
  else {
    if (outs & BIT(UART_RX)) writeOut(UART_RX, inv & BIT(UART_RX));      // Off first
    for (uint8_t i = 0; i < nIn; i++) if (inp[i].pin == UART_RX) { inp[i] = inp[--nIn]; break; }
    outs &= ~BIT(UART_RX); pwms &= ~BIT(UART_RX); ins &= ~BIT(UART_RX); taken &= ~BIT(UART_RX); remember();
    u3 = false; prefs.putUChar("u3", 0);
    Serial.end(); Serial.setRxBufferSize(1024); Serial.begin(115200);                                  // the USB link gets both its lines back
  }
  out(String("U3 ") + (u3 ? 1 : 0));
#else
  if (on) out("ERR CFG U3: only a classic ESP32 can use GPIO3");
#endif
}

// a pin may have only one job (Rule 6.1): refuse a second one
bool claim(int p, const char* job, bool output) {
  if (output ? !canOut(p) : !canIn(p)) { out(String("ERR GPIO ") + p + " " + whyNot(p) + ", so it cannot be " + job); return false; }
  return true;
}

long argN(const String& s, uint8_t n) { int at = 0; for (uint8_t i = 0; i < n; i++) { at = s.indexOf(' ', at); if (at < 0) return 0; at++; } return s.substring(at).toInt(); }
// ---- stepper motors (the Mega's own way, firmware/Skynet_Board: CFG STEP / STEP4 / HOME, GO / RUN / STOP / ZERO / HOME / EN) ----
// SP <step pin> <position in steps> <moving 0|1> <homed 0|1>  every 0.2 s while moving and every second when still.
// Steps are made in loop(), which runs with no pause while a motor moves. On a classic ESP32 the WiFi runs on the other core, so it
// does not hold the steps up; on the one-core chips (S2, C3, C6) WiFi can make a step a little late at high speeds.
const uint8_t MAX_STEPPERS = 4;
struct Motor { AccelStepper* m; int id, homePin, homeDir; bool homeHigh, hold, on, homed, wasMoving; uint8_t mode; long maxTravel, homePos; unsigned long lastReport; };
Motor motor[MAX_STEPPERS]; uint8_t nMotor = 0;
void halt(Motor& m) { m.m->setCurrentPosition(m.m->currentPosition()); m.mode = 0; }
void haltMotors() { for (uint8_t i = 0; i < nMotor; i++) halt(motor[i]); }
int findMotor(int id) { for (uint8_t i = 0; i < nMotor; i++) if (motor[i].id == id) return i; return -1; }
bool anyMoving() { for (uint8_t i = 0; i < nMotor; i++) if (motor[i].m->distanceToGo() != 0) return true; return false; }
void reportMotor(Motor& m) { out(String("SP ") + m.id + ' ' + m.m->currentPosition() + ' ' + (m.wasMoving ? 1 : 0) + ' ' + (m.homed ? 1 : 0)); m.lastReport = millis(); }
bool homeHit(Motor& m) { return m.homePin >= 0 && (digitalRead(m.homePin) == HIGH) == m.homeHigh; }
bool motorPinOk(long p, int self) { return p < 0 || (canOut(p) && (!(taken & BIT(p)) || findMotor(self) >= 0) && !(ins & BIT(p))); }
void takePin(long p) { if (p >= 0) taken |= BIT(p); }
void setupMotor(bool four, int pin, const String& v) {
  long p2 = argN(v, 0), p3 = argN(v, 1), p4 = four ? argN(v, 2) : -1, flags = argN(v, four ? 3 : 2);
  if (!motorPinOk(pin, pin) || !motorPinOk(p2, pin) || !motorPinOk(p3, pin) || !motorPinOk(p4, pin)) { out(String("ERR stepper ") + pin + ": a pin cannot be used (not an output pin on this board, or it has another job)"); return; }
  int i = findMotor(pin); long pos = 0;
  if (i < 0) {
    if (nMotor >= MAX_STEPPERS) { out("ERR too many steppers (4 at most)"); return; }
    i = nMotor++; motor[i].id = pin; motor[i].homePin = -1; motor[i].homeDir = -1; motor[i].homed = false; motor[i].on = true; motor[i].wasMoving = false;
  } else { pos = motor[i].m->currentPosition(); delete motor[i].m; }
  takePin(pin); takePin(p2); takePin(p3); takePin(p4);
  Motor& m = motor[i];
  if (four) {
    long a1 = pin, a2 = (flags & 16) ? p3 : p2, b1 = (flags & 16) ? p2 : p3, b2 = p4;
    if (flags & 1) { long t = a1; a1 = a2; a2 = t; }
    m.m = new AccelStepper((flags & 8) ? AccelStepper::HALF4WIRE : AccelStepper::FULL4WIRE, a1, a2, b1, b2);
  } else {
    m.m = new AccelStepper(AccelStepper::DRIVER, pin, p2);
    m.m->setPinsInverted(flags & 1, false, !(flags & 2));
    if (p3 >= 0) m.m->setEnablePin(p3);
    m.m->setMinPulseWidth(max(1L, argN(v, 5)));
  }
  m.m->setMaxSpeed(max(1L, argN(v, four ? 4 : 3))); m.m->setAcceleration(max(1L, argN(v, four ? 5 : 4)));
  m.m->setCurrentPosition(pos);
  m.hold = flags & 4; m.mode = 0;
  if (!m.on || !m.hold) m.m->disableOutputs(); else m.m->enableOutputs();
  reportMotor(m);
}
void motorCommand(const String& op, const String& a) {
  int i = findMotor(a.toInt());
  if (i < 0) { out(String("ERR stepper ") + a.toInt() + " not set up (no CFG STEP)"); return; }
  Motor& m = motor[i];
  if (op == "STOP") { m.mode = 0; m.m->stop(); return; }
  if (op == "ZERO") { m.m->setCurrentPosition(argN(a, 1)); m.mode = 0; m.homed = true; reportMotor(m); return; }
  if (op == "EN") { m.on = argN(a, 1) == 1; if (!m.on) { halt(m); m.m->disableOutputs(); } else if (m.hold) m.m->enableOutputs(); reportMotor(m); return; }
  if (!m.on) { out(String("ERR stepper ") + m.id + " is turned off"); return; }
  long v = argN(a, op == "GO" ? 2 : 1);
  if (op == "RUN" && v == 0) { m.m->stop(); return; }
  if (op == "HOME" && m.homePin < 0) { out(String("ERR stepper ") + m.id + ": no home switch set"); out(String("SH ") + m.id + " 0"); return; }
  m.m->enableOutputs();
  m.m->setMaxSpeed(max(1L, labs(v)));
  if (op == "GO") { m.mode = 0; m.m->moveTo(argN(a, 1)); }
  else if (op == "RUN") { m.mode = 1; m.m->moveTo(m.m->currentPosition() + (v > 0 ? 100000000L : -100000000L)); }
  else if (op == "HOME") { m.mode = 2; m.homed = false; m.maxTravel = argN(a, 2); m.homePos = argN(a, 3); m.m->moveTo(m.m->currentPosition() + (v > 0 ? m.maxTravel : -m.maxTravel)); }
}
void runMotors() {
  unsigned long now = millis();
  for (uint8_t i = 0; i < nMotor; i++) {
    Motor& m = motor[i];
    bool moving = m.m->distanceToGo() != 0;
    if (moving && homeHit(m)) {
      if (m.mode == 2) { halt(m); m.m->setCurrentPosition(m.homePos); m.homed = true; out(String("SH ") + m.id + " 1"); moving = false; }
      else if ((m.m->distanceToGo() > 0 ? 1 : -1) == m.homeDir) { halt(m); out(String("ERR stepper ") + m.id + " stopped at its home switch"); moving = false; }
    }
    if (moving) m.m->run();
    else if (m.wasMoving) {
      if (m.mode == 2) { out(String("ERR stepper ") + m.id + ": home switch not found"); out(String("SH ") + m.id + " 0"); }
      m.mode = 0;
      if (!m.hold) m.m->disableOutputs();
    }
    if (moving != m.wasMoving || now - m.lastReport >= (moving ? 200UL : 1000UL)) { m.wasMoving = moving; reportMotor(m); }
  }
}

String fromHex(const String& h) { String s; for (unsigned i = 0; i + 1 < h.length(); i += 2) s += (char)strtol(h.substring(i, i + 2).c_str(), nullptr, 16); return s; }

// ---- the fermentor hold (Rule 6.3, its Fermentation exception; OakBarn Brewery, 2026-12-21, and 2026-12-24: "Can the 8266 do the same
// with power loss (continue with last until reconnected)") ----
// The Brain hands each fermentor whose probe and heat / cool outputs are all on this board to it: CFG HOLD <slot 0-3> <1-Wire pin>
// <ROM id | #index> <heat pin | -1> <cool pin | -1> <Setpoint> <heat On at> <cool On at> (raw probe °F x 10, the Brain has taken the
// probe's calibration out) <heat On delay s> <cool On delay s> <Changeover s> <heat Shortest run s> <cool Shortest run s>; CFG HOLD <slot>
// OFF ends it (a plain Off always wins). It is kept in flash. While the Brain is there it does nothing. When the Brain goes quiet for the
// Lost Comm delay, or after the board's own power cut with no Brain, the board holds the last Setpoint itself (the Brain's Fermentor
// Control without Predictive): heat starts at or below its On point, cooling at or above its; each stops at the Setpoint after its
// Shortest run; each side first waits its On delay (a compressor is never started the moment power is back); never both On. When the
// Brain talks again the board stops holding, turns the hold's outputs Off and the Brain takes over.
struct Hold { int8_t ow, heat, cool, idx; uint8_t rom[8]; int16_t sp, hAt, cAt; uint16_t hDelay, cDelay, change, hMin, cMin; };
struct HoldRun { bool h, c, hRan, cRan; unsigned long hOn, hOff, cOn, cOff; };
Hold holds[4]; bool holdSet[4]; HoldRun hrun[4]; bool holding = false;

bool owRest[4];                                          // a bus the board made by itself (no Brain yet): dropped when the Brain sets up
int owAttach(int pin, bool rest = true) {                // the 1-Wire bus on that pin (made if new); -1 = no room
  uint8_t i = 0; while (i < nOw && owPin[i] != pin) i++;
  if (i < nOw) { if (!rest) owRest[i] = false; return i; }
  if (nOw >= 4) return -1;
  owBus[i] = new OneWire(pin); owProbes[i] = new DallasTemperature(owBus[i]); owProbes[i]->begin();
  owProbes[i]->setWaitForConversion(false); owPin[i] = pin; owRest[i] = rest; nOw++; taken |= BIT(pin);
  return i;
}
// the 1-Wire pins the Brain set up last, kept in flash (OakBarn Brewery, 2026-12-24: "The real issue in my mind is the log"): after
// the board's own power cut with no Brain it reads them again, so the log (and a held fermentor) goes on
void owDropRest() {
  for (int i = nOw - 1; i >= 0; i--) if (owRest[i]) {
    delete owProbes[i]; delete owBus[i]; taken &= ~BIT(owPin[i]); pinMode(owPin[i], INPUT);
    for (uint8_t j = i; j + 1 < nOw; j++) { owBus[j] = owBus[j + 1]; owProbes[j] = owProbes[j + 1]; owPin[j] = owPin[j + 1]; owRest[j] = owRest[j + 1]; }
    nOw--;
  }
}
uint8_t owNew[4], nOwNew = 0;                            // the pins the Brain has sent since its CFG WD (the start of each set-up)
void owListSave() {
  uint8_t l[4], was[4]; memset(l, 255, 4); memcpy(l, owNew, nOwNew); memset(was, 255, 4); prefs.getBytes("owl", was, 4);
  if (memcmp(l, was, 4)) prefs.putBytes("owl", l, 4);
}
uint8_t owRestore() {
  uint8_t l[4], n = 0; memset(l, 255, 4); prefs.getBytes("owl", l, 4);
  for (uint8_t i = 0; i < 4; i++) if (l[i] != 255 && canOut(l[i]) && !(taken & BIT(l[i])) && owAttach(l[i]) >= 0) n++;
  return n;
}
void holdPin(int p, bool on) { if (p >= 0) writeOut(p, on != (bool)(inv & BIT(p))); }   // On = the pin's On level (Invert kept, CFG INV)
void holdKey(uint8_t i, char* k) { snprintf(k, 8, "hold%u", i); }
void holdLoad() {
  char k[8];
  for (uint8_t i = 0; i < 4; i++) { holdKey(i, k); holdSet[i] = prefs.getBytes(k, &holds[i], sizeof(Hold)) == sizeof(Hold); }
}
void holdOutputs(uint8_t i, bool h, bool c) {
  HoldRun& r = hrun[i]; unsigned long now = millis();
  if (r.h != h) { r.h = h; if (h) { r.hOn = now; r.hRan = true; } else r.hOff = now; holdPin(holds[i].heat, h); }
  if (r.c != c) { r.c = c; if (c) { r.cOn = now; r.cRan = true; } else r.cOff = now; holdPin(holds[i].cool, c); }
}
void holdStart() {
  unsigned long now = millis(); uint8_t n = 0;
  for (uint8_t i = 0; i < 4; i++) {
    if (!holdSet[i]) continue;
    Hold& h = holds[i];
    if (owAttach(h.ow) < 0) continue;
    for (int p : {(int)h.heat, (int)h.cool}) if (p >= 0 && canOut(p)) { pinMode(p, OUTPUT); outs |= BIT(p); taken |= BIT(p); holdPin(p, false); }
    hrun[i] = {false, false, false, false, 0, now, 0, now};   // both just Off: each waits its On delay first
    n++;
  }
  if (n) { holding = true; out(String("HOLDING ON ") + n); }
}
void holdStop() {
  if (!holding) return;
  holding = false;
  for (uint8_t i = 0; i < 4; i++) if (holdSet[i]) { holdPin(holds[i].heat, false); holdPin(holds[i].cool, false); hrun[i].h = hrun[i].c = false; }
  out("HOLDING OFF");
}
void holdStep() {                                        // after each round of 1-Wire readings (every 2 s)
  unsigned long now = millis();
  for (uint8_t i = 0; i < 4; i++) {
    if (!holdSet[i]) continue;
    Hold& h = holds[i]; HoldRun& r = hrun[i];
    int c = owAttach(h.ow); float f = -999;
    if (c >= 0) {
      DeviceAddress a;
      if (h.idx >= 0) { if (owProbes[c]->getAddress(a, h.idx)) f = owProbes[c]->getTempF(a); }
      else f = owProbes[c]->getTempF(h.rom);
    }
    if (f < -40 || f > 150) { holdOutputs(i, false, false); continue; }   // no reading, unplugged (-196.6) or nonsense (a DS18B20's 185 °F power-on value): both Off   // no reading: both Off
    long pv = lroundf(f * 10.0f);
    bool hh = r.h, cc = r.c;
    if (hh && pv >= h.sp && now - r.hOn >= h.hMin * 1000UL) hh = false;
    if (cc && pv <= h.sp && now - r.cOn >= h.cMin * 1000UL) cc = false;
    if (!hh && !cc && !r.h && !r.c) {
      if (h.heat >= 0 && pv <= h.hAt) { if (now - r.hOff >= h.hDelay * 1000UL && (!r.cRan || now - r.cOff >= h.change * 1000UL)) hh = true; }
      else if (h.cool >= 0 && pv >= h.cAt) { if (now - r.cOff >= h.cDelay * 1000UL && (!r.hRan || now - r.hOff >= h.change * 1000UL)) cc = true; }
    }
    holdOutputs(i, hh, cc);
  }
}
bool hexRom(const String& s, uint8_t* rom) {
  if (s.length() != 16) return false;
  for (uint8_t b = 0; b < 8; b++) { char* e; String x = s.substring(b * 2, b * 2 + 2); rom[b] = strtoul(x.c_str(), &e, 16); if (*e) return false; }
  return true;
}
void holdConfig(int slot, const String& v) {             // CFG HOLD <slot> ... | CFG HOLD <slot> OFF
  if (slot < 0 || slot > 3) { out("ERR CFG HOLD: slot 0 to 3"); return; }
  char k[8]; holdKey(slot, k);
  if (v.equalsIgnoreCase("OFF")) {
    if (holdSet[slot]) { if (holding) { holdPin(holds[slot].heat, false); holdPin(holds[slot].cool, false); } holdSet[slot] = false; prefs.remove(k); }
    out(String("HOLD ") + slot + " OFF");                // the Brain knows it is gone from flash
    return;
  }
  String t[13]; uint8_t n = 0; int from = 0;
  while (n < 13 && from <= (int)v.length()) { int sp = v.indexOf(' ', from); if (sp < 0) sp = v.length(); if (sp > from) t[n++] = v.substring(from, sp); from = sp + 1; }
  if (n != 13) { out("ERR CFG HOLD: 13 values after the slot"); return; }
  Hold h; memset(&h, 0, sizeof h);
  h.ow = t[0].toInt(); h.heat = t[2].toInt(); h.cool = t[3].toInt(); h.idx = -1;
  if (t[1].startsWith("#")) h.idx = constrain(t[1].substring(1).toInt(), 0, 63);
  else if (!hexRom(t[1], h.rom)) { out("ERR CFG HOLD: the probe's ROM id is 16 hex digits (or #index)"); return; }
  if (!claim(h.ow, "a 1-Wire bus", true)) return;
  for (int p : {(int)h.heat, (int)h.cool}) if (p >= 0 && !claim(p, "a fermentor output", true)) return;
  if (h.heat < 0 && h.cool < 0) { out("ERR CFG HOLD: no heat and no cool output"); return; }
  if (h.heat >= 0 && h.heat == h.cool) { out("ERR CFG HOLD: heat and cool on the same pin"); return; }
  h.sp = t[4].toInt(); h.hAt = t[5].toInt(); h.cAt = t[6].toInt();
  h.hDelay = t[7].toInt(); h.cDelay = t[8].toInt(); h.change = t[9].toInt(); h.hMin = t[10].toInt(); h.cMin = t[11].toInt();
  // t[12]: the Brain's reserve (0)
  if (!holdSet[slot] || memcmp(&h, &holds[slot], sizeof h)) { holds[slot] = h; holdSet[slot] = true; prefs.putBytes(k, &h, sizeof h); }   // unchanged: flash is not written again
  out(String("HOLD ") + slot + " SET");
}

void configure(const String& kind, int pin, const String& v) {
  if (kind == "HOLD") { holdConfig(pin, v); return; }
  if (kind == "WD") { watchdogMs = constrain(pin, 3, 600) * 1000UL; owDropRest(); nOwNew = 0; owListSave(); return; }   // the Brain's set-up starts: its 1-Wire pins come next
  if (kind == "INV") { if (pin >= 0 && pin < MAX_GPIO) { uint64_t was = inv; if (v == "1") inv |= BIT(pin); else inv &= ~BIT(pin); if (inv != was) remember(); } return; }   // CFG INV <pin> <0|1>
  if (kind == "TIME") { if (pin > 0) setClock((uint32_t)pin); return; }
  if (kind == "U3") { setU3(pin == 1); return; }         // CFG U3 <0|1>: GPIO3 a Port (1, WiFi / Ethernet only) or the USB receive line (0)
  if (kind == "DI") {                                    // CFG DI <pin> <PULLUP|NOPULL> <ms>
    if (!claim(pin, "an input", false)) return;
    bool pull = !v.startsWith("NOPULL");
    if (pull && inList(IN_ONLY, sizeof(IN_ONLY), pin)) { out(String("ERR GPIO ") + pin + " has no pull-up inside: wire a 10k resistor from it to 3.3 V"); pull = false; }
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
    int i = owAttach(pin, false);
    if (i < 0) { out("ERR too many 1-Wire circuits (4 at most)"); return; }
    if (nOwNew < 4) { bool have = false; for (uint8_t j = 0; j < nOwNew; j++) have |= owNew[j] == pin; if (!have) { owNew[nOwNew++] = pin; owListSave(); } }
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
  if (kind == "HX") {                                    // CFG HX <DT pin> <SCK pin>: an HX711 load-cell board (a Scale)
    int sck = v.toInt();
    for (uint8_t i = 0; i < nHx; i++) if (hxDt[i] == pin) return;
    if (!claim(pin, "an HX711 DT pin", false) || !claim(sck, "an HX711 SCK pin", true)) return;
    bool sckShared = false; for (uint8_t i = 0; i < nHx; i++) if (hxSckPin[i] == sck) sckShared = true;   // one SCK may clock several boards (one Scale)
    if ((taken | outs | pwms) & BIT(pin)) { out(String("ERR GPIO ") + pin + " already has another job"); return; }
    if (!sckShared && ((taken | outs | pwms | ins) & BIT(sck))) { out(String("ERR GPIO ") + sck + " already has another job"); return; }
    if (nHx >= 4) { out("ERR too many HX711 boards (4 at most)"); return; }
    hx[nHx].begin(pin, sck); hxDt[nHx] = pin; hxSckPin[nHx] = sck; hxSum[nHx] = 0; hxN[nHx] = 0; nHx++;
    taken |= BIT(pin) | BIT(sck);
    return;
  }
  if (kind == "STEP" || kind == "STEP4") { setupMotor(kind == "STEP4", pin, v); return; }
  if (kind == "HOME") {                                  // CFG HOME <step pin> <switch pin> <flags: 1 = HIGH when hit, 2 = at the + end>
    int i = findMotor(pin); if (i < 0) { out(String("ERR stepper ") + pin + " not set up (no CFG STEP)"); return; }
    long hp = argN(v, 0), f = argN(v, 1);
    if (hp < 0 || !claim(hp, "a home switch", false)) return;
    if (motor[i].homePin != hp && ((taken | outs | pwms | ins) & BIT(hp))) { out(String("ERR GPIO ") + hp + " already has another job"); return; }
    motor[i].homePin = hp; motor[i].homeHigh = f & 1; motor[i].homeDir = (f & 2) ? 1 : -1;
    pinMode(hp, inList(IN_ONLY, sizeof(IN_ONLY), hp) ? INPUT : INPUT_PULLUP); taken |= BIT(hp);
    return;
  }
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

// CFG KEEP <hex> (2027-01-02, Fritz's ESP32: GPIO 13 stayed HIGH after its Device moved to GPIO 2, because the board still remembered
// GPIO 13 and its Invert in flash): bit n = GPIO n, every output pin the Brain has a Device on. Every other output the board remembers is
// forgotten with its Invert, and rests as an input with no pull-up or pull-down, as the chip is at power-up, so nothing wired to it is
// driven. A pin a held fermentor uses is kept. Answers KEEP <how many were forgotten>.
bool heldPin(int p) { for (uint8_t i = 0; i < 4; i++) if (holdSet[i] && (holds[i].heat == p || holds[i].cool == p)) return true; return false; }
bool otherJob(int p) {
  if (ins & BIT(p)) return true;
  for (uint8_t i = 0; i < nOw; i++) if (owPin[i] == p) return true;
  for (uint8_t i = 0; i < nFlow; i++) if (flowPin[i] == p) return true;
  return false;
}
void keepOnly(String hex) {
  hex.trim();
  uint64_t keep = 0; int n = hex.length();
  if (!n) { out("ERR CFG KEEP: no pins"); return; }
  for (int i = 0; i < n; i++) {
    char c = hex[n - 1 - i];
    int d = (c >= '0' && c <= '9') ? c - '0' : (c >= 'a' && c <= 'f') ? c - 'a' + 10 : (c >= 'A' && c <= 'F') ? c - 'A' + 10 : -1;
    if (d < 0) { out("ERR CFG KEEP: hex digits only"); return; }
    if (i < 16) keep |= (uint64_t)d << (4 * i);
  }
  int gone = 0; bool changed = false;
  for (int p = 0; p < MAX_GPIO; p++) {
    if ((keep & BIT(p)) || heldPin(p)) continue;
    if ((outs | pwms) & BIT(p)) {
      if (pwms & BIT(p)) analogWrite(p, 0);
      if (!otherJob(p)) { pinMode(p, INPUT); taken &= ~BIT(p); }
      outs &= ~BIT(p); pwms &= ~BIT(p); gone++; changed = true;
    }
    if (inv & BIT(p)) { inv &= ~BIT(p); changed = true; }
  }
  if (changed) remember();
  out(String("KEEP ") + gone);
}

// ---- commands ----
unsigned long lastRx = 0, lastReport = 0, lastFast = 0, lastTemp = 0;
bool tempRequested = false, watchdogTripped = false;

// SYNC <n>: the Brain asks how many lines reached this board since its last SYNC, and sends everything again when some were lost
// (a USB-serial link drops bytes when they come faster than the board reads them; the Brain paces its lines too)
unsigned long usbLines = 0, uartLines = 0, netLines = 0, *linesNow = &usbLines;
void handle(String cmd) {
  cmd.trim();
  if (!cmd.length()) return;
  lastRx = millis();
  if (watchdogTripped) { watchdogTripped = false; holdStop(); out("ERR watchdog cleared"); }
  if (cmd == "PING") return;
  if (cmd.startsWith("CFG KEEP ")) { keepOnly(cmd.substring(9)); return; }
  if (cmd.startsWith("SYNC ")) { out("SYNC " + cmd.substring(5) + " " + String(*linesNow - 1)); *linesNow = 0; return; }   // SYNC <n> -> SYNC <n> <lines since the last SYNC>
  if (cmd == "HELLO") { out("HELLO " + deviceName + ' ' + FIRMWARE); out(netText()); reportInputs(); reportFast(); return; }
  if (cmd == "NET") { out(netText()); return; }
  if (cmd == "LOG?") { sendLog(); return; }
  if (cmd == "LOG CLEAR") { clearLog(); return; }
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
    if (!canOut(pin)) { out(String("ERR GPIO ") + pin + " " + whyNot(pin) + ", so it cannot be an output"); return; }
    if ((ins | (taken & ~(outs | pwms))) & BIT(pin)) { out(String("ERR GPIO ") + pin + " already has another job"); return; }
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
  if (op == "GO" || op == "RUN" || op == "STOP" || op == "ZERO" || op == "HOME" || op == "EN") { motorCommand(op, cmd.substring(s1 + 1)); return; }
  out("ERR unknown command: " + cmd);
}

void readLink(Stream& s, String& buf, unsigned long& lines, bool net = false) {
  while (s.available()) {
    char c = s.read();
    if (c == '\n') { if (buf.length()) { lines++; linesNow = &lines; } fromNet = net; handle(buf); fromNet = false; buf = ""; }
    else if (c != '\r' && buf.length() < 200) buf += c;
  }
}

void setup() {
  prefs.begin("skynet", false);
  boardKind = prefs.getString("board", CHIP);
  bootNo = prefs.getUChar("boot", 0) + 1; prefs.putUChar("boot", bootNo);
  loadTime();
  holdLoad();                                            // a fermentor hold the Brain handed over (Rule 6.3)
  fsOk = LittleFS.begin(true);                           // the fermentation log
  if (!boardOk(boardKind)) boardKind = CHIP;
  outs = prefs.getULong64("outs", 0); pwms = prefs.getULong64("pwms", 0); inv = prefs.getULong64("inv", 0);
#if CONFIG_IDF_TARGET_ESP32
  u3 = prefs.getUChar("u3", 0) == 1;                     // GPIO3 was a Port (CFG U3 1): it stays one, Off at once
#endif
  uint64_t never = BIT(UART_TX) | (u3 ? 0 : BIT(UART_RX));
  outs &= ~never; pwms &= ~never;
  for (int p = 0; p < MAX_GPIO; p++) {                         // outputs used before: OFF at once
    if ((outs & BIT(p)) && canOut(p)) { bool off = inv & BIT(p); writeOut(p, off); pinMode(p, OUTPUT); writeOut(p, off); taken |= BIT(p); }
    if ((pwms & BIT(p)) && canOut(p)) { pinMode(p, OUTPUT); analogWrite(p, 0); taken |= BIT(p); }
  }
  Serial.setRxBufferSize(1024);                          // room for the Brain's lines while the loop is busy (must come before begin)
#if CONFIG_IDF_TARGET_ESP32
  if (u3) Serial.begin(115200, SERIAL_8N1, -1, UART_TX);  // GPIO3 is a Port: write to USB only, never take GPIO3 back
  else
#endif
  Serial.begin(115200);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial0.setRxBufferSize(1024); Serial0.begin(115200);                                 // the newer chips: Serial is the chip's own USB port, Serial0 the USB-serial chip (boards may have either or both)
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
  readLink(Serial, usbLine, usbLines);
#if ARDUINO_USB_CDC_ON_BOOT
  readLink(Serial0, uartLine, uartLines);
#endif
  if (client && client.connected()) readLink(client, netLine, netLines, true);
  if (setupMode) { dns.processNextRequest(); web.handleClient(); }
  else if (netUp()) wifiSince = millis();
  else if (millis() - wifiSince > 120000) startSetupMode();     // no network for 2 minutes: offer the setup WiFi too
  int n = udp.parsePacket();
  if (n > 0) {
    char b[16] = {0}; udp.read(b, sizeof b - 1);
    if (!strncmp(b, "SKYNET?", 7)) { udp.beginPacket(udp.remoteIP(), udp.remotePort()); udp.print("SKYNET " + deviceName + ' ' + ipText() + ' ' + FIRMWARE); udp.endPacket(); }
  }
  unsigned long now = millis();
  if (!watchdogTripped && now - lastRx > watchdogMs) { allOff(); watchdogTripped = true; out("ERR watchdog: no messages, all outputs OFF"); holdStart(); }   // a held fermentor goes on (Rule 6.3)
  static bool wasTripped = false;                        // the Brain just went quiet: the 1-Wire pins it last set read again (after a power
  if (watchdogTripped && !wasTripped && owRestore()) { logging = true; lastLog = now - LOG_EVERY_MS + 5000; }   // cut the board has none), first log in 5 s
  wasTripped = watchdogTripped;
  if (watchdogTripped && (!logging || now - lastLog >= LOG_EVERY_MS)) { logging = true; lastLog = now; logProbes(); }   // the Brain is away: log
  if (!watchdogTripped) logging = false;
  if (epochAt && now - lastSave >= LOG_EVERY_MS) { lastSave = now; saveTime(); }   // the clock's two copies kept fresh
  for (uint8_t i = 0; i < nIn; i++) {
    int v = digitalRead(inp[i].pin) == LOW ? 1 : 0;
    if (v != inp[i].cand) { inp[i].cand = v; inp[i].since = now; }
    else if (v != inp[i].last && now - inp[i].since >= inp[i].debounce) { inp[i].last = v; say("DI", inp[i].pin, v); }
  }
  if (now - lastReport > 5000) { lastReport = now; reportInputs(); }
  if (now - lastFast > 1000) { lastFast = now; reportFast(); }
  if (!tempRequested && now - lastTemp > 2000) { for (uint8_t c = 0; c < nOw; c++) owProbes[c]->requestTemperatures(); tempRequested = true; lastTemp = now; }
  if (tempRequested && now - lastTemp > 800) { sendTemps(); if (holding) holdStep(); tempRequested = false; }
  for (uint8_t i = 0; i < nHx; i++) if (hx[i].is_ready()) { hxSum[i] += hx[i].read(); hxN[i]++; }   // about 10 readings a second, never waits
  runMotors();
  static unsigned long breath = 0;                       // no pause while a stepper moves, so its steps stay even; one 1 ms rest every
  if (!anyMoving() || now - breath >= 100) { breath = now; delay(1); }   // 0.1 s still, so the chip's own idle work (and its watchdog) runs
}
