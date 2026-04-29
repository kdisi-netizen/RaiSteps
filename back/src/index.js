const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory data store (replace with database in production)
let users = [
  { id: '1', name: 'John Doe', email: 'john@example.com', organizationId: 'org1', avatar: '👨' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', organizationId: 'org1', avatar: '👩' },
  { id: '3', name: 'Mike Johnson', email: 'mike@example.com', organizationId: 'org1', avatar: '👨‍💼' },
  { id: '4', name: 'Sarah Williams', email: 'sarah@example.com', organizationId: 'org1', avatar: '👩‍💼' },
  { id: '5', name: 'Tom Brown', email: 'tom@example.com', organizationId: 'org1', avatar: '🧑' },
];

let stepRecords = [
  { id: uuidv4(), userId: '1', steps: 8542, date: new Date().toISOString().split('T')[0] },
  { id: uuidv4(), userId: '2', steps: 12350, date: new Date().toISOString().split('T')[0] },
  { id: uuidv4(), userId: '3', steps: 6789, date: new Date().toISOString().split('T')[0] },
  { id: uuidv4(), userId: '4', steps: 15234, date: new Date().toISOString().split('T')[0] },
  { id: uuidv4(), userId: '5', steps: 9876, date: new Date().toISOString().split('T')[0] },
];

let organizations = [
  { id: 'org1', name: 'RaiStep Corp', createdAt: new Date().toISOString() },
];

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'RaiStep API is running' });
});

// ============ Users ============

// Get all users
app.get('/api/users', (req, res) => {
  res.json(users);
});

// Get user by ID
app.get('/api/users/:id', (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json(user);
});

// Create user
app.post('/api/users', (req, res) => {
  const { name, email, organizationId, avatar } = req.body;
  const newUser = {
    id: uuidv4(),
    name,
    email,
    organizationId,
    avatar: avatar || '👤',
  };
  users.push(newUser);
  res.status(201).json(newUser);
});

// ============ Steps ============

// Get steps for a user
app.get('/api/steps/user/:userId', (req, res) => {
  const userSteps = stepRecords.filter(s => s.userId === req.params.userId);
  res.json(userSteps);
});

// Get today's steps for a user
app.get('/api/steps/user/:userId/today', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const todaySteps = stepRecords.find(
    s => s.userId === req.params.userId && s.date === today
  );
  res.json(todaySteps || { steps: 0 });
});

// Record steps
app.post('/api/steps', (req, res) => {
  const { userId, steps } = req.body;
  const today = new Date().toISOString().split('T')[0];
  
  // Check if there's already a record for today
  const existingIndex = stepRecords.findIndex(
    s => s.userId === userId && s.date === today
  );
  
  if (existingIndex !== -1) {
    // Update existing record
    stepRecords[existingIndex].steps = steps;
    res.json(stepRecords[existingIndex]);
  } else {
    // Create new record
    const newRecord = {
      id: uuidv4(),
      userId,
      steps,
      date: today,
    };
    stepRecords.push(newRecord);
    res.status(201).json(newRecord);
  }
});

// ============ Organization ============

// Get organization members with their steps
app.get('/api/organizations/:orgId/members', (req, res) => {
  const orgMembers = users.filter(u => u.organizationId === req.params.orgId);
  const today = new Date().toISOString().split('T')[0];
  
  const membersWithSteps = orgMembers.map(member => {
    const todaySteps = stepRecords.find(
      s => s.userId === member.id && s.date === today
    );
    return {
      ...member,
      steps: todaySteps ? todaySteps.steps : 0,
    };
  });
  
  res.json(membersWithSteps);
});

// Get organization statistics
app.get('/api/organizations/:orgId/stats', (req, res) => {
  const orgMembers = users.filter(u => u.organizationId === req.params.orgId);
  const today = new Date().toISOString().split('T')[0];
  
  const membersWithSteps = orgMembers.map(member => {
    const todaySteps = stepRecords.find(
      s => s.userId === member.id && s.date === today
    );
    return {
      ...member,
      steps: todaySteps ? todaySteps.steps : 0,
    };
  });
  
  const totalSteps = membersWithSteps.reduce((sum, m) => sum + m.steps, 0);
  const averageSteps = membersWithSteps.length > 0 
    ? Math.round(totalSteps / membersWithSteps.length) 
    : 0;
  const goalReached = membersWithSteps.filter(m => m.steps >= 10000).length;
  
  res.json({
    totalMembers: orgMembers.length,
    totalSteps,
    averageSteps,
    goalReached,
    topPerformers: [...membersWithSteps]
      .sort((a, b) => b.steps - a.steps)
      .slice(0, 5),
  });
});

// Get leaderboard
app.get('/api/organizations/:orgId/leaderboard', (req, res) => {
  const orgMembers = users.filter(u => u.organizationId === req.params.orgId);
  const today = new Date().toISOString().split('T')[0];
  
  const leaderboard = orgMembers.map(member => {
    const todaySteps = stepRecords.find(
      s => s.userId === member.id && s.date === today
    );
    return {
      id: member.id,
      name: member.name,
      avatar: member.avatar,
      steps: todaySteps ? todaySteps.steps : 0,
    };
  }).sort((a, b) => b.steps - a.steps);
  
  res.json(leaderboard);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 RaiStep API server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});
