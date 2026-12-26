---
title: Layer 2 Forwarding
folder: Networking/CCNP
tags: ccnp, networking
updated: 2026-08-19
---
# Collision Domains
เวลา network device จะส่งข้อมูล แล้วส่งพร้อมกันจะเกิดการชน data collision เกี่ยวข้องกับ CSMA/CD
collision domain คือ network segment ที่รู้ว่ามีอีก device กำลังส่งข้อมูล
# Broadcast domains

# Layer 2 Forwarding

max address = 48 bits
`0cf5.a452.b101`
0cf5.a4 = OUI = cisco
52.b101 = NIC 

```
show mac address-table

show mac address-table aging-time

mac address-table aging-time ?

show mac address-table count

show mac address-table learning

no mac addres-table learning vlan [num]

mac address-table static [mac-address] vlan [vlan] int [int]

clear mac address-table dynamic
```
