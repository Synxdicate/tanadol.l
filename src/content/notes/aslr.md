---
title: ASLR
folder: Security
tags: security
written: 2024-11-10
---
2024-11-10

# ASLR
(Address Space Layout Randomization) memory-protection processs ไว้กันพวก memory corruption vuln e.g. Buffer overflow โดยจะ random ที่อยู่ของ base address
PIC position independent code
Kernel Space Layout Randomization
control flow

ROP gadgets



linux
`/proc/sys/kernel/randomize_va_space
- `0` ไม่ random
- `1`
- `2` full random
disable/enable
disable
```shell
echo 0 | sudo tee /proc/sys/kernel/randomize_va_space 
```
enable
```shell
echo 2 | sudo tee /proc/sys/kernel/randomize_va_space 
```

- [ ] bypass

## QnA


---
**Reference**
http://phrack.org/issues/49/14.html
