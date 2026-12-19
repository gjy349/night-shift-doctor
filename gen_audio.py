import asyncio, json, os, importlib.util, edge_tts
from mutagen.mp3 import MP3

spec = importlib.util.spec_from_file_location("b", "build_bank3.py")
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
R = m.R

VOICE = "en-GB-SoniaNeural"
tasks = [(r[1], r[5]) for r in R if r[5] != m.N]
print(len(tasks), "clips")

os.makedirs("audio", exist_ok=True)
out = {}
async def one(qid, text):
    p = f"audio/{qid}.mp3"
    if not os.path.exists(p) or os.path.getsize(p) < 2000:
        await edge_tts.Communicate(text, VOICE, rate="-8%").save(p)
    out[qid] = round(MP3(p).info.length, 2)

async def main():
    for qid, text in tasks:
        for attempt in range(3):
            try:
                await one(qid, text); break
            except Exception as e:
                print("retry", qid, e); await asyncio.sleep(1)
asyncio.run(main())
json.dump(out, open("audio/durations.json","w"), indent=1)
print(json.dumps(out, indent=0)[:400])
print("total sec", round(sum(out.values()),1))
