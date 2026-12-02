"""Trusted local operator only. Run in a private take directory."""
import base64, hashlib, json, math, os, subprocess, sys, uuid
from pathlib import Path
from urllib.request import Request, urlopen

def require(ok, message):
    if not ok:
        raise ValueError(message)

def read(path):
    return json.loads(Path(path).read_text())

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def save(path, data):
    with open(path, 'x') as f:
        json.dump(data, f, indent=2)

def duration(path, stream):
    return float(subprocess.check_output(['ffprobe','-v','error','-select_streams',stream,
        '-show_entries','stream=duration','-of','csv=p=0',str(path)]).strip().split(b',')[0])

def ff(*args):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-n',*args],check=True)

def api(route, payload=None):
    request=Request('https://api.dev.runwayml.com/v1/'+route,
        data=json.dumps(payload).encode() if payload else None,
        headers={'Authorization':'Bearer '+os.environ['RUNWAY_API_ACCESS'],
                 'X-Runway-Version':'2024-11-06','Content-Type':'application/json'})
    with urlopen(request, timeout=120) as response:
        return json.load(response)

def assemble(folders):
    require(0<len(folders)<=20,'Supply 1–20 ordered take folders')
    args, labels, receipts, total=[],[],[],0
    for i,folder in enumerate(folders):
        p=Path(folder).resolve()
        decision=read(p/'decision.json')
        receipt=read(p/'receipt.json')
        require(decision['approved'] is True and decision['notes'].strip()
            and decision['receipt']==sha(p/'receipt.json')
            and receipt['take']==sha(p/'take.mp4')
            and receipt['job']==sha(p/'shot.json'),'Rejected or changed take')
        receipts.append(dict(receipt=receipt,decision=decision))
        args.extend(['-i',str(p/'take.mp4')])
        labels.append(f'[{i}:v][{i}:a]')
        total+=receipt['seconds']
    ff(*args,'-filter_complex',''.join(labels)+f'concat=n={len(labels)}:v=1:a=1[v][a]',
       '-map','[v]','-map','[a]','-c:v','libx264','-c:a','aac','-movflags','+faststart','master.mp4')
    require(all(abs(duration('master.mp4',s)-total)<0.10 for s in ('a:0','v:0')),'Master timing failed')
    save('master.json',dict(master=sha('master.mp4'),takes=receipts,status='Final review required'))

def main(action='check', *args):
    if action=='assemble':
        return assemble(args)
    j=read('shot.json')
    job=sha('shot.json')
    require(j['v']==1 and j['rights'] is True and j['engine'] in ('Wan','Runway')
        and all(j[k].strip() for k in ('shot','refs','direction')),'Invalid shot')
    def asset(key,extensions):
        item=j[key]
        p=Path(item['name']).resolve()
        require(p.parent==Path.cwd() and p.suffix.lower() in extensions
            and p.stat().st_size<=64000000 and sha(p)==item['sha'],'Invalid '+key)
        return str(p)
    image=asset('portrait',['.jpg','.jpeg'])
    voice=asset('voice',['.wav'])
    seconds=duration(voice,'a:0')
    require(3<=seconds<=10,'Voice must be 3–10 seconds')
    runway=j['engine']=='Runway'
    if runway:
        actor=asset('actor',['.mp4'])
        length=duration(actor,'v:0')
        require(3<=length<=10 and abs(length-seconds)<=0.05,'Align performance to voice')
        cost=5*math.ceil(length)
        print('Estimated Runway API credits',cost)
    if action=='check':
        print(j['shot'],job)
        return
    if action=='submit' and runway:
        require(args==(job,str(cost)) and os.getenv('RUNWAY_API_ACCESS'),'Confirm hash and estimate, configure key')
        def uri(p,mime):
            require(Path(p).stat().st_size<=3500000,'Compress input below 3.5 MB')
            return 'data:'+mime+';base64,'+base64.b64encode(Path(p).read_bytes()).decode()
        payload=dict(model='act_two',ratio='1280:720',bodyControl=True,
            character=dict(type='image',uri=uri(image,'image/jpeg')),
            reference=dict(type='video',uri=uri(actor,'video/mp4')))
        save('submitted.json',job)
        save('task.json',api('character_performance',payload)['id'])
        return
    task=None
    if action=='collect' and runway:
        require(read('submitted.json')==job,'Job changed')
        task=str(uuid.UUID(read('task.json')))
        result=api('tasks/'+task)
        if result['status']!='SUCCEEDED':
            print(result['status'])
            return
        url=result['output'][0]
        require(url.startswith('https://'),'Invalid output')
        with urlopen(url,timeout=120) as response:
            data=response.read(64000001)
        require(len(data)<=64000000,'Oversized result')
        with open('raw.mp4','xb') as f:
            f.write(data)
    elif action=='wan' and not runway:
        root,weights=map(lambda p:Path(p).resolve(),args)
        save('submitted.json',job)
        require(not Path('raw.mp4').exists(),'Existing raw take')
        subprocess.run([sys.executable,'generate.py','--task','s2v-14B','--size','1024*704',
            '--ckpt_dir',str(weights),'--offload_model','True','--convert_model_dtype',
            '--image',image,'--audio',voice,'--prompt='+j['direction'],
            '--save_file',str(Path('raw.mp4').resolve())],cwd=root,check=True)
    elif action!='import':
        raise ValueError('Invalid action for engine')
    require(duration('raw.mp4','v:0')>=seconds-0.05,'Video too short')
    frames=math.ceil(seconds*25)
    ff('-i','raw.mp4','-i',voice,'-map','0:v:0','-map','1:a:0',
        '-vf','setpts=PTS-STARTPTS,fps=25,scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,tpad=stop_mode=clone:stop_duration=0.12',
        '-af','asetpts=PTS-STARTPTS,apad','-t',str(frames/25),
        '-pix_fmt','yuv420p','-ar','48000','-ac','2','-c:v','libx264','-c:a','aac',
        '-movflags','+faststart','take.mp4')
    require(all(abs(duration('take.mp4',s)-frames/25)<0.03 for s in ('a:0','v:0')),'Timing failed')
    save('receipt.json',dict(job=job,shot=j['shot'],refs=j['refs'],voice=j['voice']['sha'],
        engine='Unverified import' if action=='import' else j['engine'],task=task,
        raw=sha('raw.mp4'),take=sha('take.mp4'),seconds=frames/25))

if __name__=='__main__':
    main(*sys.argv[1:])
