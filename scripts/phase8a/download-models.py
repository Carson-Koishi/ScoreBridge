"""Fetch pinned upstream research weights only into the isolated experiment.
No inference inputs are uploaded. Writes URL, bytes, digest and elapsed evidence.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib, json, time, urllib.request, zipfile

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / 'qa-results/phase8a'
SOURCES = LAB / 'sources'
MODELS = [
    ('homr', 'segnet_308-3296ccd40960f90ca6ab9c035cca945675d30a0f.zip', 'homr/segmentation'),
    ('homr', 'encoder_pytorch_model_509-2293bba14bfea47d9d28411339362af15fce4c31.zip', 'homr/transformer'),
    ('homr', 'decoder_pytorch_model_509-2293bba14bfea47d9d28411339362af15fce4c31.zip', 'homr/transformer'),
    ('oemer', '1st_model.onnx', 'oemer/checkpoints/unet_big'),
    ('oemer', '2nd_model.onnx', 'oemer/checkpoints/seg_net'),
]

def fetch(item):
    engine, name, folder = item
    assets = json.loads((SOURCES / f'{engine}-models.json').read_text(encoding='utf8'))['assets']
    asset = next(a for a in assets if a['name'] == name)
    dest = LAB / 'downloads' / name
    dest.parent.mkdir(exist_ok=True)
    result = {'engine': engine, 'name': name, 'url': asset['browser_download_url'], 'releaseBytes': asset['size']}
    start = time.monotonic()
    try:
        if not dest.exists() or dest.stat().st_size != asset['size']:
            with urllib.request.urlopen(asset['browser_download_url'], timeout=60) as response, dest.open('wb') as out:
                while chunk := response.read(1024 * 1024):
                    out.write(chunk)
        if dest.stat().st_size != asset['size']:
            raise ValueError('Downloaded size differs from GitHub release metadata')
        result.update(bytes=dest.stat().st_size, sha256=hashlib.sha256(dest.read_bytes()).hexdigest())
        upstream_digest = asset.get('digest')
        result['upstreamDigest'] = upstream_digest
        if upstream_digest and upstream_digest != 'sha256:' + result['sha256']:
            raise ValueError('Upstream SHA256 mismatch')
        target = SOURCES / engine / folder
        target.mkdir(parents=True, exist_ok=True)
        if name.endswith('.zip'):
            with zipfile.ZipFile(dest) as z:
                for entry in z.infolist():
                    path = (target / entry.filename).resolve()
                    if not path.is_relative_to(target.resolve()):
                        raise ValueError('Unsafe ZIP path')
                    if entry.file_size > 1024 * 1024 * 1024:
                        raise ValueError('Oversized model')
                z.extractall(target)
        else:
            import shutil
            shutil.copyfile(dest, target / 'model.onnx')
        result['status'] = 'downloaded'
    except Exception as exc:
        result.update(status='error', error=str(exc))
    result['elapsedSeconds'] = round(time.monotonic() - start, 3)
    print(json.dumps(result), flush=True)
    return result

if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(fetch, MODELS))
    (LAB / 'model-downloads.json').write_text(json.dumps(results, indent=2), encoding='utf8')
