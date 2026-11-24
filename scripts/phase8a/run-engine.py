"""Bounded offline CLI comparison; never edits source inputs or the product.
Usage: env-homr/python run-engine.py homr input.png [input.pdf ...]
"""
import hashlib, json, os, shutil, subprocess, sys, time
from pathlib import Path
import psutil

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / 'qa-results/phase8a'

def run(engine, source):
    source = source.resolve()
    folder = LAB / 'runs' / engine / os.environ.get('PHASE8A_RUN_TAG','relative-path') / source.stem
    folder.mkdir(parents=True, exist_ok=True)
    copied = folder / source.name
    shutil.copyfile(source, copied)
    py = LAB / ('env-homr' if engine == 'homr' else 'env-oemer311') / 'Scripts/python.exe'
    module = 'homr.main' if engine == 'homr' else 'oemer.ete'
    # OpenCV's Windows imread rejects the Unicode absolute workspace path;
    # an ASCII basename in this run's cwd changes no image bytes or engine code.
    args = ['--gpu', 'no', '--no-title', copied.name] if engine == 'homr' else [copied.name, '-o', '.']
    wrapper = ROOT / 'scripts/phase8a/offline-entry.py'
    command = [str(py), str(wrapper), module, *args]
    env = dict(os.environ, PYTHONPATH=str(LAB/'sources'/engine), PYTHONUNBUFFERED='1', PYTHONUTF8='1', OMP_NUM_THREADS='2', OPENBLAS_NUM_THREADS='2')
    start = time.monotonic(); peak = 0; termination = None
    with (folder/'process.log').open('w',encoding='utf8') as log:
        process = subprocess.Popen(command,cwd=folder,env=env,stdout=log,stderr=subprocess.STDOUT)
        monitored = psutil.Process(process.pid)
        while process.poll() is None:
            try:
                rss = sum(p.memory_info().rss for p in [monitored,*monitored.children(recursive=True)] if p.is_running())
                peak=max(peak,rss)
                if rss > 5*1024**3: termination='memory-limit-5GiB'
                if time.monotonic()-start > 300: termination='timeout-300s'
                if termination:
                    for child in monitored.children(recursive=True): child.kill()
                    monitored.kill(); break
            except psutil.NoSuchProcess: pass
            time.sleep(.2)
        code=process.wait()
    outputs=list(folder.glob('*.musicxml'))
    result={'engine':engine,'source':str(source.relative_to(ROOT)),'inputSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
      'command':command,'exitCode':code,'termination':termination,'elapsedSeconds':round(time.monotonic()-start,3),
      'peakProcessTreeRssBytes':peak,'outputs':[{'path':str(p.relative_to(ROOT)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in outputs],
      'note':'Fresh process, downloads already staged, CPU only. 200ms sampled RSS, not GPU memory or exact peak. No source correction.'}
    (folder/'result.json').write_text(json.dumps(result,indent=2),encoding='utf8')
    print(json.dumps(result),flush=True)

if __name__=='__main__':
    for source in sys.argv[2:]: run(sys.argv[1],Path(source))
