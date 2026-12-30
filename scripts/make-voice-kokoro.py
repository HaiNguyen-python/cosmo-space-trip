"""Records Cosmo's sentences with Kokoro 82M (Apache 2.0, free): see docs/VOICE.md.

  pip install kokoro-onnx soundfile      (and ffmpeg on the PATH)
  python scripts/make-voice-kokoro.py [part] [parts]      run from the game's folder, next to the two model files

The speaker reads slowly by itself; the sound is only trimmed and brought to one loudness, never stretched.
Clips that exist are kept: delete a clip to record it again. At the end voice/index.json is rewritten."""
import json,re,sys,os,subprocess,numpy as np,onnxruntime as ort,soundfile as sf
from kokoro_onnx import Kokoro
i,n=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (0,1)
o=ort.SessionOptions(); o.intra_op_num_threads=1; o.inter_op_num_threads=1
k=Kokoro.from_session(ort.InferenceSession('kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),'voices-v1.0.bin')
KEEP={'TV','USA','S2','OK','ID'}
def say(t):
    t=t.replace('·',',').replace('&',' and ').replace('CO₂','C O 2'); t=re.sub(r'[▶⏩*]','',t)
    t=re.sub(r'\b[A-Z]{2,}\b',lambda m:m[0] if m[0] in KEEP else m[0].capitalize(),t)
    t=re.sub(r"^[\s,.:;'!?\-]+(?=\w)",'',t) if not re.match(r"'s\b",t) else t[1:]
    t=t.replace('P.S.,','P S,').strip(); 
    if t and t[-1] in ':,;': t=t[:-1]+'.'
    if t and re.match(r'\w',t[-1]): t+='.'
    return t
L=json.load(open('voice/lines.json')); ALL=L; L=sorted(L,key=lambda l:len(l['text']))[i::n]
for j,l in enumerate(L):
    p=f"voice/clips/{l['key']}.mp3"
    if os.path.exists(p): continue
    t=say(l['text']) or 'Hmm.'
    try: a,sr=k.create(t,voice='am_puck',speed=.78 if len(t)>14 else .84,lang='en-us')
    except Exception as e: print('ERR',l['key'],t,e,flush=True); continue
    a=np.asarray(a,'float32'); e=np.abs(a); on=np.where(e>.012)[0]
    if len(on): a=a[max(0,on[0]-900):on[-1]+2600]
    w=a.reshape(-1); b=w[:len(w)//480*480].reshape(-1,480); r=np.sqrt((b**2).mean(1)); r=r[r>.01]
    g=.105/np.sqrt((r**2).mean()) if len(r) else 1; g=min(g,.95/max(1e-3,np.abs(a).max())); a=a*g
    f=min(240,len(a)//4); a[:f]*=np.linspace(0,1,f); a[-f*2:]*=np.linspace(1,0,f*2)
    sf.write(f'cosmo-{i}.tmp.wav',a,sr); subprocess.run(['ffmpeg','-y','-v','error','-i',f'cosmo-{i}.tmp.wav','-ac','1','-ar','24000','-b:a','48k',p+'.tmp.mp3'],check=True); os.replace(p+'.tmp.mp3',p)
    if j%50==0: print(j,len(L),t[:50],flush=True)
print('DONE',flush=True)
if n==1:
    json.dump({'voice_id':'kokoro:am_puck:0.78','model_id':'kokoro-82m-v1.0','clips':{l['key']:f"clips/{l['key']}.mp3" for l in ALL if os.path.exists(f"voice/clips/{l['key']}.mp3")}},open('voice/index.json','w'),separators=(',',':'))
    os.path.exists('cosmo-0.tmp.wav') and os.remove('cosmo-0.tmp.wav')
