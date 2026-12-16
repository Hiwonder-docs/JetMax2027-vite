# JetMax2027 双版本构建与部署

## 版本与地址

| 版本标识 | 菜单名称 | 正式 URL |
| --- | --- | --- |
| `latest` | Latest | https://wiki.hiwonder.com/projects/JetMax2027/en/latest/ |
| `orin-nano` | Jetson Orin Nano | https://wiki.hiwonder.com/projects/JetMax2027/en/orin-nano/ |
| `raspberrypi` | Raspberry Pi 5 | https://wiki.hiwonder.com/projects/JetMax2027/en/raspberrypi/ |

Latest 仅作为版本选择中转页，首次进入会弹出版本选择框，可选择 Orin Nano 教程。
同一标签页会记住已确认的选择，首页 Choose version 按钮可再次打开弹窗。
Orin Nano 根入口自动跳转到
`docs/1.%20JetMax%20User%20Manual.html`。

## 目录约定

```text
content/
  latest/
    docs/index.md
    _static/
  orin-nano/
    docs/index.md
    docs/1. JetMax User Manual.md
    docs/...
    _static/
  raspberrypi/
    docs/index.md
    docs/1. JetMax User Manual.md
    docs/...
    _static/
docs/
  .vitepress/                 # 共享配置与主题
  public/                    # 共享 logo、favicon
  docs/                      # 构建时复制的当前版本 Markdown
  _static/                   # 构建时复制的当前版本资源
projects/JetMax2027/en/
  latest/                    # Latest 发布文件
  orin-nano/                 # Orin Nano 发布文件
  raspberrypi/               # Raspberry Pi 5 发布文件
```

修改教程时请编辑 `content/` 中的源文件。构建会覆盖 `docs/docs/` 和 `docs/_static/`，
并临时使用对应版本的 `docs/index.md` 作为根首页；命令结束后恢复根首页。

## 开发和构建

```bash
npm ci
npm run dev                  # 开发 Latest
npm run dev:orin-nano        # 开发 Orin Nano
npm run dev:raspberrypi      # 开发 Raspberry Pi 5
npm run build:latest         # 构建并暂存 Latest
npm run build:orin-nano      # 构建并暂存 Orin Nano
npm run build:raspberrypi    # 构建并暂存 Raspberry Pi 5
npm run build:all            # 依次构建三个版本
```

`npm run build` 与 `npm run build:all` 等价。不要同时运行不同版本的命令，
因为它们使用同一个临时工作目录。

构建脚本自动传入 `DOCS_VERSION` 和 `DOCS_BASE`：

```text
latest     -> /projects/JetMax2027/en/latest/
orin-nano  -> /projects/JetMax2027/en/orin-nano/
raspberrypi -> /projects/JetMax2027/en/raspberrypi/
```

构建结束后，脚本自动复制产物到对应的 `projects/` 目录，并将 PNG/JPEG 转成 WebP。
一般直接使用上述构建命令即可。如需单独重新暂存刚构建的版本，版本参数必须与
`docs/.vitepress/dist/` 中的实际版本一致：

```bash
npm run docs:stage-main -- latest
# 或者，在构建 Orin Nano 后：
npm run docs:stage-main -- orin-nano
```

## GitHub Pages 与反向代理

若使用 GitHub Pages，在仓库 Settings > Pages 中选择 Deploy from a branch，
使用保存构建产物的分支及 `/(root)`。仓库根目录的 `.nojekyll` 应保留。

以仓库名 `JetMax2027-vite` 为例，发布后的源站路径为：

```text
https://<USER>.github.io/JetMax2027-vite/projects/JetMax2027/en/latest/
https://<USER>.github.io/JetMax2027-vite/projects/JetMax2027/en/orin-nano/
```

在 `wiki.hiwonder.com` 对应站点的 Nginx 配置中，可使用：

```nginx
location /projects/JetMax2027/en/latest/ {
    proxy_pass https://<USER>.github.io/JetMax2027-vite/projects/JetMax2027/en/latest/;
    proxy_set_header Host <USER>.github.io;
    proxy_ssl_server_name on;
}

location /projects/JetMax2027/en/orin-nano/ {
    proxy_pass https://<USER>.github.io/JetMax2027-vite/projects/JetMax2027/en/orin-nano/;
    proxy_set_header Host <USER>.github.io;
    proxy_ssl_server_name on;
}

location /projects/JetMax2027/en/raspberrypi/ {
    proxy_pass https://<USER>.github.io/JetMax2027-vite/projects/JetMax2027/en/raspberrypi/;
    proxy_set_header Host <USER>.github.io;
    proxy_ssl_server_name on;
}
```

将 `<USER>` 替换为实际 GitHub 用户或组织。构建产物中的 base path 已对应正式 URL，
服务器需同时代理各版本目录内的 HTML、assets、字体及图片等静态文件。

也可直接将两个构建目录复制到正式网站的对应目录，无需 GitHub Pages。

## 发布检查

- Latest 首次进入显示版本选择框，选择 Orin Nano 后进入用户手册。
- Orin Nano 入口跳转到 JetMax 用户手册，侧边栏展示现有课程。
- 桌面导航和手机右上角菜单均有 Version，包含 Latest 和 Jetson Orin Nano；
  选择 Latest 返回选择首页，选择 Orin Nano 进入用户手册。
- 带锚点链接及目录点击定位到对应章节；图片占位和短时校正减少图片缓存引起的位移，
  用户主动滚动后停止校正。
- HTML、JS、CSS、图片及字体均从当前版本路径加载。
- 发布两个版本时保留各自目录，避免相互覆盖。

本地构建不会上传文件或修改服务器配置，发布需在构建完成后执行。
