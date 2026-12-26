#! /bin/bash
docker build -t registry.cn-hangzhou.aliyuncs.com/sparkzxl/spark-user-web:20250326134400-master-232b37c

docker login -u **** -p **** registry.cn-hangzhou.aliyuncs.com

docker push registry.cn-hangzhou.aliyuncs.com/sparkzxl/spark-user-web:20250326134400-master-232b37c

docker rmi registry.cn-hangzhou.aliyuncs.com/sparkzxl/spark-user-web:
