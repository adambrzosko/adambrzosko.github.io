# adambrzosko.com

Personal site, built by GitHub Pages with Jekyll. No build step is needed on your side: push to `main` and Pages rebuilds it.

## Where things live

| What | File |
| --- | --- |
| Home page content | `index.html` |
| Shared header, menu and footer | `_layouts/default.html` |
| Styles (colours are at the top) | `assets/css/site.css` |
| Theme toggle, scroll effects, photo viewer | `assets/js/main.js` |
| BB84 animation in the hero | `assets/js/bb84.js` |
| Blog posts | `_posts/` |
| Unpublished drafts | `_drafts/` |

## Swapping in photos

Every photo currently points at `assets/img/placeholder.svg`. Search `index.html` for `PLACEHOLDER`.

1. Put the photo in `assets/img/`, roughly 1600 px on the long side and under 400 KB (JPEG or WebP).
2. Change the `src` and write a real `alt` description.
3. Photos are cropped to 4:3, and the headshot to a circle. Clicking any photo opens it full size.

## Writing a blog post

1. Copy `_drafts/example-post.md` to `_posts/YYYY-MM-DD-short-title.md`.
2. Write in Markdown and push.

The **Blog** link in the menu appears by itself once the first post exists. There is also an RSS feed at `/blog/feed.xml`.

To preview locally: `gem install jekyll jekyll-feed jekyll-seo-tag` then `jekyll serve --drafts`.
