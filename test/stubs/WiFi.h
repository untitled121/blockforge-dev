/**
 * WiFi.h 桩 —— 仅用于离线验证生成代码的语法形状。
 * 与 ESP32 Arduino Core 的公开接口签名保持一致。
 */
#pragma once

#define WIFI_STA 1
#define WL_CONNECTED 3

struct IPAddress {
  String toString() const { return String("0.0.0.0"); }
};

struct WiFiClass {
  void mode(int) {}
  void begin(const char*, const char*) {}
  int status() { return WL_CONNECTED; }
  IPAddress localIP() { return IPAddress(); }
  int RSSI() { return -60; }
};

static WiFiClass WiFi;
