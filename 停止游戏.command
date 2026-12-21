#!/bin/zsh
# 停止游戏，并关闭开机自启动。想恢复就双击“开始游戏”
L=com.kidsgame.server; D=gui/$(id -u)
launchctl bootout $D/$L 2>/dev/null; launchctl disable $D/$L
echo "\n  游戏已停止，开机也不会自动启动。进度都还在。\n"
