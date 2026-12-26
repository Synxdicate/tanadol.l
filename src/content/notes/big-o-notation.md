---
title: Big O notation
folder: Programming
tags: programming
updated: 2026-12-26
---
2025-01-15
status: 
Tags: 

# Big O notation
Big O Notation วิเคราะห์ algorithm 2 อย่าง คือ **time complexity** หรือ **space complexity** หา worst-case ที่ใช้ในการรัน
เป้าหมายคือ ใช้อธิบายว่า algorithm ทำงานได้เร็วแค่ไหนหรือใช้พื้นที่เท่าไหร่ในกรณีที่แย่ที่สุด (Worst Case)

keyword:
- asymptotic behavior


Time efficiency - เวลาที่คอมพิวเตอร์ใช้ในการรัน
space efficiency - จำนวน memory ที่ต้องใช้ในการรัน
simplicity
generality

1. $O(1)$ - Constant Time ทำงานใช้เวลาเท่าเดิม ไม่ว่า input จะเท่าไหร่
2. $O(n)$ - Linear Time เวลาทำงานเพิ่มตาม input
3. $O(n^2)$ - Quadratic Time เวลาเพิ่มเป็นกำลังสองตามขนาด input
4. $O(2^n)$ - Exponential Time 
5. $O(n!)$ - Factorial Time เวลาเพิ่มมากจั้ด

```c
int n = 10; //O(1)
int sum = 0; //O(1)
for(int i = 0; i <= n; i++){ // O(n)
	sum*=i; 
}
```

จะวิเคราะห์แค่
- Best Case
- Average Case
- Worst Case



## QnA


---
**Reference**
