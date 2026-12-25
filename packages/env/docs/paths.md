# Where A-Pi's tools keep their files

Every A-Pi tool (A-Pi Roam, a-pi-env, the Mac app) puts each kind of file where its platform expects it: Apple's folders on
macOS, the XDG base directories on Linux, `%LOCALAPPDATA%` on Windows; on macOS and Windows the config is in
`~/.config/a-pi`, the XDG default. Going against a platform's conventions costs in ways the tools can't control (backups of caches and logs,
cleaners and uninstallers that miss the files, logs missing from Console); handling the differences is code the tools
own.

This table is the one statement of the layout. A-Pi Roam (`apps/roam/src/files.ts`) and a-pi-env (`daemon/src/paths.rs`,
`src/paths.ts`) implement it, and their tests check them against the shared fixture
[`platform-paths.json`](platform-paths.json). Nothing else hardcodes a path: docs,
scripts and agents ask the tool (`a-pi-roam paths`, `a-pi-env paths`). Three rows are outside the fixture: the agents' files
(A-Pi Roam's prompt and mcp plugins, read on the machine the agents work on), the Mac app's own files (the app) and the
command-line install (github.com/DaniK-51/a-pi's installer, `apps/roam/docs/install.md`). The uploads are in the fixture, computed by
a-pi-env's client alone (`src/paths.ts`, for A-Pi Roam's machine kinds); the daemon only reports what places them.

## The layout

A A-Pi is one person's A-Pi Roam server; `<name>` is its name, `default` unless chosen. A folder named after a A-Pi uses the
name exactly (A-Pi names are lower case). Only the family folders follow the platform's spelling (`A-Pi` in Apple's
folders and in `%LOCALAPPDATA%`, `a-pi` in the XDG ones and in `~/.config`); every folder the tools name below them is
lower case on every system (`pis`, `server`, `env`, `tools`, `uploads`, Windows' `logs` and `cache`, the Mac app's
`runtime`), so a name never depends on the platform and code that builds or recognises a path needs no system's case.

| What | macOS | Linux and Android | Windows |
| --- | --- | --- | --- |
| Config any A-Pi tool may read, the config family folder (`plugins/` every A-Pi loads) | `~/.config/a-pi` | `$XDG_CONFIG_HOME/a-pi` | `%USERPROFILE%\.config\a-pi` |
| The agents' files (`AGENTS.md`, `mcp.json`, `skills/`, `prompts/`), on every machine the agents work on | `~/.config/a-pi` | `~/.config/a-pi` | `%USERPROFILE%\.config\a-pi` |
| A A-Pi's own config (`pi.json`, `mcp.json`, `plugins/`) | `~/.config/a-pi/server/<name>` | `$XDG_CONFIG_HOME/a-pi/server/<name>` | `%USERPROFILE%\.config\a-pi\server\<name>` |
| The machine's device policy (read only by A-Pi's tools; each file also from `<stem>.d/*.json`) | `/Library/Application Support/A-Pi/<file>`; for `pi.json` then the managed preferences `com.earendil.a-pi`, key `Policy` | `/etc/a-pi/<file>` | for `pi.json` only the registry value `HKLM\SOFTWARE\Policies\A-Pi\Policy` (a REG_SZ) |
| A A-Pi's data (stores, sign-ins, sockets) | `~/Library/Application Support/A-Pi/pis/<name>` | `$XDG_DATA_HOME/a-pi/pis/<name>` | `%LOCALAPPDATA%\A-Pi\pis\<name>` |
| A A-Pi's state (its log, `logs/server.log`) | `~/Library/Logs/A-Pi/pis/<name>` | `$XDG_STATE_HOME/a-pi/pis/<name>` | `%LOCALAPPDATA%\A-Pi\logs\pis\<name>` |
| A A-Pi's cache (Node's compile cache) | `~/Library/Caches/A-Pi/pis/<name>` | `$XDG_CACHE_HOME/a-pi/pis/<name>` | `%LOCALAPPDATA%\A-Pi\cache\pis\<name>` |
| a-pi-env's data (enrollment, credentials, installed binary) | `~/Library/Application Support/A-Pi/env` | `~/.local/share/a-pi/env` | `%LOCALAPPDATA%\A-Pi\env` |
| a-pi-env's state (`agent.log`, `status.json`) | `~/Library/Logs/A-Pi/env` | `~/.local/state/a-pi/env` | `%LOCALAPPDATA%\A-Pi\logs\env` |
| The a-pi-env binary deployed over SSH | `~/Library/Application Support/A-Pi/tools` | `~/.local/share/a-pi/tools` | `%LOCALAPPDATA%\A-Pi\tools` |
| The uploads (files the composer attaches, images the agents make), one folder per session, on every machine the agents work on | `~/Library/Application Support/A-Pi/uploads/<session>` | `~/.local/share/a-pi/uploads/<session>` | `%LOCALAPPDATA%\A-Pi\uploads\<session>` |
| The Mac app's own files | `~/Library/Application Support/A-Pi/runtime`, `…/backups` | no app | no app yet |
| The command-line install (Node, a-pi-env, A-Pi Roam's builds) | `~/Library/Application Support/A-Pi/install` | `$XDG_DATA_HOME/a-pi/install` (none on Android) | none yet |

- **The variables.** On Linux and Android each `XDG_*_HOME` that is an absolute path moves its kind; unset, empty or
  relative, its default is used (`~/.config`, `~/.local/share`, `~/.local/state`, `~/.cache`). On Windows the same
  holds for `LOCALAPPDATA` (default `<home>\AppData\Local`); the config is `.config\a-pi` in the home, one tree with
  macOS's and Linux's default, made with its parents in one make. macOS reads no variable: an app started from Finder does not see a shell's
  variables, and the Mac app and `a-pi-roam` in Terminal must find one A-Pi in one place. Every other POSIX system follows
  Linux.
- **a-pi-env reads no `XDG_*` variable.** Its folders are the Linux defaults, whatever the variables say: its commands
  run from login shells, plain `ssh host command`s, cron and service managers, which set the variables differently or
  not at all, and each must find the one enrollment (one shell's install would otherwise enroll the machine again,
  another's uninstall remove nothing). A variable that would move them is named in a warning
  ([agent.md](agent.md)). `%LOCALAPPDATA%` is the same in every process of a Windows user, so it counts.
- **The device policy** is the machine admin's: no variable moves it (a person sets their own variables), and every
  file, link and folder on the way must be root's (macOS: also the `admin` group's) and writable by nobody else. Each
  config file is read from the device policy before the A-Pi's own (`pi.json`, `mcp.json`, `models.json`,
  `keybindings.json`; drop-ins by name after the file). A-Pi's tools never write there or into a A-Pi's config.
