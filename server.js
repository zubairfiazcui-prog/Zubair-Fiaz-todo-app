const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let todos = [
  { id: 1, title: 'Buy groceries', completed: false, priority: 'medium', createdAt: new Date().toISOString() },
  { id: 2, title: 'Read a book', completed: true, priority: 'low', createdAt: new Date().toISOString() },
  { id: 3, title: 'Finish project report', completed: false, priority: 'high', createdAt: new Date().toISOString() },
];
let nextId = 4;

// GET all todos
app.get('/api/todos', (req, res) => {
  res.json(todos);
});

// GET single todo
app.get('/api/todos/:id', (req, res) => {
  const todo = todos.find(t => t.id === parseInt(req.params.id));
  if (!todo) return res.status(404).json({ error: 'Todo not found' });
  res.json(todo);
});

// POST create todo
app.post('/api/todos', (req, res) => {
  const { title, priority = 'medium' } = req.body;
  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }
  const todo = {
    id: nextId++,
    title: title.trim(),
    completed: false,
    priority,
    createdAt: new Date().toISOString(),
  };
  todos.push(todo);
  res.status(201).json(todo);
});

// PUT update todo
app.put('/api/todos/:id', (req, res) => {
  const index = todos.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Todo not found' });
  const { title, completed, priority } = req.body;
  todos[index] = {
    ...todos[index],
    ...(title !== undefined && { title: title.trim() }),
    ...(completed !== undefined && { completed }),
    ...(priority !== undefined && { priority }),
  };
  res.json(todos[index]);
});

// DELETE todo
app.delete('/api/todos/:id', (req, res) => {
  const index = todos.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Todo not found' });
  todos.splice(index, 1);
  res.json({ message: 'Deleted successfully' });
});

// DELETE all completed
app.delete('/api/todos', (req, res) => {
  todos = todos.filter(t => !t.completed);
  res.json({ message: 'Cleared completed todos' });
});

app.listen(PORT, () => {
  console.log(`Todo app running at http://localhost:${PORT}`);
});
