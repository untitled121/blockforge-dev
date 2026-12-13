# -*- coding: utf-8 -*-
"""生成 BlockForge 应用图标：蓝色圆角方块 + 白色积木块（带顶部凸起 tab）。"""
from PIL import Image, ImageDraw

S = 1024  # 超采样画布，最后缩放抗锯齿

def build():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 1) 背景：亮蓝圆角方块
    m = int(S * 0.035)
    d.rounded_rectangle([m, m, S - m, S - m], radius=int(S * 0.22), fill=(47, 164, 224, 255))

    # 底部叠加一层渐深蓝色，做出轻微纵向渐变
    grad = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    gd.rounded_rectangle([m, m, S - m, S - m], radius=int(S * 0.22), fill=(18, 120, 180, 110))
    # 只保留下半部分：用透明→深蓝的竖直渐变 mask
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    for y in range(S):
        # y 越大越不透明（底部更深）
        alpha = int(90 * (y / S) ** 1.4)
        md.line([(0, y), (S, y)], fill=alpha)
    img = Image.composite(grad, img, mask)
    d = ImageDraw.Draw(img)

    # 2) 白色积木主体
    cx = S // 2
    bw = int(S * 0.50)
    bh = int(S * 0.33)
    body_top = int(S * 0.47)
    body = [cx - bw // 2, body_top, cx + bw // 2, body_top + bh]
    d.rounded_rectangle(body, radius=int(S * 0.055), fill=(255, 255, 255, 255))

    # 3) 顶部凸起 tab（Blockly 积木连接头）
    tw = int(S * 0.26)
    th = int(S * 0.13)
    tab = [cx - tw // 2, body_top - th, cx + tw // 2, body_top + int(S * 0.02)]
    d.rounded_rectangle(tab, radius=int(S * 0.05), fill=(255, 255, 255, 255))

    # 4) 主体中央：浅蓝参数凹槽（积木文字槽）
    sw = int(S * 0.30)
    sh = int(S * 0.10)
    sy = body_top + (bh - sh) // 2
    slot = [cx - sw // 2, sy, cx + sw // 2, sy + sh]
    d.rounded_rectangle(slot, radius=int(S * 0.035), fill=(47, 164, 224, 90))

    # 5) tab 上的连接小圆点
    r = int(S * 0.030)
    d.ellipse([cx - r, body_top - th // 2 - r, cx + r, body_top - th // 2 + r], fill=(47, 164, 224, 255))

    return img


if __name__ == '__main__':
    import os
    big = build()
    os.makedirs('build', exist_ok=True)
    # 256 PNG
    png = big.resize((256, 256), Image.LANCZOS)
    png.save('build/icon.png')
    # 多尺寸 ICO
    big.save('build/icon.ico', format='ICO',
             sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print('已生成 build/icon.png (256) 与 build/icon.ico (多尺寸)')
