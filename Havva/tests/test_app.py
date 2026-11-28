"""Content rendering and safety checks; no browser or network needed."""
import json
import tempfile
import unittest
from pathlib import Path

from app import BASE_DIR, create_app


class PortfolioTests(unittest.TestCase):
    def setUp(self):
        self.client = create_app().test_client()

    def test_chapters_and_local_assets_render(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        html = response.get_data(as_text=True)
        for state in range(6):
            self.assertIn(f'data-state="{state}"', html)
        self.assertIn("HAVVA — Beyond Form", html)
        self.assertIn("Fragments of influence", html)
        self.assertIn("havvamotevalian@gmail.com", html)
        self.assertIn("havva-seth.jpeg", html)
        import re
        for path in re.findall(r'(?:src|href)="(/static/[^\"]+)"', html):
            with self.client.get(path) as asset:
                self.assertEqual(asset.status_code, 200, path)

    def test_profile_updates_render_and_unsafe_links_do_not(self):
        profile = json.loads((BASE_DIR / "data/profile.json").read_text())
        profile.update({"biography": "A deliberately supplied biography.", "skills": ["Python", "Design"], "linkedin_url": "javascript:alert(1)", "projects": [{"name": "<script>unsafe</script>", "category": "Test", "description": "A supplied project", "url": "https://example.com/work", "image": ""}]})
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "profile.json"
            source.write_text(json.dumps(profile))
            client = create_app(source).test_client()
            html = client.get("/").get_data(as_text=True)
            self.assertIn(profile["biography"], html)
            self.assertIn("Python · Design", html)
            self.assertIn("https://example.com/work", html)
            self.assertIn("&lt;script&gt;", html)
            self.assertNotIn("javascript:alert", html)
            profile["biography"] = "Changed without restarting"
            source.write_text(json.dumps(profile))
            self.assertIn(profile["biography"], client.get("/").get_data(as_text=True))

    def test_health(self):
        self.assertEqual(self.client.get("/health").json, {"status": "ok"})


if __name__ == "__main__":
    unittest.main()
