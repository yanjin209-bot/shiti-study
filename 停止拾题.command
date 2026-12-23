#!/bin/zsh
if /bin/launchctl remove "local.shiti.study.$UID" 2>/dev/null; then
 print "拾题后台服务已停止，学习记录已保留。"
else
 print "没有由启动文件开启的后台服务。"
fi
