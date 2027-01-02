// Skynet_Board - the Skynet firmware for the Arduino Mega 2560, the Adafruit Grand Central M4, the ESP8266 (NodeMCU, Wemos D1 mini) and
// the Adafruit Feather M0 WiFi (Rule 6.54). One program, built once for each board: the Panel's Load firmware page and 🔁 Switch every
// board write the file made for the board they find. Protocol: docs/DEVICE_PROTOCOL.md (the same lines as the Skynet ESP32 firmware).
// MIT License Granted - Copyright (c) OakBarn Brewery 2026
//
// No pin lists to edit (OakBarn Brewery, 2026-11-13: every pin use BruControl allows, Skynet allows on the same pin; nobody rewires): the
// Brain tells the board what each pin is for (DO, PWM, AO, CFG DI / FLOW / OW / RTD / TC / HX / ADS / STEP), and the board refuses only a
// pin that cannot do the job, with why. High = On (Rule 6.53): DO 1 drives the pin HIGH; a relay board that switches ON with LOW is set to
// Active Low on its Device, and the Brain tells the board (CFG INV), so the board's own "all Off" (lost link, start-up) writes each pin's
// real Off level. A pin the Brain never set up stays an input (high impedance: an SSR reads Off).
//
// Links: USB always. The Mega and the Grand Central also on an Ethernet shield (W5100 / W5500, chip select D10) once the Brain sends
// ETHIP over USB (never probed by itself: probing would toggle D10 and the SPI pins, and a relay there would click). The ESP8266 and the
// Feather M0 WiFi on WiFi (WIFI line from the Brain, or the Skynet-Setup WiFi page from a phone). TCP port 4100, UDP find 4101.
//
// Libraries: OneWire, DallasTemperature, Adafruit MAX31865, MAX31856, MAX31855, Adafruit ADS1X15, HX711 (Rob Tillaart), AccelStepper,
// Ethernet (Mega, Grand Central), WiFi101 (Feather M0; a WINC1500 WiFi shield on a Mega or Grand Central), FlashStorage_SAMD (Grand Central, Feather M0: they have no EEPROM; LGPL, its
// source is public). Built by .github/workflows/board-firmware.yml into firmware/Skynet_Board/bin/<board>/.

#if defined(ARDUINO_AVR_MEGA2560)
#define SK_MEGA 1
#define SK_ETH 1
#define SK_WIFI 1
#define SK_WSHIELD 1                                     // a WINC1500 WiFi shield (D10, D7, D5), as BruControl allows; only once WIFI is set
const char* CHIP = "mega"; const char* FIRMWARE = "mega-1.3"; const char* PREFIX = "MEGA";   // 1.3: CFG KEEP; 1.2: SYNC (lost-line check) and a 256-byte USB receive buffer
#elif defined(ADAFRUIT_GRAND_CENTRAL_M4)
#define SK_GC 1
#define SK_ETH 1
#define SK_WIFI 1
#define SK_WSHIELD 1
#define SK_SAMD 1
const char* CHIP = "grandCentral"; const char* FIRMWARE = "gc-1.3"; const char* PREFIX = "GC";   // 1.3: CFG KEEP; 1.2: SYNC (lost-line check)
#elif defined(ESP8266)
#define SK_8266 1
#define SK_WIFI 1
const char* CHIP = "esp8266"; const char* FIRMWARE = "esp8266-1.3"; const char* PREFIX = "ESP8266";   // 1.3: CFG KEEP; 1.1: the fermentor hold (CFG HOLD) and the fermentation log; 1.2: SYNC (lost-line check), 1 KB USB receive buffer
#elif defined(ADAFRUIT_FEATHER_M0)
#define SK_M0 1
#define SK_WIFI 1
#define SK_ETH 1                                         // an Ethernet FeatherWing (W5500, CS on D10), as BruControl allows
#define SK_SAMD 1
const char* CHIP = "featherM0"; const char* FIRMWARE = "m0-1.3"; const char* PREFIX = "M0";   // 1.3: CFG KEEP; 1.1: the fermentation log and the Ethernet FeatherWing; 1.2: SYNC (lost-line check)
#else
#error "Skynet_Board: build it for an Arduino Mega 2560, Adafruit Grand Central M4, ESP8266 or Adafruit Feather M0"
#endif

#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Adafruit_MAX31865.h>
#include <Adafruit_MAX31856.h>
#include <Adafruit_MAX31855.h>
#include <Adafruit_ADS1X15.h>
#include <HX711.h>
#include <AccelStepper.h>
#if SK_SAMD
#define FLASH_DEBUG 0
#include <FlashStorage_SAMD.h>
#else
#include <EEPROM.h>
#endif
#if SK_MEGA
#include <avr/wdt.h>
#endif
#if SK_ETH
#include <Ethernet.h>
#include <EthernetUdp.h>
#endif
#if SK_8266
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <DNSServer.h>
#include <WiFiUdp.h>
#include <LittleFS.h>
#elif SK_M0 || SK_WSHIELD
#include <WiFi101.h>
#include <driver/source/nmasic.h>                     // GET_CHIPID: which WINC1500 model (A or B) for WIFIFW?
#include <WiFiUdp.h>
#endif
#if SK_8266
#define ISR_ATTR IRAM_ATTR
#else
#define ISR_ATTR
#endif

const uint16_t TCP_PORT = 4100, FIND_PORT = 4101;
unsigned long watchdogMs = 10000;                        // the Brain sends CFG WD <s> S: no word for this long -> all outputs OFF

// ---- what the board keeps when the power is off ----
// bit n = pin n: outs (DO), pwms (PWM / AO), inv (Active Low on that output). The network settings. Saved only when something changes.
const uint8_t MAX_PIN = 96;
struct Saved {
  uint32_t magic;
  uint8_t outs[12], pwms[12], inv[12];
  uint8_t id[2];                                         // the board's own number (its name: MEGA-1A2B ...)
  uint8_t useEth, ethStatic, eip[4], egw[4], emask[4];   // Ethernet (Mega, Grand Central, Feather M0): ETHIP
  char ssid[33], pass[65]; uint8_t wifiStatic, wip[4], wgw[4], wmask[4], wdns[4];   // WiFi (ESP8266, Feather M0): WIFI
};
const uint32_t MAGIC = 0x534B4E31UL;                     // "SKN1"
Saved S;
bool getBit(const uint8_t* b, int p) { return p >= 0 && p < MAX_PIN && (b[p >> 3] >> (p & 7)) & 1; }
void setBit(uint8_t* b, int p, bool on) { if (p < 0 || p >= MAX_PIN) return; if (on) b[p >> 3] |= 1 << (p & 7); else b[p >> 3] &= ~(1 << (p & 7)); }
void save() {
#if SK_8266
  EEPROM.put(0, S); EEPROM.commit();
#elif SK_SAMD
  EEPROM.put(0, S); EEPROM.commit();
#else
  EEPROM.put(0, S);                                      // AVR: put() writes only the bytes that changed
#endif
}
void load() {
#if SK_8266
  EEPROM.begin(sizeof(Saved) + 64 + 4 * 40);            // the board's settings, then the fermentor hold (HoldStore, below)
#endif
  EEPROM.get(0, S);
  if (S.magic != MAGIC) {                                // a new board: nothing set up yet
    memset(&S, 0, sizeof S); S.magic = MAGIC;
    randomSeed(micros() ^ ((unsigned long)analogRead(A0) << 8));
    S.id[0] = random(256); S.id[1] = random(256);
    save();
  }
}

// ---- links: every line goes to USB and to the network client ----
#if SK_ETH
EthernetServer ethServer(TCP_PORT);
EthernetClient ethClient;
EthernetUDP eudp;
bool ethOn = false;
#endif
#if SK_WIFI
WiFiServer wifiServer(TCP_PORT);
WiFiClient wifiClient;
WiFiUDP udp;
#endif
Client* net() {
#if SK_ETH
  if (ethOn && ethClient && ethClient.connected()) return &ethClient;
#endif
#if SK_WIFI
  if (wifiClient && wifiClient.connected()) return &wifiClient;
#endif
  return nullptr;
}
// one line is gathered, then sent whole (a byte at a time would be one network packet per byte)
struct Link : public Print {
  char buf[160]; uint8_t n = 0;
  size_t write(uint8_t c) override {
    if (c == '\n') { flush(); return 1; }
    if (c != '\r' && n < sizeof buf - 1) buf[n++] = c;
    return 1;
  }
  void flush() {
    buf[n] = 0; Serial.println(buf);
    Client* c = net(); if (c) { c->write((const uint8_t*)buf, n); c->write((const uint8_t*)"\r\n", 2); }
    n = 0;
  }
};
Link L;
void restartBoard();
void say(const char* cmd, int pin, long v) { L.print(cmd); L.print(' '); L.print(pin); L.print(' '); L.println(v); }
String deviceName;

// ---- pins: which may do what, and why not ----
#if SK_MEGA
const int SOFT_MOSI = -1, SOFT_MISO = -1, SOFT_SCK = -1;      // RTD and thermocouple boards on the Mega's SPI: D50 MISO, D51 MOSI, D52 SCK
const uint8_t SPI_PINS[] = {50, 51, 52};
uint8_t analogPin(uint8_t i) { return i < 16 ? A0 + i : 255; }
bool boardPin(int p) { return p >= 2 && p <= 69; }
#elif SK_GC
// the Grand Central's hardware SPI is on its ICSP header (the Ethernet shield's); BruControl's wiring map puts RTD boards on D50-D52, so
// they are read there in software (no rewiring): D50 MISO, D51 MOSI, D52 SCK
const int SOFT_MOSI = 51, SOFT_MISO = 50, SOFT_SCK = 52;
const uint8_t SPI_PINS[] = {50, 51, 52};
uint8_t analogPin(uint8_t i) { return i < 8 ? 67 + i : i < 16 ? 54 + (i - 8) : 255; }   // A0-A7 = 67-74, A8-A15 = 54-61 (the board's own numbers)
bool boardPin(int p) { return (p >= 0 && p <= 61) || (p >= 67 && p <= 74); }
#elif SK_8266
const int SOFT_MOSI = -1, SOFT_MISO = -1, SOFT_SCK = -1;      // SPI on GPIO14 SCK (D5), GPIO12 MISO (D6), GPIO13 MOSI (D7)
const uint8_t SPI_PINS[] = {12, 13, 14};
uint8_t analogPin(uint8_t i) { return i == 0 ? A0 : 255; }
const uint8_t GPIO_OK[] = {16, 5, 4, 0, 2, 14, 12, 13, 15};   // D0-D8
bool boardPin(int p) { for (uint8_t i = 0; i < sizeof GPIO_OK; i++) if (GPIO_OK[i] == p) return true; return false; }
#elif SK_M0
const int SOFT_MOSI = -1, SOFT_MISO = -1, SOFT_SCK = -1;      // SPI on D22 MISO, D23 MOSI, D24 SCK (shared with the WiFi chip, each board its own select pin)
const uint8_t SPI_PINS[] = {22, 23, 24};
uint8_t analogPin(uint8_t i) { return i < 6 ? 14 + i : 255; }   // A0-A5 = 14-19
const uint8_t M0_OK[] = {0, 1, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21};
bool boardPin(int p) { for (uint8_t i = 0; i < sizeof M0_OK; i++) if (M0_OK[i] == p) return true; return false; }
#endif
bool ethPin(int p) {
#if SK_WSHIELD
  if (S.ssid[0] && !S.useEth && (p == 10 || p == 7 || p == 5)) return true;   // the WiFi shield: select, interrupt and reset pins
#if SK_MEGA
  if (S.ssid[0] && !S.useEth && (p == 50 || p == 51 || p == 52)) return true;
#endif
#endif
#if SK_ETH
  if (!S.useEth) return false;
  if (p == 10) return true;                              // the Ethernet chip's select pin
#if SK_MEGA
  if (p == 50 || p == 51 || p == 52) return true;        // the Mega's SPI, which the shield uses
#endif
#endif
  return false;
}
bool canPin(int p) { return boardPin(p) && !ethPin(p); }
const char* whyNot(int p) {
#if SK_MEGA
  if (p == 0 || p == 1) return "is the USB link (RX0 / TX0)";
#elif SK_8266
  if (p == 1 || p == 3) return "is the USB link (TX / RX)";
  if (p >= 6 && p <= 11) return "is used by the board's own flash memory";
#elif SK_M0
  if (p == 2 || p == 4 || p == 7 || p == 8) return "is used by the board's WiFi chip";
#endif
  if (ethPin(p)) return "is used by the Ethernet shield";
  return "is not a pin on this board";
}

