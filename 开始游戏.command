#!/bin/zsh
# 打开后台常驻和开机自启动（已经开着就重启一下），再在浏览器里打开游戏
L=com.kidsgame.server; D=gui/$(id -u); P=~/Library/LaunchAgents/$L.plist
G=${0:A:h}
if [ ! -f $P ]; then
  mkdir -p ~/Library/LaunchAgents $G/data
  cat > $P <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$L</string>
  <key>ProgramArguments</key><array><string>/usr/bin/python3</string><string>$G/server.py</string></array>
  <key>WorkingDirectory</key><string>$G</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$G/data/server.log</string>
  <key>StandardErrorPath</key><string>$G/data/server.log</string>
</dict></plist>
PLIST
fi
launchctl enable $D/$L
launchctl print $D/$L >/dev/null 2>&1 || launchctl bootstrap $D $P
launchctl kickstart -k $D/$L
for i in {1..20}; do curl -s -o /dev/null http://127.0.0.1:8866/ && break; sleep 0.5; done
echo "\n  游戏已在后台运行，这个窗口可以关掉。\n"
curl -s http://127.0.0.1:8866/api/state | /usr/bin/python3 -c 'import json,sys
for u in json.load(sys.stdin)["urls"]: print("    游戏 %s    管理 %s/admin" % (u, u))'
open http://127.0.0.1:8866/
