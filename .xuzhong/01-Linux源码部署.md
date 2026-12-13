# Linux 源码部署指南（不使用 Docker）

本文说明如何在 Linux 上**直接以源码方式**部署 CyberStrikeAI，全程不依赖 Docker / Docker Compose。内容依据当前仓库的 `README_CN.md`、`run.sh`、`scripts/build-pi-runtime.sh`、`go.mod` 和 `docs/zh-CN/deployment.md` 整理。

> 仅在授权范围内使用本系统。生产部署前请阅读 `docs/zh-CN/security-model.md`，确认认证、HITL、审计与高风险功能开关。

## 1. 环境与依赖

| 依赖           | 版本要求                                                | 说明                                                                                                    |
| -------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Go             | `1.26.11` 及以上（见 `go.mod`）                     | 编译后端服务与 Pi 运行时构建器                                                                          |
| Node.js 与 npm | Node.js `>=22.19.0`（见 `runtime/pi/package.json`） | 构建并运行 Pi Worker；低于此版本会在构建/启动时直接报错                                                 |
| Python         | `3.10+`，且包含 `venv`                              | 安装 Python 工具依赖；`run.sh` 会检查。也可用 `uv` 管理，见 [第 4 节](#4-手动分步部署便于理解与排错) |
| Git            | 在 `PATH` 中                                          | 克隆源码、使用 Web 端一键更新                                                                           |
| SQLite         | 可选                                                    | 仅在线备份时需要命令行 `sqlite3`；程序默认使用文件数据库，无需独立服务                                |

安全工具（`nmap`、`sqlmap`、`nuclei` 等）**不会被仓库自动安装**。`tools/` 中只有工具配方 YAML，实际命令需自行安装并加入 `PATH`。模型侧至少需要准备一个支持 Tool Calling 的模型渠道。

按你的发行版选择包管理器安装基础包（Go 与 Node.js 的系统包版本通常偏旧，按下方方法单独安装）。`go-sqlite3` 是 CGO 绑定，`go build` 必须有 C 编译器，所以 `gcc` 不能省：

**Debian / Ubuntu（apt）**

```bash
sudo apt-get update
sudo apt-get install -y git python3 python3-venv python3-pip curl ca-certificates sqlite3 build-essential
```

**RHEL / CentOS / Rocky / AlmaLinux（yum；dnf 用法相同）**

```bash
sudo yum install -y git python3 python3-devel python3-pip curl ca-certificates sqlite gcc
# Go 见 https://go.dev/dl/
```

> ✅sudo yum install -y git python3 python3-devel python3-pip curl ca-certificates sqlite gcc

> yum 源自带的 `python3` 常低于 3.10（CentOS 7 为 3.6、RHEL 8 为 3.9），无法满足 `run.sh` 的检查。建议按下方「安装 uv」用 uv 装一个 3.12 解释器并链接到 PATH；不要只依赖系统包。

### 安装 Go（>=1.26.11）

系统包里的 Go 通常偏旧（yum/apt 源常见 1.19~1.24），建议直接用官方二进制包安装。下载地址为 `https://go.dev/dl/go<版本>.linux-<架构>.tar.gz`；当前稳定版 `1.27.5` 满足 `go.mod` 的 `go 1.26.11` 要求（1.26.11 也可在官网归档页下载）。

```bash
# x86_64 用 amd64，ARM 服务器用 arm64
curl -fsSLO https://go.dev/dl/go1.27.5.linux-amd64.tar.gz
# arm64：curl -fsSLO https://go.dev/dl/go1.27.5.linux-arm64.tar.gz

sudo rm -rf /usr/local/go
sudo tar -C /usr/local -xzf go1.27.5.linux-amd64.tar.gz
```

> ✅curl -fsSLO https://go.dev/dl/go1.27.5.linux-amd64.tar.gz

> ✅sudo rm -rf /usr/local/go

> ✅sudo tar -C /usr/local -xzf go1.27.5.linux-amd64.tar.gz

写入 PATH，**二选一**（见下方说明）：

**方式 1 — 系统级，对所有用户生效**（服务器/多用户推荐）

```bash
echo 'export PATH=$PATH:/usr/local/go/bin' | sudo tee /etc/profile.d/go.sh
source /etc/profile.d/go.sh            # 当前 shell 立即生效
```

> ✅echo 'export PATH=$PATH:/usr/local/go/bin' | sudo tee /etc/profile.d/go.sh

> ✅source /etc/profile.d/go.sh

**方式 2 — 仅当前用户**（交互式非登录 shell 也能加载）

```bash
echo 'export PATH=$PATH:/usr/local/go/bin' >> ~/.bashrc
source ~/.bashrc
```

验证：

```bash
go version     # go1.27.5 linux/amd64
```

两种写法的区别（选一种即可）：

- `/etc/profile.d/go.sh` 由 `/etc/profile` 在**登录 shell** 中加载（SSH 登录、`bash -l`）。对所有用户生效，和 `/usr/local/go` 的系统级安装匹配，但**交互式非登录 shell**（如桌面新开终端标签）默认不加载它。
- `~/.bashrc` 由**交互式非登录 shell** 加载，覆盖桌面终端场景；登录 shell 通常也会经 `~/.bash_profile` 间接加载它。只对当前用户生效。
- 若两种方式都用，PATH 里会出现两条相同条目，不会出错但没必要。
- systemd 服务两者都不读，必须在第 5 节的 unit 里显式设置 `Environment=PATH`（已包含 `/usr/local/go/bin`）。

要点：

- `run.sh:125` 用 `go list -mod=readonly -m` 校验 `go.mod` 的完整版本要求；Go 1.21+ 在版本不足时会自动尝试下载匹配的 toolchain（默认 `GOTOOLCHAIN=auto`），如需禁止可设 `GOTOOLCHAIN=local`，此时必须安装满足要求的版本。
- 国内下载慢可设代理：`go env -w GOPROXY=https://goproxy.cn,direct`（`run.sh` 也会临时用它）。
- systemd 的 unit 已包含 `/usr/local/go/bin`（见第 5 节），按上面的路径安装无需再改 unit。

### 安装 Node.js 22（>=22.19.0）

系统源里的 Node.js 往往低于要求版本，需单独安装。两种方式任选其一：

**方式 A — NodeSource 官方仓库**（单版本、长期运行服务更省心）

```bash
# Debian / Ubuntu
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# RHEL / CentOS / Rocky / AlmaLinux
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo yum install -y nodejs
```

**方式 B — nvm**（适合多版本共存）

```bash
# 安装或更新 nvm（版本以 https://github.com/nvm-sh/nvm/releases 最新版为准）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
# 无 curl 时：wget -qO- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash

# 验证 nvm 已加载（nvm 是 shell 函数，不能用 which）
command -v nvm        # 应输出 nvm
nvm install 22        # 安装 22.x 最新补丁版（满足 >=22.19.0）
nvm use 22
```

> ✅curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash

> ✅nvm install 24

安装脚本会把加载 nvm 的配置写入 `~/.bashrc`、`~/.bash_profile`、`~/.bash_login`、`~/.zshrc` 或 `~/.profile` 中的一个（取决于你的 shell 和发行版）。如果 `command -v nvm` 没有输出：**优先关闭当前终端、重新打开一个**再试；或按实际 shell 手动加载对应文件（bash：`source ~/.bashrc`；zsh：`source ~/.zshrc`；登录 shell 可能是 `source ~/.bash_profile`）。若脚本写错了文件，可设置 `PROFILE=/正确/路径` 后重跑安装脚本。

注意：nvm 安装的 node/npm 位于 `$HOME/.nvm/versions/node/v22.x.x/bin`。systemd 不读取交互式 shell 的 PATH，因此第 5 节的 unit 必须把该路径写进 `Environment=PATH`；NodeSource 装在 `/usr/bin`，默认 PATH 已包含，无需额外处理。

### 安装 uv（可选）

用于管理 Python 解释器与依赖，详见第 4 节「使用 uv 管理 Python」。

**方式 A — 官方独立安装脚本**（推荐，不依赖系统 Python）

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
source "$HOME/.local/bin/env"   # 或按脚本提示重开终端
```

> ✅curl -LsSf https://astral.sh/uv/install.sh | sh

**方式 B — 已有 pip 时直接安装**

```bash
python3 -m pip install --user uv
# 若 ~/.local/bin 不在 PATH：export PATH="$HOME/.local/bin:$PATH"
```

验证：

```bash
go version          # go1.26.11 或更高
node --version      # v22.19.0 或更高
npm --version
python3 --version   # 3.10+
git --version
uv --version        # 可选
```

## 2. 获取源码与初始化配置

```bash
git clone --branch main https://github.com/Sycun/CyberStrikeAI.git
cd CyberStrikeAI
cp config.example.yaml config.yaml
```

`config.yaml` 需要关注 `server` 段（示例见 `config.example.yaml:21`）：

```yaml
server:
  host: 0.0.0.0   # 本机试用改为 127.0.0.1；团队访问用 0.0.0.0 并配合防火墙
  port: 8080
  tls_enabled: true
  tls_auto_self_sign: true
```

- 默认 `tls_enabled: true` 且 `tls_auto_self_sign: true`，访问地址是 `https://127.0.0.1:8080/`；自签证书会触发浏览器告警，本地测试属正常现象。
- 自签证书与私钥保存在配置目录下的 `data/tls/self-signed.pem`，后续启动会复用；需要轮换时先停服务再移走该文件。
- 生产环境建议改用真实证书：设置 `tls_enabled: true`，配置 `tls_cert_path` / `tls_key_path`，并关闭 `tls_auto_self_sign`；或关闭应用内 TLS，由前置 Nginx / Caddy 终结 HTTPS。

## 3. 一键启动（推荐入门）

仓库提供 `run.sh`，会检查 Python / Go、构建 Pi Worker、创建 Python 虚拟环境并安装依赖、按需编译 Go 二进制，然后启动服务：

```bash
chmod +x run.sh

# 本机试用：强制明文 HTTP
./run.sh --http

# 默认：HTTPS + HTTP/2（自签证书），访问 https://127.0.0.1:8080/
./run.sh
```

脚本行为要点（见 `run.sh:385`）：

- 默认临时使用国内镜像：`PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple`、`GOPROXY=https://goproxy.cn,direct`，仅在该次运行生效，不修改系统配置；通过同名环境变量可覆盖。
- 若源码较旧则重新 `go build -o cyberstrike-ai ./cmd/server`。
- 始终以 `-config "$ROOT_DIR/config.yaml"` 启动，`--http` / `--https` 决定传输层；额外参数会透传给二进制。
- 重置内置 admin 密码：`./run.sh --reset-admin-password`。

前端静态产物已预构建在 `web/static/app/`，源码部署无需重新构建前端，除非你修改了 `web/frontend/` 下的源码。

## 4. 手动分步部署（便于理解与排错）

如果不想用 `run.sh`，可按下面顺序执行：

```bash
# 1) 构建 Pi 运行时（需要 Node.js >=22.19 与 npm；首次会 npm ci 并编译 worker.js）
bash scripts/build-pi-runtime.sh

# 2) Python 虚拟环境与依赖
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
deactivate

# 3) Go 依赖与后端二进制
go env -w GOPROXY=https://goproxy.cn,direct   # 可选，国内加速
go mod download
go build -o cyberstrike-ai ./cmd/server

# 4) 启动（--http 或 --https；不传则按 config.yaml 的 TLS 配置）
./cyberstrike-ai -config config.yaml --https
```

> ✅go env -w GOPROXY=https://goproxy.cn,direct

> ✅bash scripts/build-pi-runtime.sh

> ✅go mod download

> ✅go build -o cyberstrike-ai ./cmd/server

> ✅`./cyberstrike-ai`



Pi 运行时采用源码指纹缓存：构建产物位于 `runtime/pi/.builds/<fingerprint>/dist/worker.js`，服务启动时会做 readiness 检查（见 `internal/agentruntime/startup.go`）。若报 `Pi requires Node.js >=22.19` 或 readiness failed，先升级 Node.js 再重新执行 `scripts/build-pi-runtime.sh`。

> `angr` 等重型 Python 分析依赖在 `requirements.txt` 中被注释掉；若手动启用，安装失败通常是缺少 Rust 编译器，不影响主体服务启动。

### 使用 uv 管理 Python（可选）

可以用 `uv` 替代系统 Python 与 `pip`，但需分清两件事：

**A. 仅用 uv 管理解释器版本 —— 零改动，推荐**

`run.sh:95` 的 `check_python` 只要求 PATH 中存在 `python3` 且版本 `>=3.10`，不关心由谁提供：

```bash
uv python install 3.12
ln -sf "$(uv python find 3.12)" ~/.local/bin/python3   # 确保 ~/.local/bin 在 PATH 中
python3 --version    # 3.12.x
```

> ✅uv python install 3.12

> ✅ln -sf "$(uv python find 3.12)" /bin/python3

这样 `run.sh`、`tools/*.yaml` 中的 `command: "python3"` 都无需改动。

**B. 用 uv 替代 venv + pip 装依赖 —— 可行，但要适配三处硬编码**

| 位置                                                                                 | 硬编码内容                                                                 |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `run.sh:144-152`                                                                   | `python3 -m venv "$VENV_DIR"`，目录固定为项目根的 `venv/`              |
| `run.sh:167-231`                                                                   | `pip install --index-url ... -r requirements.txt`                        |
| `tools/install-python-package.yaml:47,54`、`tools/execute-python-script.yaml:47` | `python3 -m venv` + `source "$ENV_DIR/bin/activate"` + `pip install` |

两个关键约束：

- **目录名必须是 `venv/`**（不是 uv 默认的 `.venv/`）。uv 创建的 venv 布局兼容（`bin/activate`、`bin/python3`），路径结构不用改。
- **`uv venv` 默认不安装 pip**，而 `run.sh` 与上述工具脚本都会调用 `pip`，必须用 `--seed` 带上 pip，否则相关步骤失败（`run.sh` 的 pip 失败只是 warning 不退出，但依赖装不上）。

最小改动方案：

```bash
uv venv --python 3.12 --seed venv      # 项目根生成 ./venv，带 pip
uv pip install --python venv/bin/python -r requirements.txt
./run.sh --http                        # 检测到 venv 已存在会跳过创建，照常启动
```

`uv pip install` 必须显式 `--python venv/bin/python`，因为项目用的是 `venv/` 而 uv 默认找 `.venv/`。不建议用 `uv run` 作为启动入口，它默认管理自己的 `.venv`，与项目约定冲突。

## 5. 长期运行：systemd 托管

源码/二进制方式部署若需要开机自启、崩溃恢复与日志托管，使用 systemd。unit 文件保存路径为 `/etc/systemd/system/cyberstrikeai.service`。以下给两套示例，按你的目录和运行用户二选一，二选一后把内容写入该文件。

**示例 1 — 推荐：安装到 `/opt`，用专用用户运行**

```ini
[Unit]
Description=CyberStrikeAI
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=csai
Group=csai
WorkingDirectory=/opt/CyberStrikeAI
Environment=GIN_MODE=release
Environment=PATH=/opt/CyberStrikeAI/venv/bin:/opt/node/bin:/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=/opt/CyberStrikeAI/cyberstrike-ai -config /opt/CyberStrikeAI/config.yaml
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

**示例 2 — 源码直接放在 `/root` 下（以 root 运行）**

适用于源码位于 `/root/git/CyberStrikeAI`、venv 在 `/root/git/CyberStrikeAI/venv/bin`、二进制为 `/root/git/CyberStrikeAI/cyberstrike-ai` 的情形。`/root` 默认权限 `700`，普通用户无法进入，因此这里不写 `User=`（systemd 默认以 root 运行）：

```ini
[Unit]
Description=CyberStrikeAI
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/root/git/CyberStrikeAI
Environment=GIN_MODE=release
Environment=HOME=/root
Environment=PATH=/root/git/CyberStrikeAI/venv/bin:/root/.nvm/versions/node/v24.24.0/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=/root/git/CyberStrikeAI/cyberstrike-ai -config /root/git/CyberStrikeAI/config.yaml
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

> 以 root 运行能省去权限调整，但服务被攻破时影响面更大。条件允许时优先用示例 1：把目录移到 `/opt`、`chown -R csai:csai /opt/CyberStrikeAI`，再按示例 1 配置。

要点：

- `WorkingDirectory` 与 `-config` 都指向实际安装目录；相对路径（`data/`、`chat_uploads/` 等）均以配置目录为基准解析。你的环境对应 `/root/git/CyberStrikeAI`。
- `PATH` 必须包含 `node` 所在目录：服务启动时会拉起 Pi Worker，Node.js 不在 `PATH` 会直接失败。用 `command -v node` 查实际路径后填入。**nvm 的情况要特别注意**：`~/.bashrc` 里的 nvm 加载脚本 systemd 读不到，必须把 nvm 的 node `bin` 目录以绝对路径写进 `Environment=PATH`（示例 2 已按 `/root/.nvm/versions/node/v24.24.0/bin` 填好）。日后用 `nvm install` 升级 Node 后，目录名里的版本号会变，记得同步更新 unit 里的 PATH。刚才 `.bashrc` 中 `NVM_DIR="$HOME/.nvm"` 的写法在 systemd 下也不会被展开，别直接照抄到 unit。
- `PATH` 应把 `venv/bin` **放在最前**：`tools/` 下大量工具配方是 `command: "python3"`（如 `dnslog.yaml`、`http-framework-test.yaml`），systemd 不会自动 `activate` 虚拟环境。若不前置 venv 的 bin，这些工具会走系统 `python3`，找不到装在 venv 里的依赖。用 uv 管理 Python 时同样适用（venv 目录名仍是 `venv/`）。
- `PATH` 里不必放 `/usr/local/go/bin`：Go 只在构建/一键更新时用到，服务运行期不需要。
- 二进制需要可执行权限；数据目录需对运行用户可写。示例 2 以 root 运行时天然满足。
- 服务只读配置，写 `data/`、`chat_uploads/`、`log/`、`tmp/` 等目录，确保这些路径可写。

启用：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cyberstrikeai
sudo journalctl -u cyberstrikeai -f
```

更新代码后先停服，重新执行 `go build -o cyberstrike-ai ./cmd/server`（必要时重跑 `scripts/build-pi-runtime.sh`），再 `sudo systemctl restart cyberstrikeai`。

## 6. HTTPS 与反向代理

应用内 TLS 示例（`config.yaml`）：

```yaml
server:
  host: 0.0.0.0
  port: 8080
  tls_enabled: true
  tls_cert_path: /etc/letsencrypt/live/example.com/fullchain.pem
  tls_key_path: /etc/letsencrypt/live/example.com/privkey.pem
  tls_auto_self_sign: false
```

启用 TLS 后，同端口的 HTTP 请求默认 308 跳转到 HTTPS（可用 `tls_http_redirect: false` 关闭）。

若由 Nginx 终结 HTTPS，则应用内关闭 TLS、监听 `127.0.0.1:8080`，参考 `docs/zh-CN/deployment.md` 的 Nginx 示例：

```nginx
server {
    listen 443 ssl http2;
    server_name cyberstrike.example.com;

    ssl_certificate     /etc/letsencrypt/live/cyberstrike.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/cyberstrike.example.com/privkey.pem;
    client_max_body_size 200m;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_buffering off;   # SSE 流式输出必须关闭缓冲
    }
}
```

常见坑：SSE 被缓冲导致“结束时一次性吐字”、WebSocket 头缺失导致终端异常、应用内 TLS 与代理回源协议不一致导致 308 循环、上传限制过小。

## 7. 首次登录与基础验收

1. 查看终端或 `journalctl -u cyberstrikeai` 中自动生成的初始 `admin` 密码，登录 Web 控制台后立即修改。
2. 在 **系统设置 → 模型渠道** 配置至少一个支持工具调用的模型渠道并做连通性测试。
3. 打开工具列表，确认 `tools/` 配方已加载；如要用外部 MCP，查看外部 MCP 状态。
4. 若启用知识库，确认 `index-status` 正常。
5. 查看审计页面，确认登录与配置读取有记录。
6. 正确访问协议与端口：默认自签 HTTPS 为 `https://127.0.0.1:8080/`；`run.sh --http` 为 `http://127.0.0.1:8080/`。