uint8_t taken[12];                                       // any job (outputs, inputs, buses): a pin has one job (Rule 6.1)
bool isTaken(int p) { return getBit(taken, p); }
bool claim(int p, const char* job) {
  if (!canPin(p)) { L.print("ERR pin "); L.print(p); L.print(' '); L.print(whyNot(p)); L.print(", so it cannot be "); L.println(job); return false; }
  return true;
}
bool busy(int p, const char* job) {
  if (!isTaken(p)) return false;
  L.print("ERR pin "); L.print(p); L.print(" already has another job, so it cannot be "); L.println(job); return true;
}

void writeOut(int p, bool on) { digitalWrite(p, on ? HIGH : LOW); }   // High = On; Active Low is already in the Brain's DO
void pinOff(int p) { writeOut(p, getBit(S.inv, p)); }     // the Brain's Off: DO 0, or DO 1 on an Active Low pin

// ---- inputs and sensors ----
struct In { uint8_t pin; int8_t last, cand; unsigned long since; uint16_t debounce; };
In inp[24]; uint8_t nIn = 0;
volatile unsigned long pulses[8]; uint8_t flowPin[8]; uint8_t nFlow = 0;
void ISR_ATTR f0() { pulses[0]++; } void ISR_ATTR f1() { pulses[1]++; } void ISR_ATTR f2() { pulses[2]++; } void ISR_ATTR f3() { pulses[3]++; }
void ISR_ATTR f4() { pulses[4]++; } void ISR_ATTR f5() { pulses[5]++; } void ISR_ATTR f6() { pulses[6]++; } void ISR_ATTR f7() { pulses[7]++; }
void (*const FLOW_ISR[8])() = {f0, f1, f2, f3, f4, f5, f6, f7};
OneWire* owBus[4]; DallasTemperature* owProbes[4]; uint8_t owPin[4]; uint8_t nOw = 0;
Adafruit_MAX31865* rtd[6]; uint8_t rtdCs[6]; uint8_t nRtd = 0;
struct TcBoard { uint8_t cs; Adafruit_MAX31856* a; Adafruit_MAX31855* b; };
TcBoard tcs[6]; uint8_t nTc = 0;
HX711 hx[4]; uint8_t hxDt[4]; long hxSum[4]; uint8_t hxN[4]; uint8_t nHx = 0;
Adafruit_ADS1115 ads; bool adsOn = false;
bool spiOn = false;

void reportInputs() { for (uint8_t i = 0; i < nIn; i++) { int v = digitalRead(inp[i].pin) == LOW ? 1 : 0; inp[i].last = v; say("DI", inp[i].pin, v); } }
void reportFast() {
  for (uint8_t a = 0; a < 16; a++) { uint8_t g = analogPin(a); if (g != 255 && !isTaken(g)) say("A", a, analogRead(g)); }   // 0-1023
  for (uint8_t i = 0; i < nFlow; i++) { noInterrupts(); unsigned long c = pulses[i]; interrupts(); say("P", flowPin[i], c); }
  for (uint8_t i = 0; i < nRtd; i++) {
    uint16_t raw = rtd[i]->readRTD();
    if (rtd[i]->readFault()) { rtd[i]->clearFault(); L.print("RTD "); L.print(rtdCs[i]); L.println(" NAN"); } else say("RTD", rtdCs[i], raw);
  }
  for (uint8_t i = 0; i < nTc; i++) {
    double c; bool bad;
    if (tcs[i].a) { c = tcs[i].a->readThermocoupleTemperature(); bad = tcs[i].a->readFault(); } else { c = tcs[i].b->readCelsius(); bad = isnan(c); }
    L.print("TC "); L.print(tcs[i].cs); L.print(' '); if (bad) L.println("NAN"); else L.println(c, 2);
  }
  for (uint8_t i = 0; i < nHx; i++) if (hxN[i]) { say("W", hxDt[i], hxSum[i] / hxN[i]); hxSum[i] = 0; hxN[i] = 0; }   // the average since the last report
  if (adsOn) for (uint8_t c = 0; c < 4; c++) say("ADS", c, ads.readADC_SingleEnded(c));
}
void sendTemps() {                                       // T <ROM id> <°F> <1-Wire pin>
  DeviceAddress a;
  for (uint8_t c = 0; c < nOw; c++) {
    uint8_t n = owProbes[c]->getDeviceCount();
    for (uint8_t i = 0; i < n; i++) {
      if (!owProbes[c]->getAddress(a, i)) continue;
      float f = owProbes[c]->getTempF(a);
      if (f < -100) continue;                            // a disconnected probe
      L.print("T ");
      for (uint8_t b = 0; b < 8; b++) { if (a[b] < 16) L.print('0'); L.print(a[b], HEX); }
      L.print(' '); L.print(f, 2); L.print(' '); L.println(owPin[c]);
    }
  }
}
// RTD and thermocouple boards share the SPI pins; each has its own select pin
void spiStart() {
  if (spiOn) return;
  spiOn = true;
  for (uint8_t i = 0; i < sizeof SPI_PINS; i++) setBit(taken, SPI_PINS[i], true);
  if (SOFT_SCK < 0) SPI.begin();
}
Adafruit_MAX31865* newRtd(int cs) { return SOFT_SCK < 0 ? new Adafruit_MAX31865(cs) : new Adafruit_MAX31865(cs, SOFT_MOSI, SOFT_MISO, SOFT_SCK); }
Adafruit_MAX31856* newTc56(int cs) { return SOFT_SCK < 0 ? new Adafruit_MAX31856(cs) : new Adafruit_MAX31856(cs, SOFT_MOSI, SOFT_MISO, SOFT_SCK); }
Adafruit_MAX31855* newTc55(int cs) { return SOFT_SCK < 0 ? new Adafruit_MAX31855(cs) : new Adafruit_MAX31855(SOFT_SCK, cs, SOFT_MISO); }

// ---- stepper motors (the Mega's own way: CFG STEP / STEP4 / HOME, GO / RUN / STOP / ZERO / HOME / EN) ----
// SP <step pin> <position in steps> <moving 0|1> <homed 0|1>  every 0.2 s while moving and every second when still
const uint8_t MAX_STEPPERS = 4;
struct Motor { AccelStepper* m; int id, homePin, homeDir; bool homeHigh, hold, on, homed, wasMoving; uint8_t mode; long maxTravel, homePos; unsigned long lastReport; };
Motor motor[MAX_STEPPERS]; uint8_t nMotor = 0;
long argN(const String& s, uint8_t n) { int at = 0; for (uint8_t i = 0; i < n; i++) { at = s.indexOf(' ', at); if (at < 0) return 0; at++; } return s.substring(at).toInt(); }
void halt(Motor& m) { m.m->setCurrentPosition(m.m->currentPosition()); m.mode = 0; }
int findMotor(int id) { for (uint8_t i = 0; i < nMotor; i++) if (motor[i].id == id) return i; return -1; }
void reportMotor(Motor& m) {
  L.print("SP "); L.print(m.id); L.print(' '); L.print(m.m->currentPosition()); L.print(' '); L.print(m.wasMoving ? 1 : 0); L.print(' '); L.println(m.homed ? 1 : 0);
  m.lastReport = millis();
}
bool homeHit(Motor& m) { return m.homePin >= 0 && (digitalRead(m.homePin) == HIGH) == m.homeHigh; }
bool motorPin(long p) { return p < 0 || (canPin(p) && (!isTaken(p) || findMotor(p) >= 0)); }
void takeMotorPin(long p) { if (p >= 0) setBit(taken, p, true); }
void setupMotor(bool four, int pin, const String& v) {
  long p2 = argN(v, 0), p3 = argN(v, 1), p4 = four ? argN(v, 2) : -1, flags = argN(v, four ? 3 : 2);
  if (!motorPin(pin) || !motorPin(p2) || !motorPin(p3) || !motorPin(p4)) { L.print("ERR stepper "); L.print(pin); L.println(": a pin cannot be used (not a pin on this board, or it has another job)"); return; }
  int i = findMotor(pin); long pos = 0;
  if (i < 0) {
    if (nMotor >= MAX_STEPPERS) { L.println("ERR too many steppers (4 at most)"); return; }
    i = nMotor++; motor[i].id = pin; motor[i].homePin = -1; motor[i].homeDir = -1; motor[i].homed = false; motor[i].on = true; motor[i].wasMoving = false;
  } else { pos = motor[i].m->currentPosition(); delete motor[i].m; }
  takeMotorPin(pin); takeMotorPin(p2); takeMotorPin(p3); takeMotorPin(p4);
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
  if (i < 0) { L.print("ERR stepper "); L.print(a.toInt()); L.println(" not set up (no CFG STEP)"); return; }
  Motor& m = motor[i];
  if (op == "STOP") { m.mode = 0; m.m->stop(); return; }
  if (op == "ZERO") { m.m->setCurrentPosition(argN(a, 1)); m.mode = 0; m.homed = true; reportMotor(m); return; }
  if (op == "EN") { m.on = argN(a, 1) == 1; if (!m.on) { halt(m); m.m->disableOutputs(); } else if (m.hold) m.m->enableOutputs(); reportMotor(m); return; }
  if (!m.on) { L.print("ERR stepper "); L.print(m.id); L.println(" is turned off"); return; }
  long v = argN(a, op == "GO" ? 2 : 1);
  if (op == "RUN" && v == 0) { m.m->stop(); return; }
  if (op == "HOME" && m.homePin < 0) { L.print("ERR stepper "); L.print(m.id); L.println(": no home switch set"); L.print("SH "); L.print(m.id); L.println(" 0"); return; }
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
      if (m.mode == 2) { halt(m); m.m->setCurrentPosition(m.homePos); m.homed = true; L.print("SH "); L.print(m.id); L.println(" 1"); moving = false; }
      else if ((m.m->distanceToGo() > 0 ? 1 : -1) == m.homeDir) { halt(m); L.print("ERR stepper "); L.print(m.id); L.println(" stopped at its home switch"); moving = false; }
    }
    if (moving) m.m->run();
    else if (m.wasMoving) {
      if (m.mode == 2) { L.print("ERR stepper "); L.print(m.id); L.println(": home switch not found"); L.print("SH "); L.print(m.id); L.println(" 0"); }
      m.mode = 0;
      if (!m.hold) m.m->disableOutputs();
    }
    if (moving != m.wasMoving || now - m.lastReport >= (moving ? 200UL : 1000UL)) { m.wasMoving = moving; reportMotor(m); }
  }
}

