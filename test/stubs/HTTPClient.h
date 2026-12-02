/**
 * HTTPClient.h 桩 —— 仅用于离线验证生成代码的语法形状。
 */
#pragma once

struct HTTPClient {
  void begin(const String&) {}
  int GET() { return 200; }
  String getString() { return String(""); }
  void addHeader(const char*, const char*) {}
  int POST(const String&) { return 200; }
  void end() {}
};
