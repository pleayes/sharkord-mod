<div align="center">
  <h1>Sharkord Mod</h1>
  <p><strong>A lightweight, self-hosted real-time communication platform — customized with Discord-inspired UI polish, profile cosmetics, and automated GHCR builds</strong></p>

[![License](https://img.shields.io/github/license/pleayes/sharkord-mod)](LICENSE)
[![Last Commit](https://img.shields.io/github/last-commit/pleayes/sharkord-mod)](https://github.com/pleayes/sharkord-mod/commits)
[![Docker Image](https://img.shields.io/badge/ghcr.io-pleayes%2Fsharkord--mod-blue?logo=docker)](https://github.com/pleayes/sharkord-mod/pkgs/container/sharkord-mod)

[Upstream Docs](https://sharkord.com/docs) •
[Desktop App](https://github.com/Sharkord/sharkord-desktop/releases/latest) •
[Original Project](https://github.com/Sharkord/sharkord)

</div>

> [!NOTE]
> This is a custom fork of [Sharkord](https://github.com/Sharkord/sharkord) built for private self-hosting on Docker/Unraid. It includes UI enhancements, profile cosmetics, and automated GitHub Container Registry (`ghcr.io`) builds on every push to `main`.

Sharkord Mod brings the most important Discord-like features to your own
infrastructure: voice, video and screen sharing, text channels and direct
messages, without the bloat or surveillance — enhanced with custom themes,
avatar decorations, profile effects, and a unified voice status panel. You have
full control over your data and infrastructure.

## What's New in `sharkord-mod`

- **Profile cosmetics & customization**: Avatar decorations, profile visual effects, custom username styles, and theme presets
- **Discord-style UI polish**: Unified bottom voice/connection control bar, **LIVE** badge indicators in voice/screen-share channels, and refined navigation
- **Automated GHCR Docker pipeline**: Every push to `main` automatically builds and publishes `ghcr.io/pleayes/sharkord-mod:latest` (`linux/amd64`)
- **Unraid & custom storage ready**: Supports external volume mounts for SQLite data, plugins, and large file uploads on array storage

## Core Features

- **Voice channels** with video and screen sharing, over a built-in mediasoup SFU
- **Text channels** grouped into categories, with threads, replies, reactions, pins and search
- **Direct messages** between members
- **Roles and permissions**, with per-channel overrides for individual roles and users
- **Custom emoji**, mentions and channel references
- **Invites** with usage limits and automatic role assignment
- **File uploads** with server/per-user storage quotas and optional signed URLs
- **Plugins** that extend both server and client, through the [plugin SDK](packages/plugin-sdk)

## Running a server

### Docker (GHCR)

Pull and run the prebuilt image published from this repository:

```bash
docker run -d \
  --name sharkord \
  -p 4991:4991/tcp \
  -p 40000:40000/tcp \
  -p 40000:40000/udp \
  -e SHARKORD_WEBRTC_ANNOUNCED_ADDRESS="your-domain-or-ip" \
  -v /path/to/data:/home/bun/.config/sharkord \
  ghcr.io/pleayes/sharkord-mod:latest
