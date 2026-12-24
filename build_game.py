#!/usr/bin/env python3
# 组装 night-shift.html：题库数据 + 音频 base64 + 角色图 base64
import base64, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_bank3 import R

BASE = os.path.dirname(os.path.abspath(__file__))
WNAME = {"W1":"CARDINALS","W2":"ORDINALS","W3":"DATES","W4":"WEEKDAYS","W5":"FINAL SPRINT"}

wards = {k:{"id":k,"name":v,"q":[]} for k,v in WNAME.items()}
for row in R:
    ward, qid, qtype, skill, stem, audio, answer, options, memo = row
    ward = ward.split()[0]
    stem = re.sub(r"（\s*\d+\s*格）", "", stem).strip()
    q = {"id":qid,"type":qtype,"skill":skill,"stem":stem,
         "audio":None if (not audio or audio.startswith("—")) else qid,
         "answer":answer,"options":options,"memo":memo}
    wards[ward]["q"].append(q)

DATA = {"wards":[wards[k] for k in ["W1","W2","W3","W4","W5"]]}

# extra lesson packs from packs/*.json (cartridge system)
PACKS = [
    {
        "id": "numbers-dates",
        "title": "Numbers & Dates",
        "subtitle": "GRADE 7 · 60 ORDERS · 33 AUDIO CLIPS",
        "badge": "AUDIO",
        "wards": DATA["wards"],
    }
]
pdir = os.path.join(BASE, "packs")
if os.path.isdir(pdir):
    for fn in sorted(os.listdir(pdir)):
        if not fn.endswith(".json"): continue
        try:
            pk = json.load(open(os.path.join(pdir, fn), encoding="utf-8"))
            if isinstance(pk, dict) and pk.get("id") and isinstance(pk.get("wards"), list):
                PACKS.append(pk)
        except Exception as e:
            print("PACK WARN", fn, e)

# audio
clips = {}
adir = os.path.join(BASE,"audio")
for q in [q for w in DATA["wards"] for q in w["q"]]:
    if not q["audio"]: continue
    fp = os.path.join(adir, q["id"]+".mp3")
    if not os.path.exists(fp):
        print("MISSING", fp); continue
    clips[q["id"]] = "data:audio/mpeg;base64," + base64.b64encode(open(fp,"rb").read()).decode()

dur = json.load(open(os.path.join(adir,"durations.json"),encoding="utf-8"))
dur = {k:round(float(v),2) for k,v in dur.items() if k in clips}

def b64img(p):
    ext = "png" if p.lower().endswith("png") else "jpeg"
    return f"data:image/{ext};base64," + base64.b64encode(open(p,"rb").read()).decode()

doc_open = b64img(os.path.join(BASE,"assets","doctor_cut.png"))
doc_say  = b64img(os.path.join(BASE,"assets","doctor_say340.png"))
pat      = b64img(os.path.join(BASE,"assets","patient_cut.png"))

tpl = open(os.path.join(BASE,"night-shift.template.html"),encoding="utf-8").read()
base_html = (tpl.replace("__DATA__", json.dumps(DATA, ensure_ascii=False))
                .replace("__PACKS__", json.dumps(PACKS, ensure_ascii=False))
                .replace("__CLIPS__", json.dumps(clips))
                .replace("__DUR__", json.dumps(dur))
                .replace("__DOCTOR_SAY__", doc_say)
                .replace("__PATIENT__", pat)
                .replace("__DOCTOR__", doc_open))

out = os.path.join(BASE,"night-shift.html")
open(out,"w",encoding="utf-8").write(base_html.replace("__HOMEWORK_ONLY__", "false"))

hw_out = os.path.join(BASE,"homework.html")
open(hw_out,"w",encoding="utf-8").write(base_html.replace("__HOMEWORK_ONLY__", "true"))

n_listen = len(clips)
print("packs", len(PACKS), [p["id"] for p in PACKS])
print("clips", n_listen, "total", sum(dur.values()), "s")
print("q per ward", [len(w["q"]) for w in DATA["wards"]])
print("size", round(os.path.getsize(out)/1024), "KB ->", out)
print("size", round(os.path.getsize(hw_out)/1024), "KB ->", hw_out)
