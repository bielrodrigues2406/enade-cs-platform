# CadernoCC no Kubernetes (laboratório com minikube)

Roteiro reproduzível para implantar o CadernoCC num cluster Kubernetes local, com
limites de CPU, memória e armazenamento em cada container e escala automática
pelo HorizontalPodAutoscaler (HPA). Foi escrito para Ubuntu 24.04 e serve de
prática para a disciplina de Tópicos em Infraestrutura.

Esta é uma configuração de **laboratório**: sem HTTPS, sem Ingress e sem conteúdo
oficial (apenas as questões demonstrativas do seed). Para produção, veja
[docs/DEPLOY.md](../../docs/DEPLOY.md).

## O que é criado

![Arquitetura do CadernoCC no Kubernetes](figuras/arquitetura-kubernetes.png)

A pasta [figuras](figuras/) guarda as imagens do trabalho de Tópicos em
Infraestrutura. Os diagramas dos autores têm um arquivo `.excalidraw` ao lado do
PNG; para mudar um deles, abra o `.excalidraw` em excalidraw.com e exporte o PNG
de novo.

| Arquivo | Objetos | Papel |
| --- | --- | --- |
| `00-namespace.yaml` | Namespace `cadernocc` | Isola o laboratório; apagá-lo remove tudo |
| `10-postgres.yaml` | Service headless + StatefulSet | PostgreSQL 17 com 1 réplica e volume persistente de 2 GiB |
| `20-app-storage.yaml` | PersistentVolumeClaim | Volume `/data` da aplicação (1 GiB) |
| `30-app.yaml` | Deployment + Service | Aplicação (API + site), limites, probes e volume `/tmp` limitado |
| `40-hpa.yaml` | HorizontalPodAutoscaler | 1 a 4 réplicas por CPU (60%) ou memória (80%) |
| `50-seed-job.yaml` | Job | Migrations e questões demonstrativas |
| `90-carga.yaml` | Job | Gerador de carga HTTP por 4 minutos |

Limites por container (valores calibrados com medições do próprio app: cerca de
40 MiB em repouso e 60 MiB sob carga):

| Container | CPU request / limit | Memória request / limit | Armazenamento efêmero request / limit |
| --- | --- | --- | --- |
| `app` | 200m / 500m | 128Mi / 256Mi | 128Mi / 256Mi (`/tmp` com teto de 64Mi) |
| `postgres` | 100m / 500m | 128Mi / 384Mi | 128Mi / 256Mi (dados em PVC de 2Gi) |

## Requisitos

- Ubuntu com pelo menos 4 núcleos e 8 GB de RAM (o build da imagem Angular é a etapa mais pesada).
- Cerca de 15 GB livres em disco.

### Instalação das ferramentas

```bash
sudo apt update && sudo apt install -y docker.io git curl openssl
```

```bash
sudo usermod -aG docker $USER && newgrp docker
```

```bash
sudo snap install kubectl --classic
```

```bash
curl -LO https://github.com/kubernetes/minikube/releases/latest/download/minikube-linux-amd64
```

```bash
sudo install minikube-linux-amd64 /usr/local/bin/minikube && rm minikube-linux-amd64
```

## Implantação

### 1. Subir o cluster e o Metrics Server

O HPA depende do Metrics Server para ler o consumo dos pods.

```bash
minikube start --driver=docker --cpus=2 --memory=4096
```

```bash
minikube addons enable metrics-server
```

### 2. Baixar o projeto

```bash
git clone https://github.com/bielrodrigues2406/enade-cs-platform.git && cd enade-cs-platform
```

### 3. Construir a imagem dentro do minikube

A imagem é construída direto no runtime do cluster, sem registro externo; por
isso os manifestos usam `imagePullPolicy: Never`. Leva alguns minutos.

```bash
minikube image build -t cadernocc:lab .
```

### 4. Criar o namespace e a senha do banco

A senha é gerada na hora e guardada num Secret; ela não fica no repositório.

```bash
kubectl apply -f deploy/k8s/00-namespace.yaml
```

```bash
kubectl -n cadernocc create secret generic cadernocc-db --from-literal=password="$(openssl rand -hex 24)"
```

### 5. Aplicar banco, aplicação e HPA

```bash
kubectl apply -f deploy/k8s/10-postgres.yaml -f deploy/k8s/20-app-storage.yaml -f deploy/k8s/30-app.yaml -f deploy/k8s/40-hpa.yaml
```

```bash
kubectl -n cadernocc rollout status statefulset/cadernocc-db && kubectl -n cadernocc rollout status deployment/cadernocc
```

### 6. Carregar as questões demonstrativas

