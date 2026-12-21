"""A journal-only database must preserve portfolio pages without reviving articles."""
import unittest
from unittest.mock import patch
import cms
import content
from app import app


class JournalScopeTests(unittest.TestCase):
    def test_journal_snapshot_preserves_existing_projects_and_pages(self):
        with patch.object(cms, 'snapshot', return_value={}):
            original = content.public_projects()
            original_sections = cms.sections()
        self.assertEqual(len(original), 14)
        with patch.object(cms, 'snapshot', return_value={'scope': 'journal', 'content': []}):
            self.assertEqual(content.public_projects(), original)
            self.assertEqual(cms.sections(), original_sections)
            with app.test_client() as client:
                self.assertEqual(client.get('/projects/executive-function/').status_code, 200)
                self.assertEqual(client.get('/projects/fitplay/').status_code, 200)

    def test_empty_journal_never_restores_withdrawn_articles_or_notes(self):
        with patch.object(cms, 'snapshot', return_value={'scope': 'journal', 'content': []}):
            self.assertEqual(cms.public_items('article'), [])
            self.assertEqual(content.public_notes(), [])
            docs = content.search_documents()
            self.assertFalse(any(d['kind'] in {'Article', 'Note'} for d in docs))
            self.assertEqual(sum(d['kind'] == 'Project' for d in docs), 14)

    def test_full_managed_snapshots_keep_their_existing_privacy_boundary(self):
        with patch.object(cms, 'snapshot', return_value={'content': []}):
            self.assertEqual(content.public_projects(), [])
            self.assertEqual(cms.public_items('project'), [])


if __name__ == '__main__':
    unittest.main()
