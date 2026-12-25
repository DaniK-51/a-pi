# Quickstart

A-Pi runs in your terminal and works with files on your machine. To use it, you need access to a model through a supported provider. This can be a subscription, an API key, or a local model.

For native Windows setup, read [Windows Setup](windows.md). For Android, read [Termux Setup](termux.md).

## 1. Install A-Pi

Install A-Pi with the installer on macOS, Linux, or Windows:

```bash tab="macOS / Linux"
curl -fsSL https://github.com/DaniK-51/a-pi/install.sh | sh
```

```powershell tab="Windows"
powershell -c "irm https://github.com/DaniK-51/a-pi/install.ps1 | iex"
```

Both installers pin all dependencies and update A-Pi with `a-pi update`. Alternatively, install A-Pi from npm, which does not pin transitive dependencies. This requires Node.js 22.19 or newer:

```bash
npm install -g --ignore-scripts @earendil-works/a-pi-coding-agent
```

A-Pi does not require dependency lifecycle scripts for a normal npm installation.

With Nix on macOS or Linux, install the latest release from A-Pi's flake. Nix builds A-Pi from source:

```bash
nix profile add github:DaniK-51/a-pi/stable
```

Older Nix versions use `nix profile install` instead. Update with `nix profile upgrade a-pi`; `a-pi update` cannot update a Nix installation. To pin a release, use a tag such as `github:DaniK-51/a-pi/v1.0.0`.

Verify the installation:

```bash
a-pi --version
```

## 2. Start A-Pi

Change to the folder you want A-Pi to work with, then start it:

```bash
cd /path/to/folder
a-pi
```

The working folder helps A-Pi discover relevant files, instructions, and configuration. A-Pi also uses it to group saved sessions.

<p align="center"><img src="images/interactive-mode.png" alt="A-Pi running in a terminal with a conversation, input editor, and status footer" width="750"></p>

The interface shows your conversation, an editor for prompts and commands, and a footer with the current folder, model, and session status. See [Use A-Pi in the terminal](usage.md) to learn how to add files, run commands, direct ongoing work, and manage results.

## 3. Choose a model

A **model** generates A-Pi's responses. A **provider** is the service or account A-Pi uses to access that model.

In A-Pi, run:

```text
/login
```

Choose a provider, then follow the prompts to use a subscription or store an API key. Run `/model` afterward if you want to select a different available model.

See [Choose a model and provider](models.md) for supported providers, environment-variable authentication, local models, and custom endpoints.

## 4. Give A-Pi a task

A-Pi shows each file read, search, command, and edit it performs. It does not ask before every tool call.

Enter a task that matches your work, for example:

```text
Summarize @meeting-notes.md and save the action items to action-items.md.
```

```text
Explain how this repository is structured and how to run its checks.
```

```text
Compare @previous.csv with @current.csv and summarize the important changes.
```

Type `@` in the editor to search for a file instead of entering its full path. When A-Pi finishes, review its response and any changed files. Use version control or backups for important work. For untrusted or unattended work, use a container or another sandbox. See [Security](security.md).

## Continue later

A-Pi saves sessions automatically. Exit A-Pi, then resume the most recent session for the same working folder with:

```bash
a-pi --continue
```

Use `/resume` to choose another saved session. See [Continue or branch a session](sessions.md) for session naming, branching, compaction, export, and sharing.

## Next steps

- [Use A-Pi interactively](usage.md) to learn input, commands, shortcuts, and queued messages.
- [Add instructions](configuration.md#context-files) that A-Pi should follow whenever it works in a folder.
- [Choose a model and provider](models.md).

### Choose how to customize A-Pi

Start with the least powerful mechanism that meets your need:

| Need | Start with |
|---|---|
| Give A-Pi persistent instructions for a folder | [`AGENTS.md`](configuration.md#context-files) |
| Reuse a prompt from the `/` menu | [Prompt template](prompt-templates.md) |
| Add task-specific instructions and supporting files | [Skill](skills.md) |
| Add executable tools, commands, or event handlers | [Extension](extensions.md) |
| Build a custom terminal component | [Terminal UI](tui.md) |
| Connect an unsupported model service | [Custom provider](custom-provider.md) |
| Install or distribute several resources | [A-Pi package](packages.md) |

## Uninstall A-Pi

If you installed A-Pi with npm, run:

```bash
npm uninstall -g @earendil-works/a-pi-coding-agent
```

If you used the installer, run it again and choose **Uninstall A-Pi**:

```bash
curl -fsSL https://github.com/DaniK-51/a-pi/install.sh | sh
```

If you installed A-Pi with Nix, run:

```bash
nix profile remove a-pi
```

None of these methods removes configuration, credentials, sessions, or installed A-Pi packages from `~/.a-pi/agent/`.
