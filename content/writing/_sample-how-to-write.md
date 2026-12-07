---
title: How to publish an article on this site (sample)
date: 2026-12-07
summary: A sample article that shows the layout and doubles as a quick guide to writing here. It is a draft, so it never appears on the live site.
tags: guide, sample
draft: true
---

This is a **sample article**. It shows how a post looks on the site and explains how to write one. It is marked `draft: true`, so it is visible only in local previews and never on the live site.

> Files whose names start with an underscore are never published. Copy this file, drop the underscore, and write your own.

## 1. Create the file

Each article is one file in `content/writing/`. The file name becomes the address, so `why-golden-sets-matter.md` is published at `/writing/why-golden-sets-matter/`. Use lowercase words joined by hyphens.

You can create and edit files straight on GitHub: open the repository, go to `content/writing/`, click **Add file → Create new file**, write, then click **Commit changes**. The site rebuilds and publishes in about a minute.

## 2. Fill in the header

The block between the two `---` lines at the top describes the article:

```
---
title: Why golden sets matter
date: 2026-12-07
summary: One or two sentences shown in lists and link previews.
tags: GenAI, evaluation
draft: true
---
```

- **title**, **date** and **summary** are required.
- **tags** are optional, separated by commas. They power the topic filter on the Writing page.
- **draft: true** keeps the article hidden. Remove the line, or set it to `false`, to publish.
- **cover** is optional, e.g. `cover: /writing/my-photo.webp`. It shows at the top and in link previews.

## 3. Write in Markdown

Markdown is plain text with a few symbols:

| You type | You get |
|---|---|
| `## Heading` | a section heading (three or more create a table of contents) |
| `**bold**` | **bold** |
| `*italic*` | *italic* |
| `[text](https://…)` | a link |
| `- item` | a bullet list |
| `> quote` | a pull quote |

Images go through the photo script first, so hidden GPS data is removed:

```
npm run photos -- --writing path/to/diagram.png
```

It prints the exact line to paste, like `![describe the image](/writing/diagram.webp)`.

## 4. Check before publishing

- No employer or client names, logos or confidential numbers.
- Every image has a short description inside the `![ ]`.
- Read it once on the preview, then remove `draft: true` and commit.
