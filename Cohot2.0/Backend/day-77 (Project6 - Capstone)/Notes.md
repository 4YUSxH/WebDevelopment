# Command run when ingress stuck on image pull error: 

1. docker pull registry.k8s.io/ingress-nginx/controller:v1.12.1

2. docker image ls registry.k8s.io/ingress-nginx/controller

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

# Imp: Use DNS Mask tool for hitting api from code-agent because currently it cant able to hit them(list, read, update)

<!-- Day - 5 -->

# Skaffold: 

1. This will automatically create each images we dont need to go to each folder and create image for agent, router, server, etc. It will automate the image building and kubernetes deployments

2. Env Secret creation: 
kubectl create secret generic ai-secret \
    --from-literal=OPENROUTER_API_KEY=<Value>

3. Env Secret deletion: kubectl delete secret <secret-name>

4. You have to add env and all the essentials files for starting deployment when using skaffold 