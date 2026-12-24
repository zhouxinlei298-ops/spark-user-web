#!/bin/bash

# 开发模式启动脚本 - 直接使用组件库源码，无需构建

echo "🚀 Starting development environment..."
echo ""
echo "✨ 热更新模式：修改 packages/ui-components/src 中的文件会自动热更新"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# 使用 trap 确保退出时清理所有子进程
trap "echo ''; echo 'Stopping dev server...'; kill 0; exit" INT TERM

# 直接启动主项目 dev（组件库源码通过插件直接引用）
echo "🌐 Starting dev server..."
pnpm dev

# 等待进程结束
wait