## 8. 持久化数据与备份

需要保留的运行态文件（升级时勿整体覆盖）：

- `config.yaml`
- `data/conversations.db`、`data/secret.key`（或环境中的 `CSAI_SECRET_KEY`）、`data/pi-sessions/`
- `data/knowledge.db`（启用独立知识库时）、`data/tls/self-signed.pem`
- `chat_uploads/`
- 自定义的 `tools/`、`roles/`、`skills/`、`agents/`、`knowledge_base/`

可随代码替换：`web/`、默认 `tools/roles/skills/agents/docs`、二进制 `cyberstrike-ai`。

在线备份单个 SQLite 数据库时用 SQLite 自带 `.backup` 生成一致快照（先创建私有目录）：

```bash
backup_dir=$(mktemp -d) &&
sqlite3 -readonly data/conversations.db ".backup '$backup_dir/conversations.db'" &&
sqlite3 "$backup_dir/conversations.db" 'PRAGMA integrity_check;'
```

应返回 `ok`。完整备份建议先停写，再一起复制配置、整个 `data/` 与自定义目录；恢复时保持原密钥一致，否则加密凭据无法解密。

## 9. 升级与回滚

- 优先使用控制台「系统设置 → 一键更新」（等价于 `./cyberstrike-ai -update`）：从 `config.yaml` 的 `update.repo`（默认 `https://github.com/Sycun/CyberStrikeAI`）拉取代码、重新构建 Pi 运行时与二进制，并保留运维者内容。源码有本地改动或与更新源分叉时会拒绝执行。
- `upgrade.sh` 在 git 工作树内会调用 `./cyberstrike-ai -update`；非 git 安装才走“下载 Release 包”的旧路径。
- 一键回滚：`./cyberstrike-ai -update-rollback`，或控制台回滚按钮；仅在 HEAD 仍是该次更新写入的提交时生效。
- 任何升级前先备份 `config.yaml` 与 `data/`：数据库结构变更不会因为换了二进制就自动兼容。

