import importlib.util
from pathlib import Path
import unittest

from PIL import Image


spec = importlib.util.spec_from_file_location(
    "prepare_storybook_assets", Path(__file__).with_name("prepare-storybook-assets.py")
)
prepare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)


class MatteRemovalTests(unittest.TestCase):
    def test_removes_edge_connected_light_gray_checkerboard(self):
        image = Image.new("RGBA", (5, 5), (230, 230, 230, 255))
        image.putpixel((1, 1), (250, 250, 250, 255))
        image.putpixel((2, 2), (120, 80, 50, 255))

        result = prepare.remove_edge_connected_near_white_matte(image)

        self.assertEqual(result.getpixel((0, 0))[3], 0)
        self.assertEqual(result.getpixel((1, 1))[3], 0)
        self.assertEqual(result.getpixel((2, 2))[3], 255)

    def test_blue_composite_has_no_checkerboard_patch_outside_subject(self):
        image = Image.new("RGBA", (7, 7), (120, 120, 120, 255))
        for x in range(7):
            for y in range(7):
                if (x + y) % 2:
                    image.putpixel((x, y), (150, 150, 150, 255))
        image.putpixel((3, 3), (140, 80, 30, 255))

        result = prepare.remove_edge_connected_near_white_matte(image)
        composite = Image.new("RGBA", result.size, (5, 27, 61, 255))
        composite.alpha_composite(result)

        self.assertEqual(composite.getpixel((0, 0))[:3], (5, 27, 61))
        self.assertEqual(composite.getpixel((1, 1))[:3], (5, 27, 61))
        self.assertEqual(composite.getpixel((3, 3))[:3], (140, 80, 30))


if __name__ == "__main__":
    unittest.main()
