---
title: Architecture 1001 x86-64 Assembly
folder: Programming
tags: programming
updated: 2025-06-02
---
# data type
- Bit.
- Bit field - A group of at most 32 bits i.e., 4 bytes.
- Bit string - A string of continuous bits of maximum 4Gbytes length.
- Signed Byte - Signed byte data. Sign of the operand depends upon its most significant bit. If it is 0, then the number is positive. else it is negative. Range is from -128 to 127.
- Unsigned Byte - Unsigned byte data.Range from 0 to 255.
- Integer word - Signed 16-bit data. Range from -32,768 to 32,767.
- Long Integer - 32-bit signed data that is represented in 2's complement form. Range is from -2.147*109 to 2.1479.
- Unsigned Integer Word - Unsigned 16-bit data.Range from 0 to 65,535.
- Unsigned Long Integer - Unsigned 32 bit data. Range from 0 to 4,294,967,295.
- Signed quad word - A signed 64-bit or four word data.
- Unsigned Quad Word - An unsigned 64-bit data.
- Offset - A 16 or 32- bit displacement that references a memory location using any of the addressing modes.
- Pointer - 16-bit selector and 16 or 32 bit offset
- Character - An ASCII equavelent to any of the alphanumeric or control characters.
- Strings - These are the sequences of bytes, words or double words. A string may contain up to maximum 4 G bytes.
- BCD - Decimal digits from 0-9 represented by unpacked bytes.
- Packed BCD - This represents two packed BCD digits (0 through 99) using one byte.

unsigned = positive number
unsigned char เก็บได้ตั้งแต่ 0-255 ถ้าเป็น signed char จะเก็บ 0x01 - 0x7F และ 0x80 - 0xFF

char = single byte
short = 2 bytes
int/long/DWORD = 4 bytes
double/ long long/ QWORD = 8 bytes
long double = 16 bytes
> word - Intel's native 16-bit ดังนั้น double word = 32-bit

little endian(intel) เอาตัวน้อยเริ่มก่อน LSB
`0x12345678` = `0x78`,`0x56`,`0x34`,`0x12`
big endian(others) เอาตัวมากเริ่มก่อน MSB
`0x12345678` = `0x12`,`0x34`,`0x56`,`0x78`

RAX - เก็บ function return values
RBX - base pointer to the data section
RCX - Counter String / loop operations
RDX - I/O pointer
RSI - Source Index pointer for string operation
RDI - Destination Index pointer for string operations
RSP - top stack pointer
RBP - base stack pointer
RIP - Pointer to next instruction to execute ("Instruction Pointer")
	
# Instructions
- NOP - No-Operation ใช้ pad/align bytes, ใช้หน่วงเวลา
- XCHG - (E**XCH**an**G**e) = NOP like `XCHG EAX, EAX; -> 0x90`
	`NOP; -> 0x90`

# Stack
Last-In-First-Out
Conceptual of RAM which is designed by OS when a program is start
stack จะขยายจาก high address -> low address
- RSP point ไปที่ top stack ปัจจุบัน

`push` - decrement RSP
`pop` - increment RSP
ถ้าเป็น x64 push/pop RSP จะอยู่ที่ 8bits
ถ้าเป็น 32 bits push/pop จะมีขนาด 4bits
`r/mX` - `r/m8` `r/m16` `r/m32` `r/m64` ตามดูใน intel manual
`r/mX` register/memory operand with size X; ค่า Xจะเป็นพวกค่า bits ทั่วไปอ่ะ 8,16,32,64 ไรงี้
`[]` - dereference pointer 
1. `Register` -> `rbx`
2. `Memory`, `base-only` -> `[rbx]`
3. `Memory`, `base+index*scale` -> `rbx+rcx*X`
4. `Memory`, `base+index*scale+displacement` -> `[rbx+rcx*X+Y]`

