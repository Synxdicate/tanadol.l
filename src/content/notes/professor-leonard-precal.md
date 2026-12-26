---
title: Professor Leonard precal
folder: Mathematics
tags: mathematics
updated: 2025-06-01
---
function: 1 input จะ map กับ 1 output
y และ f(x) ใช้เป็น function output
$$h(x)=-2x^2+x+1$$
$$h(-1)=-2(\ \ )^2+(\ \ )+1$$
> วงเล็บสำคัญมากว่าเรากำลังจะลบกลุ่มไหนเหมือนอย่าง difference quotient ว่าเรากำลังจะให้ค่าทั้งหมดใน term f(x+h) ลบกับ term ทั้งหมดใน f(x) ไม่ใช่ term ใด term หนึ่ง 

ให้คิดว่าจะใส่อะไรต่อไปในวงเล็บ อย่างอันนี้ให้เติม -1 ในวงเล็บที่ว่างอยู่
ถ้าได้ $\sqrt{0}$ มันโอเคคำตอบยังถูก $0^2=0$

$\sqrt{negative\ value}=not\ real$
ถ้าได้ค่า rootแล้วติดลบ แบบนี้มีปัญหาละ ต้องทำค่าข้างใน root เป็น non-negative ดังนั้นผลลัพธ์ทุกค่าที่เป็น real number ก็ปกติหมด

$\frac{0}{n}=0$ ถ้าเป็น $\frac{n}{0}$ ค่าจะเป็น undefined ถ้าค่าที่ใส่ไปได้ undefined ดังนั้น input จะ outside of the function domain 

notation
$\ge,\le$ ใช้ `[]`
$>,<$ ใช้ `()`

$(-\infty,\frac{5}{4}]$

two problem หลักๆ
1. ค่าในรูทติดลบ
2. ส่วนเป็น0
ดังนั้น
- เราต้องทำให้ค่าในรูท >= 0
- ตัวส่วนต้อง $\not= 0$

function = 1 input 1 output ถ้าได้มากกว่า 1 output จะเป็น non-function
> การเทส - ใช้ vertical line test 

เราจะมองว่า x-axis = input และ y-axis = output
feature of Graphs
1. points
2. domain
3. range
x-intercept จุดที่ตัด x-axis หา y $(x,0)$
y-intercept จุดที่ตัด y-axis หา x $(0,f(x))$

even - คู่
odd - คี่
## properties of function
**even/odd**
1. even function symmetric ที่ y-axis
เมื่อ $f(x)=f(-x)$
2. odd function symmetric ที่จุด origin
เมื่อ $-f(x)=f(-x)$
> ตัว function even ให้คิดเสมือนว่าพับกระดาษแนวแกน x มันพอดีกัน
> ส่วน function odd เวลาหมุน 180 องศา รูปฟังก์ชั่นจะยังคงเดิม

ex. $f(x)=3x^3+5$ odd
$f(x)=\sqrt{x}$ ไม่เป็นทั้งสองเพราะว่าเมื่อ $f(-x)=\sqrt{-x}$ จะได้ imaginary number 

**inc/dec**
มองจากซ้ายไปขวา
increasing: when $x_1<x_2$ and $f(x_1)<f(x_2)$ called *climb*
decreasing: when $x_1<x_2$ and $f(x_1)>f(x_2)$ called *Fall*

## extrema
ABS.max - ค่า output สูงสุด
ABS.min - ค่า output ต่ำสุด
ทั้งสองนี้รวมถึง endpoint ด้วย
relative min/max จุด min/max ที่ไม่นับ endpoint
> สังเกตุจุดให้ดีว่าเป็นวงกลมทึบหรือวงกลมโปร่ง ถ้าวงกลมโปร่งแปลว่าไม่ใช่จุด min/max 

# Average rate of change
จะใช้ standard slope formula ในการคำนวณ
$$\frac{y_2-y_1}{x_2-x_1}$$
ex. $x^2-2x$ เราสร้างค่ามาเล่น ๆ 2 ค่าอย่าง x=2, x=6
$f(2)=0,f(6)=24$
$$\frac{f(6)-f(2)}{x_2-x_1}=\frac{24-0}{6-2}=6$$
ได้ค่า slope(m) มาละ ต่อไปจะใช้ **point slope form**
$$y-y_1=m(x-x_1)$$
$$y-0=6(x-2)$$
$$y=6x-12$$

**Extrema**