```bash
kubectl apply -f deploy/k8s/50-seed-job.yaml
```

```bash
kubectl -n cadernocc wait --for=condition=complete job/cadernocc-seed --timeout=180s && kubectl -n cadernocc logs job/cadernocc-seed
```

### 7. Abrir no navegador

```bash
kubectl -n cadernocc port-forward svc/cadernocc 8080:80
```

Acesse <http://localhost:8080>. O comando ocupa o terminal; encerre com Ctrl+C.

## Experimentos

Use dois terminais. No primeiro, acompanhe o HPA durante todos os testes:

```bash
kubectl -n cadernocc get hpa cadernocc -w
```

### A. Conferir os limites aplicados (ligação com cgroups)

O kubelet traduz `resources` em arquivos do cgroup v2 do container. Com 500m de
CPU e 256Mi de memória, o esperado é `50000 100000` e `268435456`.

```bash
kubectl -n cadernocc describe pod -l app.kubernetes.io/component=app | grep -A4 -E "Limits|Requests"
```

```bash
kubectl -n cadernocc exec deploy/cadernocc -- cat /sys/fs/cgroup/cpu.max /sys/fs/cgroup/memory.max
```

### B. Escala por CPU

```bash
kubectl apply -f deploy/k8s/90-carga.yaml
```

```bash
kubectl -n cadernocc top pods
```

Em um a dois minutos a CPU passa de 60% do request e o HPA sobe as réplicas
até 4. O Job termina sozinho após 4 minutos; cerca de 60 segundos depois
(janela de estabilização) as réplicas voltam para 1.

### C. Escala por memória

Um segundo processo dentro do container reserva 80 MB por 2 minutos. O cgroup
soma a memória de todos os processos do container, então o uso médio passa de
80% do request (128Mi) e o HPA cria réplicas; quando o processo termina, elas
são removidas.

```bash
kubectl -n cadernocc exec deploy/cadernocc -- node -e "const b=Buffer.alloc(80*1024*1024,1); setTimeout(()=>console.log('liberado', b.length),120000)"
```

Observação: tráfego HTTP comum não dispara esta métrica, porque o app usa cerca
de 60 MiB sob carga. E o Node não devolve memória imediatamente ao sistema, por
isso escalar só por memória poderia manter réplicas sem necessidade.

### D. Estouro do limite de memória (OOMKilled)

Reservar 300 MB ultrapassa o limite de 256Mi: o kernel aciona o OOM Killer.

```bash
kubectl -n cadernocc exec deploy/cadernocc -- node -e "Buffer.alloc(300*1024*1024,1)"; echo "código de saída: $?"
```

```bash
kubectl -n cadernocc get pods -l app.kubernetes.io/component=app -o custom-columns=POD:.metadata.name,REINICIOS:.status.containerStatuses[0].restartCount,MOTIVO:.status.containerStatuses[0].lastState.terminated.reason
```

O código de saída é 137 (SIGKILL). Em cgroup v2, o Kubernetes 1.28 ou mais novo
encerra o container inteiro, que aparece como `OOMKilled` e é reiniciado.

### E. Estouro do armazenamento efêmero (eviction)

O `/tmp` é um `emptyDir` com teto de 64Mi. Gravar 80 MB faz o kubelet remover o
pod em alguns segundos; o Deployment cria outro no lugar.

```bash
kubectl -n cadernocc exec deploy/cadernocc -- dd if=/dev/zero of=/tmp/teste.bin bs=1M count=80
```

```bash
kubectl -n cadernocc get pods -l app.kubernetes.io/component=app
```

### F. Persistência dos dados

Arquivos em `/data` (PVC) sobrevivem à recriação do pod:

```bash
kubectl -n cadernocc exec deploy/cadernocc -- sh -c 'date > /data/persistencia.txt'
```

```bash
kubectl -n cadernocc delete pod -l app.kubernetes.io/component=app && kubectl -n cadernocc rollout status deployment/cadernocc
```

```bash
kubectl -n cadernocc exec deploy/cadernocc -- cat /data/persistencia.txt
```

## Limpeza

```bash
kubectl delete namespace cadernocc
```

```bash
minikube stop
```

## Limitações conhecidas

- O PostgreSQL tem uma réplica só: banco relacional não escala horizontalmente com o HPA.
- O volume `/data` é `ReadWriteOnce`. Várias réplicas o compartilham apenas porque o minikube tem um nó; em vários nós seria preciso `ReadWriteMany` ou armazenamento de objetos.
- O limite de requisições da API (`apps/api/src/request-limit.ts`) é contado na memória de cada pod: com N réplicas, o limite efetivo por IP é N vezes maior.
