const express = require("express");
const path = require("path");
const fs = require("fs");
const crudRouter = require("./api/upload/crud.js");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static folder
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads/Image')));
app.use(express.static(path.join(process.cwd(), 'public')));

// CRUD API
app.use('/api', crudRouter);

// Login API
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const envPath = path.join(process.cwd(), 'passwrd.env');

    if(!fs.existsSync(envPath)) return res.status(500).json({ error: 'Env file tidak ada' });

    const lines = fs.readFileSync(envPath, 'utf-8').split("\n");
    let envUser = '', envPass = '';
    lines.forEach(l => {
        if(l.startsWith('USERNAME=')) envUser = l.replace('USERNAME=', '').trim();
        if(l.startsWith('PASSWORD=')) envPass = l.replace('PASSWORD=', '').trim();
    });

    if(username === envUser && password === envPass) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: 'Username atau password salah' });
    }
});

// SPA fallback
app.get('/', (req, res) => res.sendFile(path.join(process.cwd(), 'public/index.html')));
app.get('/login', (req, res) => res.sendFile(path.join(process.cwd(), 'public/login.html')));
app.get('/crud', (req, res) => res.sendFile(path.join(process.cwd(), 'public/crud.html')));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
