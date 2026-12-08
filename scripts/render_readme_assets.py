#!/usr/bin/env python3
"""Render source-controlled animated SVG assets to GIF for GitHub README.

Requires Python Pillow, Playwright and Chromium. Run from any directory:
    python3 scripts/render_readme_assets.py
    python3 scripts/render_readme_assets.py --only banner

SVG owns the complete design and text. Pillow only encodes existing frames;
there are no generated text overlays or external services. The SVG animation
clock is sampled deterministically, avoiding slow real-time recording.
"""
from __future__ import annotations

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
JOBS = {
    'banner': ('afnova-banner', 1100, 360, 6),
    'flow': ('afnova-data-flow', 1100, None, 6),
    'architecture': ('afnova-architecture', 1100, None, 6),
}


def render(browser, name: str, fps: int) -> None:
    stem, width, height, seconds = JOBS[name]
    svg = ASSETS / f'{stem}.svg'
    if not svg.exists():
        raise FileNotFoundError(svg)
    import xml.etree.ElementTree as ET
    bounds = [float(value) for value in ET.parse(svg).getroot().attrib['viewBox'].split()]
    height = height or round(width * bounds[3] / bounds[2])
    page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
    # Inline trusted local SVG to control SMIL time; no application code involved.
    page.set_content('<!doctype html><html><head><style>html,body{margin:0;background:#080f26}svg{display:block;width:100%;height:100vh}</style></head><body>' + svg.read_text() + '</body></html>')
    page.evaluate('document.querySelector("svg").pauseAnimations()')
    frames = []
    for index in range(seconds * fps):
        page.evaluate('time => document.querySelector("svg").setCurrentTime(time)', index / fps)
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        frames.append(Image.open(BytesIO(page.screenshot())).convert('RGB'))
        if index % fps == 0:
            print(f'{name}: {index // fps + 1}/{seconds} seconds rendered', flush=True)
    page.close()
    # Shared palette prevents frame-to-frame color flicker. Encode only, no drawing.
    samples = [frame.resize((275, max(1, round(frame.height / 4)))) for frame in frames[::fps]]
    atlas = Image.new('RGB', (275, sum(sample.height for sample in samples)))
    y = 0
    for sample in samples:
        atlas.paste(sample, (0, y))
        y += sample.height
    palette = atlas.quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    encoded = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
    target = ASSETS / f'{stem}.gif'
    encoded[0].save(target, save_all=True, append_images=encoded[1:], duration=round(1000 / fps), loop=0, optimize=True, disposal=1)
    frames[0].save(ASSETS / f'{stem}-static.png')
    with Image.open(target) as check:
        if check.n_frames < 2:
            raise RuntimeError(f'{target} is not animated')
        print(f'{target.name}: {check.n_frames} frames, {target.stat().st_size:,} bytes', flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', choices=JOBS)
    parser.add_argument('--fps', type=int, default=8)
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    args = parser.parse_args()
    if not 2 <= args.fps <= 24:
        parser.error('--fps must be between 2 and 24')
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
        try:
            for name in ([args.only] if args.only else JOBS):
                render(browser, name, args.fps)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
