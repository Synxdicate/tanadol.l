---
title: Limits and continuity of functions
folder: Mathematics
tags: mathematics
written: 2024-07-09
---
2024-07-09
status: #incomplete 
# Limits and continuity of functions
## Limit
limit คือการเข้าใกล้ คล้าย ๆ กับการ*แทนค่า* โดยค่าที่เข้าใกล้จุด $x$ โดยเราสามารถมองผลลัพธ์ค่ารอบ ๆ $x$ ได้ ซึ่งเป็นการคาดการณ์ได้ สิ่งนี้เรียกว่า **ลิมิตต่อเนื่อง**

$$\lim_{x\to a} f(x)=L$$
โดย $x\to a$ ค่าคงที่ $a$ เข้าใกล้ $x$
$f(x)$ คือ function 
$L$ ค่า $y$ เข้าใกล้มากแค่ไหน


อ่านว่า "ลิมิตของ $f(x)$ เมื่อ $x$ เข้าใกล้ $a$" หมายถึงค่าประมาณของ $f(x)$ เมื่อ $x$ มีค่าใกล้ $a$
Ex.1 กำหนด $y = f(x) = x+4$
	$\lim_{x\to 3} f(x)$
	*step1*: $\lim_{x\to 3^-} f(x) = \lim_{x\to 3^-} x+4 = 3+4=7$
	*step2*: $lim_{x\to 3^+} f(x) = \lim_{x\to 3^+} x+4 = 3+4=7$
	step3: ถ้า step1 = step2 จะสามารถตอบได้เลย $\lim_{x\to 3}f(x)=7$

$$\lim\limits_{x\to 2}$$
หาค่าได้ แปลว่า $\lim\limits_{x\to 2^{-}} = \lim\limits_{x\to 2^{+}}$

> ถ้าแทนค่า $\lim$ แล้วได้ $\frac{0}{0},0\cdot \infty,\infty-\infty$
$$รูปแบบที่ยังไม่กำหนด \to เปลี่ยนรูป$$
### Properties of limits
#### ความต่อเนื่อง
- ถ้า $f(x)$ ต่อเนื่องที่จุด $c$ จะมีลิมิตที่จุดนั้นเท่ากับค่าของฟังก์ชั่น
$$\lim\limits_{x\to c}f(x)=f(c)$$
#### ลิมิตของผลรวม
ก็คือผลรวมลิมิตของแต่ละฟังก์ชั่น
$$\lim\limits_{x\to c}(f(x)+g(x))=\lim\limits_{x\to c}f(x)+\lim\limits_{x\to c}g(x)$$

#### ลิมิตของฟังก์ชันที่มีอนันต์
ลิมิตสามารถมีค่าเป็นอนันต์ได้
$$\lim\limits_{x\to c}f(x)=\infty$$


#### ถ้า f(x) = ค่าคงที่ คำตอบก็คือค่าคงที่
$\lim\limits_{x\to a} C = C$ โดย $C = ค่าคงที่$
Ex. $\lim\limits_{x\to 3} 9 = 9$ เพราะว่าไม่มีอะไรให้แทนมันก็เลยได้ 9
Ex2. $\lim\limits_{x\to -60} \frac{1}{27} = \frac{1}{27}$

**Tips**
>1. $$\frac{0}{ตัวเลข(\not = 0)} = 0$$
>2. $$\frac{ตัวเลข(\not = 0)}{0}= หาค่าไม่ได้$$ 
>3. $$\frac{0}{0}= ยังหาคำตอบไม่ได้จำเป็นต้องจัดรูปใหม่$$ 
>	3.1 แยกตัวประกอบ
>	3.2 conjugate หรือ สังยุค (ใช้เมื่อเห็น square root)
>	3.3 กฎของโลปิตาล l'hopital's rule

การ Conjugate
Ex. $\lim\limits_{x\to-3} \frac{\sqrt{x^2+7}-4}{x+3}$

### limit conjugate technique
ถ้าหากคำตอบออกมาเป็น $\frac{0}{0}$ หรือ $\infty-\infty$ สามารถแก้สมการด้วย Conjugate
Ex. $\lim\limits_{x\to 3}\frac{\sqrt{x+1}-2}{x-3}$
เมื่อแทนค่า $x=3$ จะได้รูป $\frac{0}{0}$

### Infinite Limit
ฟังก์ชันหรืออนุกรมมีค่าเข้าใกล้อนันต์ โดยจะเรียกว่า "ลิมิตที่เข้าใกล้อนันต์"

#### นิยามของอนันต์
อนันต์ ($\infty$) ไม่ใช่จำนวนจริง แต่เป็นแนวคิดที่ใช้เพื่อแสดงถึงค่าที่ไม่มีขีดจำกัดหรือค่าที่เพิ่มขึ้นเรื่อย ๆ ถูกใช้ในการอธิบายค่าหรือปริมาณที่ไม่สามารถวัดหรือกำหนดได้ในเชิงตัวเลขที่แน่นอน

ถ้า $f(x)$ มีค่าเพิ่มขึ้นอย่างไม่มีขอบเขต ในขณะที่ $x \to c^-$ หรือ $x\to c^+$ กล่าวได้ว่าลิมิตของ $f(x)$ เข้าใกล้ (+) อนันต์

เช่นกัน ถ้า $f(x)$ มีค่าลดลงอย่างไม่มีขอบเขต ลิมิตของ $f(x)$ เข้าใกล้ (-) อนันต์
$$ถ้า \lim\limits_{x\to c^-}f(x)=-\infty \ และ\ \lim\limits_{x\to c^+}f(x)=-\infty\ จะได้ว่า\ \lim\limits_{x\to c}f(x)=-\infty $$

