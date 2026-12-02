/**
 * Arduino 内核桩 —— 仅用于离线验证「生成的 C++ 语法是否成立」。
 * 不参与运行，只提供同名符号让 g++ 能过语法检查。
 */
#pragma once
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>

#define HIGH 0x1
#define LOW  0x0
#define INPUT 0x0
#define OUTPUT 0x1
#define INPUT_PULLUP 0x2

/* 极简 String：只为让生成的代码能通过语法检查，不追求行为完整 */
struct String {
  std::string s;
  String() {}
  String(const char* c) : s(c ? c : "") {}
  String(char c) : s(1, c) {}
  String(int v) : s(std::to_string(v)) {}
  String(unsigned int v) : s(std::to_string(v)) {}
  String(long v) : s(std::to_string(v)) {}
  String(unsigned long v) : s(std::to_string(v)) {}
  String(float v) : s(std::to_string(v)) {}
  String(double v) : s(std::to_string(v)) {}
  const char* c_str() const { return s.c_str(); }
  unsigned int length() const { return (unsigned int)s.size(); }
  String operator+(const String& o) const { return String((s + o.s).c_str()); }
  String& operator+=(char c) { s.push_back(c); return *this; }
  String& operator+=(const String& o) { s += o.s; return *this; }
};

inline unsigned long millis() { return 0; }

#define constrain(amt, low, high) ((amt) < (low) ? (low) : ((amt) > (high) ? (high) : (amt)))
#define min(a, b) ((a) < (b) ? (a) : (b))
#define max(a, b) ((a) > (b) ? (a) : (b))

inline void pinMode(int, int) {}
inline void digitalWrite(int, int) {}
inline int  digitalRead(int) { return 0; }
inline int  analogRead(int) { return 0; }
inline void analogWrite(int, int) {}
inline void delay(unsigned long) {}
inline void delayMicroseconds(unsigned int) {}
inline void tone(int, int) {}
inline void noTone(int) {}

inline long map(long x, long in_min, long in_max, long out_min, long out_max) {
  return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
}

inline long random(long howbig) { return 0; }
inline long random(long howsmall, long howbig) { return howsmall; }

struct SerialStub {
  void begin(long) {}
  void begin(long, int) {}
  int available() { return 0; }
  int read() { return -1; }
  void flush() {}

  void print(const char*) {}
  void print(const String&) {}
  void print(char) {}
  void print(int) {}
  void print(unsigned int) {}
  void print(long) {}
  void print(unsigned long) {}
  void print(double) {}

  void println() {}
  void println(const char*) {}
  void println(const String&) {}
  void println(char) {}
  void println(int) {}
  void println(unsigned int) {}
  void println(long) {}
  void println(unsigned long) {}
  void println(double) {}
};

static SerialStub Serial;