`[base+index*scale+displacement]` - ใช้กับ array, struct, etc
- base - address เริ่มต้น
- index - เก็บตำแหน่ง พวกค่า ESI, EDI
- scale - ขนาดของ element อย่าง char: 1bytes, int:4 bytes, etc.
- displacement - offset
ตย. `MOV EAX, [EBX+ESI*16+0]`
instruction จะเปลี่ยนไปตาม segmentation
เพิ่มเติม
[Stackoverflow: How many bytes does the push instruction push onto the stack when I don't specify the operand size](https://stackoverflow.com/questions/45127993/how-many-bytes-does-the-push-instruction-push-onto-the-stack-when-i-dont-specif)

**stack alignment**: 

## Calling Function
`CALL` push address of the next instruction onto the stack ไว้เวลากลับมาจะไปทำงาน address ข้างหน้าเลย
`RET` return
	- pop the top of the stack into RIP
`MOV`copy
	- never memory to memory
`ADD` + 
`SUB` -

```c
#include <stdio.h>
int bar(int y){
    int a = 3*y;
    printf("bar returned %d", a);
}
int foo(int x){
    int b=5*x;
    printf("foo passed %d", b);
    return bar(b);
}
int main(){
    int c = foo(7);
    printf("main passed %d", c);
}
```

"the stack will always be maintained 16bits aligned, except within the prolog"
> stack จะเว้นพื้นที่ไว้ 16bytes เสมอ หรือจะเรียกกันว่า **16 bytes alignment padding**

gp ->  ebx
esp -> top stack
ebp -> bottom stack

`imul` - signed multiply
	- imul r/mX
	- imul reg, r/mX
	- imul reg, r/mX, immediate

**Single Operand**

| IMUL r/m8  | AX = AL * r/m8        |
| ---------- | --------------------- |
| IMUL r/m16 | DX:AX = AX * r/m16    |
| IMUL r/m32 | EDX:EAX = EAX * r/m32 |
| IMUL r/m64 | RDX:RAX = RAX * r/m64 |

`DX` = most significant bits
`AX` = least significant bits

**Two Operand**

| IMUL r16, r/m16 | r16 = r16 * r/m16 |
| --------------- | ----------------- |
| IMUL r32, r/m32 | r32 = r32 * r/m32 |
| IMUL r64, r/m64 | r64 = r64 * r/m64 |
signed bit:
	`1` -> negative
	`0` -> positive
1 hex digit = 4 bits
2 hex digit s = 1 byte = 8 bits

Immediate Value = ค่าคงที่ทีฝังไว้ใน instruction
```
mov eax, 5    ; move the immediate value 5 to eax
add ebx, 0xFF ; add the immediate value 255 to ebx 
```

ถ้าค่าที่เรากำลังคูณกันอยู่มี sign bit เป็น 1 จะต้องทำ 2'complement แล้วค่อยกับมาคูณกัน แล้วต้องอีกทีว่าค่าที่จะนำไปเก็บใน register นั้นมากกว่า size ของ register ที่คูณกัน จะทำการ AND ตัด extra bits ออกไป เพื่อให้ค่าน้อยกว่า size bit ของ register นั้นๆ 

resource: https://www.felixcloutier.com/x86/imul
https://apps.p.ost2.fyi/learning/course/course-v1:OpenSecurityTraining2+Arch1001_x86-64_Asm+2021_v1/block-v1:OpenSecurityTraining2+Arch1001_x86-64_Asm+2021_v1+type@sequential+block@fc7058c8f5404fc7b90875fe1913659f/block-v1:OpenSecurityTraining2+Arch1001_x86-64_Asm+2021_v1+type@vertical+block@673027c82f154d2eacc11769e79da278

`movsx` move with sign extend (8 or 16 bit) 
	- ถ้า sign bit เป็น 1(negative) ก็เติม `F` 
	- ถ้าเป็น 0(positive) เติม `0`
`movzx` move with zero extend - ย้ายbitไปบิตมากโดยจะเติม0เพื่อให้เต็มเท่าตัวbitมาก
`movsxd` (32 to 64 bit)

**shadow store/shadow space** - caller จะจองพื้นที่ 32 byte ก่อนจะ call function ที่จะเก็บ 4 parameter ไว้ 



`LEA` ใช้รูปแบบ r/mX ส่วน `[]` เป็นการ dereference ("value at") คิดซะว่ามันคือ pointer นั่นแหละ
``` c
lea rax, [rdx+rbx*8+5]
```

> `imul rax, rbx * rcx` ; invalid
> `lea rax, [rbx * rcx]` ; valid
> In other words, it's a hacky way to do math
