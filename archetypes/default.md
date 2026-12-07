---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
date: {{ .Date }}
lastmod: {{ .Date }}
# status: wip | seedling | budding | evergreen
status: wip
# 可选封面：同目录图片 "./cover.png" 或外部 URL；留空则自动生成柔和渐变封面
cover: ""
tags: []
series: []
# 外链/书签类条目可填写：
# externalUrl: "https://example.com"
# quote: "核心摘录"
# 附件下载列表（文件放在同目录或 ./files/）：
# attachments:
#   - name: "示例附件.pdf"
#     file: "files/example.pdf"
#     desc: "补充说明"
unlisted: false
draft: false
---
