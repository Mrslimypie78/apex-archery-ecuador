const express = require('express');
const fs = require('fs');
const path = require('path');
const session = require('express-session');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: 'apex-archery-secret',
    resave: false,
    saveUninitialized: true
}));

// Helper function to read JSON file
function readJsonFile(filePath) {
    if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath));
    }
    return [];
}

// Helper function to write JSON file
function writeJsonFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function generateArcherId(signups) {
    let maxNumber = 0;
    for (const record of signups) {
        if (record.archerID) {
            const match = record.archerID.match(/(\d+)$/);
            if (match) {
                const num = Number(match[1]);
                if (!Number.isNaN(num) && num > maxNumber) {
                    maxNumber = num;
                }
            }
        }
    }
    return `Apex-${String(maxNumber + 1).padStart(4, '0')}`;
}

// Auth middleware
function requireAuth(req, res, next) {
    if (req.session.admin) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
}

app.post('/signup', (req, res) => {
    const { name, email, phone, age, experience } = req.body;
    const filePath = path.join(__dirname, 'signups.json');
    const signups = readJsonFile(filePath);
    const signup = {
        name,
        email,
        phone,
        age: age ? Number(age) : null,
        experience: experience ? Number(experience) : null,
        archerID: generateArcherId(signups),
        createdAt: new Date().toISOString()
    };
    signups.push(signup);
    writeJsonFile(filePath, signups);
    res.json({ success: true, archerID: signup.archerID });
});

app.post('/competencia', (req, res) => {
    const { name, id, genero, modalidad, nacimiento } = req.body;
    const filePath = path.join(__dirname, 'competencia.json');
    const competitionSignups = readJsonFile(filePath);
    const newEntry = {
        name,
        id,
        genero,
        modalidad,
        nacimiento,
        createdAt: new Date().toISOString()
    };
    competitionSignups.push(newEntry);
    writeJsonFile(filePath, competitionSignups);
    res.json({ success: true });
});

// Login endpoint
app.post('/login', (req, res) => {
    const { password } = req.body;
    if (password === 'unasX10loco') { // Simple hardcoded password
        req.session.admin = true;
        res.json({ success: true });
    } else {
        res.status(401).json({ error: 'Invalid password' });
    }
});

// Check auth
app.get('/check-auth', (req, res) => {
    res.json({ admin: !!req.session.admin });
});

// Get unpaid archers
app.get('/unpaid', (req, res) => {
    const filePath = path.join(__dirname, 'unpaid.json');
    const unpaid = readJsonFile(filePath);
    res.json(unpaid);
});

// Update unpaid archers (admin only)
app.post('/unpaid', requireAuth, (req, res) => {
    const { unpaid } = req.body;
    const filePath = path.join(__dirname, 'unpaid.json');
    writeJsonFile(filePath, unpaid);
    res.json({ success: true });
});

// Get media
app.get('/media', (req, res) => {
    const filePath = path.join(__dirname, 'media.json');
    const media = readJsonFile(filePath);
    res.json(media);
});

// Update media (admin only)
app.post('/media', requireAuth, (req, res) => {
    const { media } = req.body;
    const filePath = path.join(__dirname, 'media.json');
    writeJsonFile(filePath, media);
    res.json({ success: true });
});

app.get('/event', (req, res) => {
    const filePath = path.join(__dirname, 'event.json');
    if (fs.existsSync(filePath)) {
        res.json(JSON.parse(fs.readFileSync(filePath, 'utf8')));
        return;
    }
    res.json({ location: 'Por Definir', date: 'Por Definir' });
});

app.post('/event', requireAuth, (req, res) => {
    const { location, date } = req.body;
    const filePath = path.join(__dirname, 'event.json');
    writeJsonFile(filePath, { location, date });
    res.json({ success: true });
});

app.get('/signups', requireAuth, (req, res) => {
    const filePath = path.join(__dirname, 'signups.json');
    const signups = readJsonFile(filePath);
    res.json(signups);
});

app.post('/admin/signups', requireAuth, (req, res) => {
    const { signups } = req.body;
    const filePath = path.join(__dirname, 'signups.json');
    writeJsonFile(filePath, signups);
    res.json({ success: true });
});

app.get('/competencia', requireAuth, (req, res) => {
    const filePath = path.join(__dirname, 'competencia.json');
    const competitionSignups = readJsonFile(filePath);
    res.json(competitionSignups);
});

app.post('/admin/competencia', requireAuth, (req, res) => {
    const { competencia } = req.body;
    const filePath = path.join(__dirname, 'competencia.json');
    writeJsonFile(filePath, competencia);
    res.json({ success: true });
});

app.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ success: true });
    });
});

app.use(express.static(__dirname)); // Serve static files

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
