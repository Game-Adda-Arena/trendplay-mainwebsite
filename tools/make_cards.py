"""Builds all 52 Jackaroo card faces on the TRENDPLAY card frames.
Usage: python3 make_cards.py <icons_root> <out_dir>
<icons_root>/games/jackaroo must contain the jk-*.png icons and jk-frame-{red,black,special}.png
Edit CARD_RULES (caption, badge icon, special) and re-run to regenerate every card."""
import sys, os
from PIL import Image, ImageDraw, ImageFont

ICONS, OUT = sys.argv[1], sys.argv[2]
J = os.path.join(ICONS,'games/jackaroo')
FONT = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
OW, OH = 480, 720                     # output size
RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
SUITS = ['hearts','diamonds','clubs','spades']
INK  = {'hearts':'#E11D74','diamonds':'#E11D74','clubs':'#4C1D95','spades':'#4C1D95'}
EDGE = {'hearts':'#FF2EA6','diamonds':'#FF2EA6','clubs':'#00E5FF','spades':'#00E5FF'}
# rank: (caption, badge icon or None, special card?)
CARD_RULES = {
 'A':('1 / 11 OR NEW STONE','jk-new-stone',True), '2':('MOVE 2 OR NEW STONE','jk-new-stone',True),
 '3':('MOVE 3',None,False), '4':('MOVE 4 BACKWARD','jk-back4',True),
 '5':('MOVE ANY STONE 5','jk-any-stone',True), '6':('MOVE 6',None,False),
 '7':('SPLIT 7 STEPS','jk-split7',True), '8':('MOVE 8',None,False), '9':('MOVE 9',None,False),
 '10':('MOVE 10 OR DISCARD CARD','jk-discard',True), 'J':('SWAP STONES','jk-swap',True),
 'Q':('DISCARD OPPONENT CARD','jk-discard',True), 'K':('MOVE 13 + KILL OR NEW STONE','jk-fx-kill',True)}
FACE = {'A':'jk-face-ace','J':'jk-face-jack','Q':'jk-face-queen','K':'jk-face-king'}
FW, FH = 1024, 1536

def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def F(sz): return ImageFont.truetype(FONT, sz)
def icon(name, inner=True):
    im = Image.open(os.path.join(J,name+'.png')).convert('RGBA')
    return im.crop((40,40,472,472)) if inner else im
def rmask(size, r):
    m = Image.new('L',size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,size[0]-1,size[1]-1),r,fill=255); return m

def suit_shape(suit, size, color):
    s = size*4; im = Image.new('RGBA',(s,s),(0,0,0,0)); d = ImageDraw.Draw(im); c = rgb(color)+(255,)
    if suit=='hearts':
        r=s*0.26; d.ellipse((s*0.08,s*0.12,s*0.08+2*r,s*0.12+2*r),fill=c); d.ellipse((s*0.92-2*r,s*0.12,s*0.92,s*0.12+2*r),fill=c)
        d.polygon([(s*0.1,s*0.5),(s*0.9,s*0.5),(s*0.5,s*0.92)],fill=c)
    elif suit=='diamonds':
        d.polygon([(s*0.5,s*0.05),(s*0.86,s*0.5),(s*0.5,s*0.95),(s*0.14,s*0.5)],fill=c)
    elif suit=='clubs':
        r=s*0.2
        for cx,cy in ((0.5,0.27),(0.28,0.56),(0.72,0.56)): d.ellipse((s*cx-r,s*cy-r,s*cx+r,s*cy+r),fill=c)
        d.polygon([(s*0.5,s*0.5),(s*0.38,s*0.94),(s*0.62,s*0.94)],fill=c)
    else:
        r=s*0.26; d.ellipse((s*0.08,s*0.38,s*0.08+2*r,s*0.38+2*r),fill=c); d.ellipse((s*0.92-2*r,s*0.38,s*0.92,s*0.38+2*r),fill=c)
        d.polygon([(s*0.5,s*0.04),(s*0.1,s*0.62),(s*0.9,s*0.62)],fill=c); d.polygon([(s*0.5,s*0.55),(s*0.36,s*0.95),(s*0.64,s*0.95)],fill=c)
    return im.resize((size,size), Image.LANCZOS)

FRAMES = {k: Image.open(os.path.join(J,f'jk-frame-{k}.png')).convert('RGBA') for k in ('red','black','special')}

def build(rank, suit):
    caption, badge, special = CARD_RULES[rank]
    frame = 'special' if special else ('red' if suit in ('hearts','diamonds') else 'black')
    card = FRAMES[frame].copy(); d = ImageDraw.Draw(card)
    ink, edge = INK[suit], EDGE[suit]
    # corner index: top-left and rotated bottom-right (kept clear of the gold corner ornaments)
    idx = Image.new('RGBA',(190,360),(0,0,0,0)); idd = ImageDraw.Draw(idx)
    f = F(170 if len(rank)==1 else 130); tw = idd.textlength(rank,font=f)
    idd.text(((190-tw)/2, 0 if len(rank)==1 else 22), rank, font=f, fill=rgb(ink)+(255,))
    idx.alpha_composite(suit_shape(suit,112,ink),(39,225))
    card.alpha_composite(idx,(58,176))
    card.alpha_composite(idx.rotate(180),(FW-58-190,FH-176-360))
    # picture window
    ww = 560; wx = (FW-ww)//2; wy = 350
    d.rounded_rectangle((wx-10,wy-10,wx+ww+10,wy+ww+10),58,fill=rgb(edge)+(255,))
    art = icon(FACE.get(rank,'jk-suit-'+suit)).resize((ww,ww),Image.LANCZOS)
    card.paste(art,(wx,wy),rmask((ww,ww),50))
    if rank in FACE:   # suit chip so the suit is clear on face cards
        chip = Image.new('RGBA',(120,120),(0,0,0,0)); ImageDraw.Draw(chip).ellipse((0,0,119,119),fill=rgb(ink)+(255,))
        chip.alpha_composite(suit_shape(suit,78,'#FFFFFF'),(21,21)); card.alpha_composite(chip,(wx+ww-130,wy+ww-130))
    # rule badge + caption
    cf = F(54)
    if ' OR ' in caption: a,b = caption.split(' OR '); lines=[a,'OR '+b]
    else:
        lines=[caption]
        if d.textlength(caption,font=cf) > 500:
            w=caption.split(); m=len(w)//2; lines=[' '.join(w[:m]),' '.join(w[m:])]
    y = wy+ww+36
    if badge:
        b = icon(badge,inner=False).resize((190,190),Image.LANCZOS); card.alpha_composite(b,((FW-190)//2,y)); y += 200
    else:
        y += 70
    for ln in lines:
        tw = d.textlength(ln,font=cf); d.text(((FW-tw)/2,y),ln,font=cf,fill=rgb('#4C1D95')+(255,)); y += 72
    return card.resize((OW,OH),Image.LANCZOS)

os.makedirs(OUT,exist_ok=True); n=0
for suit in SUITS:
    for rank in RANKS:
        build(rank,suit).convert('RGB').save(os.path.join(OUT,f'card-{rank}-{suit}.webp'),quality=92,method=6); n+=1
print(n,'cards')
