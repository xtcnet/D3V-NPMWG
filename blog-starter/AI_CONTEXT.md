# AI Context For D3V Blog

## Purpose
This repository contains the source for `🥷 D3V Blog`, a bilingual Hugo blog that uses the LoveIt theme and deploys to `https://blog.d3v.ac/`.

The site is public, lightweight, and static. Content is written in Markdown, built by Hugo, and deployed by Forgejo Actions to `/opt/blog/public` on the server.

## Visual Map
```text
.
|-- .forgejo/
|   `-- workflows/
|       |-- deploy.yml        # Build and deploy the blog to the server
|       `-- create-post.yml   # Manual workflow to create bilingual post files
|-- archetypes/
|-- content/
|   |-- about/
|   |   |-- index.vi.md       # Vietnamese About page
|   |   `-- index.en.md       # English About page
|   `-- posts/
|       |-- _index.vi.md      # Vietnamese posts section
|       |-- _index.en.md      # English posts section
|       |-- <slug>.vi.md      # Vietnamese version of a post
|       `-- <slug>.en.md      # English version of a post
|-- scripts/
|   `-- bootstrap-theme.sh    # Clones LoveIt theme tag v0.3.1
|-- static/
|   `-- images/avatar.jpg     # Site avatar used on the home profile
|-- hugo.toml                 # Main Hugo config, menus, languages, branding
|-- README.md                 # Human-facing setup and writing guide
`-- AI_CONTEXT.md             # This file
```

## Non-Negotiable Rules
1. This blog is bilingual. New posts must be created in pairs:
   - `content/posts/<slug>.vi.md`
   - `content/posts/<slug>.en.md`
2. Use TOML front matter with exactly `+++` at the top and bottom. Never use `++++`.
3. Save Markdown and config files as UTF-8 without BOM.
4. Keep the same `slug` in both language files for the same article.
5. Keep `tags` and `categories` aligned between the two language versions unless there is a specific reason not to.
6. Do not change `baseURL` away from `https://blog.d3v.ac/` unless the deployment domain actually changes.
7. Do not remove or rename `static/images/avatar.jpg` unless the home profile avatar is intentionally being replaced.

## Current Brand And Identity
- Site title: `🥷 D3V Blog`
- Site URL: `https://blog.d3v.ac/`
- Main profile subtitle:
  - Vietnamese: `Ốc đảo nhỏ giữa sa mạc số !`
  - English: `A small oasis in the digital desert!`
- Git menu link: `https://src.d3v.ac/d3v`
- Avatar path: `/images/avatar.jpg`

## Theme
- Theme: `LoveIt`
- Theme location after bootstrap: `themes/LoveIt`
- Bootstrap script: `scripts/bootstrap-theme.sh`
- Known good ref: `v0.3.1`

If the theme is missing or layouts fail with errors like `partial "init.html" not found`, re-run the bootstrap script and make sure the theme is cloned at the expected ref.

## How To Add Or Edit A Post
### Preferred content structure
For each article, create both of these files:
- `content/posts/<slug>.vi.md`
- `content/posts/<slug>.en.md`

### Recommended front matter template
```toml
+++
title = "Your title here"
date = 2026-03-19T10:00:00+07:00
draft = false
slug = "your-slug"
summary = "Short summary"
tags = ["tag-one", "tag-two"]
categories = ["notes"]
+++
```

### Writing checklist
- Write both language versions.
- Keep the same slug in both files.
- Use valid TOML.
- Keep front matter minimal and correct.
- Set `draft = false` when ready to publish.

## How Publishing Works
1. A commit is pushed to `main` or `master`.
2. Forgejo Actions runs `.forgejo/workflows/deploy.yml`.
3. The workflow installs Hugo Extended, bootstraps LoveIt, builds the site, and deploys `public/` to the server.
4. The site is served by the static blog host at `https://blog.d3v.ac/`.

## Required Forgejo Secrets
- `BLOG_DEPLOY_HOST`
- `BLOG_DEPLOY_PORT`
- `BLOG_DEPLOY_USER`
- `BLOG_DEPLOY_KEY`
- `BLOG_DEPLOY_PATH`
- `BLOG_DEPLOY_KNOWN_HOSTS` optional

The expected server target path is `/opt/blog/public` via `BLOG_DEPLOY_PATH=/opt/blog`.

## Manual Forgejo Workflow
The `Create Blog Post` workflow exists so a user can create a new article from the Forgejo web UI.

Expected behavior:
- It should create both `.vi.md` and `.en.md` files.
- It should use TOML front matter with `+++`.
- It should commit the new post pair back to the repo.

If you are an AI editing this repository, keep that workflow aligned with the actual multilingual content model.

## Common Failure Modes
- `invalid character at start of key: +`
  - Caused by bad front matter delimiters such as `++++`.
- `invalid character at start of key: ï`
  - Usually caused by UTF-8 BOM in `hugo.toml` or content files.
- `partial "init.html" not found`
  - Usually means the LoveIt theme was cloned incorrectly or incompletely.
- `Permission denied (publickey,password)` during deploy
  - Usually means `BLOG_DEPLOY_KEY` does not match the deploy user on the server.

## Safe Change Guidelines
- Prefer editing content and Hugo config over editing the theme.
- Avoid changing deployment logic unless the server setup actually changed.
- If changing menus, branding, or multilingual content, update both languages consistently.
- Keep the home page, tags, and about pages working in both Vietnamese and English.

## Fast Start For Another AI
If your job is simply to publish a new post, do this:
1. Read `hugo.toml`.
2. Read this file.
3. Create `content/posts/<slug>.vi.md` and `content/posts/<slug>.en.md`.
4. Use TOML front matter with `+++`.
5. Keep the same slug, tags, and categories in both files.
6. Commit and push to trigger deploy.