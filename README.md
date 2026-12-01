# R34 Browser

A self-hosted web app for browsing [rule34.xxx](https://rule34.xxx) on your
desktop and phone, with a personal feed that learns from what you like.

> **18+ only.** For private use. The [API terms](docs/RULE34_API.md#api-terms-of-service)
> apply: no ads, no paywalls, one API key per person.

<p>
  <img src="docs/img/Browser_Preview.png" width="66%" alt="R34 Browser on a desktop: search bar, filters and image grid (pixelated)" />
  <img src="docs/img/Phone_Preview.png" width="30.75%" alt="R34 Browser on a phone (pixelated)" />
</p>

## Features

- **Search** by tags, with suggestions as you type
- **Endless gallery** that adapts to desktop and phone
- **Fullscreen viewer** for images, GIFs and videos, with keyboard and swipe control
- **For You** feed based on what you like and hide
- **Likes** shared across all your devices, with export and import
- **Filters** for rating, AI content and tags you never want to see

## Setup

Needs Docker with Compose, on `amd64` or `arm64` (a 64-bit Raspberry Pi works).

**1. Get your API credentials** at [rule34.xxx → Account →
Options](https://rule34.xxx/index.php?page=account&s=options), under *API Access
Credentials*. Yellow is the `API_KEY`, blue the `USER_ID`; the `&` belongs to neither.

![API Access Credentials field: the API key is marked yellow, the user ID blue](docs/img/API_Key.png)

**2. Put two files in an empty directory:**
[`docker-compose.yaml`](https://raw.githubusercontent.com/Akana404/R34App/main/docker-compose.yaml)
and a `.env` with your credentials:

```env
API_KEY=your_api_key
USER_ID=your_user_id
```

**3. Start it** and open [http://localhost:3000](http://localhost:3000):

```sh
docker compose up -d
```

To update later, run `docker compose pull`, then `docker compose up -d` again.
Run `docker compose up -d` after changing `.env`, too.

## Your data

Everything is stored in the Docker volume `r34app-data` and survives updates.
There are no accounts: every device using the same instance shares the same data.
Only display settings (columns, AI and rating filter) are kept per browser.

Use **Export** and **Import** on the Liked page for backups. An import replaces
your current likes, hidden posts, seed tags and blocked tags.

Up to 2000 likes are kept. Beyond that the oldest are dropped; the Liked page
warns you beforehand.

## Security

There is **no login**. Anyone who can reach port 3000 can see and change your
data, so keep it on your home network and don't expose it to the internet. Your
API key stays on the server and is never sent to the browser.

## More

- [Development](docs/development.md): running from source, architecture, scripts
- [License](LICENSE)
