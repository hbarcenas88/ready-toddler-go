#!/usr/bin/env python3
"""Validate the local Storybook derivatives before asset registry use."""

import argparse
import json
from pathlib import Path

from PIL import Image


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--jobs", type=Path, required=True)
    parser.add_argument("--root", type=Path, required=True)
    args = parser.parse_args()
    jobs = json.loads(args.jobs.read_text(encoding="utf-8"))

    for job in jobs:
        if "environmental_1/screen.png" in job["source"].replace("\\", "/"):
            raise ValueError(f"Rejected known bad vapor export: {job['source']}")
        output = args.root / Path(job["output"])
        if not output.is_file():
            raise FileNotFoundError(output)
        with Image.open(output) as image:
            if image.format != "WEBP":
                raise ValueError(f"Not WebP: {output}")
            if image.width > job["targetSize"][0] or image.height > job["targetSize"][1]:
                raise ValueError(f"Oversized derivative: {output} is {image.size}")
            if job["mode"] == "cutout" and "A" not in image.getbands():
                raise ValueError(f"Cutout has no alpha channel: {output}")
            if job["mode"] == "cutout":
                alpha = image.getchannel("A")
                if job.get("requireTransparentPixels") and alpha.getextrema()[0] >= 255:
                    raise ValueError(f"Cutout has no real transparent pixels: {output}")
                edge = list(alpha.crop((0, 0, image.width, 1)).get_flattened_data())
                edge += list(alpha.crop((0, image.height - 1, image.width, image.height)).get_flattened_data())
                edge += list(alpha.crop((0, 0, 1, image.height)).get_flattened_data())
                edge += list(alpha.crop((image.width - 1, 0, image.width, image.height)).get_flattened_data())
                if any(value > 0 for value in edge):
                    raise ValueError(f"Cutout matte remains on outer edge: {output}")
        print(f"verified {job['sceneId']} {job['role']}: {job['output']}")


if __name__ == "__main__":
    main()
