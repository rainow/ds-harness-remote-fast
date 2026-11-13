# DS Harness Remote · fast（社区 fork）

> **这是社区 fork：官方原版是 [liguobao/ds-harness-remote](https://github.com/liguobao/ds-harness-remote)。**
> 没有遇到问题的用户请直接使用官方原版；本 fork 只做速度优化与少量上游尚未合并的修复。
>
> **为什么继续维护这个 fork（相对官方 0.6.11）**
>
> - 极速模式：Host 侧裁剪投影与历史（默认开启），大会话首屏从数 MB 降到几百 KB，可在 Remote 弹窗里手动关闭；
> - 手机端图片 / 截图显示：放行工作区 root 内的绝对路径（上游仍拒绝，设备侧读不到图）；
> - 精简历史保留 UI 卡片元数据（上游 0.6.11 已保留图片块，但仍丢弃 `view`、把 `meta` / `uiResultMeta` 压成摘要）；
> - 强制中继：Host 侧开关，跳过局域网 / 直连 / TURN 协商，重连更快；
> - 发布前自动校验打好的 bundle，避免把 tsc 中间产物发上 npm。
>
> 其余行为与官方 0.6.11 一致；上游发版后本 fork 会跟进同步。安装命令见下方，包名是 `ds-harness-remote-fast`。


[Website](https://dsh.r2049.cn/) · [Web client](https://dsh.r2049.cn/app) · [iOS beta](https://github.com/liguobao/ds-harness-remote/issues/20) · [Android download](https://github.com/liguobao/ds-harness-remote/releases/latest)

Use **direct P2P connections** to continue using DeepSeek Harness on your work computer from another computer, browser, or phone. Your workspaces, sessions, tools, and project settings stay on the original computer.

## 极速模式（默认开启）

![极速模式开关](https://cdn.jsdelivr.net/gh/rainow/ds-harness-remote-fast@lite/docs/fast-mode.png)

Remote 弹窗里「主机」这一行的下方有「省流提速设置」一行：**极速模式**默认开启，可在弹窗里手动关闭；旁边的**强制中继**打开后跳过局域网 / P2P / TURN 协商，直接走 Server 中继。

## Features

- Open Harness workspaces and sessions remotely, send messages, switch models, interrupt tasks, and handle approvals.
- **[Cross-device model sharing](https://github.com/liguobao/ds-harness-remote/blob/main/docs/model-sharing.md)** — Use models shared by a remote host over an end-to-end encrypted connection. Your Agent runs locally, and your conversation stays on your device. Share once, use everywhere.
- Open Codex workspaces via App Server and connect to Cursor, Google Antigravity, Pi, OpenCode, Claude Code, Harness Agent, and other tools via ACP.
- Browse workspace files, preview content, and use the remote terminal when enabled.
- Harness loads [Remote Tools](https://github.com/liguobao/ds-harness-remote/blob/main/docs/remote-tools.md) on demand so your Agent can discover hosts, manage sessions, and transfer authorized files.
- Multiple clients can use the same host at once. Each connection has its own RPC calls and data streams.
- **Direct P2P connections first**: devices exchange data directly, with no relay server carrying session data once connected; no public IP or inbound port required on the host.
- **End-to-end encryption throughout**: automatically fall back to TURN or Relay when a direct connection is unavailable. Relay servers cannot decrypt session content.

## Get started

1. Install and enable the plugin on your work computer, then open **Remote** in the sidebar and sign in with Zhihu, GitHub, Google, QQ, or another available provider.
2. Sign in to the same account through Remote on another computer, the [browser client](https://dsh.r2049.cn/app), the [iOS app (beta)](https://github.com/liguobao/ds-harness-remote/issues/20), the [Android app](https://github.com/liguobao/ds-harness-remote/releases/latest), or [DSH Go](https://github.com/ccch1mneyyy/dsh-go).
3. Select an online host and workspace to continue. Keep your work computer running and connected to the internet.

[DSH Go](https://github.com/ccch1mneyyy/dsh-go) is a third-party DeepSeek Harness Android client. It can run DSH locally on your phone or connect to DSH on your computer through this plugin.

[Full guide](https://github.com/liguobao/ds-harness-remote/blob/main/README.md) · [Self-hosting](https://github.com/liguobao/ds-harness-remote/blob/main/apps/server/README.md) · [Report an issue](https://github.com/liguobao/ds-harness-remote/issues)

## Install from npm

In DeepSeek Harness Desktop, open **Extensions → Plugin management**, choose **Install from npm**, and enter `ds-harness-remote-fast@0.6.11-fast.1`. Restart Desktop, then open **Remote** in the sidebar.

To install from the command line, choose the profile you use and restart Harness afterward.

**Desktop** (use the `dsh` launcher bundled with Desktop)

```sh
dsh plugin --profile desktop add -w ds-harness-remote-fast@0.6.11-fast.1
```

**Web**

```sh
dsh plugin --profile web add -w ds-harness-remote-fast@0.6.11-fast.1
```

For dsh-TUI, install the matching [standalone TUI bundle](https://github.com/liguobao/ds-harness-remote/tree/main/packages/tui#readme).

## Host permissions

The host checks both account membership and the device identity it trusts locally. The remote terminal is enabled by default and runs as the host user independently of Agent approvals. You can disable it in **Remote** settings on the host.

[中文说明](https://github.com/liguobao/ds-harness-remote/blob/main/docs/README.zh.md) · [Installation](https://github.com/liguobao/ds-harness-remote/blob/main/docs/installation.md) · [Compatibility](https://github.com/liguobao/ds-harness-remote/blob/main/docs/compatibility.md) · [Remote Agent tools](https://github.com/liguobao/ds-harness-remote/blob/main/docs/remote-tools.md) · [Changelog](https://github.com/liguobao/ds-harness-remote/blob/main/docs/CHANGELOG.md)

This independent community project is not an official DeepSeek product. Licensed under the [MIT License](https://github.com/liguobao/ds-harness-remote/blob/main/LICENSE).
