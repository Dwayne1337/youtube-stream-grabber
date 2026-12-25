<h1 align="center">YouTube Live Link Saver</h1>
<p align="center">Check YouTube channels for live streams and save each new watch link to a text file.</p>

## Check your channels

Use Node.js 22.16+ and pnpm. Place the `youtube-utilities` checkout at `../youtube-utilities` alongside this repository, then run these commands from the project root.

```sh
pnpm install --frozen-lockfile
cp example.env .env
```

Enable **YouTube Data API v3** in Google Cloud and create an API key. Edit `.env` using [example.env](example.env) as a reference. Set `YOUTUBE_API_KEY` and list channel handles, IDs or URLs in `YOUTUBE_CHANNELS` (for example, `@NASA,@SpaceX`).

```sh
node yt_live_link_saver.js --env-file .env --with-timestamp
```

This checks the latest 50 uploads per channel and appends each new live link with a UTC timestamp to `saved_live_links.txt` beside the script.

Add `--loop` to check hourly or `--loop --interval-seconds 300` to check every five minutes. Streams that start and end between checks can be missed.

## Save to a playlist

Create a **Desktop app** OAuth client in Google Cloud. Set `YOUTUBE_OAUTH_CLIENT_ID`, `YOUTUBE_OAUTH_CLIENT_SECRET` and `YOUTUBE_SAVE_TO_PLAYLIST=true` in `.env`, then authorize once.

```sh
node yt_live_link_saver.js --env-file .env --oauth-setup
```

If you sign in on another machine, paste the final localhost redirect URL into the terminal when prompted. Setup saves the refresh token in `.youtube_oauth_tokens.json`. Keep the terminal output private because it includes both the token and the client secret.

Check the visibility of any existing **Saved Streams** playlist. The script reuses it by name or creates a private one if needed.

Run the channel check again to add new and previously saved links. Failed additions are retried on later runs. Use `--no-playlist-sync-output` to skip older links or `--playlist-sync` to import the file without checking channels.

To notify a local downloader, set `YOUTUBE_DOWNLOADER_EVENT_URL` and `YOUTUBE_DOWNLOADER_EVENT_TOKEN` in your private `.env`. Keep both the token and OAuth credentials private.
