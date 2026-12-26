---
title: C
folder: Programming
tags: programming
written: 2024-10-28
---
2024-10-28
int = 4 bytes
char = 1 byte ป.ล. ASCII
	ascii = 7 bit
	extended ascii = 8 bit 
> unicode > extended ascii

float = 4 bytes
double = 8 bytes

### tool
`objdump -S <file>`
`readelf -r <file>`
## ETC
`return` ใน `main()` = `exit`
`->` ใช้ access struct ผ่าน pointer 
control variable 
File pointer

```c
char a[4];
// ตัวอย่าง strncpy(des,src,size);
strncpy(a,"hell",sizeof(a))
```
`strncpy` 
`wchar_t` wide character 2 bytes ใช้ตอนอยากได้ค่าเกินค่า ASCII 255
`char32_t` `char16_t`
`size_t` - unsigned integer type
`sizeof(type)` - return bytes พต.`sizeof`เป็น **unary operator** 
```c
printf("%zu",sizeof(type));
```

ใช้ `int` ก็ต่อเมื่อต้องการประสิทธิภาพ
`size_t` จะยืดหยุ่นตามสถาปัตยกรรมที่ใช้ ถ้าosเป็น 32-bits `size_t` จะเป็น32-bits ถ้าosเป็น 64-bit `size_t` ก็จะเป็น 64-bits ซึ่งจะยืดหยุ่นกว่า `unsigned int` ที่ไม่เปลี่ยนไปตามระบบ
`unsigned int` ใช้เป็นตัว counting หรือจะใช้ตอนรู้ว่า value จะไม่เกิน 32-bits ก็ได้

```c
#include <stdio.h>
#include <stdlib.h>

int main(int argc,[[maybe_unused]] char* argv[argc+1]){
        double A[5]={
                [0]=9.0,
                [1]=2.9,
                [4]=3.E+25,
                [3]=.00007,
        };

        for(size_t i=0;i<5;++i){
                printf("element %zu is %g, \tits square is %g\n",
                                i,
                                A[i],
                                A[i]*A[i]);
        }
        return EXIT_SUCCESS;
}
```
`[3]=.00007,` สามารถใส่ commas ตอนท้ายได้
`/* something */` comment จะถูก ignore จาก compiler
`size_t` unsigned integer < 16 bit
- C ถูกออกแบบมาเพื่อป้อนคำสั่งให้มันทำงาน
- ถ้ามันแจ้งเตือนไรก็ฟังมัน
- ใช้งานได้หลาย architecture

**Literals**: ค่าที่ถูกกำหนดอย่าง `3.E+25`
**Identifiers**: ชื่อ 
- **Data object** ตัวแปร เช่น `A`, `i`
- **Type** ก็อย่าง `size_t`
- **Functions**, อย่าง `main`, `printf`
- **Constants**, อย่าง `EXIT_SUCCESS`
**Operation** ตัวดำเนิน
- `=` **initialization** และ **assignment**
- `<` เปรียบเทียบ
- `++` เพิ่มค่าที่ละ 1
- `*` คูณ
**Attributes**: อย่าง `[[maybe_unused]]`

ทุก identifiers จะต้อง declared

