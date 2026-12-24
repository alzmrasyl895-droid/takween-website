#!/usr/bin/env python3
"""توليد مقاطع صوت مساعد تكوين بصوت رجالي سعودي Hamed.

الطريقة (2026-12-24): edge-tts بصوت ar-SA-HamedNeural وطبقة pitch=-10Hz،
وهي الطبقة التي طابقت وسيط التردد الأساسي لعينة
aseel-closest-voice-v17.mp3 المقاس بـYIN ‏(~157Hz على جملة الترحيب،
مقابل ~168Hz للصوت الخام؛ صوت أصيل نفسه وسيطه 126Hz).
النصوص من scripts/voice-segments.mjs (حقل say المشكّل)، والمعرفات كما هي.
الناتج: assets-src/audio/<id>.mp3.b64 (MP3 ‏24kHz/48kbps كما يخرج من edge-tts).

الاستخدام:
  node scripts/voice-segments.mjs /tmp/segments.json
  python3 scripts/generate-voice.py /tmp/segments.json [--limit N] [--force]
يحتاج بروكسي البيئة (https_proxy) إن وُجد، ويعيد المحاولة عند الفشل،
ويتخطى المقاطع المولّدة سابقًا في مجلد العمل المؤقت عند الاستئناف.
"""
import argparse
import asyncio
import base64
import json
import os
import sys

import edge_tts

VOICE = "ar-SA-HamedNeural"
PITCH = "-10Hz"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets-src", "audio")
WORK_DIR = "/tmp/voice-hamed/mp3"


async def gen_one(seg, sem, force):
    path = os.path.join(WORK_DIR, seg["id"] + ".mp3")
    if not force and os.path.exists(path) and os.path.getsize(path) > 1000:
        return seg["id"], "skip"
    async with sem:
        last = None
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(
                    seg["say"],
                    VOICE,
                    pitch=PITCH,
                    proxy=os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY"),
                    connect_timeout=30,
                    receive_timeout=60,
                )
                await comm.save(path)
                if os.path.getsize(path) > 1000:
                    return seg["id"], "ok"
                last = "too small"
            except Exception as exc:  # noqa: BLE001 - نعيد المحاولة مهما كان السبب
                last = f"{type(exc).__name__}: {exc}"
            await asyncio.sleep(2 * (attempt + 1))
        return seg["id"], f"FAIL {last}"


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("segments")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--concurrency", type=int, default=8)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    segs = json.load(open(args.segments, encoding="utf-8"))
    if args.limit:
        segs = segs[: args.limit]
    os.makedirs(WORK_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    sem = asyncio.Semaphore(args.concurrency)
    done = 0
    fails = []
    tasks = [asyncio.create_task(gen_one(s, sem, args.force)) for s in segs]
    for coro in asyncio.as_completed(tasks):
        seg_id, status = await coro
        done += 1
        if status.startswith("FAIL"):
            fails.append((seg_id, status))
            print(f"[{done}/{len(segs)}] {seg_id} {status}", flush=True)
        elif done % 50 == 0 or done == len(segs):
            print(f"[{done}/{len(segs)}] ok", flush=True)

    if fails:
        print(f"FAILED {len(fails)}: {[f[0] for f in fails]}")
        sys.exit(1)

    # كتابة b64 فقط بعد نجاح الكل، حتى لا تختلط أصوات قديمة وجديدة
    for seg in segs:
        data = open(os.path.join(WORK_DIR, seg["id"] + ".mp3"), "rb").read()
        with open(os.path.join(OUT_DIR, seg["id"] + ".mp3.b64"), "w") as fh:
            fh.write(base64.b64encode(data).decode())
    print(f"wrote {len(segs)} b64 files to {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