เมื่อ $k$ เป็นค่าคงที่ $(k\in \mathbb{R})$
1. $k+\infty=\infty$
2. $k-\infty=-\infty$
3. $k(\infty)=\infty$
4. $k(-\infty)=\infty;k\in \mathbb{R}^+$
5. $k(-\infty)=-\infty;k\in \mathbb{R}^-$
6. $\infty+\infty=\infty$
7. $-\infty-\infty=-\infty$
8. $\infty(\infty)=\infty$
9. $(-\infty)(-\infty)=\infty$
10. $\infty(-\infty)=-\infty$





#### ลิมิตของฟังก์ชันเมื่อเข้าใกล้อนันต์
- ฟังก์ชันอาจมีลิมิตที่เข้าใกล้อนันต์เมื่อค่าของตัวแปรเข้าใกล้ค่าหนึ่ง
$$\lim\limits_{x\to a}f(x)=\infty$$
หมายความว่าเมื่อ $x$ เข้าใกล้ $a$ จากทั้งสองฝั่ง ค่าของฟังก์ชัน $f(x)$ จะเพิ่มขึ้นอย่างไม่จำกัดฃ


ถ้ากำลังเศษมากกว่าส่วน พิจารณากำลังที่สูงที่สุดและเครื่องหมายหลังจากการแทนค่า
$$\lim\limits_{x\to +\infty}\frac{-x^3+5x-2}{x^2+4x-5}=-\infty$$
ถ้ากำลังเศษส่วนเท่ากันตอบสัมประสิทธิ์หน้า
$$\lim\limits_{x\to\pm\infty}\frac{-4x^4+5x^3}{x+5x^4}=\frac{-4}{5}$$
ถ้ายกกำลังส่วนมากกว่าเศษตอบ 0
$$\lim\limits_{x\to\pm\infty}\frac{-4x^4+5x^3}{x+x^8}=0$$
#### โจทย์
1. $\lim\limits_{x\to +\infty}\frac{1}{x^2}$
2. $\lim\limits_{x\to -\infty}\frac{1}{x^3}$
3. $\lim\limits_{x\to +\infty}\sqrt{x^2+1}-x$

$$\lim\limits_{x\to 0}(\frac{sin(9x)}{sin(4x)}*\frac{9*4x}{9*4x})$$

### Limits of trigonometric functions
#### ลิมิตของฟังก์ชัน sin และ cos
$$\lim\limits_{x\to a}\sin(x)=\sin(a)$$
$$\lim\limits_{x\to a}\cos(x)=cos(a)$$
ฟังก์ชันเหล่านี้เป็นฟังก์ชันต่อเนื่องที่ทุกจุดในโดเมนของมัน
#### ลิมิตของฟังก์ชัน tan
$$\lim\limits_{x\to a}\tan(x)=\tan(a)\ \ \cos(a)\ne0$$
ฟังก์ชัน $\tan$ จะไม่สามารถนิยามได้ที่จุดที่ $\cos(x)=0$ เช่น $x=\frac{\pi}{2}+n\pi$ 
#### ลิมิตที่เกี่ยวข้องกับอนันต์
ฟังก์ชัน sin และ cos ที่มีลิมิตที่ไม่จำกัดเมื่อ x เข้าใกล้อนันต์
$$\lim\limits_{x\to \infty} \sin(x)\ \ \lim\limits_{x\to \infty} \cos(x)$$
เนื่องจากฟังก์ชันพวกนี้มีค่าที่ [[oscillation]] ระหว่าง -1 และ 1
#### ลิมิตที่สำคัญ
- ลิมิตที่สำคัญในการคำนวณ
$$\lim\limits_{x\to 0}\frac{\sin(x)}{x}=1$$
- ลิมิตของฟังก์ชัน $\tan$
$$\lim\limits_{x\to 0}\frac{\tan(x)}{x}=1$$

#### โจทย์ลิมิตตรีโกณ 
1. $\lim\limits_{x\to 0}\frac{1-\cos(x)}{1-x}$
2. $\lim\limits_{x\to\pi}\frac{\sin x}{\tan x}$
3. $\lim\limits_{x\to -\infty}\frac{\cos x}{x}$

### โจทย์
1. $\lim\limits_{x\to 0}(\frac{(1+x)(1+6x)-1}{x})$
2. $\lim\limits_{x\to 2}(\frac{2}{x-2}+\frac{1}{x+2}-\frac{8}{x^2-4})$
3. $\lim\limits_{x\to -2^-}\frac{|x^2-4|+|x+2|}{x^2-3x-10}$
4. $\lim\limits_{x\to \frac{\pi}{2}}x\ \sin(x)$

## Continuity of functions
$$\lim\limits_{x\to a}f(x)=f(a)$$
คือฟังก์ชันที่มีเป็นเส้นโค้งต่อเนื่องไม่ขาดตอน (unbroken) 
### นิยาม
$f(x)$ จะเป็นฟังชั่นต่อเนื่องที่จุด $x=a$ หาก
- $f(a)$ มีค่า
- $\lim\limits_{x\to a}f(x)$ มีค่า
- $\lim\limits_{x\to a}f(x)=f(a)$ ค่าของลิมิตต้องเท่ากับค่าของฟังก์ชั่น
---
**Reference**
https://www.youtube.com/watch?v=lehQnEBvKhg
https://www.youtube.com/watch?v=WWookCTaMq8
