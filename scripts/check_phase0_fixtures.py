"""Check Phase 0 input artifacts, not the future ScoreBridge converter.

Run from any directory: python <project>/scripts/check_phase0_fixtures.py
Uses only Python's standard library and independently authored expected.json.
"""

import json
import sys
import xml.etree.ElementTree as ET
import zipfile
from fractions import Fraction
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / "tests" / "fixtures" / "musicxml"
NATURAL = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
TYPE_Q = {"whole": Fraction(4), "half": Fraction(2), "quarter": Fraction(1),
          "eighth": Fraction(1, 2), "16th": Fraction(1, 4)}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_score(spec):
    path = FIXTURES / spec["file"]
    root = ET.fromstring(path.read_bytes())
    require(root.tag == "score-partwise" and root.get("version") == "4.0",
            f"{path.name}: expected MusicXML 4.0 partwise")
    parts = root.findall("part")
    declared = root.findall("part-list/score-part")
    require(len(parts) == len(declared) == 1, f"{path.name}: expected one part")
    require(parts[0].get("id") == declared[0].get("id") == "P1", "part identity mismatch")
    measures = parts[0].findall("measure")
    require(len(measures) == len(spec["measures"]), f"{path.name}: measure count")
    divisions = meter = key = None
    event_count = 0
    for index, (measure, expected) in enumerate(zip(measures, spec["measures"])):
        context = f"{path.name} measure {index + 1}"
        require(measure.get("number") == str(index + 1), f"{context}: number")
        attributes = measure.find("attributes")
        if attributes is not None:
            if attributes.find("divisions") is not None:
                divisions = int(attributes.findtext("divisions"))
            if attributes.find("time") is not None:
                meter = (int(attributes.findtext("time/beats")),
                         int(attributes.findtext("time/beat-type")))
            if attributes.find("key") is not None:
                key = (int(attributes.findtext("key/fifths")),
                       attributes.findtext("key/mode"))
            require(attributes.findtext("staves", "1") == "1", f"{context}: staves")
        require(divisions == 4 and meter == (4, 4), f"{context}: timing attributes")
        require(key == (spec["fifths"], spec["mode"]), f"{context}: key inheritance")
        require(not any(measure.findall(tag) for tag in ("backup", "forward")),
                f"{context}: non-sequential content")
        notes = measure.findall("note")
        require(len(notes) == len(expected), f"{context}: event count")
        total = Fraction(0)
        for event_index, (note, wanted) in enumerate(zip(notes, expected)):
            label = f"{context}, event {event_index + 1}"
            require(not any(note.find(tag) is not None
                            for tag in ("chord", "grace", "time-modification", "tie")),
                    f"{label}: outside fixture subset")
            require(note.findtext("voice") == "1" and note.findtext("staff") == "1",
                    f"{label}: voice/staff")
            duration = Fraction(note.findtext("duration")) / divisions
            require(duration > 0, f"{label}: duration must be positive")
            kind = note.findtext("type")
            dots = len(note.findall("dot"))
            require(kind in TYPE_Q and dots in (0, 1), f"{label}: written duration")
            written = TYPE_Q[kind] * (Fraction(3, 2) if dots else 1)
            require(duration == written, f"{label}: duration/type mismatch")
            pitch = note.find("pitch")
            rest = note.find("rest")
            require((pitch is None) != (rest is None), f"{label}: pitch/rest union")
            if rest is not None:
                spelling, pitch_number = "rest", None
            else:
                step = pitch.findtext("step")
                alter = int(pitch.findtext("alter", "0"))
                octave = int(pitch.findtext("octave"))
                require(step in NATURAL and alter in (-1, 0, 1), f"{label}: pitch subset")
                spelling = f"{step}{ {-1: 'b', 0: '', 1: '#'}[alter]}{octave}"
                pitch_number = 12 * (octave + 1) + NATURAL[step] + alter
            actual = [spelling, pitch_number, str(duration), kind, dots,
                      note.findtext("accidental")]
            require(actual == wanted, f"{label}: expected {wanted}, got {actual}")
            total += duration
            event_count += 1
        require(total == 4, f"{context}: expected 4 quarters, got {total}")
    print(f"PASS {path.name}: {len(measures)} measures, {event_count} events")
    return len(measures), event_count


def check_aliases():
    canonical = (FIXTURES / "c-major.musicxml").read_bytes()
    require((FIXTURES / "c-major.xml").read_bytes() == canonical, "XML alias mismatch")
    with zipfile.ZipFile(FIXTURES / "c-major.mxl") as archive:
        require(archive.testzip() is None, "MXL CRC failure")
        entries = archive.infolist()
        require(entries[0].filename == "mimetype", "mimetype must be first")
        require(entries[0].compress_type == zipfile.ZIP_STORED and not entries[0].extra,
                "mimetype must be stored without an extra header")
        require(archive.read("mimetype") == b"application/vnd.recordare.musicxml",
                "wrong mimetype bytes")
        container = ET.fromstring(archive.read("META-INF/container.xml"))
        require(container.tag == "container", "wrong container root")
        roots = container.findall("rootfiles/rootfile")
        require(len(roots) == 1, "expected one rootfile")
        entry = roots[0].get("full-path")
        require(entry == "scores/c-major.musicxml", "wrong rootfile path")
        require(roots[0].get("media-type") == "application/vnd.recordare.musicxml+xml",
                "wrong rootfile media type")
        require(archive.read(entry) == canonical, "MXL score differs from canonical XML")
        require(set(archive.namelist()) == {"mimetype", "META-INF/container.xml", entry},
                "unexpected MXL entries")
    print("PASS c-major.xml and c-major.mxl: canonical bytes and package structure")


def main():
    manifest = json.loads((FIXTURES / "expected.json").read_text(encoding="utf-8"))
    require(manifest["schemaVersion"] == 1, "unsupported manifest version")
    specs = manifest["fixtures"]
    require(len(specs) == 5 and len({s["file"] for s in specs}) == 5,
            "expected five unique primary fixtures")
    require({p.name for p in FIXTURES.glob("*.musicxml")} == {s["file"] for s in specs},
            "fixture/manifest file mismatch")
    counts = [check_score(spec) for spec in specs]
    check_aliases()
    print(f"PASS total: 5 primary fixtures, {sum(m for m, _ in counts)} measures, "
          f"{sum(n for _, n in counts)} events, 2 packaging aliases")
    print("Input-artifact checks only; no product converter, XSD, OSMD, Vitest or Playwright run.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, ET.ParseError,
            zipfile.BadZipFile, ZeroDivisionError) as error:
        print(f"FAIL: {error}", file=sys.stderr)
        sys.exit(1)