void allOff() {
  for (uint8_t i = 0; i < nMotor; i++) halt(motor[i]);
  for (int p = 0; p < MAX_PIN; p++) {
    if (getBit(S.outs, p) && canPin(p)) pinOff(p);
    if (getBit(S.pwms, p) && canPin(p)) analogWrite(p, 0);
  }
}

// ---- Ethernet (Mega, Grand Central, Feather M0 with an Ethernet FeatherWing): ETHIP <address> [gateway] [mask] | ETHIP DHCP | ETHIP OFF ----
#if SK_ETH
// SD card check (Rule 6.11): one quick CMD0 on the shield's SD select pin (D4). A card answers 0x01; an empty slot nothing (0xFF).
int sdState = -1; unsigned long lastSd = 0;
bool sdCardIn() {
  digitalWrite(10, HIGH);
  SPI.beginTransaction(SPISettings(250000, MSBFIRST, SPI_MODE0));
  digitalWrite(4, HIGH);
  for (uint8_t i = 0; i < 10; i++) SPI.transfer(0xFF);
  digitalWrite(4, LOW);
  const uint8_t cmd0[] = {0x40, 0, 0, 0, 0, 0x95};
  for (uint8_t i = 0; i < 6; i++) SPI.transfer(cmd0[i]);
  uint8_t r = 0xFF;
  for (uint8_t i = 0; i < 8 && r == 0xFF; i++) r = SPI.transfer(0xFF);
  digitalWrite(4, HIGH);
  SPI.transfer(0xFF);
  SPI.endTransaction();
  return r == 0x01;
}
void checkSd(bool always) {
#if SK_M0
  return;                                                // the Ethernet FeatherWing has no SD slot (and D4 is the WiFi chip's reset)
#endif
  if (!ethOn || getBit(S.outs, 4) || getBit(S.pwms, 4) || isTaken(4)) return;   // a Device on D4 (OakBarn Brewery, 2026-12-22: "Keep it working"): no check, it would switch it
  int now = sdCardIn() ? 1 : 0;
  if (always || now != sdState) { L.print("SD "); L.println(now); }
  sdState = now;
}
void mac(uint8_t* m) { m[0] = 0x02; m[1] = 'S'; m[2] = 'K'; m[3] = CHIP[0]; m[4] = S.id[0]; m[5] = S.id[1]; }   // a local address, the same every start
void startEth() {
  if (!S.useEth) return;
#if !SK_M0
  if (!getBit(S.outs, 4) && !getBit(S.pwms, 4)) { pinMode(4, OUTPUT); digitalWrite(4, HIGH); }   // the SD slot is never selected (SD cards are not used)
#endif
  uint8_t m[6]; mac(m);
  Ethernet.init(10);
  if (S.ethStatic) Ethernet.begin(m, IPAddress(S.eip), IPAddress(S.egw), IPAddress(S.egw), IPAddress(S.emask));
  else Ethernet.begin(m, 8000, 2000);                   // DHCP, 8 s at most (no cable: USB still works)
  if (Ethernet.hardwareStatus() == EthernetNoHardware) { L.println("ERR no Ethernet shield found (D10)"); ethOn = false; return; }
  ethOn = true;
  ethServer.begin(); eudp.begin(FIND_PORT);
}
String ethIpText() { if (!ethOn) return "none"; IPAddress a = Ethernet.localIP(); return a == IPAddress(0, 0, 0, 0) ? String("none") : String(a[0]) + '.' + a[1] + '.' + a[2] + '.' + a[3]; }
bool ethLinked() { return ethOn && Ethernet.linkStatus() != LinkOFF; }
#if !SK_WIFI
String ipText() { return ethIpText(); }
String netText() { return "NET " + ipText() + (ethLinked() ? " ETH" : ""); }
#endif
bool ipFrom(const String& s, uint8_t* out) { IPAddress a; if (!a.fromString(s)) return false; for (uint8_t i = 0; i < 4; i++) out[i] = a[i]; return true; }
void ethCommand(String a) {
  a.trim();
  if (a.equalsIgnoreCase("OFF")) { S.useEth = 0; save(); L.println("ETHIP OK OFF (USB only; restart the board to free D10)"); return; }
#if SK_WSHIELD
  if (S.ssid[0]) { L.println("ETHIP FAIL the WiFi shield is set and uses D10 too (send WIFI OFF first)"); return; }
#endif
  const int ETH_PINS[] = {10, 50, 51, 52};
  for (int p : ETH_PINS) {
#if SK_GC || SK_M0
    if (p != 10) continue;
#endif
    if (isTaken(p) || getBit(S.outs, p) || getBit(S.pwms, p)) { L.print("ETHIP FAIL pin "); L.print(p); L.println(" has a Device: the Ethernet shield needs it (move that Device first)"); return; }
  }
  if (!a.length() || a.equalsIgnoreCase("DHCP")) { S.useEth = 1; S.ethStatic = 0; }
  else {
    int s1 = a.indexOf(' '), s2 = s1 < 0 ? -1 : a.indexOf(' ', s1 + 1);
    String ip = s1 < 0 ? a : a.substring(0, s1), gw = s1 < 0 ? "" : a.substring(s1 + 1, s2 < 0 ? a.length() : s2), mk = s2 < 0 ? "" : a.substring(s2 + 1);
    if (!ipFrom(ip, S.eip)) { L.print("ETHIP FAIL not an address: "); L.println(ip); return; }
    if (!gw.length() || !ipFrom(gw, S.egw)) { memcpy(S.egw, S.eip, 4); S.egw[3] = 1; }   // the usual router: x.x.x.1
    if (!mk.length() || !ipFrom(mk, S.emask)) { S.emask[0] = S.emask[1] = S.emask[2] = 255; S.emask[3] = 0; }
    S.useEth = 1; S.ethStatic = 1;
  }
  save(); startEth();
  L.print("ETHIP OK "); L.println(ethIpText());
}
#endif

// ---- WiFi (ESP8266, Feather M0 WiFi): WIFI <name hex> <password hex> [fixed address], or the Skynet-Setup WiFi page ----
#if SK_WIFI
bool setupMode = false; unsigned long wifiSince = 0;
bool noWifiChip = false;                                 // a Feather M0 with no ATWINC1500: USB only, no Skynet-Setup WiFi
#if SK_WSHIELD
bool wifiOn = false;                                     // a Mega or Grand Central: the WiFi shield is used only once WIFI is set (D5, D7, D10 untouched before)
#else
const bool wifiOn = true;
#endif
bool wifiUp() { return wifiOn && WiFi.status() == WL_CONNECTED; }
String wifiIpText() { if (!wifiUp()) return "none"; IPAddress a = WiFi.localIP(); return String(a[0]) + '.' + a[1] + '.' + a[2] + '.' + a[3]; }
#if SK_ETH                                               // a Feather M0 with an Ethernet FeatherWing: Ethernet first, then WiFi
String ipText() { return ethLinked() ? ethIpText() : wifiIpText(); }
String netText() { return ethLinked() ? "NET " + ethIpText() + " ETH" : "NET " + wifiIpText() + (wifiUp() ? " WIFI" : ""); }
#else
String ipText() { return wifiIpText(); }
String netText() { return "NET " + ipText() + (wifiUp() ? " WIFI" : ""); }
#endif
String setupName() { char b[8]; snprintf(b, sizeof b, "%02X%02X", S.id[0], S.id[1]); return String("Skynet-Setup-") + b; }
#if !SK_ETH
bool ipFrom(const String& s, uint8_t* out) { IPAddress a; if (!a.fromString(s)) return false; for (uint8_t i = 0; i < 4; i++) out[i] = a[i]; return true; }
#endif
bool waitJoin(unsigned long ms) { unsigned long t = millis(); while (!wifiUp() && millis() - t < ms) { delay(200); if (WiFi.status() == WL_CONNECT_FAILED) break; } return wifiUp(); }
bool joinWifi(const String& ssid, const String& pass, const String& fixed, String& why) {
#if SK_8266
  WiFi.disconnect(); delay(100);
  WiFi.config(IPAddress(0, 0, 0, 0), IPAddress(0, 0, 0, 0), IPAddress(0, 0, 0, 0));   // DHCP first: learns this network's router, mask and DNS
#endif
  WiFi.begin(ssid.c_str(), pass.c_str());
  if (!waitJoin(20000)) { why = WiFi.status() == WL_NO_SSID_AVAIL ? "WiFi name not found (this board only sees 2.4 GHz WiFi)" : "could not join (check the password)"; return false; }
  uint8_t ip[4];
  S.wifiStatic = 0;
  if (fixed.length() && ipFrom(fixed, ip)) {
    IPAddress gw = WiFi.gatewayIP(), mk = WiFi.subnetMask();
#if SK_8266
    IPAddress d = WiFi.dnsIP();
#else
    IPAddress d = gw;
#endif
    for (uint8_t i = 0; i < 4; i++) { S.wip[i] = ip[i]; S.wgw[i] = gw[i]; S.wmask[i] = mk[i]; S.wdns[i] = d[i]; }
    WiFi.disconnect(); delay(100);
#if SK_8266
    WiFi.config(IPAddress(S.wip), IPAddress(S.wgw), IPAddress(S.wmask), IPAddress(S.wdns));
#else
    WiFi.config(IPAddress(S.wip), IPAddress(S.wdns), IPAddress(S.wgw), IPAddress(S.wmask));
#endif
    WiFi.begin(ssid.c_str(), pass.c_str());
    if (!waitJoin(20000)) { why = "joined, but not at the fixed address " + fixed; return false; }
    S.wifiStatic = 1;
  }
  strncpy(S.ssid, ssid.c_str(), sizeof S.ssid - 1); S.ssid[sizeof S.ssid - 1] = 0;
  strncpy(S.pass, pass.c_str(), sizeof S.pass - 1); S.pass[sizeof S.pass - 1] = 0;
  save();
  return true;
}
#if SK_M0 || SK_WSHIELD
// the WINC1500 WiFi chip carries its own firmware, apart from Skynet's. An old one can make WiFi drop or fail, so the Brain asks
// WIFIFW? and shows a caution on the Interface (a caution, never a block). Model A (ATWINC1500-MR210PA) and model B (MR210PB) chips
// take different latest versions: the WiFi101 library's own numbers. Answers WIFIFW <installed> <A|B> <latest>, or WIFIFW NONE.
void wifiFwCommand() {
#if SK_WSHIELD
  if (!wifiOn) { L.println("WIFIFW NONE"); return; }      // never wake the shield's pins when no WiFi is set
#else
  if (noWifiChip) { L.println("WIFIFW NONE"); return; }
#endif
  String fv = WiFi.firmwareVersion();
  bool b = REV(GET_CHIPID()) >= REV_3A0;
  L.print("WIFIFW "); L.print(fv); L.print(b ? " B " : " A "); L.println(b ? WIFI_FIRMWARE_LATEST_MODEL_B : WIFI_FIRMWARE_LATEST_MODEL_A);
}
#endif
void startWifi() {
#if SK_8266
  WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true); WiFi.setSleepMode(WIFI_NONE_SLEEP);
