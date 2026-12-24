// Host stand-ins for the Feather M0 log block (test/m0log.test.js): flash is real memory mapped at the M0's addresses,
// writes only clear bits and erases set a 256-byte row to 0xFF, like the SAMD21's flash.
#include <cstdint>
#include <cstring>
#include <cmath>
#include <string>
#include <cstdio>
#include <algorithm>
#include <cctype>
#define HEX 16
#define INPUT 0
unsigned long fakeMs = 0; unsigned long millis() { return fakeMs; } void delay(int) {}
template <class T, class A, class B> T constrain(T v, A a, B b) { return v < a ? a : v > b ? b : v; }
void pinMode(int, int) {}
struct String {
  std::string s;
  String() {} String(const char* c) : s(c) {} String(const std::string& x) : s(x) {}
  String(char c) : s(1, c) {} String(int v) : s(std::to_string(v)) {} String(unsigned v) : s(std::to_string(v)) {}
  String(long v) : s(std::to_string(v)) {} String(unsigned long v) : s(std::to_string(v)) {}
  String(int v, int base) { char b[16]; snprintf(b, 16, base == 16 ? "%x" : "%d", v); s = b; }
  String(unsigned char v, int base) : String((int)v, base) {}
  String(float v, int d) { char b[32]; snprintf(b, 32, "%.*f", d, v); s = b; }
  String& operator+=(const String& o) { s += o.s; return *this; }
  String& operator+=(const char* o) { s += o; return *this; }
  String& operator+=(char o) { s += o; return *this; }
  void toUpperCase() { for (auto& c : s) c = toupper(c); }
};
String operator+(String a, const String& b) { a.s += b.s; return a; }
String operator+(String a, const char* b) { a.s += b; return a; }
String operator+(String a, char b) { a.s += b; return a; }
String operator+(String a, int b) { a.s += std::to_string(b); return a; }
String operator+(String a, unsigned b) { a.s += std::to_string(b); return a; }
String operator+(String a, unsigned long b) { a.s += std::to_string(b); return a; }
std::string out;
struct Out { void println(const String& x) { out += x.s + "\n"; } void print(const String& x) { out += x.s; }
  void println(uint32_t v) { out += std::to_string(v) + "\n"; } } L;
struct FlashClass {
  uint32_t n; FlashClass(const void*, uint32_t size) : n(size) {}
  void write(const volatile void* p, const void* d) { uint8_t* q = (uint8_t*)p; const uint8_t* s = (const uint8_t*)d; for (uint32_t i = 0; i < n; i++) q[i] &= s[i]; writes++; }
  void erase(const volatile void* p, uint32_t size) { uintptr_t a = (uintptr_t)p & ~255UL; for (uintptr_t e = (uintptr_t)p + size; a < e; a += 256) { memset((void*)a, 0xFF, 256); erases++; } }
  static inline uint32_t writes = 0, erases = 0;
};
typedef uint8_t DeviceAddress[8];
struct OneWire;
struct DallasTemperature { DallasTemperature(OneWire*) {} void begin() {} void setWaitForConversion(bool) {} uint8_t getDeviceCount() { return 0; } bool getAddress(uint8_t*, int) { return false; } float getTempF(uint8_t*) { return 0; } };
struct Adafruit_MAX31865 { uint16_t readRTD() { return 0; } uint8_t readFault() { return 0; } void clearFault() {} };
struct Adafruit_MAX31856 { double readThermocoupleTemperature() { return 0; } uint8_t readFault() { return 0; } };
struct Adafruit_MAX31855 { double readCelsius() { return 0; } };
struct OneWire { OneWire(int) {} };
using std::isnan;
struct TcBoard { uint8_t cs; Adafruit_MAX31856* a; Adafruit_MAX31855* b; };
OneWire* owBus[4]; DallasTemperature* owProbes[4]; uint8_t owPin[4]; uint8_t nOw = 0;
Adafruit_MAX31865* rtd[6]; uint8_t rtdCs[6]; uint8_t nRtd = 0; TcBoard tcs[4]; uint8_t nTc = 0;
uint8_t taken[32];
void setBit(uint8_t*, int, bool) {} bool canPin(int) { return true; } bool isTaken(int) { return false; }
uint32_t __etext = 0, __data_start__ = 0, __data_end__ = 0;   // the program's end: 0 here, so the log is on
