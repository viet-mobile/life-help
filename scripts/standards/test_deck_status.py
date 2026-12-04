import unittest

from deck_status import recent_seconds_per_language


class RecentSpeedTests(unittest.TestCase):
    def test_excludes_long_gaps_and_keeps_boundary(self):
        completed = [0, 300, 1800, 10800, 12600, 13200]
        self.assertEqual(recent_seconds_per_language(completed), 1050)

    def test_uses_only_five_most_recent_valid_intervals(self):
        completed = [0, 60, 180, 360, 600, 900, 1260]
        self.assertEqual(recent_seconds_per_language(completed), 240)

    def test_no_valid_intervals(self):
        self.assertIsNone(recent_seconds_per_language([0, 0, 1801]))
        self.assertIsNone(recent_seconds_per_language([0]))


if __name__ == "__main__":
    unittest.main()
