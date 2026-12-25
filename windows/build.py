"""Windows 版「物語の窓」を組み立てる。.NET SDK は要らない（Windows に入っている C# のコンパイラーを使う）
  uv run -q --with pillow python windows/build.py          … windows/out/MonogatariNoMado/ と zip
  uv run -q --with pillow python windows/build.py test     … 組み立てたあと、設定まわりの試験も動かす
"""
import pathlib, re, shutil, subprocess, sys, zipfile
from PIL import Image

W = pathlib.Path(__file__).resolve().parent; R = W.parent; OUT = W / 'out' / 'MonogatariNoMado'; WEB = OUT / 'web'; ART = R / 'assets'
CSC = r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
REFS = ['System.dll', 'System.Core.dll', 'System.Drawing.dll', 'System.Windows.Forms.dll', 'System.Web.Extensions.dll', str(W / 'lib/Microsoft.Web.WebView2.Core.dll')]
PAGES = 'taketori tanabata urashima snowqueen kaitei senya ningyo alice peterpan ukishima'.split()

def web():
    """ページを同梱用に直す（外部の読み込みを外す）"""
    (WEB / 'works').mkdir(parents=True); (WEB / 'art').mkdir()
    for n in 'kit shaders sound main mix shell'.split(): shutil.copy(R / f'{n}.js', WEB)
    works = sorted((R / 'works').glob('*.js')); [shutil.copy(f, WEB / 'works') for f in works]
    [shutil.copy(ART / n, WEB) for n in ('three.min.js', 'zen-antique.ttf', 'zen-antique-OFL.txt')]
    for f in (W / 'ui').iterdir(): shutil.copy(f, WEB)
    for n in ['index'] + PAGES:
        h = (R / f'{n}.html').read_text(encoding='utf-8'); h = re.sub(r'<link [^>]*fonts\.[^>]*>\s*', '', h)
        h = re.sub(r'<script src="https://[^"]*three\.min\.js"[^>]*>', '<script src="three.min.js">', h)
        h = h.replace('</style>', '@font-face{font-family:"Zen Antique";src:url(zen-antique.ttf)}\n.wall #quote{font-family:var(--display)}\n</style>')
        assert 'https://' not in h and '<script src="three.min.js">' in h, f'{n}.html に外部の読み込みが残っています'
        if n != 'index': (WEB / f'{n}.html').write_text(h, encoding='utf-8', newline='\n'); continue
        (WEB / 'ginga.html').write_text(h, encoding='utf-8', newline='\n'); tag = '<script src="works/ginga.js"></script>'; assert tag in h
        (WEB / 'mix.html').write_text(h.replace(tag, '<script src="mix.js"></script>\n' + '\n'.join(f'<script src="works/{f.name}"></script>' for f in works) + '\n<script>Mix.make()</script>'), encoding='utf-8', newline='\n')
    for f in (ART / 'art').glob('work_*.webp'):
        n = f.stem[5:]; shutil.copy(f, WEB / 'art' / f'{n}.webp'); im = Image.open(f).convert('RGBA'); s = min(im.size); x, y = (im.width - s) // 2, int((im.height - s) * .42)
        im = im.crop((x, y, x + s, y + s)); m = Image.new('L', (512, 512), 0); from PIL import ImageDraw; ImageDraw.Draw(m).rounded_rectangle((0, 0, 511, 511), 116, fill=255); im = im.resize((512, 512), Image.LANCZOS); im.putalpha(m)
        im.save(WEB / 'art' / f'{n}.ico', sizes=[(k, k) for k in (16, 20, 24, 32, 48, 64, 256)])

def csc(out, kind, src, *more):
    p = subprocess.run([CSC, '/nologo', '/codepage:65001', '/platform:x64', '/optimize+', '/warn:4', '/warnaserror+', '/nowarn:1701,1702', f'/target:{kind}', f'/out:{out}'] + [f'/r:{r}' for r in REFS] + list(more) + [str(s) for s in src], capture_output=True)
    t = (p.stdout + p.stderr).decode('cp932', 'replace').strip(); print(t) if t else None
    if p.returncode: sys.exit('ビルドに失敗しました')

if OUT.exists(): shutil.rmtree(OUT)
web(); src = sorted((W / 'src').glob('*.cs'))
csc(OUT / 'MonogatariNoMado.exe', 'winexe', src, f'/win32icon:{W / "app.ico"}', f'/win32manifest:{W / "app.manifest"}')
shutil.copy(W / 'app.config', OUT / 'MonogatariNoMado.exe.config')
for f in (W / 'lib').iterdir(): shutil.copy(f, OUT)
shutil.copy(W / 'README.txt', OUT); [shutil.copy(R / n, OUT) for n in ('LICENSE', 'THIRD_PARTY_NOTICES.md')]
z = W / 'out' / 'MonogatariNoMado.zip'; z.unlink(missing_ok=True)
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as f:
    for p in sorted(OUT.rglob('*')):
        if p.is_file(): f.write(p, p.relative_to(OUT.parent))
print(f'できました {OUT}  zip {z.stat().st_size / 1e6:.1f}MB')
if 'test' in sys.argv:
    t = W / 'out' / 'test'; shutil.rmtree(t, ignore_errors=True); t.mkdir()
    csc(t / 'Tests.exe', 'exe', src + [W / 'tests/Tests.cs'], '/main:Tests'); [shutil.copy(f, t) for f in (W / 'lib').glob('*.dll')]
    sys.exit(subprocess.run([str(t / 'Tests.exe'), str(WEB / 'works.json'), str(t)]).returncode)