C มี 5 เงื่อนไขที่ใช้ *control statement*: **if**, **for**, **do**, **while**, **switch**
- **if** : *conditional execution*
- **for, do, while**: *iterations*
- **switch** : *multiple selection*
เพิ่มเติม c จะมี conditional อีกอย่างคือ ternary operator
```c
cond ? A : B
```
## preprocessor
preprocessor conditional
- `#include` เรียก header
- `#if` จะเทสถ้าเป็น true (non-zero)
- `#ifdef` เช็คถ้า macro defined แล้ว
- `#ifndef` เช็คถ้า macro ไม่ได้ defined
- `#elif`
- `#elifdef`
- `#elifndef`
- `#else`
- `#endif`
- `#error` print error
- `#pragma`
### Predefine Macros
[Predefined Macros](https://gcc.gnu.org/onlinedocs/cpp/Predefined-Macros.html)
`__FILE__` - `%s`
`__DATE__` - `%d` printf บรรทัดที่ print `__DATE__`
`__TIME__` - `%s`




**string literal**
```c
char* message = "This is a string literal";
```
จะปิดด้วย null terminator

## Pointer
เก็บ memory address
```c
int var = 23;
int* ptr;
ptr = &var;
printf("%d",*ptr);
```

`int*` pointer to int
`char*` pointer to char
```c
    int a = {10}, b = {20}, c = {30};
    int* all[3];
    all[0] = &a;
    all[1] = &b;
    all[2] = &c;
```

```c
int var = 2;
printf("%d\[]()n",var);
printf("%p",&var);
```
**wild pointer** or **Uninitialized Pointer** - point ไปที่ตัวแปรแล้วแต่ยังไม่ได้ให้ค่า
ถ้า pointer point ไปยัง variable ที่มีค่าอยู่แล้วจะไม่เรียกว่า wild pointer
```c
int main(){
        int* p;
        *p = 12;
        printf("%d",p);
        return 0;
}
```
แต่ถ้าอยาก point ไปยังค่า แต่ไม่เอา variable ควรที่จะ allocate memory
NULL Pointer
```c
type name = NULL;
type name = 0;
```

**struct**
```c
struct struct_name {
	type mb1;
	type mb2;
	
}variable1, variable2;
```
access
```c
struct_name.mb1;
```

c จะไม่มี bounds checking 

enum
```
enum 
```

garbage value - ค่าของตัวแปร uninitialized
```c
int x;
printf("%d",x);
```

generic

object - ที่ที่ไว้เก็บค่า
## Initialization
```c
int a; //กาก
int a =  {}; //c23 ดีกว่า
```

Value-initialization

**type casting**
เปลี่ยน data type ไปอีก data type 
```c
int x;
float y;
y = (float)x;
```
type casting มี 2 แบบ
1. Implicit type casting
2. Explicit type casting


build-in type casting
`atof()`
`atbol()`
`ltoa()`
`itoba()`
`atoi()`

[resource](https://www.geeksforgeeks.org/c-typecasting/)

storage classes

**Format Specifiers**

|     | used for               |
| --- | ---------------------- |
| %d  | int                    |
| %c  | char                   |
| %s  | string                 |
| %hi | short signed (16 bits) |
| %hu | short unsigned         |
| %Lf | long double            |
|     |                        |

```c
#include <stdio.h>
int check(int *a){
        if (*a == 10){
                return 0;
        }else{
                return 1;
        }
}
int main(){
        int x = {10};
        if(check(&x) == 0 ){
                printf("true\n");
        }else{
                printf("false\n");
        }
}
```
`return 0;` successful
`return 1;` มี error


# Structure

typedef สร้างโครงสร้าง data type
```c
typedef <type> <name>;
//example
typedef int i;
i a = {5};
printf("%d",a);
```
## Array
เป็น constant pointer
## function
`fopen()` open file - mode `r, w, rb etc`
`atoi()` convert string to int
## File handling
`FILE`
function:
`fopen()`
`fwrite()`
`fread()`
`fseek()`
`fprintf()`
## error
SIGSEGV **sig**nal **seg**mentation **v**iolation พยายาม access ที่อยู่ของ memory
[[Segmentation Fault]]

```c
int main(int argc, char* argv[]){}
```
`argc` - (argument count) จำนวน argument ที่ส่งใน command
`argv` - (argument vector)
```c
#include <stdio.h>
#include <stdlib.h>
int main(int argc, char* argv[]){
        printf("%d\n",argc);
        int sum = {0};
        for(int i = {0}; i < argc; i++){
                sum += atoi(argv[i]);
        }
        printf("%d",sum);
}
```
type qualifier
- `const`
- `volatile`
- `restrict`
- `_Atomic`
# Standard Library 
## <stdint.h>
`intN_t` signed int
`uint_t` unsigned int
example:
`int8_t` min: $-2^7$ max: $2^7-1$
`uint8_t` min: $0$ max: $2^8-1$
limits
- `INTN_MAX` 
- `INTN_MIN` 
- `UINTN_MAX`  return max value `uint64_t`
> N เป็นขนาดบิต
## <stddef.h> 
`size_t` size ของบางอย่างใน memory 
use when:
- count of something in memory
- number of bytes used to 
ใช้เป็น count of contiguous object 
## string
`strcpy()` -> `char *strcpy(char *dest, const char *src);`
# keyword
`typedef` ใช้ย่อชื่อ
# Linker-script
ref: https://mcyoung.xyz/2021/06/01/linker-script/
linker จะ convert object files ไปเป็น executables และ share libraries
3 component หลัก toolchain ของ c/c++:
- compiler
- assembler
- linker

`cc` c-compiler
`as` assembler
`ld` loader
`ar` archiver
`nm` names

## Sections
utility: 
- `objdump`



# Another Blog
[why do we return 0](https://satharus.me/tech/2023/10/27/exit_codes.html)
# QnA
- ทำไมต้อง allocate memory
- มัย argc ถ้าไม่ได้ส่ง argument จะ print เป็น 1
- ทำไมต้องใช้ function main ตลอด
a - https://stackoverflow.com/questions/66003529/why-there-is-always-main-function-in-c
- why java use loader instead of linker


[https://c-for-dummies.com/blog/?p=6878](https://c-for-dummies.com/blog/?p=6878)
---
**Reference**

https://c-for-dummies.com/blog/?p=6878
