"""Generate lossless, versioned WOFF2 assets. Requires fonttools and brotli.

Run from the repository root: python scripts/optimize-fonts.py
Original TTF/OTF files remain available for PDF export and email references.
"""

from hashlib import sha256
from pathlib import Path
import re

from fontTools.ttLib import TTFont


def verify(original, compressed):
    assert original.getBestCmap() == compressed.getBestCmap()
    assert original.getGlyphOrder() == compressed.getGlyphOrder()
    assert original["hmtx"].metrics == compressed["hmtx"].metrics
    assert original["head"].unitsPerEm == compressed["head"].unitsPerEm
    for name in ["hhea", "OS/2", "name", "fvar", "cvt ", "fpgm", "prep", "CFF "]:
        if name in original:
            assert original.getTableData(name) == compressed.getTableData(name)
    if "glyf" in original:
        for name in original.getGlyphOrder():
            before, after = original["glyf"][name], compressed["glyf"][name]
            assert before.numberOfContours == after.numberOfContours
            if before.numberOfContours > 0:
                assert list(before.coordinates) == list(after.coordinates)
                assert before.endPtsOfContours == after.endPtsOfContours
            if hasattr(before, "program"):
                assert before.program.getBytecode() == after.program.getBytecode()


def main():
    root = Path(__file__).resolve().parent.parent
    stylesheet = root / "app/globals.css"
    css = stylesheet.read_text(encoding="utf-8")
    original_bytes = compressed_bytes = 0
    for source in sorted((root / "public/fonts").iterdir()):
        if source.suffix not in [".ttf", ".otf"]:
            continue
        digest = sha256(source.read_bytes()).hexdigest()[:12]
        output = source.parent / "optimized" / digest / (source.stem + ".woff2")
        output.parent.mkdir(parents=True, exist_ok=True)
        temporary = output.with_suffix(".tmp.woff2")
        try:
            font = TTFont(source, recalcTimestamp=False)
            font.flavor = "woff2"
            font.save(temporary)
            with TTFont(source) as original, TTFont(temporary) as compressed:
                verify(original, compressed)
            temporary.replace(output)
        finally:
            temporary.unlink(missing_ok=True)
        pattern = rf'url\("/fonts/(?:optimized/[a-f0-9]{{12}}/)?{re.escape(source.stem)}\.(?:ttf|otf|woff2)"\) format\("(?:truetype|opentype|woff2)"\)'
        css, replacements = re.subn(pattern, f'url("/fonts/optimized/{digest}/{source.stem}.woff2") format("woff2")', css)
        assert replacements == 1, f"Expected exactly one font-face source for {source.name}"
        original_bytes += source.stat().st_size
        compressed_bytes += output.stat().st_size
    stylesheet.write_text(css, encoding="utf-8", newline="\n")
    print(f"Verified lossless fonts: {original_bytes} -> {compressed_bytes} bytes")


if __name__ == "__main__":
    main()