- **The home** is the user's home folder (`HOME`; on Windows the profile folder), and every path derives from it: a
  test that sets `HOME` moves them all.
- **One folder.** `a-pi-roam --dir <path>` keeps all of a A-Pi's kinds in that folder (its log in `logs/`, its cache in
  `cache/`), `a-pi-env --state <dir>` all of a-pi-env's.
- **A A-Pi's plugin sources** live in its data: `plugin-sources/` (one link per source, a plugin root) and
  `plugin-copies/` (the fetched copies, outside every root), both private; `a-pi-roam paths` names them `sources` and
  `copies`.
- **Config folders by reach.** What a person writes lives in the config family folder. What every A-Pi reads is at
  its top (`plugins/`); the agents' files are in `~/.config/a-pi`, the family folder's default place (below); what one
  tool reads alone is in that tool's folder: a A-Pi's own in `server/<name>`, a-pi-env's in `env` (planned: it reads no
  config). `server` holds the Pis' folders alone. A A-Pi reads its own folder, then the family folder. Folders of entries
  combine, an entry of one name taken from the most specific folder that has it, as a whole file is: every A-Pi loads
  the plugins of both plugin roots, of two with one name its own (the other is shadowed: listed apart, no problem;
  Chord's roots in a stack). `pi.json` is read from the A-Pi's own folder only (and the device policy's, above); a key at
  several levels would take the most specific `pi.json`, whole (planned, with the first such key). `--dir` reads no
  shared folder. The config holds no data and no secret: it is the part a person may keep in a dotfiles repository.
- **The agents' files** are read through the environment of the machine the agents work on (on another machine,
  a-pi-env's daemon there), always in `~/.config/a-pi` in its home (`%USERPROFILE%\.config\a-pi` on Windows): the home is
  what every login shell, `ssh` command and service manager agrees on, as for a-pi-env's own folders. Where
  `XDG_CONFIG_HOME` names another folder than `~/.config`, a Linux machine's A-Pi reads its own config and its plugins
  there and its agents' files in `~/.config/a-pi`.
- **The Pis of a machine** are the folders with a A-Pi's name in the Pis' data folder (`…/A-Pi/pis`, `…/a-pi/pis`). The
  vault's key folders (`.<name>.secrets-key-*`) lie beside a A-Pi's data folder there.
- **The `pis`, `server` and `env` levels** keep each tool's folders apart under the family folder: a A-Pi may be named
  `env` or `tools`.
- **a-pi-env deployed over SSH** to another machine goes where that machine's system puts it: a-pi-env's probe reports
  the remote system, its home and (Windows) `LOCALAPPDATA`, and the column of that system applies. The binary is `a-pi-env-<content hash>` (`.exe` on Windows) in the Tools folder.
- **The uploads** are written by A-Pi Roam through the environment of the machine the agents work on, so they follow
  a-pi-env's rule: no `XDG_*` variable moves them, and on Windows `LOCALAPPDATA` comes from that machine (its daemon's
  `hello`, [protocol.md](protocol.md)). They belong to no one A-Pi: a session's id names its folder (a start screen's
  files, its workspace's id), and every A-Pi working on the machine shares the uploads folder.
- **The console host** a Windows daemon runs terminals with (`conpty.dll` and `OpenConsole.exe`, embedded in the
  daemon) is written on first use to `conpty-<content hash>` in the Tools folder, the daemon's own or a deployed one's.
- **Not in the layout yet:** the coding agent's `~/.a-pi/agent`.
- On macOS everything but the settings, logs and caches is one tree, `~/Library/Application Support/A-Pi/`. Time
  Machine skips `~/Library/Logs` and `~/Library/Caches`.

## Short paths for sockets

A socket's path may be at most 103 bytes on macOS and 108 on Linux. Every socket follows one rule: it goes where it
belongs when its path fits; when it doesn't, on macOS the per-user temporary folder takes its place (`getconf
DARWIN_USER_TEMP_DIR`, `confstr(_CS_DARWIN_USER_TEMP_DIR)`: private to the user, short whatever `TMPDIR` says, emptied
at boot, its daily cleanup never removes links). It is the folder `TMPDIR` names by default, so with the default
nothing moves. Names below it are short: a folder per owner, a short socket name.

### Short links for long socket paths

A A-Pi's server and its supervisor are reached through socket files in its data folder (`server.sock`, `supervisor.sock`).
A socket's path may be at most 103 bytes on macOS and 108 on Linux, and Application Support paths are long. When a
socket path is longer, A-Pi Roam binds and connects through a short link: a symbolic link to the data folder, named by the
first 16 hex digits of the SHA-256 of the data folder's real path, in a folder `a-pi` of

- macOS: the per-user temporary folder (`getconf DARWIN_USER_TEMP_DIR`, private to the user, emptied at boot, its
  daily cleanup never removes links);
- Linux and Android: `$XDG_RUNTIME_DIR` when it is an absolute path; without it a too long path is refused.

The socket file stays in the data folder and stays the lock; the link holds no state, and any process of the user
remakes it. A program that can bind or connect with a longer address (the Mac app's `CommandChannel`) uses the socket
path itself.

### Sockets in the temporary folder

A A-Pi's plugins keep the sockets of what runs for one life of the server in a folder of their own in the temporary folder
(`socketFolder`, a copy in each plugin), named by the start of the SHA-256 of the data folder in hex (16 digits for the
agent, else 8): `a-pi-ssh-<hash>` (the SSH hosts' masters, `m-<8 hex>`, and Test connection's sockets),
`a-pi-ssh-agent-<hash>/agent.sock` (A-Pi's ssh agent), `a-pi-radius-<hash>/relay.sock` (the Radius relay). a-pi-env's kept
terminals live in `a-pi-env-<user>` ([protocol.md](protocol.md), "Where holders live"). Each is in `TMPDIR` when its
longest socket path fits there, else on macOS in the per-user temporary folder; elsewhere `TMPDIR` stays, and a too long
path fails its bind naming the path (Linux's `TMPDIR` is short, and `XDG_RUNTIME_DIR` goes when the user's last session
ends, with what still runs).

## Moving from the old layout

The old places were `~/.a-pi/p4/<name>` (a A-Pi, every kind in one folder), `~/.a-pi/env` (a-pi-env) and `~/.a-pi/p4/uploads` (the
uploads, not moved: a transcript's mention of an older upload names its old path, which stays readable there). A A-Pi of
the old layout is moved by hand (A-Pi Roam's README). A machine enrolled with a-pi-env in `~/.a-pi/env` keeps it
([agent.md](agent.md)). The a-pi-env binaries under `~/.a-pi/mobile/tools` on remote machines are left; a deploy puts the
next one in the Tools folder. The agents' files in `~/.a-pi/p4` (`AGENTS.md`, `mcp.json`, `skills/`, `prompts/`) move by
hand to `~/.config/a-pi` on each machine, and a A-Pi's config on Windows from `%APPDATA%\A-Pi` to `%USERPROFILE%\.config\a-pi`,
every A-Pi stopped.

The names below the family folders were Title Case on macOS and Windows before (`Pis`, `Env`, `Tools`, `Runtime`, and on
Windows `A-Pi\Logs` and `A-Pi\Cache`); they are lower case now on every system. macOS's and Windows' file systems ignore
case by default, so the existing folders are found under their new names and nothing moves; their names on disk keep the
old case until removed. Only a case-sensitive volume (APFS or a Windows folder made so) needs them renamed by hand,
every A-Pi stopped.
