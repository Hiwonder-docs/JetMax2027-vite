# JetMax2027 Documentation

JetMax2027 的 VitePress 英文文档站，提供两个独立版本：

| 版本 | 源文件 | 正式地址 |
| --- | --- | --- |
| Latest | `content/latest/` | https://wiki.hiwonder.com/projects/JetMax2027/en/latest/ |
| Jetson Orin Nano | `content/orin-nano/` | https://wiki.hiwonder.com/projects/JetMax2027/en/orin-nano/ |
| Raspberry Pi 5 | `content/raspberrypi/` | https://wiki.hiwonder.com/projects/JetMax2027/en/raspberrypi/ |

Latest 仅作为版本选择中转页。Orin Nano 首页自动进入 JetMax 用户手册。

首次进入 Latest 时显示版本选择弹窗；同一标签页会记住已确认的选择，
也可随时点击首页的 **Choose version** 按钮重新打开。
桌面导航及手机右上角菜单均提供 **Version** 入口。

带章节锚点的链接使用图片尺寸占位，并在定位后的 5 秒内跟踪布局变化、校正位置。
滚轮、触摸或键盘主动滚动会立即停止校正。

## 本地开发

```bash
npm ci
npm run dev                 # Latest
npm run dev:orin-nano       # Jetson Orin Nano
npm run dev:raspberrypi     # Raspberry Pi 5
```

访问终端显示的本地地址（包含对应的 `/projects/JetMax2027/en/<version>/` 路径）。
请编辑 `content/<version>/docs/` 和 `content/<version>/_static/` 中的源文件；
`docs/docs/`、`docs/_static/` 是自动复制的临时工作目录。
两个版本共享工作目录，请依次运行开发或构建命令。

## 构建

```bash
npm run build              # 构建并暂存两个版本，等同于 build:all
npm run build:latest        # 仅构建 Latest
npm run build:orin-nano     # 仅构建 Jetson Orin Nano
npm run build:raspberrypi   # 仅构建 Raspberry Pi 5
```

构建自动复制版本内容、设置 base path、运行 VitePress，再将结果暂存到：

```text
projects/JetMax2027/en/latest/
projects/JetMax2027/en/orin-nano/
projects/JetMax2027/en/raspberrypi/
```

暂存时会将 PNG/JPEG 图片转为 WebP，并更新资源引用。

运行 `npm test` 检查版本菜单及锚点定位逻辑。

## 部署

将 `projects/JetMax2027/en/` 下两个版本的构建结果发布到服务器的对应路径。
根目录 `index.html` 提供两个版本入口，页面中的 Version 菜单可切换版本。
完整操作及反向代理示例见 [MULTI_VERSION_DEPLOY.md](MULTI_VERSION_DEPLOY.md)。
