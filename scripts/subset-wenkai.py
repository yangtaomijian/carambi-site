"""Build and verify both CJK subsets. Use only the published works and site interface."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from urllib.request import urlopen
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
FACES = (
    ("LXGWWenKai-Regular-subset.woff2", "LXGWWenKai-Regular-v1.522.ttf",
     "39ad71264b588165b469e35e6afb162a378dacd1f95348160240ba9038ac3009",
     "https://github.com/lxgw/LxgwWenKai/releases/download/v1.522/LXGWWenKai-Regular.ttf",
     "LXGWWenKai-OFL.txt"),
    ("NotoSerifSC-subset.woff2", "NotoSerifSC.ttf",
     "050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9",
     "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
     "noto-OFL.txt"),
)
def require(test, message):
    if not test:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--source", type=Path, help="Official WenKai Regular v1.522 TTF")
parser.add_argument("--serif", type=Path, help="Noto Serif SC variable TTF")
args = parser.parse_args()
target = ROOT / "content"
spec = json.loads(subprocess.check_output(["node", "scripts/glyphs.mjs"], cwd=ROOT))
out = target / "fonts"
require(not out.is_symlink(), "No symlinked output")
out.mkdir(exist_ok=True)
receipt = {"requestHash": spec["requestHash"], "files": {}}
for (name, filename, digest, url, license_name), provided in zip(FACES, (args.source, args.serif)):
    require((ROOT / "public/fonts" / license_name).is_file(), "Missing OFL notice")
    source = provided or ROOT / ".cache/fonts" / filename
    if not provided and not source.exists():
        with urlopen(url, timeout=120) as response:
            data = response.read()
        require(sha(data) == digest, "Upstream changed. Review the new source before updating.")
        source.parent.mkdir(parents=True, exist_ok=True)
        source.write_bytes(data)
    require(sha(source.read_bytes()) == digest, "Unexpected source font " + filename)
    wanted = set(map(ord, spec["glyphs"][name]))
    face = TTFont(source, recalcTimestamp=False)
    missing = wanted - set(face.getBestCmap())
    require(not missing, "Source missing codepoints " + str(sorted(missing)))
    options = subset.Options()
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.name_legacy = True
    options.layout_features = ["*"]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=wanted)
    subsetter.subset(face)
    face.flavor = "woff2"
    path = out / name
    require(not path.is_symlink(), "No symlinked font")
    face.save(path)
    require(wanted <= set(TTFont(path).getBestCmap()), "Subset lost requested glyphs")
    receipt["files"][name] = sha(path.read_bytes())
    print(name, len(wanted), "codepoints", path.stat().st_size, "bytes")
path = out / "receipt.json"
require(not path.is_symlink(), "No symlinked receipt")
path.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf8")
