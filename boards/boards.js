/* 本文件由 build/gen-boards.js 自动生成，请勿手改。
 * 新增板卡：在 boards/ 下放一个 json，然后执行 npm run gen:boards
 */
window.BF_BOARDS = [
  {
    "id": "esp32s3-car",
    "name": "ESP32-S3 竞赛小车 (MicroPython)",
    "vendor": "Team",
    "runtime": "micropython",
    "firmwareProfile": "car-motor-v1",
    "language": "python",
    "pins": {
      "digital": [
        "2",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "10",
        "11",
        "12",
        "13",
        "14",
        "15",
        "16",
        "17",
        "18",
        "21",
        "33",
        "34",
        "35",
        "36",
        "37",
        "38",
        "39",
        "40",
        "41",
        "42",
        "45",
        "46",
        "47",
        "48"
      ],
      "analog": [],
      "inputOnly": [
        "34",
        "35",
        "36",
        "39"
      ],
      "touch": [],
      "dac": []
    },
    "constants": {},
    "features": [
      "motor",
      "encoder",
      "line",
      "color",
      "oled"
    ],
    "categories": [
      "car_structure",
      "car_motion",
      "car_motor",
      "car_line",
      "car_input",
      "car_led",
      "car_sound",
      "car_sense",
      "car_color",
      "car_oled",
      "car_debug",
      "control",
      "logic",
      "math",
      "text",
      "variables"
    ],
    "upload": {
      "entry": "main.py",
      "syncBoardLibs": false
    },
    "pinLabel": "GPIO",
    "notes": "需已刷入伙伴提供的 MicroPython 固件。USB 19/20 勿作普通 GPIO。见 docs/firmware-contract.md"
  }
];
