"""Montagem com fechamento persuasivo: clip + gancho + cartão final grande com botão pulsante.
build2(key, clip, foto, crop, hook, headline, sub, out, cta='TOQUE NO CARRINHO LARANJA', detalhe='Veja os detalhes no link do produto')"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def run(c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-1500:]); sys.exit(1)
def tf(p, s):
    open(p, 'w', encoding='utf-8').write(s); return p
def fit(draw, text, maxw, size, minsize=30):
    while size > minsize:
        f = ImageFont.truetype(FB, size)
        if draw.textlength(text, font=f) <= maxw: return f
        size -= 2
    return ImageFont.truetype(FB, minsize)
def card(foto, crop, headline, sub, detalhe, path_card, path_btn, cta):
    W, H = 1080, 1920
    cx, cy, cw, ch = map(int, crop.split(':'))
    # fundo: degradê quente escuro
    bg = Image.new('RGB', (W, H))
    px = bg.load()
    for y in range(H):
        t = y / H
        c = (int(46 - 28 * t), int(28 - 17 * t), int(18 - 10 * t))
        for x in range(W): px[x, y] = c
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((60, 380, 1020, 1280), fill=(255, 122, 0, 95))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    bg = Image.alpha_composite(bg.convert('RGBA'), glow)
    d = ImageDraw.Draw(bg)
    # título e subtítulo
    f1 = fit(d, headline, 960, 80); w1 = d.textlength(headline, font=f1)
    d.text(((W - w1) / 2, 150), headline, font=f1, fill=(255, 255, 255, 255))
    f2 = fit(d, sub, 960, 46); w2 = d.textlength(sub, font=f2)
    d.text(((W - w2) / 2, 150 + f1.size + 26), sub, font=f2, fill=(255, 210, 122, 255))
    # foto grande em cartão claro
    ph = Image.open(foto).convert('RGB').crop((cx, cy, cx + cw, cy + ch))
    maxw, maxh = 960, 880
    s = min(maxw / ph.width, maxh / ph.height)
    ph = ph.resize((int(ph.width * s), int(ph.height * s)), Image.LANCZOS)
    pad = 22
    cw2, ch2 = ph.width + 2 * pad, ph.height + 2 * pad
    x0 = (W - cw2) // 2; y0 = 440 + (880 - ph.height) // 2 - 40
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((x0 + 6, y0 + 18, x0 + cw2 + 6, y0 + ch2 + 18), 36, fill=(0, 0, 0, 150))
    bg = Image.alpha_composite(bg, sh.filter(ImageFilter.GaussianBlur(26)))
    d = ImageDraw.Draw(bg)
    d.rounded_rectangle((x0, y0, x0 + cw2, y0 + ch2), 34, fill=(252, 249, 244, 255))
    bg.alpha_composite(ph.convert('RGBA'), (x0 + pad, y0 + pad))
    # setas indicando o carrinho
    for i, yy in enumerate((1655, 1700, 1745)):
        a = 255 - i * 55
        d.polygon([(500, yy), (580, yy), (540, yy + 34)], fill=(255, 122, 0, a))
    f3 = fit(d, detalhe, 940, 38); w3 = d.textlength(detalhe, font=f3)
    d.text(((W - w3) / 2, 1792), detalhe, font=f3, fill=(255, 255, 255, 215))
    bg.convert('RGB').save(path_card)
    # botão (PNG com alfa) com ícone de carrinho
    bw, bh = 960, 150
    b = Image.new('RGBA', (bw, bh), (0, 0, 0, 0)); bd = ImageDraw.Draw(b)
    bd.rounded_rectangle((0, 0, bw, bh), 75, fill=(255, 122, 0, 255), outline=(255, 255, 255, 255), width=6)
    ox, oy = 62, 44
    bd.line([(ox, oy), (ox + 18, oy), (ox + 32, oy + 46)], fill='white', width=8, joint='curve')
    bd.polygon([(ox + 22, oy + 12), (ox + 78, oy + 12), (ox + 68, oy + 46), (ox + 34, oy + 46)], fill='white')
    bd.ellipse((ox + 30, oy + 56, ox + 46, oy + 72), fill='white'); bd.ellipse((ox + 58, oy + 56, ox + 74, oy + 72), fill='white')
    fc = fit(bd, cta, bw - 220, 54, 30); wc = bd.textlength(cta, font=fc)
    bd.text((170 + (bw - 170 - 40 - wc) / 2, (bh - fc.size) / 2 - 6), cta, font=fc, fill=(255, 255, 255, 255))
    b.save(path_btn)
def build2(key, clip, foto, crop, hook, headline, sub, out, cta='TOQUE NO CARRINHO LARANJA', detalhe='Veja os detalhes no link do produto', dur=4.5):
    os.makedirs(out, exist_ok=True)
    pc, pb = f'{key}_card.png', f'{key}_btn.png'
    card(foto, crop, headline, sub, detalhe, pc, pb, cta)
    wm = tf(f'{key}_wm.txt', 'Conteúdo gerado por IA')
    h = hook.split('|'); vf2 = 'scale=1080:1920:flags=lanczos,fps=30'
    for j, l in enumerate(h):
        p = tf(f'{key}_h{j}.txt', l)
        vf2 += f",drawtext=textfile={p}:expansion=none:fontfile={FB}:fontsize=64:fontcolor=white:borderw=6:bordercolor=black@0.85:x=(w-text_w)/2:y=h*0.30+{j*84}:enable='lt(t,1.2)'"
    vf2 += f",drawtext=textfile={wm}:expansion=none:fontfile={FB}:fontsize=26:fontcolor=white@0.85:borderw=3:bordercolor=black@0.6:x=w*0.04:y=h*0.90,format=yuv420p"
    run(['ffmpeg', '-v', 'error', '-y', '-i', clip, '-vf', vf2, '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-ar', '44100', '-ac', '2', f'{key}_a.mp4'])
    fr = int(dur * 30)
    fc = (f"[0:v]zoompan=z='1+0.0005*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s=1080x1920:fps=30[bg];"
          f"[1:v]format=rgba,scale=w='960*(1+0.04*sin(9*t))':h=-1:eval=frame[bt];"
          f"[bg][bt]overlay=x='(W-w)/2':y='1560-h/2':eval=frame:format=auto,"
          f"drawtext=textfile={wm}:expansion=none:fontfile={FB}:fontsize=26:fontcolor=white@0.85:x=w*0.04:y=h*0.90,"
          f"fade=t=in:st=0:d=0.2,format=yuv420p[v]")
    run(['ffmpeg', '-v', 'error', '-y', '-i', pc, '-loop', '1', '-i', pb, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', str(dur),
         '-filter_complex', fc, '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-shortest', f'{key}_b.mp4'])
    tf(f'{key}_list.txt', f"file '{key}_a.mp4'\nfile '{key}_b.mp4'\n")
    run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{key}_list.txt', '-c', 'copy', f'{out}/{key}.mp4'])
    run(['ffmpeg', '-v', 'error', '-y', '-ss', '0.5', '-i', f'{out}/{key}.mp4', '-frames:v', '1', f'{out}/{key}_capa.png'])
