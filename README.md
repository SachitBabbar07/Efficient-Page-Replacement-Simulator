# Efficient Page Replacement Simulator

A web-based simulator to visualize and compare classic **page replacement algorithms** used in Operating Systems – **FIFO, LRU, and Optimal**.  
The project provides an interactive frontend with animations and a Node.js backend that computes hits, misses and step-by-step frame states.

---

## 1. Objectives

- To demonstrate how different page replacement algorithms work.
- To show the effect of **frame size** and **reference string** on page hits/misses.
- To provide a clean, interactive tool that can be used in OS labs, demos, and viva.

---

## 2. Features

- Support for **FIFO**, **LRU**, and **Optimal** algorithms.
- User can enter:
  - Number of frames
  - Reference string (comma-separated)
  - Algorithm selection
- Animated visualization of:
  - Frames changing at each reference
  - Hit/Miss status for every step
- Live metrics:
  - Total hits
  - Total misses
  - Hit ratio (%)
- Step mode and auto-play mode (simulation speed control).
- Clear log panel showing the steps performed by the algorithm.
- Responsive UI built with pure HTML, CSS and JavaScript.

---

## 3. Tech Stack

**Frontend**

- HTML5, CSS3
- Vanilla JavaScript (no frontend frameworks)
- Live Server (for local development)

**Backend**

- Node.js 24.x (LTS)
- Express.js
- CORS

**Algorithms**

- Logic implemented in **JavaScript** inside the backend for:
  - FIFO
  - LRU
  - Optimal
- Reference C++ implementations are present in the `algorithms/` folder.

---

## 4. Project Structure

```text
Efficient-Page-Replacement-Simulator/
├── algorithms/
│   ├── FIFO.cpp
│   ├── LRU.cpp
│   └── Optical.cpp
├── backend/
│   ├── node_modules/        # Dependencies installed by npm ci
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js            # Node.js backend (API + algorithms)
│   └── server.test.js       # Automated API tests
├── index.html               # Frontend UI
├── script.js                # Frontend logic + API calls + animation
├── style.css                # Styling
└── README.md
```

---

## 5. Run locally

Use Node.js 24.x LTS and its bundled npm. Node.js 18 is no longer supported.

1. Clone or download the repository and open its root folder.
2. In a terminal, install dependencies and start the backend:

```bash
cd backend
npm ci
npm start
```

3. Leave that terminal running. Open the root `index.html` with Live Server. The frontend sends simulation requests to `http://localhost:3000`.

### Automated backend tests

From `backend/`, with dependencies installed and no other service using port 3000, run:

```bash
npm test
```

The API tests start and stop their own server and cover all three algorithms and invalid requests. The frontend tests exercise the Run Simulation click handler with a simulated DOM to verify invalid inputs are rejected before a request is sent.

### Quick smoke test

Select **FIFO**, set **Frames** to `2`, and enter `1,2,1,3,1` as the reference string. Click **Run Simulation**. The final totals should be **1 hit, 4 misses, and a 20% hit ratio**.

If the frontend cannot reach the API, check that the backend terminal says `Server started on port 3000`.

### Compare all three algorithms

Keep **Frames** at `2` and use `1,2,1,3,1,2,3` as the reference string. Run the same input once per algorithm. Compare the final totals:

| Algorithm | Hits | Misses | Hit ratio |
| --- | ---: | ---: | ---: |
| FIFO | 1 | 6 | 14.3% |
| LRU | 2 | 5 | 28.6% |
| Optimal | 3 | 4 | 42.9% |

At the first request for page `3`, FIFO evicts `1` because it entered first. LRU evicts `2` because `1` was just used. Optimal also evicts `2` here because `1` is needed again sooner.
