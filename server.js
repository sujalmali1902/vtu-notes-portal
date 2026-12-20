const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_FILE = path.join(__dirname, 'data.json');

// Ensure uploads folder & data.json exist
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// Multer storage config (keeps original filename safely)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniquePrefix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${uniquePrefix}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB max per file
});

// Helper functions
function readMaterials() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeMaterials(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
}

// GET all materials
app.get('/api/materials', (req, res) => {
  res.json(readMaterials().reverse()); // Newest first
});

// POST upload a new material
app.post('/api/materials', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { title, code, branch, semester, type, scheme } = req.body;
  const newMaterial = {
    id: Date.now().toString(),
    title: title?.trim() || req.file.originalname,
    code: code?.trim().toUpperCase() || 'N/A',
    branch: branch || 'CSE',
    semester: semester || '1',
    type: type || 'Notes',
    scheme: scheme || '2025 Scheme',
    fileName: req.file.originalname,
    storedName: req.file.filename,
    fileUrl: `/uploads/${req.file.filename}`,
    fileSize: req.file.size,
    uploadedAt: new Date().toLocaleDateString('en-IN')
  };

  const materials = readMaterials();
  materials.push(newMaterial);
  writeMaterials(materials);

  res.status(201).json(newMaterial);
});

// DELETE a material
app.delete('/api/materials/:id', (req, res) => {
  const materials = readMaterials();
  const index = materials.findIndex((m) => m.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Material not found' });
  }

  const [removed] = materials.splice(index, 1);
  writeMaterials(materials);

  const filePath = path.join(UPLOAD_DIR, removed.storedName);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`VTU Study Materials Portal running at http://localhost:${PORT}`);
});