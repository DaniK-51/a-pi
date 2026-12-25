<p align="center">
  <a href="https://github.com/DaniK-51/a-pi">
    <img alt="A-Pi logo" src="https://github.com/DaniK-51/a-pi/logo-auto.svg" width="128">
  </a>
</p>
<p align="center">
  <a href="https://discord.com/invite/3cU7Bz4UPx"><img alt="Discord" src="https://img.shields.io/badge/discord-community-5865F2?style=flat-square&logo=discord&logoColor=white" /></a>
  <a href="https://www.npmjs.com/package/@earendil-works/a-pi-coding-agent"><img alt="npm" src="https://img.shields.io/npm/v/@earendil-works/a-pi-coding-agent?style=flat-square&logo=npm&logoColor=white" /></a>
</p>

> New issues and PRs from new contributors are closed automatically. Maintainers review closed submissions daily. See [CONTRIBUTING.md](https://github.com/DaniK-51/a-pi/blob/main/CONTRIBUTING.md).

# A-Pi

A-Pi is a minimal, extensible agent harness that you can make your own.

Adapt A-Pi to your workflows, not the other way around. Customize A-Pi with [extensions](docs/extensions.md), [skills](docs/skills.md), [prompt templates](docs/prompt-templates.md), and [themes](docs/themes.md). Bundle them as [A-Pi packages](docs/packages.md) and share via npm or git.

A-Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask A-Pi to build what you want, or install a package that does it your way.

Use A-Pi [interactively](docs/usage.md), automate it in [print or JSON mode](docs/cli.md), control it over [RPC](docs/rpc.md), or build apps with the [A-Pi TypeScript SDK](docs/sdk.md). See [OpenClaw](https://github.com/OpenClaw/OpenClaw) for a real-world integration.

## Getting started

Install the command-line interface:

```bash
curl -fsSL https://github.com/DaniK-51/a-pi/install.sh | sh
```

On Windows:

```shell
powershell -c "irm https://github.com/DaniK-51/a-pi/install.ps1 | iex"
```

The installer pins all dependencies and updates A-Pi with `a-pi update`. Alternatively, install directly with npm, which does not pin transitive dependencies:

```bash
npm install -g --ignore-scripts @earendil-works/a-pi-coding-agent
```

A-Pi requires Node.js 22.19 or newer. The macOS, Linux, and Windows installers can install it if needed. A-Pi does not require dependency lifecycle scripts for a normal npm installation.

On macOS and Linux, Nix users can install the latest release with `nix profile add github:DaniK-51/a-pi/stable`. See the [quickstart](docs/quickstart.md#1-install-a-pi) for updating and pinning releases.

Start A-Pi in the directory where you want it to work:

```bash
cd /path/to/project
a-pi
```

For a built-in AI provider, run `/login` inside A-Pi to connect a subscription or API key. Then give A-Pi a task.

See the [documentation](docs/index.md) for full setup and usage instructions.

## Share your OSS coding agent sessions

If you use A-Pi for open source work, please share your coding agent sessions.

Public OSS session data helps improve models, prompts, tools, and evaluations using real development workflows.

For the full explanation, see [this post on X](https://x.com/badlogicgames/status/2037811643774652911).

To publish sessions, use [`badlogic/a-pi-share-hf`](https://github.com/badlogic/a-pi-share-hf) using a Hugging Face account and the Hugging Face CLI.

- [Demo video](https://x.com/badlogicgames/status/2041151967695634619) on how to publish A-Pi sessions
- Published A-Pi development sessions: [`badlogicgames/a-pi-mono` on Hugging Face](https://huggingface.co/datasets/badlogicgames/a-pi-mono).

## Development

Clone the repository, install its dependencies, and run A-Pi from source:

```bash
git clone https://github.com/DaniK-51/a-pi
cd a-pi
npm install --ignore-scripts
./a-pi-test.sh
```

`a-pi-test.sh` can be called from any directory and preserves the caller's working directory.

Before submitting changes, run:

```bash
npm run check
./test.sh
```

Read [CONTRIBUTING.md](https://github.com/DaniK-51/a-pi/blob/main/CONTRIBUTING.md) before opening an issue or pull request. It defines the contribution gate, issue quality bar, and required checks. Read [AGENTS.md](https://github.com/DaniK-51/a-pi/blob/main/AGENTS.md) for repository-specific implementation, testing, dependency, and release rules.

## License

MIT

### Forks and the Google AI Ultra plan sign-in

a-pi's Google AI Ultra plan sign-in uses a Google OAuth client that Google approved for a-pi only (`PI_GOOGLE_AI_ULTRA_CLIENT` in [`packages/coding-agent/src/core/client-identity.ts`](https://github.com/DaniK-51/a-pi/blob/main/packages/coding-agent/src/core/client-identity.ts)). Forks and other apps built on a-pi's packages must register their own Google OAuth client and replace a-pi's. `@earendil-works/a-pi-ai` ships no client; see [OAuth Providers](https://github.com/DaniK-51/a-pi/blob/main/packages/ai/README.md#oauth-providers) in its README.
