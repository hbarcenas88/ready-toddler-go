#!/usr/bin/env python3
"""Create deterministic WebP activity derivatives from local Stitch exports."""

import argparse
import json
from collections import deque
from pathlib import Path

from PIL import Image


def flood_fill_edge_matte(image: Image.Image, lightness_min: int, chroma_max: int) -> Image.Image:
    pixels = image.load()
    width, height = image.size
    queued = deque()
    seen = set()

    border_colours = set()
    for x in range(width):
        border_colours.update((tuple(channel // 16 for channel in pixels[x, 0][:3]), tuple(channel // 16 for channel in pixels[x, height - 1][:3])))
    for y in range(height):
        border_colours.update((tuple(channel // 16 for channel in pixels[0, y][:3]), tuple(channel // 16 for channel in pixels[width - 1, y][:3])))

    def near_white(x: int, y: int) -> bool:
        red, green, blue, alpha = pixels[x, y]
        chroma = max(red, green, blue) - min(red, green, blue)
        colour_bin = (red // 16, green // 16, blue // 16)
        matches_edge_colour = colour_bin in border_colours
        return alpha > 0 and ((min(red, green, blue) >= lightness_min and chroma <= chroma_max) or matches_edge_colour)

    for x in range(width):
        queued.extend(((x, 0), (x, height - 1)))
    for y in range(height):
        queued.extend(((0, y), (width - 1, y)))

    while queued:
        x, y = queued.popleft()
        if (x, y) in seen or not near_white(x, y):
            continue
        seen.add((x, y))
        red, green, blue, _ = pixels[x, y]
        pixels[x, y] = (red, green, blue, 0)
        for nx, ny in (
            (x - 1, y - 1), (x, y - 1), (x + 1, y - 1),
            (x - 1, y),                 (x + 1, y),
            (x - 1, y + 1), (x, y + 1), (x + 1, y + 1),
        ):
            if 0 <= nx < width and 0 <= ny < height:
                queued.append((nx, ny))
    return image


def remove_edge_connected_near_white_matte(image: Image.Image) -> Image.Image:
    # Flood only low-chroma light matte connected to an outer edge. Do not erase
    # interior white highlights on eyes, teeth, clouds, bubbles, or clothing.
    return flood_fill_edge_matte(image, lightness_min=160, chroma_max=100)


def write_derivative(source_path: Path, output_path: Path, mode: str, target_size: tuple[int, int]):
    image = Image.open(source_path).convert("RGBA")
    image.thumbnail(target_size, Image.Resampling.LANCZOS)
    if mode == "cutout":
        image = remove_edge_connected_near_white_matte(image)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(output_path, "WEBP", quality=88, method=6, lossless=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--downloads-root", type=Path, required=True)
    parser.add_argument("--jobs", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    jobs = json.loads(args.jobs.read_text(encoding="utf-8"))

    for job in jobs:
        if "environmental_1/screen.png" in job["source"].replace("\\", "/"):
            raise ValueError(f"Rejected known bad vapor export: {job['source']}")
        source = args.downloads_root / Path(job["source"])
        output = args.out / Path(job["output"])
        image = Image.open(source).convert("RGBA")
        if "crop" in job:
            image = image.crop(tuple(job["crop"]))
        image.thumbnail(tuple(job["targetSize"]), Image.Resampling.LANCZOS)
        if job["mode"] == "cutout":
            image = remove_edge_connected_near_white_matte(image)
        output.parent.mkdir(parents=True, exist_ok=True)
        image.save(output, "WEBP", quality=88, method=6, lossless=False)
        print(f"prepared {job['sceneId']} {job['role']}: {job['output']}")


if __name__ == "__main__":
    main()
