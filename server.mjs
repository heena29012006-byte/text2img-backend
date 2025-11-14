import express from 'express';
import fetch from 'node-fetch';

const app = express();
app.use(express.json({ limit: '2mb' }));

// Basic CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.post('/api/txt2img', async (req, res) => {
  const { prompt, size = '1024x1024', steps = 30, guidance = 7.5, seed = 0, model = 'openai:gpt-image-1' } = req.body;
  try {
    if(model.startsWith('openai:')){
      const r = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, size, n: 1, model: 'gpt-image-1' })
      });
      const j = await r.json();
      const base64 = j.data?.[0]?.b64_json;
      return res.json({ imageBase64: base64 });
    }
    if(model.startsWith('stability:')){
      const [w,h] = size.split('x').map(Number);
      const r = await fetch('https://api.stability.ai/v1/generation/sdxl-1.0/text-to-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${process.env.STABILITY_KEY}`
        },
        body: JSON.stringify({ text_prompts: [{text: prompt}], width: w, height: h, steps, cfg_scale: guidance, seed })
      });
      const j = await r.json();
      const base64 = j?.artifacts?.[0]?.base64;
      return res.json({ imageBase64: base64 });
    }
    return res.status(400).json({ error: 'Unknown model' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Generation failed', details: String(e) });
  }
});

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => console.log(`txt2img API on http://localhost:${PORT}`));