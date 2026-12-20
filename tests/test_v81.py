"""Public config and generated, paste-ready setup boundaries."""
import json
import unittest
from unittest.mock import patch
import cms
import universe
from scripts.build_journal_setup import build


class V81Tests(unittest.TestCase):
    def setUp(self):
        env=patch.dict('os.environ',{'SUPABASE_URL':'','SUPABASE_PUBLISHABLE_KEY':''})
        env.start();self.addCleanup(env.stop)

    def test_single_public_file_enables_backend_without_environment_inputs(self):
        with patch.object(cms,'public_file_config',return_value={'url':'https://fixture.supabase.co/','publishableKey':'sb_publishable_fixture'}):
            config=cms.public_config()
            self.assertTrue(config['configured'])
            self.assertEqual(config['url'],'https://fixture.supabase.co')
            self.assertEqual(universe.public_articles(),[])

    def test_missing_partial_and_unsafe_config_are_distinguished(self):
        with patch.object(cms,'public_file_config',return_value={'url':'','publishableKey':''}):
            self.assertIn('Project URL',cms.public_config()['error'])
        with patch.object(cms,'public_file_config',return_value={'url':'https://fixture.supabase.co','publishableKey':''}):
            self.assertFalse(cms.public_config()['configured'])
            self.assertIn('Publishable Key',cms.public_config()['error'])
        for unsafe in ['sb_secret_never_public','service_role','eyJhbGciOiJIUzI1NiJ9.private']:
            with patch.object(cms,'public_file_config',return_value={'url':'https://fixture.supabase.co','publishableKey':unsafe}):
                with self.assertRaises(ValueError):cms.public_config()

    def test_sql_bundle_is_current_and_uses_all_existing_migrations(self):
        target=cms.ROOT/'supabase/journal_studio_setup.sql'
        self.assertEqual(target.read_text(encoding='utf-8'),build())
        for path in (cms.ROOT/'supabase/migrations').glob('*.sql'):
            self.assertIn(path.name,build())
        self.assertNotIn('DROP TABLE',build().upper())
        self.assertNotIn('TRUNCATE ',build().upper())

    def test_three_article_seed_is_unchanged(self):
        seed=json.loads((cms.ROOT/'data/journal_seed.json').read_text(encoding='utf-8'))
        self.assertEqual(len(seed),3)
        self.assertTrue(all(row['body']['en'] and row['data']['references'] for row in seed))


if __name__=='__main__':unittest.main()