#elif SK_WSHIELD
  if (!S.ssid[0] || S.useEth) return;                    // no WiFi set: the shield's pins are never touched
  WiFi.setPins(10, 7, 5, -1);                            // the WINC1500 WiFi shield (Arduino WiFi Shield 101, Adafruit WINC1500 shield)
  if (WiFi.status() == WL_NO_SHIELD) { L.println("ERR no WiFi shield found (D10, D7, D5): it works over USB"); return; }
  wifiOn = true;
  wifiServer.begin(); udp.begin(FIND_PORT);
#else
  WiFi.setPins(8, 7, 4, 2);                              // the Feather M0 WiFi's ATWINC1500
  if (WiFi.status() == WL_NO_SHIELD) { noWifiChip = true; L.println("ERR no WiFi chip found (a Feather M0 without WiFi?): it works over USB"); return; }
#endif
  if (!S.ssid[0]) return;
  if (S.wifiStatic) {
#if SK_8266
    WiFi.config(IPAddress(S.wip), IPAddress(S.wgw), IPAddress(S.wmask), IPAddress(S.wdns));
#else
    WiFi.config(IPAddress(S.wip), IPAddress(S.wdns), IPAddress(S.wgw), IPAddress(S.wmask));
#endif
  }
  WiFi.begin(S.ssid, S.pass);
}
String fromHex(const String& h) { String s; for (unsigned i = 0; i + 1 < h.length(); i += 2) s += (char)strtol(h.substring(i, i + 2).c_str(), nullptr, 16); return s; }
#if !SK_WSHIELD                                          // the Skynet-Setup WiFi page (not on a WiFi shield: it is set over USB)
String esc(const String& s) { String o; for (unsigned i = 0; i < s.length(); i++) { char c = s[i]; if (c == '<') o += "&lt;"; else if (c == '>') o += "&gt;"; else if (c == '&') o += "&amp;"; else if (c == '"') o += "&quot;"; else o += c; } return o; }
String pageForm() {
  return String("<!DOCTYPE html><meta name=viewport content='width=device-width'><title>Skynet Setup</title>"
    "<body style='font-family:sans-serif;background:#d2b48c;color:#000;max-width:420px;margin:auto;padding:12px'>"
    "<h2>Skynet ") + esc(deviceName) + "</h2><form method=post action=/save>"
    "<p>Brewery WiFi name<br><input name=t style='width:100%'></p>"
    "<p>Password<br><input name=p type=password style='width:100%'></p>"
    "<p>Fixed address (leave blank if not sure)<br><input name=i style='width:100%' placeholder='192.168.1.60'></p>"
    "<p><button style='font-size:1.2em'>Save</button></p></form><p>This board only sees 2.4 GHz WiFi.</p></body>";
}
String pageJoining(const String& ssid) {
  return "<!DOCTYPE html><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;background:#d2b48c'><h2>Joining " + esc(ssid) +
    " ...</h2><p>This WiFi goes away when it works. In Skynet, add an Interface with this Board, Connection WiFi, and the address the board shows.</p></body>";
}
#if SK_8266
DNSServer dns; ESP8266WebServer web(80);
void setupPage() { web.send(200, "text/html", pageForm()); }
void savePage() {
  String ssid = web.arg("t"), why;
  web.send(200, "text/html", pageJoining(ssid)); delay(500);
  WiFi.mode(WIFI_AP_STA);
  if (joinWifi(ssid, web.arg("p"), web.arg("i"), why)) { delay(1500); restartBoard(); }
}
void startSetupMode() {
  if (setupMode) return;
  setupMode = true;
  WiFi.mode(WIFI_AP_STA); WiFi.softAP(setupName().c_str());
  dns.start(53, "*", WiFi.softAPIP());
  web.on("/", setupPage); web.on("/save", HTTP_POST, savePage); web.onNotFound(setupPage); web.begin();
  L.print("ERR no WiFi yet: join the WiFi named "); L.print(setupName()); L.println(" with a phone to set it");
}
void setupLoop() { dns.processNextRequest(); web.handleClient(); }
#else
// the Feather M0: a small page of its own (WiFi101 has no web server)
WiFiServer web(80);
String formArg(const String& body, const char* k) {
  String key = String(k) + "="; int at = body.startsWith(key) ? 0 : body.indexOf("&" + key); if (at < 0) return ""; if (at > 0) at++;
  int end = body.indexOf('&', at); String v = body.substring(at + key.length(), end < 0 ? body.length() : end), o;
  for (unsigned i = 0; i < v.length(); i++) { if (v[i] == '+') o += ' '; else if (v[i] == '%' && i + 2 < v.length()) { o += (char)strtol(v.substring(i + 1, i + 3).c_str(), nullptr, 16); i += 2; } else o += v[i]; }
  return o;
}
void startSetupMode() {
  if (setupMode || noWifiChip) return;
  setupMode = true;
  WiFi.beginAP(setupName().c_str());
  web.begin();
  L.print("ERR no WiFi yet: join the WiFi named "); L.print(setupName()); L.println(" with a phone, then open 192.168.1.1");
}
void setupLoop() {
  WiFiClient c = web.available(); if (!c) return;
  String head, body; unsigned long t = millis(); int len = 0; bool post = false;
  while (c.connected() && millis() - t < 2000) { if (!c.available()) continue; String l = c.readStringUntil('\n'); l.trim(); if (!l.length()) break; if (l.startsWith("POST")) post = true; if (l.startsWith("Content-Length:")) len = l.substring(15).toInt(); }
  while (post && (int)body.length() < len && millis() - t < 3000) if (c.available()) body += (char)c.read();
  c.print("HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nConnection: close\r\n\r\n");
  if (!post) { c.print(pageForm()); c.stop(); return; }
  String ssid = formArg(body, "t"), why; c.print(pageJoining(ssid)); c.stop(); delay(500);
  WiFi.end(); WiFi.setPins(8, 7, 4, 2);
  if (joinWifi(ssid, formArg(body, "p"), formArg(body, "i"), why)) { delay(1500); restartBoard(); }
  else { setupMode = false; startSetupMode(); }
}
#endif
#else
void startSetupMode() {}
void setupLoop() {}
#endif
#endif

void restartBoard() {
#if SK_8266
  ESP.restart();
#elif SK_SAMD
  NVIC_SystemReset();
#else
  wdt_enable(WDTO_250MS); while (true) {}
#endif
}

