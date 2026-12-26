---
title: overthewire
folder: Security
tags: security
updated: 2025-06-02
---
`du` file size
# du
`-b 1033 -a` find 1033 bytes file all file all dir
# file
`*/*` print all file in all folder
`{.,}` include hidden file
`*/{.,}*`
# find
`find . ! -executable`


# example
`file */{.,}*|find -size 1033c`
`find . -type f -size 1033c ! -executable -exec file '{}' \; | grep ASCII`
