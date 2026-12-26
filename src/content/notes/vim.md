---
title: Vim
folder: Programming
tags: programming
written: 2024-07-01
---
2024-07-01
# Vim
มี 3 mode
- `Command Mode` ทำคำสั่ง
- `Normal Mode` พิมพ์ข้อความลงในไฟล์
- `Visual Mode` เลือกข้อความเป็นชุด ๆ
## Normal Mode
`G` หรือ `:$` ไปบรรทัดท้ายสุด
`gg` ไปบรรทัดบนสุด
`Ctrl + o` ไป normal mode แปปนึง
`Ctrl + c`  ออกจาก insert mode
`/[text]` หาคำหน้า cursor
`?[text]` หาคำหลัง cursor
`u` undo
`U` undo all
`Ctrl + r` ย้อนไปก่อนหน้า (previous)
`dd` or `:d` ลบบรรทัดนั้น ๆ
`dw` ลบคำหน้า cursor
`db` ลบคำหลัง cursor
`daw` ลบทั้งประโยคที่อยู่ด้านหน้า
`y` copy
`p` paste
`x` ลบคำก่อนหน้า
`a` เข้า Insert Mode ข้อความหลัง cursor
`s` ลบคำออกแล้วเข้า Insert Mode
`o` ขึ้นบรรทัดใหม่ + เข้า Insert Mode
`O`  เลื่อนบรรทัดลง + เข้า Insert Mode
`d$` ลบข้อความหลัง cursor ในบรรทัดนั้น ๆ
`:sp` แยกหน้าต่าง vim แบบแนวนอน
`:vs` แยกหน้าต่าง vim แบบแนวตั้ง
`:resize [num]` จำนวนบรรทัดที่จะแสดงบนหน้าจอ
`:e [filename]` 
`:Ex` เปิด directory
`:%d`  ลงทั้งหมด
`>>,<<` เลื่อนย่อหน้า
`:% norm I #`
### movement
`k` ขึ้น
`j` ลง
`h` ซ้าย
`l` ขวา
`[num][j]` ขึ้นตามเลขที่กำหนดมา
`Ctrl+u` หรือ `{` ขึ้นตามบรรทัด paragraph
`Ctrl+d` `}` ลงตามบรรทัด paragraph
## Command  Mode
`:w` save
`:wq` save and quit
`:q!` ออกโดยไม่ save ไฟล์
## Visual Mode 
`Ctrl + v` or `Ctrl + c` ออกจาก Visual Mode
`V` ก็อปบรรทัดนั้น ๆ
`d` cut
`y` copy
`:%y` copy all

## Insert Mode
`i` เข้า Insert Mode
### .vimrc
`set nobackup`
`set belloff=all`


`%` create file
`:Ex`

---
**Reference**
