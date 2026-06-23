+++
title = "Introducing D3V-Server: Gateway, Forgejo, Blog, and how to get started"
date = 2026-03-19T14:20:00+07:00
draft = false
slug = "introducing-d3v-server"
summary = "An introduction to the main D3V-Server features, plus step-by-step setup guidance for Gateway, Forgejo, Blog, and the blog publishing workflow."
tags = ["d3v-server", "gateway", "wireguard", "forgejo", "blog"]
categories = ["guides"]
+++

`D3V-Server` is a compact deployment toolkit for small VPS environments. It is designed to bring the most common self-hosting needs into one place: reverse proxying, SSL, VPN, Git hosting, CI/CD, and a static blog. The goal is not to pile up as many services as possible, but to provide a practical foundation that helps you deploy quickly, manage clearly, and expand gradually when needed.

If you want to explore the source code or use the official installer, the main repository is here:

- [D3V-Server](https://github.com/xtcnet/D3V-NPMWG)

## What does D3V-Server include?

### Gateway

`Gateway` is the core of the system. This is where you manage services exposed to the Internet:

- reverse proxy for websites and internal services
- SSL with Let's Encrypt
- proxy hosts, redirection hosts, and stream rules
- the admin web interface
- custom stream port management
- blocking or allowing public access to the admin port

### WireGuard

`WireGuard` is integrated so the VPS can also act as a lightweight, fast, and manageable VPN endpoint. Main capabilities include:

- creating and deleting clients
- enabling and disabling clients
- downloading `.conf` files
- generating QR codes for mobile devices
- monitoring connection status
- setting expiration dates for clients
- automatically syncing WireGuard configuration
- isolating clients when needed

### Forgejo

`Forgejo` is a very natural self-hosted Git server companion for this stack. It fits well when you want to keep source code, issues, workflows, and runners inside the same VPS or small infrastructure.

Its main roles in this system are:

- hosting private source code
- managing repositories and access control
- running CI/CD through Forgejo Actions and Runner
- acting as the content management layer for the blog through Git

### Blog

The `Blog` part is designed to stay lightweight and secure: it uses `Hugo` to build a static site, then serves the output through a thin web container behind Gateway. This means the blog does not need its own database, does not expose a public admin panel, and stays friendly to low-resource VPS setups.

## How do you install each part?

## 1. Install D3V-Server

Start with the main installer script:

```bash
curl -sSL https://raw.githubusercontent.com/xtcnet/D3V-NPMWG/master/install.sh -o install.sh
chmod +x install.sh
sudo ./install.sh
```

When the menu appears, go to:

- `Gateway`
- `Install Gateway`

After that, you will have the main platform ready to:

- run Gateway
- manage SSL and reverse proxy rules
- use WireGuard when enabled in the system
- host extensions such as Forgejo and Blog behind the same entry point

### Configure hostnames on Gateway after installation

Right after Gateway is installed, open a browser and go to:

- `http://<VPS-IP>:81`

This is the initial admin port where you complete the first Gateway setup. From there, you should:

1. sign in to the admin interface
2. create `Proxy Host` entries for the services you want to expose
3. point your domain or subdomains to the VPS IP
4. enable `SSL` and request Let's Encrypt certificates
5. verify that access works through the domain instead of the raw IP

Example for Forgejo:

- public domain: `git.d3v.ac`
- internal scheme/forward host: `forgejo`
- forward port: `3000`
- enable `Block Common Exploits`
- enable `Websockets Support` if needed
- in the SSL tab: enable `Request a new SSL Certificate`
- enable `Force SSL`
- enable `HTTP/2 Support`

Once your main hostnames are working correctly, it is a good idea to go back to the installer and close admin port `81` to reduce public attack surface:

- `Gateway`
- `Toggle Admin Port 81`

That is a sensible hardening step after Gateway is already configured with a domain and SSL.

For later maintenance, the same Gateway menu also includes:

- `Update Gateway`
- `Reset Admin Password`
- `Manage Custom Stream Ports`
- `Toggle Admin Port 81`

## 2. Install Forgejo

From the main installer menu, open:

- `Forgejo`
- `Install Forgejo`

Once installed, you will have a self-hosted Git server. If you want to run build and deployment workflows inside your own environment, install the runner too:

- `Forgejo`
- `Install Runner`

A common workflow looks like this:

1. create a repository in Forgejo
2. push source code to it
3. use Actions to build and deploy
4. use the same system to manage the blog repository

### Create a hostname for Forgejo

After Forgejo is running, you still need to create a hostname on Gateway so it can be reached through a proper domain instead of an internal port.

Example configuration:

- domain: `git.d3v.ac`
- forward host: `forgejo`
- forward port: `3000`
- SSL: enable Let's Encrypt and `Force SSL`

After saving that proxy host, you should access Forgejo through:

- `https://git.d3v.ac`

## 3. Install Blog

From the main installer menu, open:

- `Blog`
- `Install Blog`

This sets up the static blog host for serving a Hugo site. After installation, add a proxy host in Gateway or Nginx Proxy Manager so your public blog domain points to the internal blog service.

For example:

- public domain: `blog.d3v.ac`
- internal forward host: `d3v-blog`
- port: `80`
- SSL: enable Let's Encrypt and `Force SSL`

If you want to deploy the blog through Forgejo Actions, also run:

```bash
sudo ./install.sh blog-deploy-info
```

That command prints the values you need to store in the blog repository on Forgejo, including host, port, user, path, and the deploy private key.

## 4. Create the Blog repository in Forgejo

Once Forgejo and the Blog host are ready, the next step is to create the blog repository that will hold the Hugo source.

Inside Forgejo:

1. sign in at `https://git.d3v.ac`
2. click `New Repository`
3. choose a repository name, for example `d3vblog`
4. push your blog source into that repository

Example remote:

```bash
git remote add origin https://src.d3v.ac/d3v/d3vblog.git
git push -u origin main
```

### Configure deploy secrets for the blog repository

In the blog repository on Forgejo, add these secrets for the deploy workflow:

- `BLOG_DEPLOY_HOST=blog.d3v.ac`
- `BLOG_DEPLOY_PORT=22`
- `BLOG_DEPLOY_USER=blogdeploy`
- `BLOG_DEPLOY_PATH=/opt/blog`
- `BLOG_DEPLOY_KEY=<private key printed by install.sh blog-deploy-info>`
- `BLOG_DEPLOY_KNOWN_HOSTS=<optional>`

Those values are a realistic example of the default deployment model used by this project.

## 5. Publish posts to the Blog

The lightest and most suitable workflow for this project is to manage the blog through Git in Forgejo.

The current blog repository uses `Hugo + LoveIt` and follows a bilingual content model. Each article should have two files:

- `content/posts/<slug>.vi.md`
- `content/posts/<slug>.en.md`

There are two practical ways to publish a post.

### Option 1: publish from the Forgejo web UI

Open the blog repository, go to `Actions`, and run the `Create Blog Post` workflow. That workflow creates the Vietnamese and English post files for you so you can keep editing them directly on the web.

Once the commit is created, the deploy workflow builds the Hugo site and copies `public/` to the server.

### Option 2: write directly in the repository

You can also create Markdown files manually in the blog repository, as long as you keep these rules:

- use TOML front matter with `+++`
- save files as UTF-8 without BOM
- keep the same `slug` for both languages
- set `draft = false` when the post is ready to publish

Example post structure:

- `content/posts/introducing-d3v-server.vi.md`
- `content/posts/introducing-d3v-server.en.md`

## Why is this approach a good fit for small VPS servers?

The strength of `D3V-Server` is not only that it combines multiple services in one place, but that it does so with choices that stay practical for small machines:

- Gateway centralizes reverse proxy and SSL
- WireGuard stays much lighter than many heavier VPN stacks
- Forgejo is a good fit for small self-hosted Git infrastructure
- Hugo makes the blog almost free to run at runtime

If you want a small infrastructure while still keeping control in your own hands, `D3V-Server` is a clean and practical place to start.