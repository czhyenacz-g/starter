#!/usr/bin/env python3
"""Zkontroluje a zabalí plugin pro ChatGPT. Stejný vstup dá vždy bajtově stejný ZIP.

  python3 scripts/build-chatgpt-plugin.py [složka pluginu] [výstupní složka] [--video URL] [--offline]

Pravidla: https://developers.openai.com/plugins/deploy/submission a submission-errors (ověřeno 2026-12-24).
Oficiální nástroj na ověření balíčku OpenAI nemá, rozhoduje až kontrola po nahrání do portálu.
"""
import argparse, hashlib, io, json, pathlib, re, struct, sys, unicodedata, urllib.request, zipfile

CATEGORIES = {"Productivity", "Creativity", "Developer Tools", "Business & Operations", "Data & Analytics", "Communication", "Education & Research", "Security", "Finance", "Healthcare", "Travel", "Entertainment", "Other"}
ALLOWED = re.compile(r"^(plugin\.json|mcp\.json|assets/[\w.-]+\.(png|jpe?g|webp|svg)|skills/[\w-]+/.+\.(md|yaml))$")
SECRET = re.compile(r"(sk-[A-Za-z0-9]{16}|cm_live_\w{6}|Bearer\s+\w{12}|-----BEGIN|password\s*[:=]|api[_-]?key\s*[:=])", re.I)
PLACEHOLDER = re.compile(r"DOPLNIT|example\.(com|org)|\bTODO\b|\bTBD\b|lorem ipsum|localhost|127\.0\.0\.1", re.I)

p = argparse.ArgumentParser()
p.add_argument("source", nargs="?", default="templates/chatgpt-plugin"); p.add_argument("out", nargs="?", default=".tokens/chatgpt-plugin")
p.add_argument("--video", help="odkaz na video pro recenzi, doplní se jen do balíčku"); p.add_argument("--offline", action="store_true", help="nekontrolovat veřejné adresy")
a = p.parse_args()
src, errors, warnings = pathlib.Path(a.source), [], []
need = lambda ok, text: ok or errors.append(text)