## 10. 常见问题

| 现象                                 | 原因与处理                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `Pi requires Node.js >=22.19`      | Node.js 版本过低或 systemd `PATH` 中没有 node；升级 Node.js 并重跑 `scripts/build-pi-runtime.sh` |
| `Go not found` / go.mod 版本不满足 | 安装 Go `1.26.11+`；国内可 `go env -w GOPROXY=https://goproxy.cn,direct`                         |
| pip 安装 angr 失败                   | 需要 Rust 编译器；该依赖可选，不影响主体服务                                                         |
| 浏览器提示证书不安全                 | 自签证书正常现象；生产改用真实证书或前置反向代理                                                     |
| Agent 一直不输出、结束才一次性显示   | 反向代理开启了缓冲；设置 `proxy_buffering off`                                                     |
| 终端 / WebSocket 连不上              | 检查 `Upgrade` 与 `Connection "upgrade"` 头是否正确转发                                          |
| 308 跳转循环                         | 应用内 TLS 与代理回源协议不一致；关闭应用 TLS 或统一回源为 HTTPS                                     |

## 11. 与 Docker 部署的差异

| 项目       | 源码部署（本文）                                       | Docker Compose                      |
| ---------- | ------------------------------------------------------ | ----------------------------------- |
| 宿主机依赖 | 需自行安装 Go / Node.js / Python                       | 镜像内已包含，宿主机只需 Docker     |
| 安全工具   | 需自行安装到 `PATH`                                  | 可选 kali 档位预装常见 CLI          |
| 数据位置   | 项目目录内 `config.yaml`、`data/` 等（路径按配置） | 默认映射到宿主机 `./docker-data/` |
| 进程托管   | systemd 或前台 `run.sh`                              | `docker compose up -d`            |
| 一键更新   | `./cyberstrike-ai -update` / `upgrade.sh`          | 拉取新镜像并重建容器                |

## 参考

- `README_CN.md` — 快速上手与环境表
- `docs/zh-CN/deployment.md` — 官方部署指南（HTTPS、systemd、备份、验收清单）
- `run.sh`、`scripts/build-pi-runtime.sh`、`go.mod`、`config.example.yaml` — 实际启动与构建逻辑
