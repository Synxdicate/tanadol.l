---
title: pwndbg
folder: Security
tags: security
updated: 2025-06-02
---
examine: รูปแบบ x/`Count` `Format` `Size`
	Format:
	`x` hex
	`s` string
	`i` instruction
	Size:
	`b` byte
	`h` halfword
	`w` word
	`g` 8 bytes
`x/i` dissemble memory as machine instruction
`x/wx` Inspecting pointers/words
`x/s` string
step:
`si` step into
`ni` step over

`vmmap` show virtual memory layout **4096-byte** **aligned**(4 kiB)
`xinfo` 
`i r` info registers

`->` hold

```
INDEX:OFFSET│ ADDRESS ◂— CONTENT
```

`set disassembly-flavor intel`
	`intel`
	`att`

# breakpoint
`b*<address>`
`info break`
`del <number>`
# Misc
`hex2ptr` แปลง address เป็น little-endian

`info registers`
`set architecture i386`
