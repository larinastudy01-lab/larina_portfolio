"""V8 source integrity, public data minimization and backend-config boundaries."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from app import app
import universe
import cms

ROOT = Path(__file__).resolve().parent.parent


class V8Tests(unittest.TestCase):
    def setUp(self):
        config=patch.object(cms,'public_file_config',return_value={'url':'','publishableKey':''})
        config.start();self.addCleanup(config.stop)
        (ROOT / 'tmp').mkdir(exist_ok=True)
        env = patch.dict('os.environ', {'SUPABASE_URL': '', 'SUPABASE_PUBLISHABLE_KEY': '', 'PORTFOLIO_CMS_SNAPSHOT': ''})
        env.start()
        self.addCleanup(env.stop)

    def test_all_extracted_images_match_manifest(self):
        manifest = json.loads((ROOT / 'data/v73_assets.json').read_text(encoding='utf-8'))
        self.assertEqual(manifest['unique_images'], 91)
        for name, size in manifest['files'].items():
            data = (ROOT / 'static/images/v73' / name).read_bytes()
            self.assertEqual(len(data), size)
            self.assertTrue(name.startswith(hashlib.sha256(data).hexdigest()[:20]))

    def test_seed_keeps_both_source_versions_and_references(self):
        original = {r['slug']: r for r in json.loads((ROOT / 'data/v2_content.json').read_text(encoding='utf-8')) if r['kind'] == 'article'}
        seed = universe.seed_articles()
        self.assertEqual(len(seed), 3)
        for row in seed:
            self.assertEqual(row['body']['en'], original[row['slug']]['body']['en'])
            self.assertIn(row['data']['v73_summary'], str(row['body']['zh']))
            self.assertEqual(row['published_at'], original[row['slug']]['published_at'])
            self.assertTrue(row['data']['references'])

    def test_list_has_no_article_bodies(self):
        with app.test_client() as client:
            rows = client.get('/journal-data/index.json').get_json()
            self.assertEqual(len(rows), 3)
            self.assertTrue(all('body' not in r for r in rows))
            self.assertTrue(all('journal_html' not in r['data'] for r in rows))
            self.assertEqual(client.get('/journal-data/not-published.json').status_code, 404)

    def test_configured_site_never_exports_offline_bodies(self):
        with patch.dict('os.environ', {'SUPABASE_URL': 'https://fixture.supabase.co', 'SUPABASE_PUBLISHABLE_KEY': 'sb_publishable_fixture'}):
            with tempfile.TemporaryDirectory(dir=ROOT / 'tmp') as folder:
                universe.export(folder)
                files = list((Path(folder) / 'journal-data').iterdir())
                self.assertEqual([p.name for p in files], ['index.json'])
                self.assertEqual(json.loads(files[0].read_text()), [])
            with app.test_client() as client:
                self.assertEqual(client.get('/journal-data/behavior-before-score.json').status_code, 404)

    def test_source_cms_and_fish_switch_removed_but_animations_retained(self):
        main = (ROOT / 'static/js/universe-0.js').read_text(encoding='utf-8')
        fish = (ROOT / 'static/js/universe-2.js').read_text(encoding='utf-8')
        self.assertNotIn('larina-local-demo-lock', main)
        self.assertNotIn('syncPublic()', main)
        self.assertNotIn('larina-fish', fish)
        self.assertNotIn('小魚游標：', fish)
        self.assertIn('little-fish-cursor', fish)
        self.assertIn('larina-motion', (ROOT / 'static/js/universe-1.js').read_text(encoding='utf-8'))

    def test_legacy_article_links_route_to_hash_reader(self):
        with app.test_client() as client:
            html = client.get('/journal/article/behavior-before-score/').get_data(as_text=True)
            self.assertIn('#journal/behavior-before-score', html)
            self.assertNotIn('Two sessions can have the same accuracy', html)
