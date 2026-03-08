# Neo4j Graph Manager - Full Stack CRUD Application

A complete full-stack application for managing Neo4j graph database with an interactive UI for CRUD operations.

## Features

### Complete CRUD Operations:
- **Create**: Add new nodes (Person, Company, Project, Technology) and relationships
- **Read**: View graph visualization, node details, and search
- **Update**: Edit node properties
- **Delete**: Remove nodes and relationships

### Interactive Graph UI:
- Visual graph representation using React Flow
- Custom styled nodes by type (color-coded)
- Drag, zoom, and pan interactions
- MiniMap for navigation
- Better circular layout grouped by node type

### User-Friendly Forms:
- Dynamic property forms for each node type
- No need to write JSON manually
- Input validation
- Snackbar notifications for all operations

## Tech Stack

- **Backend**: Node.js + Express + Neo4j Driver
- **Frontend**: React + Material-UI + React Flow
- **Database**: Neo4j (via Docker)

## Quick Start

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- npm or yarn

### Step 1: Start Neo4j Database

```bash
# Start Neo4j container
docker-compose up -d

# Neo4j will be available at:
# - Browser: http://localhost:8747
# - Bolt: bolt://localhost:8688
# - Credentials: neo4j / password123
```

### Step 2: Configure Backend

Create a `.env` file in the `backend` directory:

```env
NEO4J_URI=bolt://localhost:8688
NEO4J_USER=neo4j
NEO4J_PASSWORD=password123
PORT=5000
```

### Step 3: Install and Start Backend

```bash
cd backend
npm install
npm start
```

### Step 4: Install and Start Frontend

```bash
cd frontend
npm install
npm start
```

The application will open at: **http://localhost:3000**

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/graph` | Get all nodes and relationships |
| GET | `/api/nodes/:id` | Get node details with connections |
| GET | `/api/search?query=` | Search nodes by property |
| GET | `/api/stats` | Get graph statistics |
| POST | `/api/nodes` | Create a new node |
| PUT | `/api/nodes/:id` | Update a node |
| DELETE | `/api/nodes/:id` | Delete a node |
| POST | `/api/relationships` | Create a relationship |
| DELETE | `/api/relationships/:id` | Delete a relationship |

## Node Types

The application supports four node types with predefined properties:

### Person
- name (required)
- age
- email
- occupation
- city

### Company
- name (required)
- industry
- location
- founded
- employees

### Project
- name (required)
- status (Planning, In Progress, Active, Completed, On Hold)
- budget
- deadline
- priority (Low, Medium, High, Critical)

### Technology
- name (required)
- type (Frontend, Backend, Database, DevOps, Language, Framework)
- version
- popularity (Low, Medium, High)

## Relationship Types

- WORKS_AT
- WORKS_ON
- DEVELOPS
- USES
- COLLEAGUE_OF
- OWNS
- MANAGES
- PARTICIPATES_IN

## Project Structure

```
5-Nodes/
├── backend/
│   ├── src/
│   │   ├── app.js           # Express server
│   │   ├── config/
│   │   │   └── database.js  # Neo4j connection
│   │   ├── controllers/
│   │   │   └── graphController.js  # CRUD operations
│   │   └── routes/
│   │       └── graphRoutes.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.js           # Main React component
│   │   ├── services/
│   │   │   └── api.js       # API service
│   │   └── index.js
│   ├── package.json
│   └── public/
├── docker-compose.yml
└── README.md
```

## Screenshots

The UI includes:
- Modern gradient header with statistics
- Interactive graph canvas with zoom/pan
- Search functionality
- Add Node dialog with dynamic forms
- Add Relationship dialog
- Node details drawer with edit/delete options
- Delete connection capability from connections list

