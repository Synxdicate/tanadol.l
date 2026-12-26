---
title: Assembly
folder: Programming
tags: programming
written: 2024-07-01
---
2024-07-01
status: 
Tags: [[Computer Architecture]]
# Quick note
[[tool for rev]]
`RSP` - stack pointer
`RBP` - Base stack pointer 
![[Pasted image 20250408171542.png]]
`pop des_register`

pointer เป็น data type ใช้เก็บ address
- `eax` ค่าเก็บไปที่ eax
- `[eax]` ค่าที่ point eax
**opcode** = Operation Code

`and esp, 0xfffffff0`

offset = a byte distance from a base address
# Assembly
ประกอบด้วย opcode (Mnemonic) และ Operant (Argument)
```
mnemonic [operants]
```
## Syntax
assembly มี 2 syntax หลัก ๆ คือ 
1. **AT&T** ใช้ใน GNU Assembler ส่วนใหญ่อยู่ linux เป็นหลัก
2. **intel** จะเป็น netwide Assembler (NASM) และ Windows assembler ส่วนใหญ่จะเป็น NASM
- AT&T: `CMD <src>,<des> <#comment>`
- Intel: `CMD <des>, <src> <;comment>`
assembly แบ่งเป็น 3 section
1. `data` section : ตัวแปร global ที่ไม่ได้ initialize เช่น `int a;`
2. `bss` section : เก็บตัวแปร global และ constants เช่น `int a = 0;`
3. `text` section : ส่วนที่เก็บโค้ด จะเริ่มต้นด้วย `global_start` (read-only)
4. `heap` ส่วนที่ขยายได้จาก low address ไป high address ใช้สำหรับจองและเก็บข้อมูลที่มีขนาดไม่แน่นอนในตอนที่โปรแกรมกำลังรันอยู่
> ใน c ก็จะใช้ `malloc()` คู่กับ `free()`
5. `stack` ใช้เก็บ function call
### Endian
มี 2 แบบ **Big Endian** และ **Little Endian** เช่นจากรูปเราจะเก็บค่า `0x41424344`
**big endian** เก็บข้อมูลตามปกติแต่
**little endian** จะเก็บข้อมูลที่มีค่าน้อยที่สุดก่อน
>ง่ายๆ เลย
>big endian - ซ้าย -> ขวา
>little endian - ขวา -> ซ้าย
### comment
เริ่มด้วย `;` ตามด้วยข้อความที่เราอยากเขียน e.g.
```asm
add eax, ebx ; add ebx to eax
```
### Statements
3 type หลักๆ : 
1. **instructions** สั่ง processor ว่าให้ทำไร 
2. **pseudo-ops**
3. **Macros**
Syntax รวมๆ ประมาณนี้
```
[label] mnemonic [operands] [;comment]
```

``` python
section .text
        global _start
_start:
        mov     edx,len
        mov     ecx,msg
        mov     ebx,1
        mov     eax,4
        int     0x80
        mov     eax,1
        int     0x80
section .data
msg db 'Hello, World', 0xa
len equ $ - msg
```
### GNU Assembly syntax
- `b` : byte (8 bits)
- `w` : word (16 bits)
- `l` : long (32 bits)
- `q` : quad (64 bits)
- `t` : ten bytes (80-bit floating point)
## Disassemble 
```shell
nasm -f elf64 something.s
```
> Note: `-f elf64` assemble code 64-bit  ถ้า assemble 32-bit จะใช้ `-f elf32`

**Linking**
หลังจากได้ object file ก็มา `ld`
```shell
ld -o [file_output] [object_file]
```
ถ้าจะใช้ assemble เป็น 32-bit จะใช้ `-m elf_i386`

## Memory Segment
หน่วยความจำที่ไว้เก็บโค้ดและก็พวกตัวแปร แบ่งออกได้ 5 segment 
1. **Text Segment** - `code section` ไว้เก็บเฉพาะโค้ดคำสั่ง อ่านได้อย่างเดียวและ text segment มีขนาดคงที่
2.  **Data Segment** - เก็บตัวแปร global, local, static โดยจะเป็นตัวแปรที่กำหนดค่าไว้ตั้งแต่ตอน **initialize**
3. **BSS Segment** - ทำงานเหมือน `data segment` แต่จะเก็บตัวแปรที่ยังไม่ได้เซ็ตค่าเริ่มต้น (**Uninitialized**)
4. **[[heap]] Segment** memory อิสระยืดหยุ่นปรับเปลี่ยนขนาดได้แต่ทำงานช้ากว่า Stack เราต้อง allocate บน heap เอง
5. **Stack Segment** 
## memory layout
> "stack grown down but heap grown up"
## Registers
ใน cpu จะมี register หลัก ๆ 2 ตัว คือ **address register** และ **instruction register**

