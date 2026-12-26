---
title: Backup Data
folder: IT Risk
tags: risk, security
updated: 2026-12-26
---
2024-08-22

การสำรองข้อมูล จะเก็บไว้ตามระยะเวลาต่าง ๆ ข้อมูลขนาดใหญ่มักเก็บไว้ใน tape เพราะเก็บข้อมูลได้มาก

## ประเภท

| ประเภท | วิธีทำ | ข้อดี | ข้อเสีย |
| --- | --- | --- | --- |
| **Full Backup** | สำรองข้อมูลทั้งหมดทุกครั้ง | โอกาสผิดพลาดน้อยและใช้งานได้ทันที | ใช้เวลานานในการ backup |
| **Incremental Backup** | สำรองเฉพาะข้อมูลที่เปลี่ยนจาก backup ครั้งล่าสุด | ใช้เวลา backup น้อย | ใช้เวลานานในการ restore |
| **Differential Backup** | สำรองข้อมูลที่เปลี่ยนจาก Full Backup ครั้งล่าสุด | restore เร็วกว่า Incremental | ใช้พื้นที่มากกว่า Incremental |
| **Synthetic Full Backup** | ทำแบบ Incremental แล้วรวมเป็น Full Backup เมื่อถึงเวลาหนึ่ง | ใช้เวลา backup เท่า Incremental แต่ได้ข้อมูลครบชุด | ใช้พื้นที่มาก |

## RPO/RTO
- **Recovery Point Objective** จุดที่เราสามารถ restore กลับมาได้ หรือยอมให้ข้อมูลหายได้ย้อนหลังนานแค่ไหน
- **Recovery Time Objective** ระยะเวลาที่ใช้ในการ restore ให้กลับมาใช้งานได้

## RAID
Redundant Array of Independent (Inexpensive) Disks นำ hard disk หลายลูกมาต่อรวมกันให้เห็นเป็นไดร์ฟเดียว
- **RAID 0** (Striping) กระจายข้อมูลไปแต่ละ disk ไม่มีสำเนา
- **RAID 1** (Mirroring) บันทึกไฟล์ลง disk ทีละ 2 สำเนา
- **RAID 0+1** ทำ striping ก่อนแล้ว mirror ทั้งชุด
- **RAID 1+0** ทำ mirror เป็นคู่ก่อนแล้ว stripe
- **RAID 3** เก็บ parity ไว้ใน disk เฉพาะ
- **RAID 5** กระจาย parity ไปทุก disk เสียได้ 1 ลูก
- **RAID 6** มี parity 2 ชุด เสียได้ 2 ลูก
