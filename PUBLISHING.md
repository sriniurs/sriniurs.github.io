# Daily article queue

Helpers for starting an article, phone QA and rendering the share images are in
`tools/article-kit/` (see its README).

GitHub Actions owns daily publishing. The workflow is `.github/workflows/publish.yml`,
and `.github/publish_due.py` reads `publishing-queue.json`. The former local Codex
publisher is paused. No computer, open app, API key or local files are required.

The primary scheduled check is 05:00 Asia/Kolkata (23:30 UTC on the preceding date).
Hourly recovery checks run at minute 15. GitHub scheduling and Pages deployment can
be delayed; 05:00 is the target, not a guaranteed exact public-live time.

## Adding articles

Upload the finished article to `/<slug>/index.html`, inspect it, and add a pending
entry to `publishing-queue.json`. Numbers must be unique positive integers, ordered
by intended release. Each entry needs its URL, path, title, timezone-aware
`not_before`, status, `published_at` and complete matching `card_html`.
Preserve completed publication records. Insertions can renumber pending entries
when needed to preserve scheduled order. Update their data-queue-number values too.

Every new article must include exactly one GoatCounter script using
`data-goatcounter="https://sriniurs.goatcounter.com/count"` and
`src="https://gc.zgo.at/count.js"`, before its closing body tag. This ensures
visits through direct article links are counted as well as homepage visits.

Do not add pending cards to the homepage or archive early. Public repository files
and direct article URLs are public immediately: this queue schedules homepage
discovery, not private access. Private-until-release material must not be committed
to this public repository before its release time.

## Homepage cover artwork

When preparing a new article upload, create a fresh, story-specific landscape
illustration alongside the article, like a Bhakti or Health cover. Use a painted
editorial style, with no headline, labels, logos, or other overlaid text. Keep
the subject clear at a wide crop and export as a 1200 × 440 WebP.

Include the cover in the same upload under
`assets/magazine/stories/<slug>.webp`, matching the article URL's slug exactly.
The homepage uses it on the article card and in the hero when that article is
featured. If the cover is missing or fails to load, the card's existing
illustration is used. No queue field or scheduling change is needed.

This is homepage artwork only: retain the article's existing illustrations and
layout, and keep its social-preview and vertical-share assets separate.

## Social link previews

Queue entries from `illustrated_share_from` onward get a separate 1200 × 630
JPEG for Facebook, WhatsApp and other link cards. Add an optional `share_hook`
to each new queue entry: a short, story-specific question or phrase (up to
9 words and 55 characters), not a repeat of the full title. The SEO builder crops
the story's painted `card-cover.jpg` (or `cover.jpg`) and adds the hook. Without
a hook, it uses the art alone. It writes versioned social filenames so new crops
do not reuse old image URLs.

For bespoke artwork, provide a separately composed 1200 × 630 JPEG named
`<slug>-custom-og-share.jpg` in the article folder and point the article's
`og:image` at it. The SEO builder preserves that explicit choice. This does
not replace the homepage or WhatsApp Status image, alter article text, or post
anything to social media. Older queue entries keep their existing previews.

## Publishing behaviour

The script validates the queue, source lists and article files before editing.
Before 05:00 IST it does nothing. It also does nothing when today's release is
already recorded or the queue is empty. A future last_published_on is an error.
It considers only the smallest-number pending entry and respects not_before;
it never skips a future entry or publishes several stories to catch up.

It prepends the selected card to the direct `.page > ul` source list in both
`index.html` and `archive/index.html`, before `theme-groups-js`. Existing cards
with the same canonical link are replaced by one updated card at the front.
It preserves the hero, all other articles, scripts, styles and analytics.
Delayed runs use the actual release date, rather than backdating the card.

The queue's selected entry, published_at and last_published_on are updated with
both collection pages in one commit. The workflow never force-pushes or rebases
stale generated pages. A conflicting push fails safely, and the next check
recomputes from the latest main. It explicitly requests a Pages build because
GITHUB_TOKEN commits do not automatically trigger branch-based Pages builds.

The old `queue/*.json` files are historical and are no longer read by the
publisher. Zip-upload processing calls the same new publisher, so it observes
the same one-story-per-day and 05:00 IST rules.

## Checking and manual recovery

Open Actions → Publish today's story → Run workflow. Select dry_run for a
read-only preview; leave it unchecked to publish if a story is due. Repeated runs
cannot release a second queued story on the same IST calendar day. The run log
and summary report the selected story or why no change was needed.

Local preview: `python3 .github/publish_due.py --dry-run`.
Simulated dates are allowed only in dry-run mode. Unit tests cover early runs,
repeat runs, delays, queue order, duplicate links, missing files and preservation.

## Bhakti section

Everything under `/bhakti/` is placed by `bhakti/catalog.json`; never hand-edit the
hub tile lists (they sit between `<!-- hub:auto -->` markers and are regenerated).

Four doors, decided by what the page is:

| Door | Put it here if… | Examples |
|---|---|---|
| gods | it is about who a deity is: form, stories, symbols | Daśa Mahāvidyā, Śiva's family and symbols |
| hymns | you can chant it: stotra, mantra, sūkta, aṣṭakam | Liṅgāṣṭakam, Viṣṇu Sahasranāma, Kanakadhārā |
| scriptures | it is a text or story read in parts | Devī Māhātmya |
| temples | you can visit it | 12 Jyotirliṅgas, 18 Śakti Pīṭhas, Around Mysuru |

URLs stay where they are: hymns and gods live under `/bhakti/<deity>/<slug>/`
(deity = shiva, vishnu or devi), scriptures under their deity too, and temples
under `/bhakti/temples-of-india/<series>/`. A series needs one entry for its folder;
its parts inherit it.

To add an article or series: upload the page(s), add one entry to
`bhakti/catalog.json` (`path`, `door`, `deities`, `group` for temples: `circuits` or
`regional`, and the hub `tile` HTML, in the order it should appear), then run
`python3 .github/bhakti_hubs.py --strict`. It rebuilds `/bhakti/`, the door pages
(`/bhakti/gods/`, `/bhakti/hymns/`, `/bhakti/scriptures/`, `/bhakti/temples-of-india/`)
and the deity pages (`/bhakti/shiva/`, `/bhakti/vishnu/`, `/bhakti/devi/`), and adds
a "Bhakti › door › deity" trail to the foot of every Bhakti article. `--strict`
fails if any Bhakti page is not covered by the catalogue. The publish and unpack
workflows run it too.

The Python builders for these articles are kept in `tools/bhakti-kit/` (see its README;
install with `bash tools/bhakti-kit/setup.sh`).