files = {f.relative_to(src).as_posix(): f.read_bytes() for f in sorted(src.rglob("*")) if f.is_file()}
for name in files: need(ALLOWED.match(name), f"soubor do balíčku nepatří: {name}")
manifest, mcp = json.loads(files["plugin.json"]), json.loads(files["mcp.json"])
o = manifest["extensions"]["com.openai"]; ui = o.get("interface", {}); review = o.setdefault("review", {}); pub = o.get("publication", {})
if a.video: review["demo_recording_url"] = a.video
files["plugin.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()

need(manifest.get("$schema") == "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", "plugin.json: $schema")
need(set(manifest) <= {"$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"}, "plugin.json: neznámé pole v kořeni")
need(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", manifest["name"]) and len(manifest["name"]) <= 64, "name")
need(re.fullmatch(r"\d+\.\d+\.\d+", manifest.get("version", "")), "version")
need(len(manifest.get("keywords", [])) <= 25, "keywords: nejvýš 25")
for key, limit in {"displayName": 30, "shortDescription": 30, "developerName": 80, "longDescription": 4000}.items():
    v = ui.get(key, ""); need(v.strip() and len(v) <= limit and (key == "longDescription" or "\n" not in v), f"{key}: povinné, nejvýš {limit} znaků (má {len(v)})")
need(ui.get("category") in CATEGORIES, "category není v seznamu OpenAI")
need(len(ui.get("capabilities", [])) <= 20 and all(0 < len(c) <= 120 for c in ui.get("capabilities", [])), "capabilities")
prompts = ui.get("defaultPrompt", []); norm = {unicodedata.normalize("NFKC", " ".join(x.split())) for x in prompts}
need(len(prompts) <= 3 and len(norm) == len(prompts) and all(len(x) <= 128 and "@" not in x for x in prompts), "defaultPrompt: nejvýš 3 různé do 128 znaků bez @")
def contrast(color, bg):
    lum = lambda h: sum(w * (c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4) for w, c in zip((.2126, .7152, .0722), (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))))
    x, y = sorted((lum(color), lum(bg)), reverse=True); return (x + .05) / (y + .05)
for key, bg in {"brandColor": "#FFFFFF", "brandColorDark": "#212121"}.items():
    if key in ui: need(re.fullmatch(r"#[0-9A-Fa-f]{6}", ui[key]) and contrast(ui[key], bg) >= 2, f"{key}: kontrast")
for key in ("logo", "composerIcon", "logoDark", "composerIconDark"):
    if key not in ui: need(key.endswith("Dark"), f"{key}: chybí"); continue
    data = files.get(ui[key][2:]) if ui[key].startswith("./") else None
    if data is None: errors.append(f"{key}: soubor v balíčku není"); continue
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", data[16:24]); need(w == h and 48 <= w <= 4096 and len(data) <= 5 << 20, f"{key}: čtverec 48 až 4096 px do 5 MiB")
cases = review.get("test_cases", {})
need(len(cases.get("positive", [])) == 5 and all(c.get("description") and c.get("prompt") and c.get("tools_triggered") and c.get("expected_behavior") for c in cases.get("positive", [])), "review: právě 5 úplných pozitivních scénářů")
need(len(cases.get("negative", [])) == 3 and all(c.get("description") and c.get("prompt") for c in cases.get("negative", [])), "review: právě 3 negativní scénáře")
need(not {"test_credentials", "reviewer_instructions"} & set(review), "review: přístupové údaje do balíčku nepatří")
need(pub.get("release_notes"), "release_notes")
for loc, t in pub.get("translations", {}).items(): need(len(t.get("subtitle") or "") <= 30 and len(t.get("description") or "") <= 4000, f"překlad {loc}")
if not review.get("demo_recording_url"): warnings.append("chybí video pro recenzi (--video URL), před odesláním je povinné")

need(mcp.get("$schema") == "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json" and len(mcp["mcpServers"]) == 1, "mcp.json: schéma a právě jeden server")
server = next(iter(mcp["mcpServers"].values())); auth = server.get("extensions", {}).get("com.openai", {}).get("auth", {})
need(server.get("type") == "streamable-http" and server["url"].startswith("https://") and not server.get("headers"), "mcp.json: veřejná HTTPS adresa bez hlaviček")
need(auth.get("type") in {"none", "mixed", "oauth"} and not {"clientSecret", "privateKey"} & set(auth.get("client", {})), "mcp.json: auth.type")
for name, data in files.items():
    if name.endswith((".json", ".md", ".yaml", ".svg")):
        text = data.decode(); need(not SECRET.search(text), f"{name}: možné tajemství"); need(not PLACEHOLDER.search(text), f"{name}: zástupný text nebo testovací adresa")

def fetch(url, body=None):
    head = {"User-Agent": "chatgpt-plugin-build/1.0", "Accept": "application/json, text/event-stream" if body else "text/html,*/*", "x-mcp-source": "test"}
    if body: head["Content-Type"] = "application/json"; body = json.dumps(body).encode()
    with urllib.request.urlopen(urllib.request.Request(url, body, head), timeout=20) as r: return r.status, r.read().decode("utf-8", "replace") if body else ""
if not a.offline:
    for url in {ui[k] for k in ("websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL")} | ({a.video} if a.video else set()):
        try: need(url.startswith("https://") and fetch(url)[0] == 200, f"{url}: neodpovídá 200")
        except Exception as e: errors.append(f"{url}: {e}")
    if auth.get("type") == "none":
        try:
            _, text = fetch(server["url"], {"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}})
            tools = {t["name"]: t for t in json.loads(text[text.index("{"):])["result"]["tools"]}
            for t in tools.values(): need({"readOnlyHint", "destructiveHint", "openWorldHint"} <= set(t["annotations"]) and t.get("description"), f"{t['name']}: popis a tři anotace")
            for c in cases["positive"]:
                for t in c["tools_triggered"].split(","): need(t.strip() in tools, f"scénář používá neznámý nástroj {t.strip()}")
        except Exception as e: errors.append(f"{server['url']}: {e}")

for w in warnings: print("POZOR:", w)
if errors: print("CHYBY:\n- " + "\n- ".join(errors)); sys.exit(1)
buffer = io.BytesIO()
with zipfile.ZipFile(buffer, "w") as z:
    for name in sorted(files):
        info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)); info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o644 << 16; info.create_system = 3; z.writestr(info, files[name])
out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True); target = out / f"{manifest['name']}-chatgpt-{manifest['version']}.zip"; target.write_bytes(buffer.getvalue())
digest = hashlib.sha256(buffer.getvalue()).hexdigest(); (out / (target.name + ".sha256")).write_text(f"{digest}  {target.name}\n")
print(f"OK {target} ({len(files)} souborů, {len(buffer.getvalue())} B)\nsha256 {digest}")
