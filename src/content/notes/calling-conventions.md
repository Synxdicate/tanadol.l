---
title: calling conventions
folder: Programming
tags: programming
updated: 2025-06-02
---
กฎที่กำหนดการ call function วิธีที่ function จะรับ parameter จาก caller มายังไง ละก็วิธีการ return value จะทำด้วยวิธีไหน
1. argument passing
2. return value
3. ใครรับผิดชอบเก็บ/คืนค่าบน stack (caller หรือ callee?)
4. การเรียงลำดับของ parameter

**cdecl** / **fastcall**
`__cdecl` : the standard c calling convention
1. argument passing: argument ตัวสุดท้ายจะยัดเข้า stack ก่อน แล้วก็ argument ตัวแรกจะเข้า stack สุดเพื่อน
> เพิ่มเติม:  argument จะโดน push ก่อนที่จะ call function
2. caller จะลบ argument จาก stack หลังจาก function return
3. ค่า return จะเก็บไว้ใน RAX, EAX (ขึ้นอยุ่กับ architecture ว่าใช้32 bits หรือ 64bits)
```c
int add(int a, int b){
        return a+b;
}
int main(){
        int result = add(2,4);
        printf("%d", result);
        return 0;
}
```
จากโค้ด: argument  b จะใส่เข้าไปใน stack ก่อน ตามด้วย a จากนั้นดึงค่าทั้งสอง argument มาบวกกันเก็บผลลัพธ์ไว้ใน RAX หลักจาก return เสร็จก็จะโละ argument ทิ้งออกทั้งหมดใน stack

`__fastcall`: 
1. 
2. Return Value: เก็บไปที่ register เดียวกับ **cdecl**

source:
https://andrewjohnson4.substack.com/p/understanding-cdecl-and-fastcall
https://youtu.be/e46wHUjNDjE?si=L1JeulAVq8mqFyHI