address register จะเก็บ address ถัดไปที่จะรันคำสั่ง
instruction register จะ fetch value จาก address ถัดไปก็ decode ตาม instruction cycle
**fetch -> decode -> execute**

ถ้าคิดไม่ออกไม่มองเป็นซะว่า build-in variable ของ CPU
เป็นหน่วยความจำขนาดเล็กที่อยู่ใน (CPU) จะมีขนาด X-bit ขึ้นอยู่กับตัว OS สำหรับ ALU นำไปประมวณผล
### Processor Registers
32-bit 10 ตัว และ 16-bit 6 ตัว แบ่ง register ได้ 3 ประเภท
1. General registers ใช้งานทั่วไปทำงานได้หลากหลาย
	1. [[#Data Registers]]
	2. [[#Pointer Registers]]
	3. [[#Index Registers]]
2. [[#Control Registers]]
3. [[#Segment Registers]]
### Data Registers
```
31                     16 15         8 7          0
|-------------------------------------------------|
|                       EAX                       |
|------------------------|------------------------| 
|                        |           AX           | 
|------------------------|------------|-----------|  
|                        |     AH     |     AL    |  
|------------------------|------------|-----------| 

EAX   31 <EAX> 0
      31 .. 16  15 <AX> 0
      31 .. 16  15 <AH> 8 7 <AL> 0
```
register 32 bit 4 ตัวใช้สำหรับ arithmetic, logical อื่น ๆ register 32-bit ใช้ได้ 3 ทาง
1. 32-bits data registers: `EAX, EBX, ECX, EDX` 
2. 16-bits register `AX,BX,CX,DX`
3. 8-bits register `AH,AL,BH,BL,CH,CL,DH,DL`
**32-bits**
- `EAX`  volatile-register ใช้งานทั่วไป ส่วนใหญ่จะใช้งาน 2 อย่างหลัก ๆ return value ของ function ไม่ก็ใช้คำนวณ
- `EBX` pointer to data in DS segment
- `ECX` volatile general-purpose register ใช้เป็น loop counter
- `EDX` volatile general-purpose register บางทีใช้เป็น function parameter เหมือนกับ ecx . edx ใช้สำหรับฟังก์ชัน "`__fastcall`"
พต.: [[calling conventions]]
**16-bits**
- `AX` Accumulator register : I/O, คำนวณเลขทั่วไป 
- `BX` Base register : ใช้ทั่วไป 
- `CX` Count register : `ECX,CX` เก็บ loop count ของคำสั่ง iterative
- `DX` Data register : คล้ายกับ `AX` แต่ `DX` ใช้สำหรับ * /
`R**` = 64 bits
### Pointer Registers
32-bit `EIP,ESP,EBP` ส่วน register อื่น ๆ สามารถ access แบบ 16-bit `IP,SP,BP`
- `ESP` (extended stack pointer) special register **เก็บ address บนสุดของ stack**
- `EBP` (extended base pointer) non-volatile general-purpose register ขึ้นอยู่กับ setting ของ compile ว่าจะเป็นตัว**เก็บ address ล่างสุดของ frame stack** หรือ register ทั่วไปก็ได้ 
- `EIP` (extended instruction pointer) เก็บ address คำสั่งถัดไป
แบบ 16-bits
- `IP` **instruction pointer** : มีขนาด 16-bit เก็บ offset address ต่อไปที่จะทำงาน
- `SP` **Stack pointer** : ขนาด 16-bit LIFO(Last In First Out)
- `BP` **Base pointer** : point ไปที่ base stack
### Index Registers
- `ESI` non-volatile general-purpose register ส่วนใหญ่ใช้เป็น pointer
- `EDI` non-volatile general-purpose register ใช้เป็น pointer เหมือนกับ `ESI`
### Segment Registers
`CS` Code Segment
`DS` Data Segment
`ES` Extra Segment
`SS` Stack Segment
`FS`, `GS`

Data Segment
`rax` `rbx` `rcx` `rdx`
1. `rax` (primary accumulator) ไว้เก็บ content ที่จะนำไป operate
2. `rbx` (base register) ปกติจะเก็บ point address
3. `rcx` (count registers) ใช้เป็นตัว counter ใน loop
4. `rdx` (data register) ใช้เป็น back up สำหรับ rax
Pointer Register
1. `rip` (instruction pointer)
2. `rsp` (stack pointer) point ไปที่ top stack
3. `rbp` (base pointer) point ไปที่ bottom stack ปล. เป็นตัว ref สำหรับ local variable และ point ไปที่จุดเริ่มต้นของ stack frame (Base stack frame)
Index Registers
`rsi` `rdi` 64 bits เก็บข้อมูลได้ system ชอบใช้เวลาจะ copy ค่า

1 byte = 1 char
4 bytes = 1 int
4 bytes = 1 float
8 bytes = 1 double
8 bytes = 1 long

#### Stack 
พื้นที่ส่วน Hight Address ของ memory ไว้เก็บข้อมูลใน function นั้น ๆ
stack frame คือพื้นที่ใน stack ที่ถูกจองไว้สำหรับ local variable, Argument, Return Address และ Base pointer 

Base pointer จะเป็นตัว ref เวลา code ต้องการจะ ref ตัว local variable ก็ไม่จำเป็นต้องส่งค่า address ของ memory ที่ไม่รู้อยู่ส่วนไหน

## Flags
บอกสถานะของคำสั่ง 
- `ZF` zero flag : เมื่อผลลัพธ์ของ operation เป็นศูนย์
- `SF` sign flag : เมื่อผลลัพธ์ของ operation เป็นลบ
- `CF` carry flag : เวลาได้ค่าตัวทด
- `PF` parity flag : 
- `OF` overflow flag : เมื่อ high-order bit เกิด overflow ของข้อมูลจากการคำนวณ 
- `AF` Auxiliary carry flag : 

## Instruction
`test` check if two values are equal
### Miscellaneous
- `NOP` no operation : จะไม่มีการทำงาน opcode = 0x90
- `RET` return ไปที่ return pointer
- `LEA` load effective address คำนวณค่า address ของ src แล้วเก็บที่ des
 จะไม่ access ค่าเพื่อดึงข้อมูลออกมา
```NASM
xor eax,eax; eax
```
### data transfer
- `MOV` copy ค่าจาก `src` ไป `des`
```
mov eax, 1     ; eax =1
mov edx, ecx   ; edx = ecx
mov eax, 18h   ; eax = 0x18
mov eax, [ebx] ; eax = ค่าใน memory ที่ ebx pointing อยู่
mov ebx, [3]   ; ebx = 3 ไปยังที่อยู่หน่วยความจำที่ ebx pointing
```
`dereference pointer = []`

`mov eax, [ebx]`   
`mov eax, ebx` ก้อปค่า `ebx` ใส่ `eax`

>*เพิ่มเติม*:
`MOVSX` move with signed extension 
`MOVZX` unsigned 

- `PUSH` push register ขึ้นไปบน stack เช่น push 4 bytes ขึ้นบน stack ; `esp-4`
- `POP` ทำตรงข้าม push ก็คือเอา register ลงล่าง stack ; `esp+4`
- `XCHG` swap
- `IN`
- `OUT`
### Arithmetic and Logic
**add, sub**
- `ADD`
- `SUB`
**inc, dec**
- `INC` +1
- `DEC` -1
**and, or, xor, neg**
- `AND`
- `OR`
- `XOR` ถ้าค่าเดียวกันผลลัพธ์จะเท่ากับ 0
- `NEG` 
`xor same, same` เป็นวิธีที่ดีที่สุด
**jump if**
- `je A,B` jump if equal
- `jne A,B` jump if not equal
- `jg A,B` jump if great
- `jge A,B` jump if great or equal
- `jl A,B` jump if less
- `jle A,B` jump if less or equal
- `js` jump if sign 
**cmp**
- `cmp` เปรียบเทียบ value ใน register

**shl, shr, sal, sar**
- `shl` - shift left, `shr` - shift right
- `sal` - shift arithmetic left, `sar` - shift arithmetic right

```
MOV DES,SRC
```

```
int 0x80 ; ใช้เรียก system call | invoke kernel
```
**Interrupts**
asynchronous
`int` = interrupt
`0x80` = interrupt number

```
mov al, 't'
mov ah, 0x0e
```

```
mov ebx, 123; ebx = 123
mov eax, ebx; eax = ebx
add ebx, ecx; ebx += ecx
sub ebx, edx; ebx -= edx
mul ebx     ; eax *= ebx
div edx     ; eax /= edx
```
**lea** load effective address
`lea` - การขอ address

`hlt` halt and catch fire ตาย  

`\.label` มีจุดอยู่ข้างหน้าจะเรียกว่า local labels

**รูปแบบ set to zero**
`xor dh, dh`
`and dl, 0`
`mov dx, 0xffff`
`not dx`
`cmp dx, 0`

**segment register**
memory 16 bits
- `cs`
- `ds`
- `es`
- `ss`

register หลาย ๆ ตัวมีชื่อแต่ก็แค่ประดับไว้เฉย ๆ
```asm
mov sp, cx ; stack pointer
mov bp, dx ; Base pointer
mov si, sp ; Source Index
mov di, bp ; Des index
```


`DWORD PTR` size directive 

## System call
ชุดคำสั่งที่ให้บริการกับ user mode เป็น API ที่ใช้คุยกับ kernel ของ OS ป้องกันไม่ให้เรียกใช้เรียกข้อมูลโดยตรงของระบบ

## Variables




# Example Code
`data` มาก่อน `text`
```
global _start
section .data
        addr db "yellow"
section .text
_start:
        mov [addr], byte 'H'
        mov [addr+5], byte ' '
        mov eax, 4
        mov ebx, 1
        mov ecx, addr
        mov edx, 8
        int 0x80
        mov eax, 1
        mov ebx, 0
        int 0x80
```
`addr` - variable
`db` define byte
`mov ebx, 1` - 1=

```
section .data
;db = 1 byte
name1 db "hello"
name2 db 0xff
name3 db 100
;dw = 2 bytes
name4 dw 1000
; dd = 4 bytes
name5 dd 100000
```

```
global _start
_start:
        sub esp, 4
        mov [esp], byte 'H'
        mov [esp+1], byte 'e'
        mov [esp+2], byte 'y'
        mov [esp+3], byte '!'
        mov eax, 4
        mov ebx, 1
        mov ecx, esp
        mov edx, 4
        int 0x80
        mov eax, 1
        mov ebx, 0
        int 0x80
```

```c
global _start
_start:
        call func
        mov eax, 1
        int 0x80
func:
        mov ebx, 42
        add ebx, 3
        pop eax
        jmp eax
```

# File
มี 3 แบบใหญ่ ๆ
1. **Source file** - ไฟล์โค้ด
2. **Object file** - ไฟล์ที่ถูก compile แต่ยังต้องอาศัยการ **link dll(window)** หรือ **library(linux)** เพื่อทำการ executable
3. **EXE** - linux -> ELF | window -> PE/COFF
ส่วนประกอบของ object file
- `code segment`
- `data segment` initialized variables
- `BSS segment` uninitialized variables
- `heap segment` dynamic memory request
- `stack segment`

> stack จะไล่จาก high address ไปยัง low address

# Registers

หน่วยเก็บข้อมูลขนาดเล็กมาก เป็นส่วนหนึ่งใน [[processor]] ใช้ในการเก็บข้อมูลชั่วคราวสำหรับการส่งผ่านผลลัพธ์ของคำสั่งหนึ่งไปยังคำสั่งถัดไป (instruction) และใช้ในการดำเนินการทางคณิตศาสตร์และตรรกศาสตร์ ซึ่งอยู่ในตัว CPU
นการทางคณิตศาสตร์และตรรกศาสตร์ ซึ่งอยู่ในตัว CPU

**Data Register**
`rax`  `rbx` `rcx` `rdx` `r8` `r9` `r10`
**Pointer Registers**
`rbp` `rsp` `rip`

`rbp`  Base Pointer
`rip` Instruction Pointer
`pc` Program Counter

- `Data Registers` ใช้เก็บ instruction/[[system call]]. primary data registers ก็จะมี `rax`,`rbx`,`rcx`,`rdx` จะใช้คำสั่ง `destination` and `source` และมี secondary data registers 

## Sub-Registers

| Size in bits | Size in bytes | Name                          | Ex    |
| ------------ | ------------- | ----------------------------- | ----- |
| 16-bit       | 2 bytes       | base name                     | `ax`  |
| 8-bit        | 1 bytes       | base name and\or end with `l` | `al`  |
| 32-bit       | 4 bytes       | base name + `e` นำหน้า        | `eax` |
| 64-bit       | 8 bytes       | base name + `r` นำหน้า        | `rax` |

### general-purpose
register แต่ละเวอร์ชั่นจะยังสามารถเข้ากันได้ใน processor รุ่นเก่า ๆ
`EAX` register หลักใช้ในการคำนวณ มีอีกชื่อคือ accumulator ใช้เก็บผลลัพธ์จาการคำนวณและค่าที่ return จาก function
`EBX` The Base Register

ส่วนหนึ่งใน processor ใช้ในการเก็บข้อมูลชั่วคราวและใช้ในการดำเนิน

> When using `[]`, we may need to set the data size before the square brackets, like `byte` or `qword`

`PTR` เอาค่าจาก pointer นั้น ๆ
`mov rax, rsp` do the same like `lea rax, [rsp]`
if want to load a pointer with an offset use `lea`

`loop` ใช้ลูป label/address

## RFLAGS Register
- `CF`: Indicates whether we have a **float**.
- `PF`: Indicates whether a number is **odd** or **even**.
- `ZF`: Indicates whether a number is **zero**.
- `SF`: Indicates whether a register is **negative**.
# CALL/RET
>  `call` instruction pushes the next instruction pointer `rip` to the stack and then jumps to the specified procedure

> `ret` instruction `pops` the address at the top of the stack into `rip`, so the program's next instruction is restored to what it was before jumping to the procedure




---
**Reference**
[Process memory model และ Memory Allocation เบื้องต้น](https://tontosirikul.medium.com/process-memory-model-%E0%B9%81%E0%B8%A5%E0%B8%B0-memory-allocation-%E0%B9%80%E0%B8%9A%E0%B8%B7%E0%B9%89%E0%B8%AD%E0%B8%87%E0%B8%95%E0%B9%89%E0%B8%99%E0%B9%83%E0%B8%99%E0%B8%A0%E0%B8%B2%E0%B8%A9%E0%B8%B2-c-faabc7ec6083)
[x86 and amd64 instruction reference](https://www.felixcloutier.com/x86/)
[Assembly พื้นฐาน](http://thtutz.blogspot.com/2010/12/assembly.html)
[X86_instruction_listings](https://www.wikiwand.com/en/articles/X86_instruction_listings)
[เซกเมนต์หน่วยความจำ | memory segment](https://haxtivitiez.wordpress.com/2016/12/23/%E0%B9%80%E0%B8%8B%E0%B8%81%E0%B9%80%E0%B8%A1%E0%B8%99%E0%B8%95%E0%B9%8C%E0%B8%AB%E0%B8%99%E0%B9%88%E0%B8%A7%E0%B8%A2%E0%B8%84%E0%B8%A7%E0%B8%B2%E0%B8%A1%E0%B8%88%E0%B8%B3-memory-segments/)
[อธิบาย system calls ง่าย ๆ](https://msit5.wordpress.com/2013/09/09/system-calls-%E0%B8%AD%E0%B8%A2%E0%B8%B2%E0%B8%81%E0%B9%84%E0%B8%94%E0%B9%89%E0%B8%AD%E0%B8%B0%E0%B9%84%E0%B8%A3%E0%B8%9A%E0%B8%AD%E0%B8%81%E0%B8%A1%E0%B8%B2%E0%B9%80%E0%B8%94%E0%B8%B5%E0%B9%8B/comment-page-1/)
[ทำไม Ethical Hacker ควรรู้จัก Assembly Language Basic](https://medium.com/suppapan/%E0%B8%97%E0%B8%B3%E0%B9%84%E0%B8%A1-ethical-hacker-%E0%B8%84%E0%B8%A7%E0%B8%A3%E0%B8%A3%E0%B8%B9%E0%B9%89%E0%B8%88%E0%B8%B1%E0%B8%81-assembly-language-basic-fb0edf4cfb8d)
[register](https://www.skullsecurity.org/wiki/Registers)
[intel x86 JUMP quick ref](http://www.unixwiz.net/techtips/x86-jumps.html)
[x86 Instruction Set Ref](https://c9x.me/x86/)

https://hackmd.io/@paolieri
