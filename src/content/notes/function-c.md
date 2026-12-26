---
title: function c
folder: Programming
tags: programming
updated: 2026-12-26
---
`read()`
```c
int read(int fileDescriptor, void *buffer, size_t bytesToRead)
```
**`buffer`**: pointer points to a buffer where data that is read will be stored

`memcpy()` copy memory block to memory copy 
```c
void *memcpy(void *dest_str, const void *src_str, size_t n);
```

`fgets()` read stdin
```c
char *fgets(char *str, int n, FILE *stream);
```

`strcpn()` หาคำใน str2 อยู่ตำแหน่งไหน
```c
size_t strcspn(const char *str1, const char *str2);
```

`fseek()` `fseek(fptr,10,0);`  
>set file position of the stream to the given offset 
 
 หรือ `fseek(fptr,10, SEEK_SET);`หมายความว่าให้ย้าย  file pointer  ถัดจากตำแหน่งต้นไฟล์  (BOF)  ไปอีก  10  byte
```c
int fseek(FILE *stream, long int offset, int whence);
```
parameter whence:
- SEEK_SET = 0
- SEEK_CUR = 1
- SEEK_END = 2

`ftell()` บอกตำแหน่ง file pointer ใน stream
```c
long ftell(FILE* stream);
```

`rand()`  `srand()` seed จะใช้ค่าจาก `time()` 
ถ้าไม่ได้ set ค่า seed ผลลัพธ์จะเหมือนทุกรอบ
src: https://youtu.be/43Mt7neehFE?si=DdpFFUMBT_xNfFZ6
>PRNG will actually repeat itself

algortihm of random number: **Linear congruential generator**
