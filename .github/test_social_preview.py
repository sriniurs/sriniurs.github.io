import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image
import seo_meta
from social_preview import rendered_share


class SocialPreviewTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.article = self.root / 'sample' / 'index.html'
        self.article.parent.mkdir()
        self.cover = self.article.with_name('card-cover.jpg')
        Image.new('RGB', (884, 644), '#a94b29').save(self.cover)
        self.head = seo_meta.Head()
        self.url = seo_meta.BASE + '/sample/'

    def choose(self, hook=None):
        return seo_meta.article_cover(self.article, self.head, self.url,
                                      'Long article title', '', None, hook)

    def test_export_is_separate_stable_and_sized_for_links(self):
        original = self.cover.read_bytes()
        share = rendered_share(self.article, 'What’s on the menu?')
        self.assertNotEqual(share, self.cover)
        with Image.open(share) as image:
            self.assertEqual((image.format, image.size), ('JPEG', (1200, 630)))
        self.assertEqual(self.cover.read_bytes(), original)
        self.assertEqual(rendered_share(self.article, 'What’s on the menu?'), share)
        self.assertNotEqual(rendered_share(self.article, 'A different question?'), share)
        Image.new('RGB', (884, 644), '#394a61').save(self.cover)
        self.assertNotEqual(rendered_share(self.article, 'What’s on the menu?'), share)

    def test_existing_generic_is_only_replaced_for_opted_in_story(self):
        old = self.article.with_name('og-share.jpg')
        old.write_bytes(self.cover.read_bytes())
        self.head.meta['og:image'] = '/sample/og-share.jpg'
        with patch.object(seo_meta, 'ROOT', self.root):
            self.assertEqual(self.choose(), old)
            for hook in ('', 'A short hook?'):
                self.assertNotEqual(self.choose(hook), old)
            self.cover.unlink()
            self.assertEqual(self.choose('A short hook?'), old)

    def test_a_long_hook_does_not_block_publishing(self):
        self.assertEqual(rendered_share(self.article, 'A' * 56), rendered_share(self.article))

    def test_distinct_explicit_custom_preview_is_preserved(self):
        custom = self.article.with_name('custom-og-share.jpg')
        custom.write_bytes(self.cover.read_bytes())
        self.head.meta['og:image'] = '/sample/custom-og-share.jpg'
        with patch.object(seo_meta, 'ROOT', self.root):
            self.assertEqual(self.choose('A different hook?'), custom)


if __name__ == '__main__':
    unittest.main()
