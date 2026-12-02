/* 本文件由 build/gen-boards.js 自动生成，请勿手改。
 * 新增板卡：在 boards/ 下放一个 json，然后执行 npm run gen:boards
 */
window.BF_BOARDS = [
  {
    "id": "esp32-devkit",
    "name": "ESP32 DevKit V1",
    "vendor": "Espressif",
    "language": "cpp",
    "fqbn": "esp32:esp32:esp32",
    "core": "esp32:esp32",
    "coreIndexUrl": "https://espressif.github.io/arduino-esp32/package_esp32_index.json",
    "uploadBaud": 921600,
    "monitorBaud": 115200,
    "clockMhz": 240,
    "flashMb": 4,
    "pins": {
      "digital": [
        "2",
        "4",
        "5",
        "12",
        "13",
        "14",
        "15",
        "16",
        "17",
        "18",
        "19",
        "21",
        "22",
        "23",
        "25",
        "26",
        "27",
        "32",
        "33",
        "34",
        "35",
        "36",
        "39"
      ],
      "analog": [
        "32",
        "33",
        "34",
        "35",
        "36",
        "39"
      ],
      "inputOnly": [
        "34",
        "35",
        "36",
        "39"
      ],
      "touch": [
        "2",
        "4",
        "12",
        "13",
        "14",
        "15",
        "27",
        "32",
        "33"
      ],
      "dac": [
        "25",
        "26"
      ]
    },
    "constants": {
      "HIGH": "HIGH",
      "LOW": "LOW",
      "INPUT": "INPUT",
      "OUTPUT": "OUTPUT",
      "INPUT_PULLUP": "INPUT_PULLUP"
    },
    "features": [
      "wifi",
      "ble",
      "adc12",
      "ledc"
    ],
    "categories": [
      "setup",
      "io",
      "serial",
      "network",
      "mqtt",
      "control",
      "logic",
      "math",
      "text",
      "variables"
    ],
    "notes": "GPIO34-39 仅可输入；ADC2 与 WiFi 共存时不可用，建议优先使用 GPIO32/33/34/35/36/39。",
    "pinLabel": "GPIO"
  },
  {
    "id": "uno",
    "name": "Arduino Uno",
    "vendor": "Arduino",
    "language": "cpp",
    "fqbn": "arduino:avr:uno",
    "core": "arduino:avr",
    "coreIndexUrl": "https://downloads.arduino.cc/packages/package_index.json",
    "uploadBaud": 115200,
    "monitorBaud": 9600,
    "clockMhz": 16,
    "flashMb": 0.032,
    "pins": {
      "digital": [
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "10",
        "11",
        "12",
        "13"
      ],
      "analog": [
        "A0",
        "A1",
        "A2",
        "A3",
        "A4",
        "A5"
      ],
      "inputOnly": [],
      "touch": [],
      "dac": []
    },
    "constants": {
      "HIGH": "HIGH",
      "LOW": "LOW",
      "INPUT": "INPUT",
      "OUTPUT": "OUTPUT",
      "INPUT_PULLUP": "INPUT_PULLUP"
    },
    "features": [
      "adc10",
      "pwm8bit"
    ],
    "categories": [
      "setup",
      "io",
      "serial",
      "control",
      "logic",
      "math",
      "text",
      "variables"
    ],
    "notes": "GPIO0/1 被串口占用，请勿使用。",
    "pinLabel": "D"
  }
];
