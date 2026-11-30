#!/usr/bin/env python3
"""Measure the editing style of reference reels -> assets/reference/<name>/analysis.json + contact sheets.

Usage:  python3 src/clone_style.py <name> <reel-url> [<reel-url> ...]
        (set YTDLP_COOKIES_BROWSER=chrome if Instagram asks for a login)

Downloads are for analysis only and stay in assets/reference/ (git-ignored). Never reuse the footage.
Claude then reads analysis.json + sheet-*.png and writes style_sheets/<name>.json (see the clone-style skill).
"""
import colorsys, json, os, re, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def sh(args):
    return subprocess.run(args, capture_output=True, text=True)


def probe(f):
    j = json.loads(sh(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', str(f)]).stdout)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video')
    num, den = (v.get('avg_frame_rate') or '30/1').split('/')
    return float(j['format']['duration']), int(v['width']), int(v['height']), round(float(num) / max(float(den), 1), 2)


def cuts(f, thr=0.32):
    err = sh(['ffmpeg', '-hide_banner', '-i', str(f), '-vf', f"select='gt(scene,{thr})',showinfo", '-an', '-f', 'null', '-']).stderr
    return [float(x) for x in re.findall(r'pts_time:([\d.]+)', err)]


def beats(f, fps=4):
    """Visual beats: moments where the picture changes sharply relative to the reel's own baseline.
    Catches motion-graphics 'cuts' on dark backgrounds that scene detection misses."""
    w, h = 72, 128
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(f), '-vf', f'fps={fps},scale={w}:{h},format=gray',
                          '-f', 'rawvideo', '-'], capture_output=True).stdout
    n = len(raw) // (w * h)
    if n < 3:
        return []
    fr = [raw[i * w * h:(i + 1) * w * h] for i in range(n)]
    d = [sum(abs(a - b) for a, b in zip(fr[i], fr[i - 1])) / (w * h) for i in range(1, n)]
    mean = sum(d) / len(d); sd = (sum((x - mean) ** 2 for x in d) / len(d)) ** 0.5
    thr = mean + 1.2 * sd
    out, last = [], -9
    for i, x in enumerate(d):
        t = (i + 1) / fps
        if x > thr and t - last >= 0.75:
            out.append(round(t, 2)); last = t
    return out


def loudness(f):
    err = sh(['ffmpeg', '-hide_banner', '-i', str(f), '-vn', '-af', 'ebur128', '-f', 'null', '-']).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', err)
    return float(m[-1]) if m else None


def speech_ratio(f, dur):
    err = sh(['ffmpeg', '-hide_banner', '-i', str(f), '-vn', '-af', 'silencedetect=noise=-35dB:d=0.3', '-f', 'null', '-']).stderr
    silent = sum(float(x) for x in re.findall(r'silence_duration: ([\d.]+)', err))
    return round(max(0.0, 1 - silent / dur), 2) if dur else None


def frames(f, dur, n=12, out=None):
    ims = []
    for k in range(n):
        t = dur * (k + 0.5) / n
        p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', f'{t:.2f}', '-i', str(f), '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True)
        if p.stdout:
            from io import BytesIO
            ims.append(Image.open(BytesIO(p.stdout)).convert('RGB'))
    if out and ims:
        w = 270; h = int(w * ims[0].height / ims[0].width)
        cols = 6; rows = (len(ims) + cols - 1) // cols
        sheet = Image.new('RGB', (w * cols, h * rows), 'black')
        for i, im in enumerate(ims):
            sheet.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
        sheet.save(out)
    return ims


def palette(ims, k=6):
    if not ims:
        return [], None, None
    strip = Image.new('RGB', (160 * len(ims), 284))
    for i, im in enumerate(ims):
        strip.paste(im.resize((160, 284)), (160 * i, 0))
    q = strip.quantize(colors=k, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: k * 3]
    counts = sorted(q.getcolors(), reverse=True)
    total = sum(c for c, _ in counts)
    cols = [{'hex': '#%02x%02x%02x' % tuple(pal[i * 3:i * 3 + 3]), 'share': round(c / total, 3)} for c, i in counts]
    px = list(strip.resize((64, 114)).getdata())
    hsv = [colorsys.rgb_to_hsv(*(x / 255 for x in p)) for p in px]
    return cols, round(sum(v for _, _, v in hsv) / len(hsv), 2), round(sum(s for _, s, _ in hsv) / len(hsv), 2)


def main():
    if len(sys.argv) < 2:  # name only = re-analyse already-downloaded reels
        print(__doc__); sys.exit(1)
    name, urls = re.sub(r'[^a-z0-9-]+', '-', sys.argv[1].lower()), sys.argv[2:]
    d = ROOT / 'assets' / 'reference' / name
    d.mkdir(parents=True, exist_ok=True)
    for u in urls:
        args = ['yt-dlp', '--no-playlist', '-f', 'mp4/best', '-o', str(d / 'reel-%(id)s.%(ext)s'), u]
        if os.environ.get('YTDLP_COOKIES_BROWSER'):
            args[1:1] = ['--cookies-from-browser', os.environ['YTDLP_COOKIES_BROWSER']]
        r = sh(args)
        print(('downloaded ' if r.returncode == 0 else 'FAILED ') + u + ('' if r.returncode == 0 else '\n  ' + r.stderr.strip()[-300:]))
    reels = []
    for i, f in enumerate(sorted(d.glob('reel-*.mp4'))):
        dur, w, h, fps = probe(f)
        c = cuts(f)
        if len(c) < dur / 15:  # dark / motion-graphics reels change subtly -> retry more sensitively
            c = cuts(f, 0.1)
        ims = frames(f, dur, out=d / f'sheet-{i + 1}.png')
        cols, bright, sat = palette(ims)
        shots = len(c) + 1
        bt = beats(f)
        reels.append({'file': f.name, 'duration_s': round(dur, 1), 'size': f'{w}x{h}', 'fps': fps,
                      'cuts': len(c), 'avg_shot_s': round(dur / shots, 2), 'cuts_per_min': round(len(c) / dur * 60, 1),
                      'visual_beats': len(bt), 'avg_beat_s': round(dur / (len(bt) + 1), 2), 'beat_times': bt,
                      'loudness_lufs': loudness(f), 'speech_ratio': speech_ratio(f, dur),
                      'palette': cols, 'brightness': bright, 'saturation': sat, 'contact_sheet': f'sheet-{i + 1}.png'})
        print(f'  {f.name}: {dur:.0f}s, {len(c)} hard cuts, {len(bt)} visual beats (one every {dur / (len(bt) + 1):.2f}s), brightness {bright}, saturation {sat}')
    if not reels:
        print('No reels analysed.'); sys.exit(2)
    avg = lambda k: round(sum(r[k] for r in reels if r[k] is not None) / max(1, sum(1 for r in reels if r[k] is not None)), 2)
    summary = {'name': name, 'reels': len(reels), 'avg_shot_s': avg('avg_shot_s'), 'cuts_per_min': avg('cuts_per_min'), 'avg_beat_s': avg('avg_beat_s'),
               'loudness_lufs': avg('loudness_lufs'), 'brightness': avg('brightness'), 'saturation': avg('saturation'),
               'speech_ratio': avg('speech_ratio')}
    json.dump({'summary': summary, 'reels': reels}, open(d / 'analysis.json', 'w'), indent=2, ensure_ascii=False)
    print('\nsummary:', json.dumps(summary, ensure_ascii=False))
    print(f'wrote {d / "analysis.json"} and contact sheets — now let Claude look at them and write style_sheets/{name}.json')


if __name__ == '__main__':
    main()
