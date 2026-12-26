---
title: gpg
folder: Security
tags: security
updated: 2025-06-02
---
gen key-pair
`gpg --full-generate-key`
list keys
`gpg --list-keys`
`gpg --list-secret-keys`
export
`gpg --armor --export <email>`
import
`gpg --import keyfile.asc`

encrypt file
`gpg --encrypt --recipient <email> <file_to_encrypt>`
decrypt file
`gpg --decrypt <file>.gpg > <file_decrypt>`
