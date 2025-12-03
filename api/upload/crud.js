const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const router = express.Router();

// Folder file fisik
const IMAGE_DIR = path.join(__dirname, '../../uploads/Image');
if (!fs.existsSync(IMAGE_DIR)) fs.mkdirSync(IMAGE_DIR, { recursive: true });

// Folder metadata JSON
const CRUD_DIR = path.join(__dirname, '../../uploads/Crud');
if (!fs.existsSync(CRUD_DIR)) fs.mkdirSync(CRUD_DIR, { recursive: true });

const DATA_FILE = path.join(CRUD_DIR, 'uploads.json');
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]));

const readData = () => JSON.parse(fs.readFileSync(DATA_FILE));
const writeData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

// Multer storage → file fisik
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, IMAGE_DIR),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// CREATE: upload file
router.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'File tidak ada' });

    const data = readData();

    // ID increment 3-digit
    let newId = 1;
    if (data.length > 0) {
        const lastId = parseInt(data[data.length - 1].id, 10);
        newId = lastId + 1;
    }
    const formattedId = String(newId).padStart(3, '0');

    const fileMeta = {
        id: formattedId,
        originalName: req.file.originalname,
        storedName: req.file.filename,
        size: req.file.size,
        mimeType: req.file.mimetype,
        uploadedAt: new Date(),
        url: `/uploads/${req.file.filename}`
    };
    data.push(fileMeta);
    writeData(data);

    res.json(fileMeta);
});

// READ: daftar semua file
router.get('/files', (req, res) => res.json(readData()));

// UPDATE: rename file (logika timestamp hanya jika nama kembar)
router.put('/file/:id', (req, res) => {
    const id = req.params.id;
    const { newName } = req.body;
    const data = readData();
    const file = data.find(f => f.id === id);
    if (!file) return res.status(404).json({ error: 'File tidak ditemukan' });

    const oldPath = path.join(IMAGE_DIR, file.storedName);
    const ext = path.extname(file.storedName);
    let newStoredName = newName + ext;

    // Cek nama kembar di folder
    if (fs.existsSync(path.join(IMAGE_DIR, newStoredName))) {
        newStoredName = Date.now() + '-' + newName + ext;
    }

    const newPath = path.join(IMAGE_DIR, newStoredName);

    try {
        fs.renameSync(oldPath, newPath);
    } catch (err) {
        return res.status(500).json({ error: 'Gagal rename file fisik', details: err.message });
    }

    file.storedName = newStoredName;
    file.originalName = newName + ext;
    file.url = `/uploads/${newStoredName}`;
    writeData(data);

    res.json(file);
});

// DELETE file
router.delete('/file/:id', (req, res) => {
    const id = req.params.id;
    let data = readData();
    const index = data.findIndex(f => f.id === id);
    if (index === -1) return res.status(404).json({ error: 'File tidak ditemukan' });

    const file = data[index];
    try {
        fs.unlinkSync(path.join(IMAGE_DIR, file.storedName));
    } catch (err) {
        return res.status(500).json({ error: 'Gagal hapus file fisik', details: err.message });
    }

    data.splice(index, 1);
    writeData(data);

    res.json({ success: true });
});

module.exports = router;
