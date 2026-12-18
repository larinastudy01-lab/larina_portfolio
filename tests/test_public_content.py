"""Privacy boundaries matter more than snapshots of the templates."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import content
from localization import localize_html


class PublicContentTests(unittest.TestCase):
    def setUp(self):
        env=patch.dict('os.environ',{'PORTFOLIO_CMS_SNAPSHOT':'','SUPABASE_URL':'','SUPABASE_PUBLISHABLE_KEY':''})
        env.start();self.addCleanup(env.stop)

    def test_initial_locale_does_not_mutate_json_code_or_filter_values(self):
        html = '<html lang="zh-Hant"><h1>Explore My Work</h1><select><option value="Research">Research</option></select><code>Research</code><script type="application/json">{"title":"Research"}</script></html>'
        result = localize_html(html)
        self.assertIn('<h1>探索作品</h1>', result)
        self.assertIn('value="Research"', result)
        self.assertIn('<code>Research</code>', result)
        self.assertIn('{"title":"Research"}', result)

    def test_private_notes_never_enter_public_adapter_or_backlinks(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            notes = root / 'content/notes'
            notes.mkdir(parents=True)
            fixtures = [('public-note', 'true', 'published'), ('private-note', 'false', 'published'), ('draft-note', 'true', 'draft')]
            for note_id, publish, status in fixtures:
                (notes / f'{note_id}.md').write_text(
                    f'---\nid: {note_id}\ntitle: {note_id}\nsummary: Summary\nupdated: "2026-12-09"\npublish: {publish}\nstatus: {status}\n---\n[[public-note]]', encoding='utf-8')
            with patch.object(content, 'ROOT', root):
                exported = content.public_notes()
            self.assertEqual([note['id'] for note in exported], ['public-note'])
            self.assertEqual([note['id'] for note in exported[0]['backlinks']], ['public-note'])

    def test_draft_project_override_cannot_republish_or_enter_search(self):
        original = content.read_data
        def records(name):
            if name == 'project_details':
                return [{'id': 'executive-function', 'status': 'draft'}]
            return original(name)
        with patch.object(content, 'read_data', records):
            self.assertNotIn('executive-function', {p['id'] for p in content.public_projects()})
            self.assertNotIn('executive-function', {p['id'] for p in content.search_documents()})

    def test_unsafe_markdown_protocols_are_blocked(self):
        rendered = content.safe_note_html('<p><a href="javascript:alert(1)">x</a><a href="&#106;avascript:alert(1)">y</a><a href="https://example.org">valid</a></p>')
        self.assertNotIn('javascript', rendered)
        self.assertIn('href="https://example.org"', rendered)

    def test_search_is_json_serializable_and_contains_no_archived_project(self):
        records = content.search_documents()
        json.dumps(records, ensure_ascii=False)
        ids = {record['id'] for record in records}
        for project in content.read_data('projects'):
            if project.get('published') is False:
                self.assertNotIn(project['id'], ids)


if __name__ == '__main__':
    unittest.main()
