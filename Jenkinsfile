def checkOut(srcUrl,branchName) {
    checkout([$class                           : 'GitSCM', branches: [[name: "${branchName}"]],
            doGenerateSubmoduleConfigurations: false,
            extensions                       : [],
            submoduleCfg                     : [],
            userRemoteConfigs                : [[credentialsId: 'ci-gitlab-auth', url: "${srcUrl}"]]])
}

pipeline {
    agent { label 'master' }

    environment {
        // 基础时间戳（整个构建过程共用）
        BASE_TIMESTAMP = sh(script: "date +%Y%m%d%H%M%S", returnStdout: true).trim()
    }

    stages {
        stage('Checkout') {
            steps {
              script {
                checkOut(srcUrl,branchName)
                COMMIT_ID = sh(script: 'git rev-parse --short=7 HEAD', returnStdout: true).trim()
                SAFE_BRANCH = "${branchName}"
                                        .replaceAll('[^a-zA-Z0-9_.-]', '-')  // 替换非法字符
                                        .replaceAll('-+', '-')               // 合并连续短横线
                                        .toLowerCase()                       // 统一小写

                // 组合完整镜像标签（限制总长度不超过64字符）
                IMAGE_TAG = "${BASE_TIMESTAMP}-${SAFE_BRANCH}-${COMMIT_ID}"
                if(IMAGE_TAG.length() > 64) {
                    IMAGE_TAG = "${BASE_TIMESTAMP.take(14)}-${SAFE_BRANCH.take(30)}-${COMMIT_ID}"
                }
               }
            }
        }

        stage('Build Image') {
            steps {
                script {
                    withCredentials([usernamePassword(credentialsId: 'aliyunRegistry-cr', passwordVariable: 'passwd', usernameVariable: 'username')]) {
                        sh """
                            docker login -u ${username} -p ${passwd} registry.cn-hangzhou.aliyuncs.com
                            docker build --network host -t registry.cn-hangzhou.aliyuncs.com/sparkzxl/${env.JOB_BASE_NAME}:${IMAGE_TAG} .
                            docker push registry.cn-hangzhou.aliyuncs.com/sparkzxl/${env.JOB_BASE_NAME}:${IMAGE_TAG}
                        """
                    }
                }
            }
        }

        stage('Cleanup') {
            steps {
                script {
                    sh "docker rmi registry.cn-hangzhou.aliyuncs.com/sparkzxl/${env.JOB_BASE_NAME}:${IMAGE_TAG}"
                }
            }
        }
    }

    post {
        always {
            cleanWs()
        }
    }
}
