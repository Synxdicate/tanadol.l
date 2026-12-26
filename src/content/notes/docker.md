---
title: docker
folder: Programming
tags: programming
written: 2024-07-01
---
2024-07-01
# docker
แพลตฟอร์มที่จัดการ container เพื่อ pack application และ environment ของ application
## Docker Objects 

**Docker File** → คือไฟล์บอกสูตร (การใช้งาน และคำสั่ง) เพื่อสร้าง `Docker Image` นั้นๆ

**Docker Image** → เป็นแบบแปลนที่จะใช้สร้างเป็น Docker Container ที่ประกอบไปด้วยแอปพลิเคชันต่างๆที่จะทำงานเมื่อมีการเรียกใช้งานที่ Docker Container นั้นๆ รวมทั้งมีการตั้งค่า จำลองสภาพแวดล้อม (Environment) ที่จำเป็นสำหรับการทำงานของมันไว้ด้วย

**Docker Container** → นำ Image นั้นมารันเป็น instance (เครื่องๆหนึ่ง) ให้สามารถใช้งานได้ ซึ่งจะเป็นการ run โดยใช้ memory ของ Host OS นั้นๆ 

`docker pull [image]` ดึง image จาก server อื่นมาลงเครื่องเรา
`docker ps` โชว์ process ของ docker
`docker images` โชว์แสดงว่ามี image อะไรบ้างในเครื่อง
# Run
`docker run [image]` run image 

### build image
``
```shell
docker build -t [ชื่อ image ที่ต้องการตั้ง]  -f [ตำแหน่ง dockerfile] [path เริ่มต้นที่จะใช้ run docker file]
#example ที่เราจะ run
docker build -t node-server -f ./Dockerfile .
#ถ้าเกิดมีแค่ Dockerfile อยู่แล้ว สามารถย่อเหลือเพียง
docker build -t node-server .
```
### kill process
```shell
docker rm -f $(docker ps -a -q)
```

```shell
# -d เพื่อให้สามารถ run background ได้
# -p แมพจาก port ภายนอกเข้า(เครื่องเรา)ไปยัง port ภายใน(container)
docker run -d -p 8000:8000 node-server
```

### เช็ค log
```shell
#ตรงที่วงไว้คือชื่อ container
docker logs [name container]
```
จริงๆเราสามารถตั้งชื่อ container ได้
```shell
docker run -d -p 8000:8000 --name [name] node-server
```
# docker-compose คืออะไร
ว่าง่ายๆ docker compose เป็น script คำสั่ง ที่เอาไว้สร้าง container หลายๆอันขึ้นมาพร้อมกัน โดยใช้คำสั่งเดียว
```bash
docker-compose up -d --build
#จะทำการ build image แล้ว run container
```
shutdown ตัว container ที่ docker-compose ทั้งหมด
```shell
docker-compose down
#ปิด service ทั้งหมด
```

แพลตฟอร์มที่จัดการ container เพื่อ pack application และ environment ของ application
## Docker Objects (Image กับ Container องค์ประกอบพื้นฐาน Docker)

**Docker File** → คือเอกสารบอกสูตร (การใช้งาน และคำสั่ง) เพื่อสร้าง Docker Image นั้นๆ

**Docker Image** → เป็นแบบแปลนที่จะใช้สร้างเป็น Docker Container ท่ีประกอบไปด้วยแอปพลิเคชันต่างๆที่จะทำงานเมื่อมีการเรียกใช้งานที่ Docker Container นั้นๆ รวมทั้งมีการตั้งค่า จำลองสภาพแวดล้อม (Environment) ที่จำเป็นสำหรับการทำงานของมันไว้ด้วย

**Docker Container** → เป็นที่บรรจุรวมไว้ทั้งแอปพลิเคชัน, สภาพแวดล้อมที่จำเป็นต่อการทำงาน และองค์ประกอบต่างๆ ที่จำเป็นต่อการทำงานของมัน ซึ่งเราได้สร้างมันมาจาก Docker Image ผ่านการกำหนดโครงสร้างของมันที่ Docker File

```
docker exec -it [id] /bin/bash
```


---
**Reference**
