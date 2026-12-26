---
title: Buffer Overflow
folder: Security
tags: security
written: 2024-10-30
---
2024-10-30
status: 
Tags: 

# Buffer Overflow
>In the context of buffer overflows, an **offset** refers to the <u>specific position in a buffer or memory region where a critical piece of control information is overwritten


</u>

```shell
gcc <file>.c -o <outpu> -fno-stack-protector -m32
```
**_Disable ASLR_:**
```shell
echo 0 | sudo tee /proc/sys/kernel/randomize_va_space
```
**require**:
```shell
sudo apt install gcc-multilib
```

>One rule of the thump when it comes to reverse engineering and assembly is **NOT** to analyze code <u>line by line</u> <u>but to concentrate more on function calls, stack operations and file write/read.</u>

# Relevant
[[ASLR]]
## QnA


---
**Reference**
