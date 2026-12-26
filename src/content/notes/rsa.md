---
title: RSA
folder: Security
tags: security
updated: 2025-06-02
---
ความปลอดภัยขึ้นอยู่กับความยากในการแยก prime number 
ส่วนประกอบมี 3 ส่วน
1. Generating keys
2. Encrypt/Decrypt
3. Encoding messages
## Generating keys
key ประกอบไปด้วยเลข 2 ตัว **exponent** และ **modulus** อย่าง $exp=3$, $mod=3233$ 
1. เลือก prime number อะไรก็ได้ 2 ตัว($p$ และ $q$) มาคูณกัน $n=pq$ 
2. $t=LCM(p-1,q-1)$
3. public exponent: $e$ สำคัญคือต้องไม่เป็นตัวประกอบร่วมกับ $t$ และมากกว่า 2
4. private exponent: $d = e^{-1} \ mod \ t$ หรือก็คือ inverse of $e$ ใน modulus
thus
public key: $e,n$
private key: $d,n$

example:
p = 17, q = 29 ; n = 493
t = lcm(17-1, 29-1) = lcm(16,28) = 112 ; let e = 3
$d=e^{-1}\mod t=3^{-1}\mod t=75\mod 112$ 
public key: (exp = 3, mod = 493)
private key: (exp = 75, mod = 493)


$e$ : public exponent
$n$ : modulus
## Encrypt/Decrypt
encrypt:
$$c=m^e \mod n$$
decrypt:
$$m=c^d=(m^e)^d\mod n$$






public key - encrypt
private key - decrypt
