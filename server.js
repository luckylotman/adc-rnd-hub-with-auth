const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON
app.use(express.json());

// Serve static files from the current directory
app.use(express.static(path.join(__dirname)));

// In-memory data store (for demo purposes; use a database in production)
let db = {
  users: [
    { id: 1, username: 'researcher', name: 'Researcher A', role: 'RESEARCHER' },
    { id: 2, username: 'developer', name: 'Developer B', role: 'DEV' },
    { id: 3, username: 'manager', name: 'Manager C', role: 'MANAGER' }
  ],
  projects: [
    { id: 1, title: 'Smart Agriculture IoT', problem_statement: 'Low yield due to lack of real-time soil data', objectives: 'Prototype soil sensor network', start_date: '2025-10-01', status: 'ACTIVE', created_by: 3 },
    { id: 2, title: 'Digital Skills Analytics', problem_statement: 'Unknown baseline of trainee skills', objectives: 'Create assessment & dashboard', start_date: '2025-11-12', status: 'IDEA', created_by: 3 }
  ],
  sprints: [
    { id: 1, project_id: 1, name: 'Sprint 1', start: '2025-11-01', end: '2025-11-15', goal: 'Sensor reading & posting API' },
    { id: 2, project_id: 1, name: 'Sprint 2', start: '2025-11-16', end: '2025-11-30', goal: 'Dashboard & alerts' }
  ],
  tasks: [
    { id: 1, sprint_id: 1, title: 'Design schema', assignee: 2, status: 'DONE', estimate_points: 2 },
    { id: 2, sprint_id: 1, title: 'Implement API', assignee: 2, status: 'DOING', estimate_points: 3 },
    { id: 3, sprint_id: 2, title: 'UI dashboard', assignee: 1, status: 'TODO', estimate_points: 5 }
  ]
};

// API Endpoints
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'ADC R&D Hub Backend is running' });
});

app.get('/api/users', (req, res) => {
  res.json(db.users);
});

app.get('/api/projects', (req, res) => {
  res.json(db.projects);
});

app.get('/api/sprints', (req, res) => {
  res.json(db.sprints);
});

app.get('/api/tasks', (req, res) => {
  res.json(db.tasks);
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});