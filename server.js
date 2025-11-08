const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const ALARM_FILE = path.join(__dirname, 'alarms.json');

let alarms = {};
if (fs.existsSync(ALARM_FILE)) {
  try {
    alarms = JSON.parse(fs.readFileSync(ALARM_FILE, 'utf8')) || {};
  } catch {
    alarms = {};
  }
}

function saveAlarms() {
  fs.writeFileSync(ALARM_FILE, JSON.stringify(alarms, null, 2));
}

app.post("/set-alarm", (req, res) => {
  const { userId, id, time, label, targetTimestamp } = req.body;
  if (!userId || !id || !time || !targetTimestamp) {
    return res.status(400).send("Missing alarm data");
  }

  if (alarms[userId] && alarms[userId].some(a => a.time === time)) {
    return res.status(409).json({ message: "Alarm already set for this time" });
  }

  const alarm = { id, time, label, targetTimestamp };
  if (!alarms[userId]) alarms[userId] = [];
  alarms[userId].push(alarm);
  saveAlarms();
  return res.status(200).json({ message: "Alarm set", id });
});


// Get Alarms 
app.get('/get-alarms', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'Missing userId' });

  res.json(alarms[userId] || []);
});

// Remove Alarm
app.post('/remove-alarm', (req, res) => {
  const { userId, id } = req.body;
  if (!userId) return res.status(400).json({ error: 'Missing userId' });

  if (alarms[userId]) {
    alarms[userId] = alarms[userId].filter(a => a.id !== id);
    saveAlarms();
  }

  res.json({ success: true });
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
