# When ever you start a new kubernetes cluster, you'll have to add env secret again using add secret generic command

<!-- Day - 1 -->

# Sandbox Service: 

1. This service will manage(creation and deletion) pods for each user

2. sandbox-service.yml: 
    - livenessProbe -> These are health check apis where kubernetes hit for checking pod is live or dead means pod is working or not
    
    - readinessProbe -> It tell kubernetes that server is ready to serve or not

<!-- Day - 2 -->

# template folder: 

1. This folder contain react template and we've created an image of template so that pods can use this run this image 

# sandbox/server/src/kubernetes: 

1. @kubernetes/client-node: This npm package lets you control and manage a Kubernetes cluster directly from your Node.js or TypeScript application using JavaScript code, instead of running kubectl commands manually

2. pod.js: Creating pods 

3. service.js: Creating service component so that traffic can transfer to pods

4. k8s/rbac.yml: Kubernetes do not provide access to a pod for creating another new pods or services but we want to do this, for this we create a file name as rbac.yml we will provide permission to sandbox pod so that it can create new pods and services

# Security Problems: 

A user can access different user's container while using his terminal provided for accessing and making changes only in his container but that's and ideal condition user can also be a hacker

1. gVisor and Firecracker are technologies used to isolate applications from the host system, but they work differently, use gVisor for small scale and Firecracker for big scale projects

# Always use new images after updating the code: 

Create new image with new tag and that image to deployment

# http-proxy-middleware: 

http-proxy-middleware package is used to forward HTTP requests from one server to another server

<!-- Day - 3 -->

# What we will gonna do: 

1. Agent express server and Vite dev server both container contains /workspace folder now we have to sync their folder with pod /workspace folder we will kubernetes volumes for this, Because container cant communicate with each other

2. init-containers: These types of container will spin up before all the container means these are the container which start first and do its work after completing their work they will spin down automatically

UseCase: Sharing workspace code between Vite and Agent containers

- `workspace-volume` (emptyDir) is initially empty.
- Mounting it at Vite's `/workspace` hides the template image's original code, causing an error.
- To solve this, we create an `initContainer` using the template image and mount `workspace-volume` at `/seed`.
- Mount sync is performed first, then copy `/workspace` -> `/seed` is performed.
- Now `workspace-volume` contains the template code copied into `/seed`.
- After initContainer completes, both Vite and Agent containers mount `workspace-volume` at `/workspace`.
- Now both containers access the same workspace code.

// Flow
Template `/workspace` -> Copy to `/seed` -> `workspace-volume` -> Vite `/workspace` + Agent `/workspace`

<!-- Day - 4 -->

1. We have to create agent/sidecar's left over api such as read, update, create files

2. We have to create an AI Agent that will use this apis and change the code and create the frontend(React)

3. ai-orchestration>src>ai-agent>tools.js: Creating tools so that ai agent can use these tools for reading and writing the files

<!-- Day - 5 -->

# Skaffold: 

1. This will automatically create each images we dont need to go to each folder and create image for agent, router, server, etc. It will automate the image building and kubernetes deployments

2. Env Secret creation: 
kubectl create secret generic ai-secret \
    --from-literal=OPENROUTER_API_KEY=<Value>

3. Env Secret deletion: kubectl delete secret <secret-name>

4. You have to add env and all the essentials files for starting deployment when using skaffold 

<!-- Day - 7 -->

# .invoke(): 

1. model.invoke(message, config) It accept two parameters, config is used to sent additional information to to model without using message

# Streaming:

1. tools.js: writer added, code-agent.js: chunk added using await for loop

# SSE(Server Sent Event): 

1. It is used when you don't the timing of data like when ai will stream the response(like updating, reading, listing these files), It establish persistent connection between user and server, User make connection to server and whenever server gets response from ai(While streaming response) it will send that response to user and after the task completion it break the connection, SSE is a standard web technology(Inbuilt in express.js) that enables a server to push real-time, automatic updates to a client over a single, persistent HTTP connection

Image Link: https://miro.medium.com/v2/resize:fit:1400/1*ZOvd7h41rtYPVvxUcyP5Kw.png

2. Difference Between SSE and WebSocket: SSE create the connection and break the connection after the task completion whereas socket maintain the connection it never break the connection even after the task completion

3. agent.routes.js: Search sse in express and add code

# node-pty package: 

1. Allows Node.js applications to fork and interact with real terminal processes (such as Bash, PowerShell, or zsh) with readable and writable streams, It interacts with elements of OS/System level

2. Search: "node pty setup with container with dockerfile bullseye and node pty code"

3. agent > dockerfile: Change base image and install dependencies for node-pty

4. npm i node-pty socket.io

5. agent > app.js: Setup io

6. ingress.yml: Add sticky cookie

7. router > app.js: Add Single httpxy proxy server for all WebSocket upgrades and Create the HTTP server explicitly

