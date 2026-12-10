#!/usr/bin/env bash
# ==============================================================================
# setup-cachyos.sh - 在 CachyOS / Arch Linux 上一键准备博客运行环境
#
# 用法:
#   bash scripts/setup-cachyos.sh
#
# 安装内容:
#   hugo(extended) python git libwebp(cwebp) lsof xdg-utils fd github-cli
#   imagemagick(图片尺寸/转码兜底)；若系统没有 zenity/kdialog 则安装 zenity
#   并自动在应用菜单创建「有珠之夜 · 博客控制台」启动器
# ==============================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v pacman >/dev/null 2>&1; then
    echo "❌ 未检测到 pacman，此脚本仅适用于 CachyOS / Arch Linux。"
    exit 1
fi

echo "======================================================="
echo "✨ 有珠之夜 · CachyOS / Arch Linux 环境初始化"
echo "======================================================="

packages=(hugo python git libwebp lsof xdg-utils xdg-user-dirs fd github-cli imagemagick)

# 文件选择器：桌面环境已有 zenity 或 kdialog 就不重复安装
if ! command -v zenity >/dev/null 2>&1 && ! command -v kdialog >/dev/null 2>&1; then
    packages+=(zenity)
fi

echo "📦 将安装/确认以下软件包："
echo "   ${packages[*]}"
echo
sudo pacman -S --needed "${packages[@]}"

echo
echo "🔍 校验环境..."
hugo version
python3 --version
command -v cwebp >/dev/null 2>&1 && echo "  ✅ cwebp: $(command -v cwebp)"
command -v xdg-open >/dev/null 2>&1 && echo "  ✅ xdg-open: $(command -v xdg-open)"
command -v fd >/dev/null 2>&1 && echo "  ✅ fd: $(command -v fd)"
if command -v xdg-user-dir >/dev/null 2>&1; then
    echo "  ✅ 文档目录: $(xdg-user-dir DOCUMENTS)"
fi
if command -v zenity >/dev/null 2>&1; then
    echo "  ✅ 文件选择器: zenity"
elif command -v kdialog >/dev/null 2>&1; then
    echo "  ✅ 文件选择器: kdialog"
fi
if command -v identify >/dev/null 2>&1; then
    echo "  ✅ ImageMagick: $(command -v identify)"
fi

if hugo version | grep -qi "extended"; then
    echo "  ✅ Hugo Extended 已就绪"
else
    echo "  ℹ️ 当前为标准版 Hugo；本站使用纯 CSS 资源管线，不依赖 extended，可正常构建。"
fi

# Git 提交身份检查
if [ -z "$(git config --global user.name || true)" ] || [ -z "$(git config --global user.email || true)" ]; then
    echo
    echo "⚠️ 尚未配置 Git 提交身份，请执行："
    echo "   git config --global user.name \"你的名字\""
    echo "   git config --global user.email \"你的邮箱\""
fi

# 生成应用菜单启动器（等价于 macOS 的「启动博客控制台.command」）
APPS_DIR="$HOME/.local/share/applications"
mkdir -p "$APPS_DIR"
DESKTOP_FILE="$APPS_DIR/youshu-night-blog.desktop"
cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Name=有珠之夜 · 博客控制台
Comment=启动 Hugo 实时预览与可视化管理控制台
Exec=bash "$ROOT_DIR/start.sh"
Path=$ROOT_DIR
Icon=applications-internet
Terminal=true
Categories=Development;
EOF
chmod +x "$DESKTOP_FILE"
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
fi

echo
echo "✅ 已创建应用菜单启动器：有珠之夜 · 博客控制台"
echo "   可在开始菜单搜索「有珠之夜」启动，或直接执行：$ROOT_DIR/start.sh"

echo
echo "🔐 GitHub 推送认证（首次需要）建议使用 gh："
echo "   gh auth login"
echo "   gh auth setup-git"
echo "   （也可以改用 SSH：git remote set-url origin git@github.com:find-xin/find-xin.github.io.git）"

echo
echo "🎉 环境准备完成！现在可以："
echo "   cd \"$ROOT_DIR\" && ./start.sh"
echo "   管理控制台: http://localhost:2026"
echo "   Hugo 预览  : http://localhost:1314"
