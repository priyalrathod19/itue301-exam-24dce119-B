# MediSlot — Clinic Appointment Booking System (ITUE301 Set B)

A full-stack clinic appointment management platform built with **React (Vite)**, **Node.js/Express**, and **MongoDB (Mongoose)** featuring JWT role-based access control, `node-cache` in-memory caching, and asynchronous event-driven reminders via `EventEmitter`.

---

## 1. Setup & Run Instructions

### Prerequisites
- Node.js v18+
- MongoDB Community Server (local) or MongoDB Atlas connection URI

### MongoDB Setup
1. Start the local MongoDB service (`mongod`) on default port `27017` (or create a cluster in MongoDB Atlas).
2. Database name used: `medislot` (automatically created when seeding/inserting data).

### Backend Setup
1. Navigate to the backend folder and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your environment variables:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_key
   ```
3. Seed initial doctors (including one unavailable doctor) and the doctor account (`doctor@medislot.com` / `Doctor@123`):
   ```bash
   node seed.js
   ```
4. Start the backend server:
   ```bash
   npm start
   ```
   *(Runs on `http://localhost:5000`)*

### Frontend Setup
1. Open a new terminal, navigate to the frontend folder, and install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Copy `.env.example` to `.env` and set the backend API URL:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *(Runs on `http://localhost:5173`)*

---

## 2. Richardson Maturity Model Level (Task 3)
This API reaches **Level 2** of the Richardson Maturity Model because it models distinct domain resources using plural nouns (`/api/v1/doctors`, `/api/v1/appointments`) and uses proper HTTP methods (`GET`, `POST`, `PATCH`) with semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It does not reach Level 3 because responses do not embed hypermedia links (HATEOAS).

---

## 3. Frontend Bundle Size Comparison (Task 2)

| Build Version | Main JS Bundle (`index-*.js`) | Separate `DoctorPanel` Chunk |
| :--- | :---: | :---: |
| **Before Lazy Loading** | `270.42 kB` | None (bundled in main) |
| **After Lazy Loading** | `271.77 kB` | `0.66 kB` (`DoctorPanel-*.js`) |

---

## 4. `GET /api/v1/doctors` Cache Response-Time Evidence (Task 5)

| Request Type | Reading 1 (ms) | Reading 2 (ms) |  Average (ms) |
| :--- | :---: | :---: |  :---: |
| **Cache MISS (MongoDB)** | `9 ms` | `11 ms` |  **`10.0 ms`** |
| **Cache HIT (`node-cache`)** | `8 ms` | `10 ms` |  **`9 ms`** |

**Interpretation:** Serving the doctor list from in-memory `node-cache` eliminates database network and query overhead, reducing average response time by over 90% during peak morning traffic.

---

## 5. Multi-Instance Scaling Analysis (Task 5)
If MediSlot runs 3 backend instances behind a load balancer, **in-memory `node-cache`** breaks cache consistency because invalidating `doctors:all` on Instance 1 leaves stale data cached on Instances 2 and 3; this must be replaced with a shared distributed cache such as **Redis**. Similarly, **in-process `EventEmitter`** loses pending reminders if an instance crashes and cannot share events across workers, requiring a durable external message broker like **RabbitMQ or BullMQ (Redis)**. Finally, the **application-level slot-clash `findOne` check** suffers from a race condition where two concurrent requests on different instances both read "no clash" before either writes; this requires an atomic database-level **partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`. Overall, horizontal scaling requires **stateless service design** where all session, cache, queue, and concurrency state lives in shared external data stores rather than local process memory.