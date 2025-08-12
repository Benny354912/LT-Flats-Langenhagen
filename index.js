const express = require('express');
const axios = require('axios');
const app = express();
const PORT = 3000;

app.use(express.static('public'));

// Cache für API-Aufrufe
const cache = new Map();

app.get('/api/availability/:date', async (req, res) => {
  const { date } = req.params;
  
  // Cache-Logik (15 Minuten)
  if (cache.has(date)) {
    const { data, timestamp } = cache.get(date);
    const now = Date.now();
    if (now - timestamp < 900000) {
      return res.json(data);
    }
  }

  try {
    const response = await axios.get(
      `https://api.roller.app/api/checkout/buchen/product-availability?date=${date}`,
      {
        headers: {
          'X-Api-Key': 'funxperiencelangenhagen',
          'X-Cell-Id': 'e',
          'X-Origin-Id': '1'
        }
      }
    );
    
    // Im Cache speichern
    cache.set(date, {
      data: response.data,
      timestamp: Date.now()
    });
    
    res.json(response.data);
  } catch (error) {
    console.error('API Fehler:', error);
    res.status(500).json({ error: 'API-Anfrage fehlgeschlagen' });
  }
});

app.listen(PORT, () => {
  console.log(`Server läuft auf http://localhost:${PORT}`);
  setInterval(() => {
    console.log('Cache wird geleert...');
    cache.clear();
  }, 900000); // Cache alle 15 Minuten leeren
});