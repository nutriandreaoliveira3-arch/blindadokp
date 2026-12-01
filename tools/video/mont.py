"""Monta 1 vídeo de suplemento: clip de 8 s + fechamento com foto real. Uso: mont.py key clip foto crop(x:y:w:h) bg hook1|hook2 close1|close2|close3"""
import os, subprocess, sys
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def run(c):
    r=subprocess.run(c,capture_output=True,text=True)
    if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
def tf(p,s): open(p,'w',encoding='utf-8').write(s); return p
def build(key,clip,foto,crop,bg,hook,close,dark=False,out='.'):
    fg='#f4f1ec' if not dark else '#101010'; tc='#222222' if not dark else '#ffffff'
    cx,cy,cw,ch=map(int,crop.split(':'))
    # 1) canvas do fechamento com a foto real
    sc=min(700/cw,1080/ch)
    W,H=int(cw*sc),int(ch*sc)
    lines=close.split('|')
    vf=(f"[1:v]crop={cw}:{ch}:{cx}:{cy},scale={W}:{H}:flags=lanczos[p];color=c={fg}:s=1080x1920:d=1[b];[b][p]overlay=(W-w)/2:{max(120,int((1180-H)/2)+60)}[o];")
    cur='o'
    for i,l in enumerate(lines):
        p=tf(f'{key}_c{i}.txt',l)
        vf+=f"[{cur}]drawtext=textfile={p}:expansion=none:fontfile={F}:fontsize={56 if i==0 else 44}:fontcolor={tc}:x=(w-text_w)/2:y={1330+i*84}[t{i}];"; cur=f't{i}'
    vf+=f"[{cur}]null[out]"
    run(['ffmpeg','-v','error','-y','-i',clip,'-i',foto,'-filter_complex',vf,'-map','[out]','-frames:v','1',f'{key}_close.png'])
    # 2) video do clip com gancho na capa + marca d'água
    wm=tf(f'{key}_wm.txt',"Conteúdo gerado por IA")
    h=hook.split('|'); vf2='scale=1080:1920:flags=lanczos,fps=30'
    for j,l in enumerate(h):
        p=tf(f'{key}_h{j}.txt',l)
        vf2+=f",drawtext=textfile={p}:expansion=none:fontfile={F}:fontsize=64:fontcolor=white:borderw=6:bordercolor=black@0.85:x=(w-text_w)/2:y=h*0.30+{j*84}:enable='lt(t,1.2)'"
    vf2+=f",drawtext=textfile={wm}:expansion=none:fontfile={F}:fontsize=26:fontcolor=white@0.85:borderw=3:bordercolor=black@0.6:x=w*0.04:y=h*0.90,format=yuv420p"
    run(['ffmpeg','-v','error','-y','-i',clip,'-vf',vf2,'-c:v','libx264','-crf','18','-c:a','aac','-ar','44100','-ac','2',f'{key}_a.mp4'])
    # 3) fechamento animado 3 s (zoom lento) + marca d'água + áudio mudo
    zp=f"zoompan=z='1+0.00045*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=90:s=1080x1920:fps=30,drawtext=textfile={wm}:expansion=none:fontfile={F}:fontsize=26:fontcolor={tc}@0.85:x=w*0.04:y=h*0.90,format=yuv420p"
    run(['ffmpeg','-v','error','-y','-i',f'{key}_close.png','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-t','3','-vf',zp,'-c:v','libx264','-crf','18','-c:a','aac','-shortest',f'{key}_b.mp4'])
    tf(f'{key}_list.txt',f"file '{key}_a.mp4'\nfile '{key}_b.mp4'\n")
    run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{key}_list.txt','-c','copy',f'{out}/{key}.mp4'])
    # capa (primeiro quadro com o gancho)
    run(['ffmpeg','-v','error','-y','-ss','0.5','-i',f'{out}/{key}.mp4','-frames:v','1',f'{out}/{key}_capa.png'])
if __name__=='__main__':
    k,clip,foto,crop,bg,hook,close=sys.argv[1:8]
    build(k,clip,foto,crop,bg,hook,close,dark=(bg=='dark'))