// ---- CFG <kind> <pin> <setting> ----
#if SK_8266
// ---- the fermentation log, ESP8266 (OakBarn Brewery, 2026-12-24: "The real issue in my mind is the log"): the same as the ESP32's
// (firmware/ESP32_Skynet: every probe every 15 minutes while the Brain is away, two 256 KB files that take turns, LOG? / LOG CLEAR,
// the clock from CFG TIME kept in two copies that take turns, readings after a power cut marked estimated). Kept in LittleFS (the
// NodeMCU / D1 mini's 2 MB file area), which spreads its writes over the flash.
const unsigned long LOG_EVERY_MS = 15UL * 60UL * 1000UL;
const size_t LOG_HALF = 256UL * 1024UL;
struct LogRec { uint32_t t; uint8_t kind; uint8_t boot; int16_t v; uint8_t id[8]; };
bool fsOk = false;
uint8_t bootNo = 0, logIdx = 0;
uint32_t epochAt = 0; unsigned long millisAt = 0;
bool clockEst = true; int32_t corr = 0; bool haveCorr = false;
unsigned long lastLog = 0, lastSave = 0; bool logging = false;
struct TimeCopy { uint32_t seq, t, check; };
uint32_t timeSeq = 0;
uint32_t timeNow() { return epochAt + (millis() - millisAt) / 1000UL; }
bool fsRead(const char* n, void* b, size_t len) { File f = LittleFS.open(n, "r"); if (!f) return false; bool ok = f.read((uint8_t*)b, len) == len; f.close(); return ok; }
void fsWrite(const char* n, const void* b, size_t len) { File f = LittleFS.open(n, "w"); if (f) { f.write((const uint8_t*)b, len); f.close(); } }
void saveTime() {
  if (!fsOk) return;
  TimeCopy c = { ++timeSeq, timeNow(), 0 }; c.check = c.seq ^ c.t ^ 0x5A5A1234UL;
  fsWrite((timeSeq & 1) ? "/tA" : "/tB", &c, sizeof c);
}
void loadTime() {
  TimeCopy a = {0, 0, 1}, b = {0, 0, 1}, *best = nullptr;
  fsRead("/tA", &a, sizeof a); fsRead("/tB", &b, sizeof b);
  bool okA = a.check == (a.seq ^ a.t ^ 0x5A5A1234UL) && a.seq, okB = b.check == (b.seq ^ b.t ^ 0x5A5A1234UL) && b.seq;
  if (okA) best = &a;
  if (okB && (!best || b.seq > best->seq)) best = &b;
  if (best) { timeSeq = best->seq; epochAt = best->t; millisAt = millis(); }
  clockEst = true;
}
const char* logFile(uint8_t i) { return i ? "/flogB" : "/flogA"; }
void logStart() {
  fsOk = LittleFS.begin();
  if (!fsOk) return;
  fsRead("/boot", &bootNo, 1); bootNo++; fsWrite("/boot", &bootNo, 1);
  fsRead("/flog", &logIdx, 1); logIdx &= 1;
  loadTime();
}
void logWrite(char kind, const uint8_t* id, long v) {
  if (!fsOk) return;
  File f = LittleFS.open(logFile(logIdx), "a");
  if (f && f.size() + sizeof(LogRec) > LOG_HALF) { f.close(); logIdx ^= 1; fsWrite("/flog", &logIdx, 1); f = LittleFS.open(logFile(logIdx), "w"); }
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
void sendLog() {
  uint32_t n = 0;
  for (uint8_t k = 0; k < 2 && fsOk; k++) {
    File f = LittleFS.open(logFile(logIdx ^ 1 ^ k), "r");
    if (!f) continue;
    LogRec r;
    while (f.read((uint8_t*)&r, sizeof r) == sizeof r) {
      bool est = r.kind & 128; char kind = r.kind & 127; uint32_t t = r.t;
      if (est && r.boot == bootNo && haveCorr) { t += corr; est = false; }
      String s = String("LOG ") + t + ' ' + (est ? 1 : 0) + ' ';
      if (kind == 'T') { s += "T "; for (uint8_t b = 0; b < 8; b++) { if (r.id[b] < 16) s += '0'; s += String(r.id[b], HEX); } s.toUpperCase(); s += ' ' + String(r.v / 10.0f, 1); }
      else if (kind == 'R') s += String("RTD ") + r.id[0] + ' ' + (uint16_t)r.v;
      else s += String("TC ") + r.id[0] + ' ' + String(r.v / 10.0f, 1);
      L.println(s); n++;
      if ((n & 31) == 0) delay(2);
    }
    f.close();
  }
  L.print("LOG END "); L.println(n);
}
void clearLog() { if (fsOk) { LittleFS.remove("/flogA"); LittleFS.remove("/flogB"); logIdx = 0; fsWrite("/flog", &logIdx, 1); } haveCorr = false; L.println("LOG CLEARED"); }
void setClock(uint32_t t) {
  if (clockEst && !haveCorr) { corr = (int32_t)(t - timeNow()); haveCorr = true; }
  epochAt = t; millisAt = millis(); clockEst = false; saveTime();
}
#endif

#if SK_M0
// ---- the fermentation log, Feather M0 (OakBarn Brewery, 2026-12-24: "OK that is the plan", the 8-byte reading): the same LOG? /
// LOG CLEAR / CFG TIME lines as the ESP32 and ESP8266, in the chip's own flash above the program (0x20000 to 0x3F000, about 124 KB:
// about 41 days of 4 probes every 15 minutes). One reading = 8 bytes: time (4), tenths of a degree or raw count (2), probe (1: its
// place in the ROM id list, or the chip-select pin), kind + power-up + estimated (1). The ROM ids are kept once, in the first row (up to
// 32), erased only with the whole log. Readings go round in a ring of 256-byte rows (32 readings): the row after the newest is always
// kept empty (erased just before it is reached), which is how the board finds its place after a power cut. The clock: the newest
// reading's time, plus a clock mark every 15 minutes while nothing else is written, so after a power cut the board goes on from it,
// marked estimated. The 1-Wire pins the Brain set last are a mark in the ring too, so the log reads them after a power cut. No fermentor
// hold on this board (Rule 6.3 is the ESP32 and ESP8266). A program grown past 0x20000 turns the log off (checked at start).
const unsigned long LOG_EVERY_MS = 15UL * 60UL * 1000UL;
const uint32_t LOG_TABLE = 0x20000UL, LOG_RING = LOG_TABLE + 256, LOG_END = 0x3F000UL, ROWB = 256, NREC = (LOG_END - LOG_RING) / 8, ROWREC = ROWB / 8;
struct Rec8 { uint32_t t; int16_t v; uint8_t slot; uint8_t f; };   // f: bits 0-2 kind, 3-6 power-up (count mod 16), 7 estimated
const uint8_t K_T = 0, K_R = 1, K_C = 2, K_CLOCK = 3, K_PINS = 4;
FlashClass logFlash(nullptr, 8);
bool fsOk = false;
uint8_t bootNo = 0;
uint32_t logPos = 0;                                     // the next reading's place in the ring
uint32_t epochAt = 0; unsigned long millisAt = 0, lastRecMs = 0;
bool clockEst = true; int32_t corr = 0; bool haveCorr = false;
unsigned long lastLog = 0, lastSave = 0; bool logging = false;
uint8_t owPins[4] = {255, 255, 255, 255};                // the 1-Wire pins kept in the ring (the newest pins mark)
bool owRest[4]; uint8_t owNew[4], nOwNew = 0;
extern uint32_t __etext, __data_start__, __data_end__;
uint32_t timeNow() { return epochAt + (millis() - millisAt) / 1000UL; }
const Rec8* recAt(uint32_t i) { return (const Rec8*)(LOG_RING + i * 8); }
bool recUsed(uint32_t i) { return recAt(i)->t != 0xFFFFFFFFUL || recAt(i)->f != 0xFF; }
void recPut(uint8_t kind, uint8_t slot, long v, uint32_t t) {
  if (!fsOk) return;
  Rec8 r; r.t = t; r.v = (int16_t)constrain(v, -32768L, 32767L); r.slot = slot;
  r.f = (kind & 7) | ((bootNo & 15) << 3) | (clockEst && kind != K_PINS ? 128 : 0);
  logFlash.write((const void*)(LOG_RING + logPos * 8), &r);
  logPos = (logPos + 1) % NREC; lastRecMs = millis();
  if (logPos % ROWREC == 0) logFlash.erase((const void*)(LOG_RING + logPos * 8), ROWB);   // the next row is the oldest: it goes now
}
int romSlot(const uint8_t* rom) {                        // the probe's place in the ROM id list (added if new); -1 = list full
  for (uint8_t i = 0; i < 32; i++) {
    const uint8_t* p = (const uint8_t*)(LOG_TABLE + i * 8);
    if (!memcmp(p, rom, 8)) return i;
    bool empty = true; for (uint8_t b = 0; b < 8; b++) empty &= p[b] == 0xFF;
    if (empty) { uint8_t buf[8]; memcpy(buf, rom, 8); logFlash.write((const void*)p, buf); return i; }
  }
  return -1;
}
void saveTime(bool force = false) {                      // a clock mark, unless a reading was written in the last 15 minutes
  if (force || millis() - lastRecMs > LOG_EVERY_MS - 5000) recPut(K_CLOCK, 255, 0, timeNow());
}
void pinsMark(const uint8_t* l) { memcpy(owPins, l, 4); uint32_t t; memcpy(&t, l, 4); recPut(K_PINS, 254, 0, t); }
void owListSave() {
  uint8_t l[4] = {255, 255, 255, 255}; memcpy(l, owNew, nOwNew);
  if (memcmp(l, owPins, 4)) pinsMark(l);
}
void logStart() {
  fsOk = (uint32_t)&__etext + ((uint32_t)&__data_end__ - (uint32_t)&__data_start__) < LOG_TABLE;
  if (!fsOk) return;
  // the newest reading: a used one with an unused one right after it
  uint32_t newest = NREC; bool any = false;
  for (uint32_t i = 0; i < NREC; i++) if (recUsed(i)) { any = true; if (!recUsed((i + 1) % NREC)) { newest = i; break; } }
  if (any && newest == NREC) {                           // a power cut between a write and the erase ahead: the newest time wins
    uint32_t best = 0; for (uint32_t i = 0; i < NREC; i++) if ((recAt(i)->f & 7) != K_PINS && recAt(i)->t >= best) { best = recAt(i)->t; newest = i; }
    if (newest == NREC) newest = NREC - 1;
  }
  if (!any) { logFlash.erase((const void*)LOG_RING, ROWB); logPos = 0; bootNo = 0; return; }
  logPos = (newest + 1) % NREC;
  if (recUsed(logPos)) {                                 // no empty place after it: the next row is the oldest, it goes now
    logPos = (newest / ROWREC + 1) * ROWREC % NREC; logFlash.erase((const void*)(LOG_RING + logPos * 8), ROWB);
  }
  bootNo = ((recAt(newest)->f >> 3) + 1) & 15;
  bool gotClock = false, gotPins = false;                // the newest time and the newest pins mark, walking back
  for (uint32_t k = 0; k < NREC && !(gotClock && gotPins); k++) {
    uint32_t i = (newest + NREC - k) % NREC; if (!recUsed(i)) break;
    const Rec8* r = recAt(i);
    if (!gotClock && (r->f & 7) != K_PINS) { epochAt = r->t; millisAt = millis(); gotClock = true; }
    if (!gotPins && (r->f & 7) == K_PINS) { memcpy(owPins, &r->t, 4); gotPins = true; }
  }
  clockEst = true;
  if (gotClock) saveTime(true);                          // this power-up's first mark
}
void logWrite(uint8_t kind, uint8_t slot, long v) { if (fsOk && epochAt) recPut(kind, slot, v, timeNow()); }
void logProbes() {
  DeviceAddress a;
  for (uint8_t c = 0; c < nOw; c++) {
    uint8_t n = owProbes[c]->getDeviceCount();
    for (uint8_t i = 0; i < n; i++) { if (!owProbes[c]->getAddress(a, i)) continue; float f = owProbes[c]->getTempF(a); int s = romSlot(a); if (f > -100 && s >= 0) logWrite(K_T, s, lroundf(f * 10.0f)); }
  }
  for (uint8_t i = 0; i < nRtd; i++) { uint16_t raw = rtd[i]->readRTD(); if (rtd[i]->readFault()) { rtd[i]->clearFault(); continue; } logWrite(K_R, rtdCs[i], raw & 0x7FFF); }
  for (uint8_t i = 0; i < nTc; i++) {
    double c; bool bad;
    if (tcs[i].a) { c = tcs[i].a->readThermocoupleTemperature(); bad = tcs[i].a->readFault(); } else { c = tcs[i].b->readCelsius(); bad = isnan(c); }
    if (!bad) logWrite(K_C, tcs[i].cs, lround(c * 10.0));
  }
}
void sendLog() {
  uint32_t n = 0;
  if (fsOk) for (uint32_t k = 0; k < NREC; k++) {       // oldest first: from just after the newest, round to it
    uint32_t i = (logPos + k) % NREC;
    if (!recUsed(i)) continue;
    const Rec8* r = recAt(i); uint8_t kind = r->f & 7; if (kind > K_C) continue;
    bool est = r->f & 128; uint32_t t = r->t;
    if (est && ((r->f >> 3) & 15) == bootNo && haveCorr) { t += corr; est = false; }
    String s = String("LOG ") + t + ' ' + (est ? 1 : 0) + ' ';
    if (kind == K_T) {
      if (r->slot >= 32) continue;
      const uint8_t* rom = (const uint8_t*)(LOG_TABLE + r->slot * 8);
      String id; for (uint8_t b = 0; b < 8; b++) { if (rom[b] < 16) id += '0'; id += String(rom[b], HEX); } id.toUpperCase();
      s += "T "; s += id; s += ' '; s += String(r->v / 10.0f, 1);
    } else if (kind == K_R) s += String("RTD ") + r->slot + ' ' + (uint16_t)r->v;
    else s += String("TC ") + r->slot + ' ' + String(r->v / 10.0f, 1);
    L.println(s); n++;
    if ((n & 31) == 0) delay(2);
  }
  L.print("LOG END "); L.println(n);
}
void clearLog() {
  if (fsOk) {
    uint8_t keep[4]; memcpy(keep, owPins, 4);
    logFlash.erase((const void*)LOG_TABLE, LOG_END - LOG_TABLE); logPos = 0;
    if (keep[0] != 255) pinsMark(keep);                  // the 1-Wire pins and the clock are kept
    if (epochAt) saveTime(true);
  }
  haveCorr = false; L.println("LOG CLEARED");
}
void setClock(uint32_t t) {
  if (clockEst && !haveCorr) { corr = (int32_t)(t - timeNow()); haveCorr = true; }
  epochAt = t; millisAt = millis(); clockEst = false; saveTime(true);
}
void owDropRest() {
  for (int i = nOw - 1; i >= 0; i--) if (owRest[i]) {
    delete owProbes[i]; delete owBus[i]; setBit(taken, owPin[i], false); pinMode(owPin[i], INPUT);
    for (uint8_t j = i; j + 1 < nOw; j++) { owBus[j] = owBus[j + 1]; owProbes[j] = owProbes[j + 1]; owPin[j] = owPin[j + 1]; owRest[j] = owRest[j + 1]; }
    nOw--;
  }
}
uint8_t owRestore() {                                    // the Brain went quiet: the 1-Wire pins it set last read again (none after a power cut)
  uint8_t n = 0;
  for (uint8_t k = 0; k < 4; k++) {
    uint8_t pin = owPins[k]; if (pin == 255 || !canPin(pin)) continue;
    uint8_t i = 0; while (i < nOw && owPin[i] != pin) i++;
    if (i < nOw) { n++; continue; }
    if (isTaken(pin) || nOw >= 4) continue;
    owBus[i] = new OneWire(pin); owProbes[i] = new DallasTemperature(owBus[i]); owProbes[i]->begin();
    owProbes[i]->setWaitForConversion(false); owPin[i] = pin; owRest[i] = true; nOw++; setBit(taken, pin, true); n++;
  }
  return n;
}
#endif

#if SK_8266
// ---- the fermentor hold, ESP8266 only (Rule 6.3, its Fermentation exception; OakBarn Brewery, 2026-12-24: "Can the 8266 do the same
// with power loss (continue with last until reconnected)"): the same CFG HOLD lines and the same rules as the ESP32 firmware
// (firmware/ESP32_Skynet, see there). Kept in flash after the board's own settings, with its own mark.
struct Hold { int8_t ow, heat, cool, idx; uint8_t rom[8]; int16_t sp, hAt, cAt; uint16_t hDelay, cDelay, change, hMin, cMin; };
struct HoldStore { uint32_t magic; Hold h[4]; uint8_t set[4]; uint8_t owl[4]; };   // owl: the 1-Wire pins (255 = none), so the log and the hold read them after a power cut
const uint32_t HOLD_MAGIC = 0x534B4832UL;               // "SKH2"
struct HoldRun { bool h, c, hRan, cRan; unsigned long hOn, hOff, cOn, cOff; };
HoldStore H; HoldRun hrun[4]; bool holding = false; bool owRest[4];
void holdSave() { EEPROM.put(sizeof(Saved), H); EEPROM.commit(); }
void holdLoad() { EEPROM.get(sizeof(Saved), H); if (H.magic != HOLD_MAGIC) { memset(&H, 0, sizeof H); H.magic = HOLD_MAGIC; memset(H.owl, 255, 4); } }
int owAttach(int pin, bool rest = true) {                // rest: made by the board itself (no Brain yet), dropped when the Brain sets up
  uint8_t i = 0; while (i < nOw && owPin[i] != pin) i++;
  if (i < nOw) { if (!rest) owRest[i] = false; return i; }
  if (nOw >= 4) return -1;
  owBus[i] = new OneWire(pin); owProbes[i] = new DallasTemperature(owBus[i]); owProbes[i]->begin();
  owProbes[i]->setWaitForConversion(false); owPin[i] = pin; owRest[i] = rest; nOw++; setBit(taken, pin, true);
  return i;
}
void owDropRest() {                                      // the Brain is setting up: a bus the board made by itself goes (the Brain sends its own)
  for (int i = nOw - 1; i >= 0; i--) if (owRest[i]) {
    delete owProbes[i]; delete owBus[i]; setBit(taken, owPin[i], false); pinMode(owPin[i], INPUT);
    for (uint8_t j = i; j + 1 < nOw; j++) { owBus[j] = owBus[j + 1]; owProbes[j] = owProbes[j + 1]; owPin[j] = owPin[j + 1]; owRest[j] = owRest[j + 1]; }
    nOw--;
  }
}
uint8_t owNew[4]; uint8_t nOwNew = 0;                    // the 1-Wire pins the Brain has sent since its CFG WD (the start of each set-up)
void owListSave() { uint8_t l[4]; memset(l, 255, 4); memcpy(l, owNew, nOwNew); if (memcmp(l, H.owl, 4)) { memcpy(H.owl, l, 4); holdSave(); } }
uint8_t owRestore() { uint8_t n = 0; for (uint8_t i = 0; i < 4; i++) if (H.owl[i] != 255 && canPin(H.owl[i]) && !isTaken(H.owl[i]) && owAttach(H.owl[i]) >= 0) n++; return n; }
void holdPin(int p, bool on) { if (p >= 0) writeOut(p, on != getBit(S.inv, p)); }
void holdOutputs(uint8_t i, bool h, bool c) {
  HoldRun& r = hrun[i]; unsigned long now = millis();
  if (r.h != h) { r.h = h; if (h) { r.hOn = now; r.hRan = true; } else r.hOff = now; holdPin(H.h[i].heat, h); }
  if (r.c != c) { r.c = c; if (c) { r.cOn = now; r.cRan = true; } else r.cOff = now; holdPin(H.h[i].cool, c); }
}
void holdStart() {
  unsigned long now = millis(); uint8_t n = 0;
  for (uint8_t i = 0; i < 4; i++) {
    if (!H.set[i]) continue;
    Hold& h = H.h[i];
    if (owAttach(h.ow) < 0) continue;
    for (int p : {(int)h.heat, (int)h.cool}) if (p >= 0 && canPin(p)) { pinMode(p, OUTPUT); setBit(S.outs, p, true); setBit(taken, p, true); holdPin(p, false); }
    hrun[i] = {false, false, false, false, 0, now, 0, now};
    n++;
  }
  if (n) { holding = true; L.print("HOLDING ON "); L.println(n); }
}
void holdStop() {
  if (!holding) return;
  holding = false;
  for (uint8_t i = 0; i < 4; i++) if (H.set[i]) { holdPin(H.h[i].heat, false); holdPin(H.h[i].cool, false); hrun[i].h = hrun[i].c = false; }
  L.println("HOLDING OFF");
}
void holdStep() {
  unsigned long now = millis();
  for (uint8_t i = 0; i < 4; i++) {
    if (!H.set[i]) continue;
    Hold& h = H.h[i]; HoldRun& r = hrun[i];
    int c = owAttach(h.ow); float f = -999;
    if (c >= 0) {
      DeviceAddress a;
      if (h.idx >= 0) { if (owProbes[c]->getAddress(a, h.idx)) f = owProbes[c]->getTempF(a); }
      else f = owProbes[c]->getTempF(h.rom);
    }
    if (f < -40 || f > 150) { holdOutputs(i, false, false); continue; }   // no reading, unplugged (-196.6) or nonsense (a DS18B20's 185 °F power-on value): both Off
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
void holdConfig(int slot, const String& v) {
  if (slot < 0 || slot > 3) { L.println("ERR CFG HOLD: slot 0 to 3"); return; }
  if (v.equalsIgnoreCase("OFF")) {
    if (H.set[slot]) { if (holding) { holdPin(H.h[slot].heat, false); holdPin(H.h[slot].cool, false); } H.set[slot] = 0; holdSave(); }
    L.print("HOLD "); L.print(slot); L.println(" OFF");
    return;
  }
  String t[13]; uint8_t n = 0; int from = 0;
  while (n < 13 && from <= (int)v.length()) { int sp = v.indexOf(' ', from); if (sp < 0) sp = v.length(); if (sp > from) t[n++] = v.substring(from, sp); from = sp + 1; }
  if (n != 13) { L.println("ERR CFG HOLD: 13 values after the slot"); return; }
  Hold h; memset(&h, 0, sizeof h);
  h.ow = t[0].toInt(); h.heat = t[2].toInt(); h.cool = t[3].toInt(); h.idx = -1;
  if (t[1].startsWith("#")) h.idx = constrain(t[1].substring(1).toInt(), 0, 63);
  else if (!hexRom(t[1], h.rom)) { L.println("ERR CFG HOLD: the probe's ROM id is 16 hex digits (or #index)"); return; }
  if (!claim(h.ow, "a 1-Wire bus")) return;
  for (int p : {(int)h.heat, (int)h.cool}) if (p >= 0 && !claim(p, "a fermentor output")) return;
  if (h.heat < 0 && h.cool < 0) { L.println("ERR CFG HOLD: no heat and no cool output"); return; }
  if (h.heat >= 0 && h.heat == h.cool) { L.println("ERR CFG HOLD: heat and cool on the same pin"); return; }
  h.sp = t[4].toInt(); h.hAt = t[5].toInt(); h.cAt = t[6].toInt();
  h.hDelay = t[7].toInt(); h.cDelay = t[8].toInt(); h.change = t[9].toInt(); h.hMin = t[10].toInt(); h.cMin = t[11].toInt();
  if (!H.set[slot] || memcmp(&h, &H.h[slot], sizeof h)) { H.h[slot] = h; H.set[slot] = 1; holdSave(); }
  L.print("HOLD "); L.print(slot); L.println(" SET");
}
#else
void holdStart() {} void holdStop() {} void holdStep() {} void holdLoad() {}
bool holding = false;
#endif

// CFG KEEP <hex> (2027-01-02, first found on an ESP32: a pin stayed at its old Device's level after the Device moved, because the board
// still remembered it): bit n = pin n, every output pin the Brain has a Device on. Every other output the board remembers is forgotten with
// its Invert, and rests as an input with no pull-up, as the chip is at power-up, so nothing wired to it is driven. A held fermentor's pins
// (ESP8266) are kept; D4 on an Ethernet shield goes back to keeping the SD slot unselected. Answers KEEP <how many were forgotten>.
bool keptForHold(int p) {
#if SK_8266
  for (uint8_t i = 0; i < 4; i++) if (H.set[i] && (H.h[i].heat == p || H.h[i].cool == p)) return true;
#endif
  return false;
}
bool otherJob(int p) {
  for (uint8_t i = 0; i < nIn; i++) if (inp[i].pin == p) return true;
  for (uint8_t i = 0; i < nOw; i++) if (owPin[i] == p) return true;
  for (uint8_t i = 0; i < nFlow; i++) if (flowPin[i] == p) return true;
  return false;
}
void keepOnly(String hex) {
  hex.trim();
  uint8_t keep[12] = {0}; int n = hex.length();
  if (!n) { L.println("ERR CFG KEEP: no pins"); return; }
  for (int i = 0; i < n; i++) {
    char c = hex[n - 1 - i];
    int d = (c >= '0' && c <= '9') ? c - '0' : (c >= 'a' && c <= 'f') ? c - 'a' + 10 : (c >= 'A' && c <= 'F') ? c - 'A' + 10 : -1;
    if (d < 0) { L.println("ERR CFG KEEP: hex digits only"); return; }
    for (int b = 0; b < 4; b++) if (d & (1 << b)) setBit(keep, 4 * i + b, true);
  }
  int gone = 0; bool changed = false;
  for (int p = 0; p < MAX_PIN; p++) {
    if (getBit(keep, p) || keptForHold(p)) continue;
    if (getBit(S.outs, p) || getBit(S.pwms, p)) {
      if (getBit(S.pwms, p)) analogWrite(p, 0);
      if (!otherJob(p)) { pinMode(p, INPUT); setBit(taken, p, false); }
      setBit(S.outs, p, false); setBit(S.pwms, p, false); gone++; changed = true;
#if !SK_M0
      if (p == 4 && S.useEth) { pinMode(4, OUTPUT); digitalWrite(4, HIGH); }   // the SD slot stays unselected (SD cards are not used)
#endif
    }
    if (getBit(S.inv, p)) { setBit(S.inv, p, false); changed = true; }
  }
  if (changed) save();
  L.print("KEEP "); L.println(gone);
}

void configure(const String& kind, int pin, const String& v) {
  if (kind == "HOLD") {
#if SK_8266
    holdConfig(pin, v);
#else
    L.println("ERR CFG HOLD: only an ESP8266 or an ESP32 holds a fermentor by itself (Rule 6.3)");
#endif
    return;
  }
  if (kind == "WD") {
    watchdogMs = constrain(pin, 3, 600) * 1000UL;
#if SK_8266 || SK_M0
    owDropRest(); nOwNew = 0; owListSave();               // the Brain's set-up starts: its 1-Wire pins come next
#endif
    return;
  }
  if (kind == "INV") { if (canPin(pin)) { bool was = getBit(S.inv, pin); setBit(S.inv, pin, v == "1"); if (was != (v == "1")) save(); } return; }   // CFG INV <pin> <0|1>: Active Low
  if (kind == "TIME") {                                  // CFG TIME <Unix seconds>: the fermentation log's clock (ESP8266; the others keep no log)
#if SK_8266 || SK_M0
    if (pin > 0) setClock((uint32_t)pin);
#endif
    return;
  }
  if (kind == "DI") {                                    // CFG DI <pin> <PULLUP|NOPULL> <ms>
    if (!claim(pin, "an input")) return;
    uint8_t i = 0; while (i < nIn && inp[i].pin != pin) i++;
    if (i == nIn && busy(pin, "an input")) return;
    pinMode(pin, v.startsWith("NOPULL") ? INPUT : INPUT_PULLUP);
    if (i == nIn) { if (nIn >= 24) { L.println("ERR too many inputs (24 at most)"); return; } inp[nIn++] = {(uint8_t)pin, -1, -1, 0, 20}; }
    int sp = v.indexOf(' '); if (sp > 0) inp[i].debounce = constrain(v.substring(sp + 1).toInt(), 0, 5000);
    setBit(taken, pin, true);
    return;
  }
  if (kind == "FLOW") {                                  // CFG FLOW <pin> S
    if (!claim(pin, "a flow meter")) return;
    for (uint8_t i = 0; i < nFlow; i++) if (flowPin[i] == pin) return;
    if (busy(pin, "a flow meter")) return;
    if (digitalPinToInterrupt(pin) == NOT_AN_INTERRUPT) { L.print("ERR pin "); L.print(pin); L.println(" cannot count pulses (no interrupt on it), so it cannot be a flow meter"); return; }
    if (nFlow >= 8) { L.println("ERR too many flow meters (8 at most)"); return; }
    pinMode(pin, INPUT_PULLUP);
    flowPin[nFlow] = pin; pulses[nFlow] = 0;
    attachInterrupt(digitalPinToInterrupt(pin), FLOW_ISR[nFlow], FALLING);
    nFlow++; setBit(taken, pin, true);
    return;
  }
  if (kind == "OW") {                                    // CFG OW <pin> <9-12 bits>
    if (!claim(pin, "a 1-Wire bus")) return;
    uint8_t i = 0; while (i < nOw && owPin[i] != pin) i++;
    if (i == nOw) {
      if (busy(pin, "a 1-Wire bus")) return;
      if (nOw >= 4) { L.println("ERR too many 1-Wire circuits (4 at most)"); return; }
      owBus[i] = new OneWire(pin); owProbes[i] = new DallasTemperature(owBus[i]); owProbes[i]->begin();
      owProbes[i]->setWaitForConversion(false); owPin[i] = pin; nOw++; setBit(taken, pin, true);
    }
    owProbes[i]->setResolution(constrain(v.toInt(), 9, 12));
#if SK_8266 || SK_M0
    owRest[i] = false;
    if (nOwNew < 4) { bool have = false; for (uint8_t j = 0; j < nOwNew; j++) have |= owNew[j] == pin; if (!have) { owNew[nOwNew++] = pin; owListSave(); } }
#endif
    return;
  }
  if (kind == "RTD") {                                   // CFG RTD <select pin> <2|3|4>
    if (!claim(pin, "an RTD select pin")) return;
    uint8_t i = 0; while (i < nRtd && rtdCs[i] != pin) i++;
    if (i == nRtd) {
      if (busy(pin, "an RTD select pin")) return;
      if (nRtd >= 6) { L.println("ERR too many RTD boards (6 at most)"); return; }
      spiStart(); rtd[i] = newRtd(pin); rtdCs[i] = pin; nRtd++; setBit(taken, pin, true);
    }
    rtd[i]->begin(v == "4" ? MAX31865_4WIRE : v == "2" ? MAX31865_2WIRE : MAX31865_3WIRE);
    return;
  }
  if (kind == "TC") {                                    // CFG TC <select pin> <K|J|T|N|E|R|S|B>: a MAX31856 if it answers, else a MAX31855 (K only)
    if (!claim(pin, "a thermocouple select pin")) return;
    const char* names = "BEJKNRST";
    const char* at = v.length() ? strchr(names, v.charAt(0)) : nullptr;
    if (!at) { L.print("ERR thermocouple type "); L.println(v); return; }
    uint8_t i = 0; while (i < nTc && tcs[i].cs != pin) i++;
    if (i == nTc) {
      if (busy(pin, "a thermocouple select pin")) return;
      if (nTc >= 6) { L.println("ERR too many thermocouple boards (6 at most)"); return; }
      spiStart(); tcs[i].cs = pin; tcs[i].a = nullptr; tcs[i].b = nullptr; nTc++; setBit(taken, pin, true);
      Adafruit_MAX31856* a = newTc56(pin); a->begin(); a->setThermocoupleType(MAX31856_TCTYPE_K);
      if (a->getThermocoupleType() == MAX31856_TCTYPE_K) { a->setConversionMode(MAX31856_CONTINUOUS); tcs[i].a = a; }
      else { delete a; tcs[i].b = newTc55(pin); tcs[i].b->begin(); }
    }
    if (tcs[i].a) tcs[i].a->setThermocoupleType((max31856_thermocoupletype_t)(at - names));
    else if (v.charAt(0) != 'K') L.println("ERR MAX31855 boards are type K only");
    return;
  }
  if (kind == "HX") {                                    // CFG HX <DT pin> <SCK pin>: an HX711 load-cell board (a Scale)
    int sck = v.toInt();
    for (uint8_t i = 0; i < nHx; i++) if (hxDt[i] == pin) return;
    if (!claim(pin, "an HX711 DT pin") || !claim(sck, "an HX711 SCK pin")) return;      // one SCK may clock several boards (one Scale)
    if (busy(pin, "an HX711 DT pin")) return;
    if (nHx >= 4) { L.println("ERR too many HX711 boards (4 at most)"); return; }
    hx[nHx].begin(pin, sck); hxDt[nHx] = pin; hxSum[nHx] = 0; hxN[nHx] = 0; nHx++;
    setBit(taken, pin, true); setBit(taken, sck, true);
    return;
  }
  if (kind == "ADS") {                                   // CFG ADS 0 S: an ADS1115 16-bit analog board on the I2C pins, address 0x48
    if (adsOn) return;
    Wire.begin();
    adsOn = ads.begin();
    if (!adsOn) { L.println("ERR ADS1115 not found on I2C"); return; }
    ads.setGain(GAIN_TWOTHIRDS);                         // 0-6.144 V, so 5 V sensors fit
#if SK_MEGA
    setBit(taken, 20, true); setBit(taken, 21, true);
#elif SK_8266
    setBit(taken, 4, true); setBit(taken, 5, true);
#elif SK_M0
    setBit(taken, 20, true); setBit(taken, 21, true);
#endif
    return;
  }
  if (kind == "STEP" || kind == "STEP4") { setupMotor(kind == "STEP4", pin, v); return; }
  if (kind == "HOME") {                                  // CFG HOME <step pin> <switch pin> <flags: 1 = HIGH when hit, 2 = at the + end>
    int i = findMotor(pin); if (i < 0) { L.print("ERR stepper "); L.print(pin); L.println(" not set up (no CFG STEP)"); return; }
    long hp = argN(v, 0), f = argN(v, 1);
    if (hp < 0 || !claim(hp, "a home switch")) return;
    if (motor[i].homePin != hp && busy(hp, "a home switch")) return;
    motor[i].homePin = hp; motor[i].homeHigh = f & 1; motor[i].homeDir = (f & 2) ? 1 : -1;
    pinMode(hp, INPUT_PULLUP); setBit(taken, hp, true);
    return;
  }
  L.print("ERR CFG "); L.print(kind); L.println(": unknown");
}

// ---- commands ----
unsigned long lastRx = 0, lastReport = 0, lastFast = 0, lastTemp = 0;
bool tempRequested = false, watchdogTripped = false;
void hello() {
  L.print("HELLO "); L.print(deviceName); L.print(' '); L.println(FIRMWARE);
#if SK_ETH || SK_WIFI
  L.println(netText());
#endif
  reportInputs(); reportFast();
#if SK_ETH
  checkSd(true);
#endif
}
unsigned long usbLines = 0, netLines = 0, *linesNow = &usbLines;
void handle(String cmd) {
  cmd.trim();
  if (!cmd.length()) return;
  lastRx = millis();
  if (watchdogTripped) { watchdogTripped = false; holdStop(); L.println("ERR watchdog cleared"); }
  if (cmd == "PING") return;
  if (cmd.startsWith("CFG KEEP ")) { keepOnly(cmd.substring(9)); return; }
  if (cmd.startsWith("SYNC ")) { L.print("SYNC "); L.print(cmd.substring(5)); L.print(' '); L.println(*linesNow - 1); *linesNow = 0; return; }   // SYNC <n> -> SYNC <n> <lines since the last SYNC>
  if (cmd == "HELLO") { hello(); return; }
#if SK_ETH || SK_WIFI
  if (cmd == "NET") { L.println(netText()); return; }
#endif
#if SK_8266 || SK_M0
  if (cmd == "LOG?") { sendLog(); return; }
  if (cmd == "LOG CLEAR") { clearLog(); return; }
#else
  if (cmd == "LOG?") { L.println("LOG END 0"); return; }       // no fermentation log on the Mega and Grand Central
#endif
  if (cmd == "LOG CLEAR") { L.println("LOG CLEARED"); return; }
  if (cmd.startsWith("CFG BOARD ")) {                    // CFG BOARD <board>: the Interface's Board must be this one
    String b = cmd.substring(10); b.trim();
    if (!b.equalsIgnoreCase(CHIP)) { L.print("ERR CFG BOARD "); L.print(b); L.print(": this firmware is for the "); L.print(CHIP); L.println(", so pick that Board on the Interface"); }
    return;
  }
#if SK_ETH
  if (cmd.startsWith("ETHIP")) { ethCommand(cmd.substring(5)); return; }
#else
  if (cmd.startsWith("ETHIP")) { L.println("ETHIP FAIL this board has no Ethernet"); return; }
#endif
  int s1 = cmd.indexOf(' '), s2 = cmd.indexOf(' ', s1 + 1);
  String op = s1 < 0 ? cmd : cmd.substring(0, s1);
#if SK_M0 || SK_WSHIELD
  if (cmd == "WIFIFW?") { wifiFwCommand(); return; }
#else
  if (cmd == "WIFIFW?") { L.println("WIFIFW NONE"); return; }
#endif
#if SK_WIFI
#if SK_WSHIELD
  if (cmd == "WIFI OFF") { S.ssid[0] = 0; S.pass[0] = 0; save(); L.println("WIFI OK OFF (USB only; restart the board to free D5, D7 and D10)"); return; }
#endif
  if (op == "WIFI") {                                    // WIFI <name hex> <password hex> [fixed address]
    int s3 = cmd.indexOf(' ', s2 + 1);
    String ssid = fromHex(cmd.substring(s1 + 1, s2 < 0 ? cmd.length() : s2));
    String pass = s2 < 0 ? "" : fromHex(cmd.substring(s2 + 1, s3 < 0 ? cmd.length() : s3));
    String fixed = s3 < 0 ? "" : cmd.substring(s3 + 1), why;
    fixed.trim();
    if (!ssid.length()) { L.println("WIFI FAIL no WiFi name"); return; }
    if (noWifiChip) { L.println("WIFI FAIL this board has no WiFi chip (a Feather M0 without WiFi): it works over USB"); return; }
#if SK_WSHIELD
    if (S.useEth) { L.println("WIFI FAIL the Ethernet shield is set and uses D10 too (send ETHIP OFF first)"); return; }
    if (!wifiOn) {
#if SK_MEGA
      const int WS_PINS[] = {10, 7, 5, 50, 51, 52};
#else
      const int WS_PINS[] = {10, 7, 5};
#endif
      for (int p : WS_PINS) if (isTaken(p) || getBit(S.outs, p) || getBit(S.pwms, p)) { L.print("WIFI FAIL pin "); L.print(p); L.println(" has a Device: the WiFi shield needs it (move that Device first)"); return; }
      WiFi.setPins(10, 7, 5, -1);
      if (WiFi.status() == WL_NO_SHIELD) { L.println("WIFI FAIL no WiFi shield found (D10, D7, D5)"); return; }
      wifiOn = true; wifiServer.begin(); udp.begin(FIND_PORT);
    }
#endif
    if (joinWifi(ssid, pass, fixed, why)) { L.print("WIFI OK "); L.println(wifiIpText()); if (setupMode) { delay(300); restartBoard(); } }
    else { L.print("WIFI FAIL "); L.println(why); }
    return;
  }
#else
  if (op == "WIFI") { L.println("WIFI FAIL this board has no WiFi"); return; }
#endif
  if (op == "DO" || op == "PWM" || op == "AO") {         // DO <pin> <0|1>, PWM <pin> <0-255>, AO <pin> <0-1000>
    int pin = cmd.substring(s1 + 1, s2).toInt(); long v = cmd.substring(s2 + 1).toInt();
    if (!claim(pin, "an output")) return;
    bool mine = getBit(S.outs, pin) || getBit(S.pwms, pin);
    if (isTaken(pin) && !mine) { busy(pin, "an output"); return; }
    if (op == "DO") {
      if (getBit(S.pwms, pin)) { analogWrite(pin, 0); setBit(S.pwms, pin, false); save(); }
      if (!getBit(S.outs, pin)) { writeOut(pin, v == 1); pinMode(pin, OUTPUT); setBit(S.outs, pin, true); save(); }
      writeOut(pin, v == 1);
      say("DO", pin, v == 1 ? 1 : 0);
    } else {
      bool pwm = op == "PWM";
      if (getBit(S.outs, pin)) { setBit(S.outs, pin, false); save(); }
      if (!getBit(S.pwms, pin)) { pinMode(pin, OUTPUT); setBit(S.pwms, pin, true); save(); }
      v = constrain(v, 0, pwm ? 255 : 1000);
      analogWrite(pin, pwm ? v : v * 255 / 1000);
      say(pwm ? "PWM" : "AO", pin, v);
    }
    setBit(taken, pin, true);
    return;
  }
  if (op == "CFG") {
    int s3 = cmd.indexOf(' ', s2 + 1);
    configure(cmd.substring(s1 + 1, s2), cmd.substring(s2 + 1, s3 < 0 ? cmd.length() : s3).toInt(), s3 < 0 ? String("") : cmd.substring(s3 + 1));
    return;
  }
  if (op == "GO" || op == "RUN" || op == "STOP" || op == "ZERO" || op == "HOME" || op == "EN") { motorCommand(op, cmd.substring(s1 + 1)); return; }
  L.print("ERR unknown command: "); L.println(cmd);
}

String usbLine, netLine;
// SYNC <n>: the Brain asks how many lines reached this board since its last SYNC, and sends everything again when some were lost
// (a USB-serial link drops bytes when they come faster than the board reads them; the Brain paces its lines too)
void readLink(Stream& s, String& buf, unsigned long& lines) {
  while (s.available()) {
    char c = s.read();
    if (c == '\n') { if (buf.length()) { lines++; linesNow = &lines; } handle(buf); buf = ""; }
    else if (c != '\r' && buf.length() < 200) buf += c;
  }
}

void setup() {
  load();
  holdLoad();
#if SK_8266 || SK_M0
  logStart();                                            // the fermentation log and its clock
#endif
  for (int p = 0; p < MAX_PIN; p++) {                    // outputs used before: Off at once, at their real Off level
    if (getBit(S.outs, p) && canPin(p)) { pinOff(p); pinMode(p, OUTPUT); pinOff(p); setBit(taken, p, true); }
    if (getBit(S.pwms, p) && canPin(p)) { pinMode(p, OUTPUT); analogWrite(p, 0); setBit(taken, p, true); }
  }
#if SK_8266
  Serial.setRxBufferSize(1024);                          // room for the Brain's lines while the loop is busy (the Mega's is set when it is built)
#endif
  Serial.begin(115200);
  char id[8]; snprintf(id, sizeof id, "%02X%02X", S.id[0], S.id[1]);
  deviceName = String(PREFIX) + '-' + id;
#if SK_ETH
  startEth();
#endif
#if SK_WIFI
  startWifi();
#if !SK_WSHIELD
  wifiServer.begin(); udp.begin(FIND_PORT);
#endif
  wifiSince = millis();
#if !SK_WSHIELD
  if (!S.ssid[0]) startSetupMode();                      // (a WiFi shield never makes the Skynet-Setup WiFi: it is set over USB)
#endif
#endif
  lastRx = millis();
}

void loop() {
#if SK_ETH
  if (ethOn) {
    EthernetClient c = ethServer.accept();               // newest connection wins
    if (c) { if (ethClient) ethClient.stop(); ethClient = c; netLine = ""; }
    if (ethClient && ethClient.connected()) readLink(ethClient, netLine, netLines);
    if (!S.ethStatic) Ethernet.maintain();
    int n = eudp.parsePacket();
    if (n > 0) { char b[16] = {0}; eudp.read(b, sizeof b - 1); if (!strncmp(b, "SKYNET?", 7)) { eudp.beginPacket(eudp.remoteIP(), eudp.remotePort()); eudp.print("SKYNET " + deviceName + ' ' + ethIpText() + ' ' + FIRMWARE); eudp.endPacket(); } }
  }
#endif
#if SK_WIFI
  if (wifiOn) {
#if SK_8266
  if (wifiServer.hasClient()) { if (wifiClient && wifiClient.connected()) wifiClient.stop(); wifiClient = wifiServer.accept(); wifiClient.setNoDelay(true); netLine = ""; }
#else
  WiFiClient c = wifiServer.available();
  if (c && c != wifiClient) { if (wifiClient) wifiClient.stop(); wifiClient = c; netLine = ""; }
#endif
  if (wifiClient && wifiClient.connected()) readLink(wifiClient, netLine, netLines);
  if (setupMode) setupLoop();
  else if (wifiUp()) wifiSince = millis();
#if !SK_WSHIELD
  else if (millis() - wifiSince > 120000) startSetupMode();     // no WiFi for 2 minutes: offer the setup WiFi too
#endif
  if (!setupMode) {
    int n = udp.parsePacket();
    if (n > 0) { char b[16] = {0}; udp.read(b, sizeof b - 1); if (!strncmp(b, "SKYNET?", 7)) { udp.beginPacket(udp.remoteIP(), udp.remotePort()); udp.print("SKYNET " + deviceName + ' ' + ipText() + ' ' + FIRMWARE); udp.endPacket(); } }
  }
  }
#endif
  readLink(Serial, usbLine, usbLines);
  unsigned long now = millis();
  if (!watchdogTripped && now - lastRx > watchdogMs) { allOff(); watchdogTripped = true; L.println("ERR watchdog: no messages, all outputs OFF"); holdStart(); }   // ESP8266: a held fermentor goes on (Rule 6.3)
#if SK_8266 || SK_M0
  static bool wasTripped = false;                        // the Brain just went quiet: the 1-Wire pins it last set read again (after a power
  if (watchdogTripped && !wasTripped && owRestore()) { logging = true; lastLog = now - LOG_EVERY_MS + 5000; }   // cut the board has none), first log in 5 s
  wasTripped = watchdogTripped;
  if (watchdogTripped && (!logging || now - lastLog >= LOG_EVERY_MS)) { logging = true; lastLog = now; logProbes(); }   // the Brain is away: log
  if (!watchdogTripped) logging = false;
  if (epochAt && now - lastSave >= LOG_EVERY_MS) { lastSave = now; saveTime(); }
#endif
  for (uint8_t i = 0; i < nIn; i++) {
    int v = digitalRead(inp[i].pin) == LOW ? 1 : 0;
    if (v != inp[i].cand) { inp[i].cand = v; inp[i].since = now; }
    else if (v != inp[i].last && now - inp[i].since >= inp[i].debounce) { inp[i].last = v; say("DI", inp[i].pin, v); }
  }
  runMotors();
  for (uint8_t i = 0; i < nHx; i++) if (hx[i].is_ready()) { hxSum[i] += hx[i].read(); hxN[i]++; }   // about 10 readings a second, never waits
  if (now - lastReport > 5000) { lastReport = now; reportInputs(); }
  if (now - lastFast > 1000) { lastFast = now; reportFast(); }
#if SK_ETH
  if (now - lastSd > 10000) { lastSd = now; checkSd(false); }
#endif
  if (!tempRequested && now - lastTemp > 2000) { for (uint8_t c = 0; c < nOw; c++) owProbes[c]->requestTemperatures(); tempRequested = true; lastTemp = now; }
  if (tempRequested && now - lastTemp > 800) { sendTemps(); if (holding) holdStep(); tempRequested = false; }
#if SK_8266
  yield();
#endif
}
