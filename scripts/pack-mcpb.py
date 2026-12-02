"""MCPB paketi (Claude Desktop tek tık kurulum + MCP Registry) oluşturur.
.mcpb = kökünde manifest.json bulunan ZIP. Sunucu tek dosya olarak paketlendiği için node_modules gerekmez.
Kullanım: npm run mcp:build && python scripts/pack-mcpb.py
"""
import hashlib, json, sys, zipfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
manifest = json.loads((root / "mcpb/manifest.json").read_text(encoding="utf-8"))
pkg = json.loads((root / "package.json").read_text(encoding="utf-8"))
manifest["version"] = pkg["version"]
out = root / "dist" / "borsa-zeka.mcpb"
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    # Sabit zaman damgası: aynı girdi → aynı dosya → tekrarlanabilir sha256
    def add(arc, data):
        info = zipfile.ZipInfo(arc, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, data)
    add("manifest.json", json.dumps(manifest, indent=2, ensure_ascii=False).encode("utf-8"))
    add("server/server.mjs", (root / "plugin/server/server.mjs").read_bytes())
    add("icon.png", (root / "plugin/.claude-plugin/icon.png").read_bytes())
    add("LICENSE", (root / "LICENSE").read_bytes())
sha = hashlib.sha256(out.read_bytes()).hexdigest()
print(f"{out.relative_to(root)} {out.stat().st_size // 1024} KB sha256={sha}")
if len(sys.argv) > 1 and sys.argv[1] == "--sha":
    print(sha)
