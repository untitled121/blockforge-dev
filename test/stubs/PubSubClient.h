/**
 * PubSubClient.h 桩 —— 仅用于离线验证生成代码的语法形状。
 * 签名与 knolleary/pubsubclient 2.8 保持一致。
 */
#pragma once

struct WiFiClient {};

struct PubSubClient {
  PubSubClient(WiFiClient&) {}
  PubSubClient& setServer(const char*, uint16_t) { return *this; }
  PubSubClient& setCallback(void (*)(char*, uint8_t*, unsigned int)) { return *this; }
  bool connect(const char*) { return true; }
  bool connect(const char*, const char*, const char*) { return true; }
  bool connected() { return true; }
  bool publish(const char*, const char*) { return true; }
  bool subscribe(const char*) { return true; }
  bool loop() { return true; }
};
