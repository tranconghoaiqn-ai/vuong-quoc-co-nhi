"""Draws the app icons (a white pawn friend with a gold crown on a sky disc). Run: python tools/make-icons.py"""
import os, sys
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(__file__), "..", "app", "icons")
os.makedirs(OUT, exist_ok=True)
INK, SKY, SKY2, SUN, GRASS, BODY, BLUSH = (43,47,91), (127,208,255), (223,245,255), (255,201,60), (88,192,106), (255,241,214), (255,125,156)

def art(size, maskable):
    S = 1024
    im = Image.new("RGBA", (S, S), (0,0,0,0)); d = ImageDraw.Draw(im)
    # background: full bleed for maskable, rounded square otherwise
    for y in range(S):
        t = y / S; c = tuple(int(SKY[i]*(1-t) + SKY2[i]*t) for i in range(3))
        d.line([(0,y),(S,y)], fill=c+(255,))
    if not maskable:
        m = Image.new("L", (S,S), 0); ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1], radius=220, fill=255); im.putalpha(m)
    k = .78 if maskable else 1.0   # keep the drawing inside the maskable safe zone
    def X(v): return S/2 + (v - S/2) * k
    def box(a,b,c,e): return [X(a), X(b), X(c), X(e)]
    d.ellipse(box(140,700,884,940), fill=GRASS+(255,))                       # grass island
    d.ellipse(box(190,690,834,800), fill=(122,214,124,255))
    d.ellipse(box(330,640,694,760), fill=(0,0,0,40))                         # shadow
    d.polygon([(X(300),X(700)),(X(724),X(700)),(X(640),X(600)),(X(384),X(600))], fill=BODY+(255,), outline=INK+(255,))
    d.rounded_rectangle(box(290,680,734,740), radius=int(26*k), fill=BODY+(255,), outline=INK+(255,), width=int(12*k))
    d.rounded_rectangle(box(400,450,624,620), radius=int(40*k), fill=BODY+(255,), outline=INK+(255,), width=int(12*k))
    d.ellipse(box(352,230,672,550), fill=BODY+(255,), outline=INK+(255,), width=int(12*k))  # head
    for sx in (-1,1):
        cx = 512 + sx*62
        d.ellipse(box(cx-24,370,cx+24,430), fill=INK+(255,))                 # eyes
        d.ellipse(box(cx-8,378,cx+8,394), fill=(255,255,255,255))
        bx = 512 + sx*110
        d.ellipse(box(bx-30,430,bx+30,460), fill=BLUSH+(200,))               # cheeks
    d.arc(box(472,420,552,480), 20, 160, fill=INK+(255,), width=int(10*k))  # smile
    crown = [(380,250),(380,150),(440,205),(512,120),(584,205),(644,150),(644,250)]
    d.polygon([(X(a),X(b)) for a,b in crown], fill=SUN+(255,), outline=(201,143,10,255))
    for cx in (380,512,644): d.ellipse(box(cx-22, (150 if cx!=512 else 120)-22, cx+22, (150 if cx!=512 else 120)+22), fill=(255,93,122,255))
    return im

for name, size, mask in [("icon-192.png",192,False),("icon-512.png",512,False),("icon-maskable-512.png",512,True),("apple-touch-icon.png",180,True),("favicon-32.png",32,False)]:
    art(size, mask).resize((size,size), Image.LANCZOS).save(os.path.join(OUT, name))
print("icons written to", os.path.abspath(OUT))
