---
title: API
folder: Security
tags: security
updated: 2025-06-02
---
# API 

An **API endpoint** is a specific URL 

**documentation**:

- https://ics.uci.edu/~fielding/pubs/dissertation/top.htm (REST)
- https://www.w3.org/TR/2000/NOTE-SOAP-20000508/ (SOAP)
- https://graphql.org/
- https://grpc.io/
    - https://protobuf.dev/
- https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html

**Representational State Transfer** (REST)

https://medium.com/@settawatjanpuk/beginner-%E0%B8%A1%E0%B8%B2%E0%B8%97%E0%B8%B3%E0%B8%84%E0%B8%A7%E0%B8%B2%E0%B8%A1%E0%B8%A3%E0%B8%B9%E0%B9%89%E0%B8%88%E0%B8%B1%E0%B8%81%E0%B8%81%E0%B8%B1%E0%B8%9A-rest-api-%E0%B8%81%E0%B8%B1%E0%B8%99%E0%B8%94%E0%B8%B5%E0%B8%81%E0%B8%A7%E0%B9%88%E0%B8%B2-%E0%B8%A1%E0%B8%B5%E0%B8%95%E0%B8%B1%E0%B8%A7%E0%B8%AD%E0%B8%A2%E0%B9%88%E0%B8%B2%E0%B8%87-c855d93beaf3

**JWT** - JSON Web Tokens  คั่นด้วย .
1. header - type ของ token และ algorithms ที่ใช้เข้า-ถอดรหัส
2. payload - data
3. signature - payload เข้ารหัสด้วย algorithms ใน header แล้วเอามารวมกับ secret keys
**documentation**: https://datatracker.ietf.org/doc/html/rfc7519
`Broken Object Level Authorization` (BOLA)
```bash
for ((i=1; i<= 20; i++)); do curl -s -w "\n" -X 'GET'   'http://<target>/api/v1/suppliers/quarterly-reports/'$i''   -H 'accept: application/json'   -H 'Authorization: Bearer <TOKEN>' | jq; done
```
**Improper Restriction of Excessive Authentication Attempts**
**Broken Object Property Level Authorization**
- `Excessive Data Exposure`
- `Mass Assignment`
**Mass assignment(auto-binding)** occurs when an API allows users to create or update objects by passing in a set of parameters in bulk without properly validating or filtering them
https://readmedium.com/en/https:/medium.com/@codingbolt.in/exploiting-a-mass-assignment-vulnerability-07dd9e598302
เพิ่ม parameter บางตัวไปเพื่อเพิ่มสิทธ์

**API Endpoint** คือ URL ที่เฉพาะเจาะจงภายใน API
ส่วนประกอบ
- HTTP method
- Endpoint URL
- Parameters

SOAP - ใช้ xml
Restful - ใช้ http
webhook - server จะเป็นคนเรียก client เอง สลับข้างกับ api ตัวอื่น ๆ 
websocket - TCP connect ใช้แบบ real-time
gRPC - ใช้บน microservice

- API เอาไว้ใช้กรณีที่เราต้องการข้อมูลตอนที่ “เราต้องการ” 
- Webhook เอาไว้ในกรณีที่เราต้องการข้อมูลตอนที่ “มีเหตุการณ์”
