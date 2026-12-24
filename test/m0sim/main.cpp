// Runs the Feather M0 log block from firmware/Skynet_Board/Skynet_Board.cpp on the host (test/m0log.test.js puts it in block.inc).
#include <sys/mman.h>
#include <cassert>
#include "host.h"
#include "block.inc"
int count(const char* w) { int n = 0; for (size_t p = out.find(w); p != std::string::npos; p = out.find(w, p + 1)) n++; return n; }
void powerCut() { fakeMs = 0; epochAt = 0; logPos = 0; bootNo = 0; memset(owPins, 255, 4); haveCorr = false; clockEst = true; lastRecMs = 0; logStart(); }
int main() {
  void* m = mmap((void*)0x20000, 0x1F000, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE, -1, 0);
  if (m != (void*)0x20000) { printf("SKIP no fixed map\n"); return 0; }
  memset(m, 0xFF, 0x1F000);
  logStart(); assert(fsOk && logPos == 0);
  out.clear(); sendLog(); assert(out == "LOG END 0\n");
  setClock(1798000000UL);                                // CFG TIME
  nOwNew = 1; owNew[0] = 6; owListSave();               // CFG OW 6
  uint8_t rom[8] = {0x28, 0xAA, 1, 2, 3, 4, 5, 0x9F};
  int s = romSlot(rom); assert(s == 0 && romSlot(rom) == 0);
  for (int i = 0; i < 10; i++) { fakeMs += 900000; logWrite(K_T, s, 685 + i); }
  out.clear(); sendLog(); assert(count("LOG ") == 11 && out.find("LOG 1798000900 0 T 28AA01020304059F 68.5\n") == 0);
  // power cut: the place, the clock, the 1-Wire pins and the power-up number come back from flash
  uint32_t pos = logPos; uint32_t t0 = timeNow(); powerCut();
  assert(logPos == pos + 1 && epochAt == t0 && owPins[0] == 6 && owPins[1] == 255 && bootNo == 1 && clockEst);
  logWrite(K_T, s, 700); out.clear(); sendLog(); assert(out.find(" 1 T 28AA01020304059F 70.0\n") != std::string::npos);   // estimated
  fakeMs += 60000; setClock(t0 + 3600 + 60);              // the Brain is back: this power-up's readings are corrected
  out.clear(); sendLog(); assert(out.find(std::string("LOG ") + std::to_string(t0 + 3600) + " 0 T 28AA01020304059F 70.0") != std::string::npos);
  // a full ring: goes round, keeps the newest, the row after the newest is empty, the power cut finds it again
  for (uint32_t i = 0; i < NREC * 2 + 77; i++) { fakeMs += 1000; logWrite(K_T, s, i % 1000); }
  assert(!recUsed(logPos) && recUsed((logPos + NREC - 1) % NREC));
  out.clear(); sendLog(); int n = count("LOG ") - 1; assert(n >= (int)(NREC - ROWREC - 1) && n < (int)NREC);
  pos = logPos; powerCut(); assert(logPos == (pos + 1) % NREC);   // the power-up's clock mark is the one more
  // a power cut between the write and the erase ahead: no empty slot; the newest time wins
  for (uint32_t i = 0; i < NREC; i++) if (!recUsed(i)) { Rec8 r{1, 0, 0, K_T}; FlashClass(nullptr, 8).write((void*)(LOG_RING + i * 8), &r); }
  powerCut(); assert(fsOk && !recUsed(logPos) && logPos % ROWREC == 1 && epochAt > 1798000000UL);
  // LOG CLEAR keeps the clock and the 1-Wire pins
  owPins[0] = 6; clearLog(); out.clear(); sendLog(); assert(out == "LOG END 0\n");
  memset(owPins, 255, 4); powerCut(); assert(owPins[0] == 6 && epochAt);
  // a clock mark only when nothing was written for 15 minutes; the wear stays low
  logWrite(K_T, s, 650); uint32_t w = FlashClass::writes; fakeMs += 60000; saveTime(); assert(FlashClass::writes == w);
  fakeMs += LOG_EVERY_MS; saveTime(); assert(FlashClass::writes == w + 1);
  printf("m0 log sim ok (%u readings, %u erases)\n", NREC, FlashClass::erases);
  return 0;
}
