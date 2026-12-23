from pathlib import Path
import hashlib,zipfile,subprocess,re
files=Path('../安装包')
def check(path):
 assert not re.search(r'(^|/)(?:\.local|\.env|study\.json|config\.json|.*\.jks|.*\.keystore|.*\.docx?|.*\.pdf)($|/)',path,re.I),path
for p in files.iterdir():
 if p.suffix in ['.ipa','.apk','.zip']:
  with zipfile.ZipFile(p) as z:
   assert not z.testzip()
   for name in z.namelist():check(name)
   js=[n for n in z.namelist() if n.endswith('/main.js')]
   assert len(js)==1 and z.read(js[0])==Path('build/mobile/main.js').read_bytes()
   print(p.name,len(z.namelist()),'OK')
for d in ('build/dmg','build/win'):
 for p in Path(d).rglob('*'):check(str(p))
for sub in ('site','mobile'):
 text=Path('build',sub,'main.js').read_text()
 assert not re.search('sk-[A-Za-z0-9_-]{20,}',text)
 assert str(Path.home())+'/' not in text
for q in ('build/dmg/拾题复习助手.app/Contents/Resources/app/site','build/win/resources/app/site'):
 assert Path(q,'main.js').read_bytes()==Path('build/site/main.js').read_bytes()
print('No local app data in payloads')
with (files/'SHA256.txt').open('w') as f:
 for file in sorted(files.iterdir()):
  if file.suffix in ('.exe','.dmg','.apk','.ipa','.zip'):print(hashlib.sha256(file.read_bytes()).hexdigest(),file.name,sep='  ',file=f)
