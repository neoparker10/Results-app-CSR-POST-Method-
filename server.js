const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware to parse JSON from POST requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Database Setup ----------
const db = new sqlite3.Database('./results.db');
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      roll_number INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      english INTEGER,
      urdu INTEGER,
      spanish INTEGER
    )
  `);

  const students = [
    { roll: 101, name: 'Naveed', english: 85, urdu: 78, spanish: 92 },
    { roll: 102, name: 'Neo',    english: 95, urdu: 88, spanish: 91 },
    { roll: 103, name: 'Kevin',  english: 72, urdu: 69, spanish: 81 }
  ];

  students.forEach(s => {
    db.run(
      `INSERT OR IGNORE INTO students (roll_number, name, english, urdu, spanish)
       VALUES (?, ?, ?, ?, ?)`,
      [s.roll, s.name, s.english, s.urdu, s.spanish]
    );
  });
});

// ---------- API Endpoint (expects POST with JSON) ----------
app.post('/api/result', (req, res) => {
  const { roll } = req.body;  // Get roll number from JSON body
  
  console.log(`[API] POST request received for roll number: ${roll}`);
  
  if (!roll) {
    return res.status(400).json({ 
      success: false, 
      error: 'Roll number is required' 
    });
  }
  
  if (isNaN(roll)) {
    return res.status(400).json({ 
      success: false, 
      error: 'Roll number must be numeric' 
    });
  }
  
  const sql = `SELECT * FROM students WHERE roll_number = ?`;
  db.get(sql, [roll], (err, row) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        error: 'Database error occurred' 
      });
    }
    
    if (!row) {
      return res.status(404).json({ 
        success: false, 
        error: `No student found with roll number ${roll}` 
      });
    }
    
    const total = row.english + row.urdu + row.spanish;
    const percentage = (total / 300) * 100;
    
    const resultData = {
      rollNumber: row.roll_number,
      name: row.name,
      subjects: {
        english: row.english,
        urdu: row.urdu,
        spanish: row.spanish
      },
      total: total,
      percentage: percentage.toFixed(2)
    };
    
    // Send JSON response (not HTML)
    res.json({ 
      success: true, 
      data: resultData 
    });
  });
});

// Serve the main page
app.get('/results', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`CSR app with POST method running at http://localhost:${PORT}`);
  console.log(`Open http://localhost:${PORT}/results`);
});