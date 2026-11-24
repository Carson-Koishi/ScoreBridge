"""Explicit opt-in download of pinned public-domain scores; never run by tests."""
from pathlib import Path
import hashlib
import json
import urllib.request

root=Path(__file__).resolve().parents[2]/'tests/fixtures/compatibility/round2'
for source in json.loads((root/'sources.json').read_text(encoding='utf-8')):
    for path_key,url_key,hash_key in [('file','download','sha256'),('referencePdf','referenceDownload','referenceSha256')]:
        target=root/source[path_key]
        if target.exists():
            if hashlib.sha256(target.read_bytes()).hexdigest()!=source[hash_key]:
                raise SystemExit(f'Refusing to overwrite changed file: {target}')
            print('Verified existing',source[path_key])
            continue
        with urllib.request.urlopen(source[url_key],timeout=25) as response:
            content=response.read()
        if hashlib.sha256(content).hexdigest()!=source[hash_key]:
            raise SystemExit(f'Upstream bytes changed: {source[url_key]}; no file written')
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(content)
        print('Downloaded and verified',source[path_key])
