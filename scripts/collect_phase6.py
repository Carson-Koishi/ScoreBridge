"""Acquire the pinned, CC-BY-4.0 scorewriter comparison fixtures, byte-for-byte.

No ScoreBridge implementation is imported. This script does not create expectations.
Download is explicit; tests are entirely offline. Existing mismatching files are refused.
"""
from pathlib import Path
import hashlib
import json
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'tests/fixtures/compatibility'
CACHE = ROOT / 'qa-results/phase6-sources'
ARCHIVE_URL = 'https://zenodo.org/api/records/8305206/files/scorewriter-comparison-1.0.zip/content'
ARCHIVE_MD5 = '93a947bb58e27440f058e81776e35b1f'
PREFIX = 'scorewriter-comparison-1.0/'


def put(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists() and path.read_bytes() != data:
        raise RuntimeError(f'Refusing to overwrite changed fixture: {path}')
    path.write_bytes(data)


def collect():
    CACHE.mkdir(parents=True, exist_ok=True)
    archive = CACHE / 'scorewriter-comparison-1.0.zip'
    if not archive.exists():
        archive.write_bytes(urllib.request.urlopen(ARCHIVE_URL, timeout=60).read())
    assert hashlib.md5(archive.read_bytes()).hexdigest() == ARCHIVE_MD5
    entries = []
    with zipfile.ZipFile(archive) as z:
        for file in ['LICENSE', 'README.md', 'CITATION.cff']:
            put(DEST / 'licenses' / ('scorewriter-' + file), z.read(PREFIX + file))
        for software in ['MuseScore', 'Dorico', 'Sibelius', 'Finale']:
            for topic in ['Colour', 'Fermata', 'KeySignature', 'RestPositions', 'TimeSignatures', 'Articulation']:
                candidates = [n for n in z.namelist() if n.startswith(PREFIX + software + '/')
                              and n.split('/')[2].startswith(topic) and n.endswith(('.musicxml', '.xml'))]
                if software == 'MuseScore':
                    candidates = [n for n in candidates if '4.1.musicxml' in n]
                if software == 'Dorico':
                    candidates = [n for n in candidates if n.endswith('.xml')]
                if software == 'Sibelius':
                    candidates = [n for n in candidates if 'native.musicxml' in n]
                assert len(candidates) == 1, candidates
                member = candidates[0]
                pdfs = [n for n in z.namelist() if n.rsplit('/', 1)[0] == member.rsplit('/', 1)[0] and n.endswith('.pdf')]
                assert len(pdfs) == 1, pdfs
                ident = software.lower() + '-' + topic.lower()
                data = z.read(member)
                file = 'originals/' + ident + Path(member).suffix
                pdf = 'references/' + ident + '.pdf'
                put(DEST / file, data)
                put(DEST / pdf, z.read(pdfs[0]))
                entries.append(dict(id=ident, file=file, kind='external-software-test-export',
                    softwareFamily=software, source='https://doi.org/10.5281/zenodo.8305206',
                    download=ARCHIVE_URL, archiveMd5=ARCHIVE_MD5, archiveMember=member,
                    sha256=hashlib.sha256(data).hexdigest(), license='CC-BY-4.0',
                    attribution='Klaus Rettinghaus; Kaspar Querfurth; Gerrit Bogdahn (Enote GmbH), 2023',
                    referencePdf=pdf, referenceMember=pdfs[0], referenceSha256=hashlib.sha256(z.read(pdfs[0])).hexdigest(),
                    changes='None: original XML and supplied PDF bytes retained. PDF export version is not assumed identical to XML version.'))
    put(DEST / 'scorewriter-sources.json', (json.dumps(entries, ensure_ascii=False, indent=2) + '\n').encode())
    print(f'Collected {len(entries)} unmodified exports and their supplied PDFs.')


if __name__ == '__main__':
    collect()
