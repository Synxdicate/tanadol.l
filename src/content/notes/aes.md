---
title: AES
folder: Security
tags: security
updated: 2025-06-02
---
block cipher 128-bit
- key support 128, 192, 256 bit
number of internal rounds of the cipher
128 - 10 rounds
192 - 12 rounds
256 - 14 rounds

key addition layer 
Byte substitution layer (S-box)
Diffusion layer - consist with 2 subkeys
- ShiftRows
- MixColumn

galois field use in s-box and Mixcolumn layer

**Definition** group:
1. $a \circ b = c$
2. $a\circ (b\circ c) = (a \circ b)\circ c$
3. identity element $a\circ 1 = 1\circ a = a\ for\ all\ a \in G$
4. $a^{-1}\circ a = a\circ a^{-1}=1$
5. $a\circ b=b\circ a \ for\ all\ a,b\in G$

Round 1 - (N-1)
1. SubBytes
2. ShiftRows
3. MixColumns
4. AddRoundKey
last round don't have **MixColumn**
