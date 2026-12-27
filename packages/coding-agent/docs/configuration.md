# Configuration

A-Pi supports user-level and project configuration. User-level configuration lives in the agent directory, which defaults to `~/.a-pi/agent`. Project configuration lives in `.a-pi` under the working directory and loads after [project trust](security.md#understand-project-trust) is granted. The only exception is `sessionDir`, which A-Pi reads before resolving trust so it can locate sessions.

In interactive mode, use `/settings` to change common preferences. For other options, ask A-Pi to update the configuration or edit the relevant files directly. Run `/reload` after manually changing settings, keybindings, instructions, or resources.

## Agent directory

The agent directory is shown as `<agent-dir>` below. Set its location with the `PI_CODING_AGENT_DIR` environment variable or the SDK's [`agentDir`](sdk.md) option.

| Path | Responsibility |
|---|---|
| `<agent-dir>/settings.json` | User-level [settings](settings.md), including preferences, defaults, resource paths, and A-Pi package declarations. |
| `<agent-dir>/keybindings.json` | Custom terminal UI and application [keybindings](keybindings.md). |
| `<agent-dir>/mcp.json` | [MCP servers](mcp.md) available in every project. |
| `<agent-dir>/models.json` | [Compatible endpoints, models, and model overrides](models.md#configure-a-compatible-endpoint). |
| `<agent-dir>/auth.json` | Saved API keys and OAuth credentials. |
| `<agent-dir>/AGENTS.override.md`, `AGENTS.md`, `AGENTS.MD`, `CLAUDE.md`, or `CLAUDE.MD` | User instructions applied across working directories. |
| `<agent-dir>/SYSTEM.md` | Replaces A-Pi’s default system prompt. |
| `<agent-dir>/APPEND_SYSTEM.md` | Adds instructions to A-Pi’s system prompt. |
| `<agent-dir>/extensions/` | User [extensions](extensions.md). |
| `<agent-dir>/skills/` | User [skills](skills.md) and supporting files. |
| `<agent-dir>/prompts/` | User [prompt templates](prompt-templates.md) exposed as slash commands. |
| `<agent-dir>/themes/` | User [theme](themes.md) files. |

## Project `.a-pi` directory

| Path | Responsibility |
|---|---|
| `.a-pi/settings.json` | Project-level [settings](settings.md), resource paths, and A-Pi package declarations. |
| `.a-pi/mcp.json` | Project [MCP servers](mcp.md). |
| `.a-pi/SYSTEM.md` | Replaces the system prompt for the project. |
| `.a-pi/APPEND_SYSTEM.md` | Adds project-specific instructions to the system prompt. |
| `.a-pi/extensions/` | Project extensions. |
| `.a-pi/skills/` | Project skills and supporting files. |
| `.a-pi/prompts/` | Project prompt templates exposed as slash commands. |
| `.a-pi/themes/` | Project theme files. |

For `SYSTEM.md` and `APPEND_SYSTEM.md`, the trusted project file takes precedence over the corresponding agent-directory file. Files with the same name are not combined.

## Moving from the pi naming

Before the a-pi rename the agent directory was `~/.pi/agent` and the project directory `.pi`. A-Pi does not read those names. To keep your settings, credentials, sessions and resources, stop A-Pi and rename the folders once (`~/.pi/agent` to `~/.a-pi/agent`, each project's `.pi` to `.a-pi`); their contents carry over unchanged. `PI_CODING_AGENT_DIR` keeps its documented name throughout.

## Context files

Context files are separate from project `.a-pi` configuration. A-Pi loads them from the agent directory, the working directory, and its parent directories. A context file applies whenever A-Pi runs in its directory or anywhere below it.

An `AGENTS.override.md` replaces `AGENTS.md` or `CLAUDE.md` only in the same directory. It does not suppress context files from the agent directory or other directories.

Context-file discovery does not require project trust.
