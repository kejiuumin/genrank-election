# 링크 미리보기 이미지(1200x630)를 만든다: python tools/og.py
from PIL import Image, ImageDraw, ImageFont
W, H = 1200, 630
BG, HOT, GOLD, TEXT, DIM, PANEL = '#08112a', '#ff5a36', '#ffd43b', '#eef2ff', '#9aa8cc', '#101c3d'
B = 'C:/Windows/Fonts/malgunbd.ttf'
R = 'C:/Windows/Fonts/malgun.ttf'
f = lambda p, s: ImageFont.truetype(p, s)
im = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(im)
d.rectangle([0, 0, W, 12], fill=HOT)
d.rounded_rectangle([70, 60, 150, 116], 10, fill=HOT)
d.text((84, 62), 'AI', font=f(B, 40), fill='white')
d.text((170, 66), 'AI 추천 총선 개표방송', font=f(B, 40), fill=TEXT)
d.text((70, 170), 'AI한테 “뭐가 제일 좋아?” 물었더니,', font=f(B, 58), fill=TEXT)
d.text((70, 250), '투표소마다 당선자가 달랐다', font=f(B, 70), fill=GOLD)
# 의석 막대
seats = [('GPT', 25, '#3b5bdb'), ('네이버 브리핑', 23, '#03c75a'), ('Claude', 19, '#d9480f'), ('Gemini', 16, '#7950f2'), ('구글', 9, '#1098ad'), ('AI탭', 8, '#2b8a3e')]
x, y, total = 70, 390, W - 140
for name, s, c in seats:
    w = total * s / 100 - 4
    d.rounded_rectangle([x, y, x + w, y + 84], 8, fill=c)
    d.text((x + 12, y + 8), str(s), font=f(B, 34), fill='white')
    if w > 70:
        d.text((x + 12, y + 50), name, font=f(R, 20), fill='white')
    x += w + 4
d.text((70, 510), '선거인단 100석 · 매주 일요일 밤 AI 6곳 개표 · 지방선거 지도 · 선거제도 시뮬레이터', font=f(R, 26), fill=DIM)
d.rectangle([0, H - 64, W, H], fill=PANEL)
d.text((70, H - 50), '출처: GenRank.com', font=f(B, 26), fill=TEXT)
d.text((W - 70, H - 50), 'kejiuumin.github.io/genrank-election', font=f(B, 26), fill=TEXT, anchor='ra')
im.save('public/og.png', optimize=True)
print('ok')
