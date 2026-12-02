import dialogue as d, tempfile, os, subprocess
from pathlib import Path
with tempfile.TemporaryDirectory() as folder:
 os.chdir(folder)
 for args in ['-f lavfi -i color=blue:s=320x180 -t 3.24 raw.mp4','-i raw.mp4 -frames:v 1 p.jpg','-f lavfi -i sine -t 3.22 v.wav']:
  d.ff(*args.split())
 def asset(n):return dict(name=n,sha=d.sha(n))
 d.save('shot.json',dict(v=1,rights=True,engine='Runway',portrait=asset('p.jpg'),voice=asset('v.wav'),actor=asset('raw.mp4'),refs='test',shot='test',direction='test'))
 def denied(*args):
  try:d.main(*args)
  except ValueError:return
  raise AssertionError()
 d.main()
 denied('submit','bad','0')
 d.main('import')
 for approved in [False,True]:
  d.save('decision.json',dict(approved=approved,receipt=d.sha('receipt.json'),notes='fixture'))
  if not approved:
   denied('assemble','.')
   Path('decision.json').unlink()
 d.main('assemble','.','.')
 Path('shot.json').write_text('{}')
 denied('assemble','.')
 d.ff('-i','master.mp4','-f','null','-')
 print('PASS',d.duration('master.mp4','a:0'),d.duration('master.mp4','v:0'))
