#  AI UGC Ad Generator — Fully Local Stack

A full-stack AI platform that generates **UGC-style product visuals** from a text description — running entirely on your local machine, no external paid APIs required.

---

##  Architecture

```
User → Frontend (Vite) → ngrok tunnel → n8n Webhook
    → ComfyUI API (Docker) → Stable Diffusion 1.5
    → Image saved → Frontend polls ComfyUI → Image displayed
```

---

##  Project Structure

```
UGC-Project/
├── UGC-frontend/          # Vite + Vanilla JS frontend
│   ├── index.html         # UI: hero, examples, form builder
│   ├── main.js            # Logic: form submit + ComfyUI polling
│   └── style.css          # Premium dark glass UI
│
└── UGC-Creator/           # Backend services
    ├── docker-compose.yml # ComfyUI service (CPU mode)
    ├── models/
    │   └── checkpoints/   # Place .safetensors models here
    ├── outputs/           # Generated images saved here
    └── workflows/
        └── AI_UGC.json    # n8n workflow (import this)
```

---

##  Tech Stack

| Component | Role |
|---|---|
| **Vite + HTML/CSS/JS** | Frontend UI |
| **n8n** | Workflow orchestration (webhook → AI → response) |
| **ComfyUI** (Docker) | Local Stable Diffusion inference engine |
| **Stable Diffusion 1.5** | Image generation model |
| **ngrok** | Exposes n8n webhook to the frontend |
| **Docker** | Runs ComfyUI in an isolated container |

---

##  Setup & Usage

### 1. Prerequisites
- Docker Desktop
- Node.js (v18+)
- n8n (running locally on port 5678)
- ngrok (exposing n8n)

### 2. Download the AI Model
Download `v1-5-pruned-emaonly.safetensors` (4.2 GB) and place it in:
```
UGC-Creator/models/checkpoints/
```

### 3. Start ComfyUI (Docker)
```bash
cd UGC-Creator
docker-compose up -d
```

### 4. Connect n8n to the ComfyUI network
```bash
docker network connect ugc-creator_default n8n_ngrok
```

### 5. Import the n8n Workflow
- Open `http://localhost:5678`
- Import `UGC-Creator/workflows/AI_UGC.json`
- Activate the workflow

### 6. Start the Frontend
```bash
cd UGC-frontend
npm install
npm run dev
```
→ Open `http://localhost:5173`

---

##  How It Works

1. User types a product description and clicks **Generate**.
2. The frontend POST to the n8n webhook (via ngrok).
3. n8n builds a ComfyUI workflow graph and sends it to `http://comfyui:8188/prompt`.
4. ComfyUI generates the image using Stable Diffusion and saves it to `outputs/`.
5. The frontend receives a `prompt_id` and **polls ComfyUI every 5 seconds**.
6. When the image is ready, it is **automatically displayed** in the UI.

---

##  Key Endpoints

| URL | Description |
|---|---|
| `http://localhost:5173` | Frontend UI |
| `http://localhost:5678` | n8n Admin |
| `http://localhost:8188` | ComfyUI Interface |
| `http://localhost:1111` | ComfyUI Service Portal |

---

##  n8n Webhook API

### POST `/webhook/ugc-generator`

**Body (JSON):**
```json
{
  "prompt": "Luxury skincare serum on a marble counter",
  "type": "image"
}
```

**Response:**
```json
{
  "status": "success",
  "prompt_id": "f86974b0-...",
  "message": "Generation triggered successfully"
}
```

---

##  Notes

- Generation takes **10–30 minutes on CPU** (no GPU). First run loads the model into RAM.
- To speed up: reduce `steps` from 15 to 8 in the n8n workflow JSON body.
- ComfyUI credentials for the portal: **admin / admin**
- After every `docker-compose down`, re-run the network connect command.

---

##  License
MIT — Free for personal and commercial use.