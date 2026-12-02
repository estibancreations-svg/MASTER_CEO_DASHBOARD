from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess as s, tempfile, os, sys
root=Path(__file__).resolve().parent
ui=root/'public/dialogue.html'
def worker(*args,ok=True):
 r=s.run([sys.executable,str(root/'dialogue.py'),*args],capture_output=True)
 assert (r.returncode==0)==ok,r.stderr
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 os.chdir(tmp)
 for args in ['-f lavfi -i color=blue:s=320x180 -t 3.24 raw.mp4','-i raw.mp4 -frames:v 1 p.jpg','-f lavfi -i sine -t 3.22 v.wav']:
  s.run(['ffmpeg','-loglevel','error']+args.split(),check=True)
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':390,'height':844})
 p.goto(ui.as_uri())
 def download(form,name):
  with p.expect_download(timeout=5000) as d:p.click('#'+form+' button')
  d.value.save_as(name+'.json')
 for id in ['shot','refs','direction','notes']:p.fill('#'+id,'fixture')
 for k,v in [('portrait','p.jpg'),('voice','v.wav'),('actor','raw.mp4')]:p.set_input_files('#'+k,str(Path(v).resolve()))
 p.check('#plan [type=checkbox]')
 download('plan','shot')
 worker('check')
 worker('submit','bad','0',ok=False)
 worker('import')
 p.set_input_files('#clip',str(Path('take.mp4').resolve()))
 p.set_input_files('#receipt',str(Path('receipt.json').resolve()))
 download('qc','decision')
 worker('assemble','.',ok=False)
 p.check('#passed')
 download('qc','decision')
 worker('assemble','.','.')
 Path('master.mp4').rename('verified.mp4')
 Path('master.json').rename('verified.json')
 Path('shot.json').write_text('{}')
 worker('assemble','.',ok=False)
 s.run(['ffmpeg','-v','error','-xerror','-i','verified.mp4','-f','null','-'],check=True)
 b.close()
 print('PASS browser exchange, check, import, reject, approve, assembly and decode')