8. Read this chat whenever dns problem occurs while trying to connect the socket.io: https://chatgpt.com/c/6afb3b8f-7078-83ee-8cc7-0b7b1a259213, Acrylic DNS proxy is used

# Frontend Created: 

1. For sandbox 

2. For sending message to AI

<!-- Day - 8 -->

# Auth service will be created:  

1. Auth service is the only service that create JWT Tokens

2. All the other(notification, sandbox, ai-orchestration) service only verify that token using the same JWT_SECRET

3. MongoDB atlas cluster is used to save the auth users records

4. Create basic server and implement auth service

5. kubectl create secret generic database \
  --from-literal=AUTH=mongodb+srv://<db_user>:<db_pass>.mongodb.net/auth \
    --from-literal=SANDBOX=mongodb+srv://<db_user>:<db_pass>.mongodb.net/sandbox \
      --from-literal=AI=mongodb+srv://<db_user>:<db_pass>.mongodb.net/ai 

Imagine above command like this database: {AUTH: value, SANDBOX: value, AI: value} 

6. kubectl create secret generic google \
  --from-literal=GOOGLE_CLIENT_ID=<value> \
  --from-literal=GOOGLE_CLIENT_SECRET=<value> 

7. kubectl create secret generic jwt \
     --from-literal=JWT_SECRET=<value>

<!-- Day - 9 -->

1. Create secrets.yml and list this in skaffold.yml so that we don't need to run from-literal command again and again 

# Redis:

-> Theory

1. We need to delete unused/inactive sandbox pod and service after a certain time and for this Redis TTL(Time to Live) concept will be used here

2. Sandbox service creates the pod and service and Routers server transfer traffic to sandbox pod created by the sandbox service, Sandbox service can also delete the pod and Routers server can be used as activity monitor because it registered the user's activity like preview, files, chat ai, etc 

3. Create key in redis: sandbox: sandboxId and set its TTL 20mins, TTL is a value that determine the lifespan of data means this key will be deleted by redis automatically after 20mins

4. When any key get expired by redis then redis fire an event to server that this key is deleted by me means redis let server know which key is deleted, that event contain key's data i.e. event={keyName: "sandbox:sandboxId"} in this case

5. Sandbox service: After receiving the event that tells key is expired then this service will delete the pod and service with that sandboxId provided by the event

6. Router server: We know this server send traffic to sandbox pod and service, If any activity(ex-preview reload, files read, ai chat, etc) detected in router server then reset TTL to 20min of that sandboxId

7. Why we don't use SetTimeout for this: We can't manage the exact same timing of setTimeout in router server and sandbox service and router can't change the timing of sandbox service, we need shared space fort this hence we use redis 

It is important for freeing our resources that has been occupied by unused pods

-> Implementation

1. Create redis database and use Redis Url and add them in secrets.yml and list env in sandbox,router-deployement.yml

2. sandbox > server > src > config > redis.js: setup redis here and code

3. sandbox > server > src > config > app.js: createSandboxKey(sandboxId)

4. sandbox > server > src > kubernetes > pod.js, service.js: Create delete pod and service function and use them when key gets expires(config > redis.js) 

5. sandbox > router > src > config > redis.js: Setup redis and code TTL updation use 

6. .expire(): This redis method is used to update/change the TTL time

7. sandbox > router > src > app.js: Use updateTTL function here 

# Notification Service:

-> Theory 

1. If user register/login on auth service then notification service should send the email notification to user, there are two way of implement this, 
  a. Create an api in notification service that send email notification then auth service hit that api after user register/login, but drawback is auth service become dependent on notification service
  b. We can implement Message Queue, auth write the user's data in queue after login/register then notification will read that data send notification, this way is good and optimal 

2. Message Queue: A Message Queue is a communication method used to exchange messages between two or more processes or applications. It stores messages in a queue until the receiving application processes them. It is the shared thing between auth and notification, For creating this queue we use RabbitMQ, BullMQ, Kafka, etc 

-> Implementation

1. Set up notification service using nodemailer and its k8s

2. Setup Queue: Shared entities are setup outside the kubernetes cluster such as redis, queues

a. Use CloudAMQP instead of RabbitMQ because RabbitMQ is not free, Go to CloudAMQP and create a cluster and that cluster contains all the queues made by you

b. For connecting to cluster - npm i amqplib, Install this package in auth and notification service

c. Connect auth with amqp(RabbitMQ alternative): auth > src > config > mq.js: Create queue, connect auth service server to queue, create function sendAuthNotification so that auth can write message in queue

d. auth > src > routes > auth.routes.js: Use sendAuthNotification function

Auth service queue work complete now Notification service

e. notification > src > mq.js: Setup queue 

d. notification > src > app.js: Consume queue and execute sendEmail function

- Use CloudMQP > LavinMQManager For seeing queues and its messages