require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { nanoid } = require('nanoid');
const { z } = require('zod');
const path = require('path');
const fs = require('fs');

const { initDb } = require('./db');
const { signAccessToken, authRequired, requireRole } = require('./auth');

const PORT = Number(process.env.PORT || 4000);
const DB_FILE = process.env.DB_FILE || './data.sqlite';

if (!process.env.JWT_SECRET) {
  // eslint-disable-next-line no-console
  console.error('Missing JWT_SECRET in environment');
  process.exit(1);
}

const db = initDb(DB_FILE);

const app = express();
app.use(express.json());

const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
app.use(
  cors({
    origin: [clientOrigin],
    credentials: true,
  })
);

function safeUserRow(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role, created_at: row.created_at };
}

// Health
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// POST /api/auth/signup
app.post('/api/auth/signup', (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.enum(['admin', 'candidate']).optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { name, email, password, role } = parsed.data;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const id = nanoid();
  const passwordHash = bcrypt.hashSync(password, 10);
  const userRole = role || 'candidate';

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run(id, name, email, passwordHash, userRole);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const token = signAccessToken({ userId: user.id, role: user.role });
  return res.status(201).json({ token, user: safeUserRow(user) });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  const token = signAccessToken({ userId: user.id, role: user.role });
  return res.json({ token, user: safeUserRow(user) });
});

// GET /api/jobs (public)
app.get('/api/jobs', (req, res) => {
  const jobs = db
    .prepare(
      `SELECT id, title, company, location, description, created_by, created_at, updated_at
       FROM jobs
       ORDER BY datetime(created_at) DESC`
    )
    .all();
  res.json({ jobs });
});

// POST /api/jobs (admin)
app.post('/api/jobs', authRequired, requireRole('admin'), (req, res) => {
  const schema = z.object({
    title: z.string().min(1),
    company: z.string().min(1),
    location: z.string().min(1),
    description: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { title, company, location, description } = parsed.data;
  const id = nanoid();

  db.prepare(
    'INSERT INTO jobs (id, title, company, location, description, created_by) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, title, company, location, description, req.user.id);

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  res.status(201).json({ job });
});

// PUT /api/jobs/:id (admin)
app.put('/api/jobs/:id', authRequired, requireRole('admin'), (req, res) => {
  const schema = z.object({
    title: z.string().min(1).optional(),
    company: z.string().min(1).optional(),
    location: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const id = req.params.id;
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const next = { ...job, ...parsed.data, updated_at: new Date().toISOString() };
  db.prepare(
    'UPDATE jobs SET title = ?, company = ?, location = ?, description = ?, updated_at = ? WHERE id = ?'
  ).run(next.title, next.company, next.location, next.description, next.updated_at, id);

  const updated = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  res.json({ job: updated });
});

// DELETE /api/jobs/:id (admin)
app.delete('/api/jobs/:id', authRequired, requireRole('admin'), (req, res) => {
  const id = req.params.id;
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
  res.json({ ok: true });
});

// POST /api/jobs/:id/apply (candidate)
app.post('/api/jobs/:id/apply', authRequired, requireRole('candidate'), (req, res) => {
  const jobId = req.params.id;
  const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const existing = db
    .prepare('SELECT id FROM applications WHERE job_id = ? AND user_id = ?')
    .get(jobId, req.user.id);
  if (existing) return res.status(409).json({ error: 'Already applied' });

  const id = nanoid();
  db.prepare('INSERT INTO applications (id, job_id, user_id) VALUES (?, ?, ?)').run(
    id,
    jobId,
    req.user.id
  );

  const application = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
  res.status(201).json({ application });
});

// GET /api/applications (admin => all, candidate => own)
app.get('/api/applications', authRequired, (req, res) => {
  if (req.user.role === 'admin') {
    const applications = db
      .prepare(
        `SELECT a.id, a.job_id, a.user_id, a.status, a.created_at,
                j.title AS job_title, j.company AS job_company,
                u.name AS user_name, u.email AS user_email
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN users u ON u.id = a.user_id
         ORDER BY datetime(a.created_at) DESC`
      )
      .all();
    return res.json({ applications });
  }

  const applications = db
    .prepare(
      `SELECT a.id, a.job_id, a.user_id, a.status, a.created_at,
              j.title AS job_title, j.company AS job_company
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.user_id = ?
       ORDER BY datetime(a.created_at) DESC`
    )
    .all(req.user.id);

  return res.json({ applications });
});

// PUT /api/applications/:id (admin) - review/approve an application
app.put('/api/applications/:id', authRequired, requireRole('admin'), (req, res) => {
  const schema = z.object({
    status: z.enum(['applied', 'approved']),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const id = req.params.id;
  const existing = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Application not found' });

  db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(parsed.data.status, id);

  const application = db
    .prepare(
      `SELECT a.id, a.job_id, a.user_id, a.status, a.created_at,
              j.title AS job_title, j.company AS job_company,
              u.name AS user_name, u.email AS user_email
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN users u ON u.id = a.user_id
       WHERE a.id = ?`
    )
    .get(id);

  return res.json({ application });
});

// Optional: serve built client (for simple deployment)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
const clientIndex = path.join(clientDist, 'index.html');
if (fs.existsSync(clientIndex)) {
  app.use(express.static(clientDist));
  // Express 5 (path-to-regexp) does not accept `'*'` as a route pattern.
  // Use a regex that matches any non-API path and serve the SPA entry.
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(clientIndex);
  });
}

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API server listening on http://localhost:${PORT}`);
});
