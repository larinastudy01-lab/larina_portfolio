import hashlib
import json
import unittest
from datetime import datetime,timezone,timedelta
from pathlib import Path
from unittest.mock import patch
import cms
import content
from app import app

class V2Tests(unittest.TestCase):
    def setUp(self):
        config=patch.object(cms,'public_file_config',return_value={'url':'','publishableKey':''})
        config.start();self.addCleanup(config.stop)
        env=patch.dict('os.environ',{'PORTFOLIO_CMS_SNAPSHOT':'','SUPABASE_URL':'','SUPABASE_PUBLISHABLE_KEY':''})
        env.start();self.addCleanup(env.stop)

    def test_public_boundary_filters_all_states_and_visibility(self):
        now=datetime.now(timezone.utc)
        for status in ['draft','scheduled','published','archived']:
            for visibility in ['public','unlisted','password_protected','private']:
                for delta in [-1,1]:
                    item=dict(status=status,visibility=visibility,published_at=(now+timedelta(days=delta)).isoformat())
                    self.assertEqual(cms.is_public(item,now),status in {'scheduled','published'} and visibility=='public' and delta<0)
        self.assertFalse(cms.is_public({'status':'published','visibility':'public','published_at':'invalid'}))

    def test_block_renderer_escapes_html_and_unsafe_protocols(self):
        html=str(cms.render_blocks([{'type':'paragraph','text':'<script>alert(1)</script>'},
             {'type':'image','url':'javascript:alert(1)','text':'x'},
             {'type':'link','url':'data:text/html,test','text':'x'},
             {'type':'heading','text':'Heading','level':99},
             {'type':'youtube','text':'javascript:'}]))
        self.assertNotIn('<script',html)
        self.assertNotIn('javascript:',html)
        self.assertNotIn('data:text',html)
        self.assertIn('<h3',html)

    def test_original_source_data_and_assets_are_unchanged(self):
        baseline=json.loads((cms.ROOT/'reports/v2-baseline.json').read_text(encoding='utf-8'))
        for path,record in baseline['files'].items():
            if path.startswith(('data/','asset/','static/images/','static/files/','content/')):
                raw=(cms.ROOT/path).read_bytes()
                expected=record['sha256']
                if 'text_lf_sha256' in record:
                    raw=raw.replace(b'\r\n',b'\n')
                    expected=record['text_lf_sha256']
                self.assertEqual(hashlib.sha256(raw).hexdigest(),expected,path)

    def test_public_search_excludes_private_future_and_unlisted(self):
        original=json.loads((cms.ROOT/'data/v2_content.json').read_text(encoding='utf-8'))
        for status,visibility in [('draft','public'),('published','private'),('published','unlisted'),('published','password_protected')]:
            fixture=dict(original[0],id='sensitive-sentinel',slug='sensitive-sentinel',status=status,visibility=visibility)
            with patch.object(cms,'snapshot',return_value={'content':original+[fixture]}):
                self.assertNotIn('sensitive-sentinel',json.dumps(content.search_documents()))

    def test_new_pages_and_old_links_render_and_admin_is_noindex(self):
        with app.test_client() as client:
            for path in ['/','/welcome/','/journal/','/ideas/','/journal/article/','/ideas/view/','/privacy/','/admin/']:
                self.assertEqual(client.get(path).status_code,200,path)
            admin=client.get('/admin/').get_data(as_text=True)
            self.assertIn('noindex, nofollow',admin)
            self.assertIn('尚未連接 Supabase',admin)
            self.assertNotIn('service_role',admin)

    def test_secret_keys_are_rejected_as_public_build_config(self):
        for key in ['sb_secret_fake','eyJhbGciOiJSUzI1NiJ9.fake']:
            with patch.dict('os.environ',{'SUPABASE_PUBLISHABLE_KEY':key}):
                with self.assertRaises(ValueError):cms.public_config()

    def test_legacy_template_links_also_reject_stored_unsafe_urls(self):
        from localization import localize_html
        result=localize_html('<a href="javascript:alert(1)">x</a><img src="data:text/html,test"><a href="https://example.org">ok</a>')
        self.assertNotIn('javascript:',result)
        self.assertNotIn('data:text',result)
        self.assertIn('https://example.org',result)

    def test_public_content_snapshot_removes_legacy_private_notes(self):
        with patch.object(cms,'snapshot',return_value={'content':[]}):
            self.assertEqual(content.public_notes(),[])
            self.assertEqual(content.public_projects(),[])

    def test_managed_project_fields_render_without_unrelated_demo(self):
        row=dict(id='managed-project',kind='project',slug='managed-project',title={'en':'Managed title'},
                 summary={'en':'Managed summary'},body={},data={'demo_url':'https://example.org/demo','results':'Documented outcome'},
                 status='published',visibility='public',published_at='2026-01-01T00:00:00Z',
                 sort_order=2,tags=['Actual tag'],cover_url='https://example.org/cover.webp')
        with patch.object(cms,'snapshot',return_value={'content':[row]}):
            item=content.public_projects()[0]
            self.assertEqual(item['priority'],2)
            self.assertEqual(item['tags'],['Actual tag'])
            self.assertEqual(item['cover_url'],row['cover_url'])
            with app.test_client() as client:
                html=client.get('/projects/managed-project/').get_data(as_text=True)
            self.assertIn('https://example.org/demo',html)
            self.assertIn('Documented outcome',html)
            self.assertNotIn('data-reflection',html)

if __name__=='__main__':unittest.main()
