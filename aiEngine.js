const AI_KEY_STORAGE = 'canvaclone_ai_key';

export const AI_THEMES = [
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    bg: '#090d16',
    card: '#111827',
    primary: '#00f5d4',
    secondary: '#7b2cbf',
    text: '#ffffff',
    subtext: '#94a3b8',
    ctaBg: '#f72585',
    ctaText: '#ffffff',
  },
  {
    id: 'luxury-gold',
    name: 'Luxury Gold',
    bg: '#1c1917',
    card: '#292524',
    primary: '#fbbf24',
    secondary: '#b45309',
    text: '#fef3c7',
    subtext: '#d6d3d1',
    ctaBg: '#f59e0b',
    ctaText: '#1c1917',
  },
  {
    id: 'pastel-bloom',
    name: 'Pastel Bloom',
    bg: '#fdf2f8',
    card: '#ffffff',
    primary: '#db2777',
    secondary: '#f472b6',
    text: '#1f2937',
    subtext: '#6b7280',
    ctaBg: '#be185d',
    ctaText: '#ffffff',
  },
  {
    id: 'eco-fresh',
    name: 'Eco Fresh',
    bg: '#ecfdf5',
    card: '#ffffff',
    primary: '#059669',
    secondary: '#34d399',
    text: '#064e3b',
    subtext: '#047857',
    ctaBg: '#059669',
    ctaText: '#ffffff',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    bg: '#1e1b4b',
    card: '#312e81',
    primary: '#facc15',
    secondary: '#8b5cf6',
    text: '#ffffff',
    subtext: '#c7d2fe',
    ctaBg: '#ec4899',
    ctaText: '#ffffff',
  },
];

export const AI_PROMPT_SUGGESTIONS = [
  'Coffee shop grand opening 30% off banner',
  'Tech startup AI summit dark neon poster',
  'Minimalist motivational quote in pastel pink',
  'Summer fashion flash sale up to 50% off',
  'Organic skincare product launch clean green card',
];

export const getSavedAiKey = () => {
  try {
    return localStorage.getItem(AI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
};

export const saveAiKey = (key) => {
  try {
    if (key.trim()) {
      localStorage.setItem(AI_KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(AI_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
};

const pickThemeFromPrompt = (prompt) => {
  const lower = prompt.toLowerCase();
  if (lower.includes('neon') || lower.includes('tech') || lower.includes('ai') || lower.includes('cyber') || lower.includes('dark')) {
    return AI_THEMES[0];
  }
  if (lower.includes('gold') || lower.includes('luxury') || lower.includes('coffee') || lower.includes('watch') || lower.includes('vip')) {
    return AI_THEMES[1];
  }
  if (lower.includes('pink') || lower.includes('pastel') || lower.includes('quote') || lower.includes('minimal') || lower.includes('beauty')) {
    return AI_THEMES[2];
  }
  if (lower.includes('green') || lower.includes('eco') || lower.includes('organic') || lower.includes('nature') || lower.includes('skincare')) {
    return AI_THEMES[3];
  }
  return AI_THEMES[4];
};

const buildLocalDesignFromPrompt = (rawPrompt, width = 800, height = 500) => {
  const prompt = rawPrompt.trim() || 'Modern Creative Design';
  const theme = pickThemeFromPrompt(prompt);
  const lower = prompt.toLowerCase();

  const discountMatch = prompt.match(/(\d+\s*%\s*off)/i);
  const badgeText = discountMatch
    ? discountMatch[1].toUpperCase()
    : lower.includes('summit') || lower.includes('event') || lower.includes('opening')
    ? 'SPECIAL EVENT'
    : lower.includes('quote')
    ? 'DAILY INSPIRATION'
    : 'FEATURED DESIGN';

  const cleanedTitle = prompt
    .replace(/\b(dark|neon|pastel|pink|green|clean|modern|minimalist|poster|banner|card|flyer)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const words = (cleanedTitle || prompt).split(' ').filter(Boolean);
  const headlineRaw = words.slice(0, 5).join(' ').toUpperCase();
  const headline =
    words.length > 3
      ? `${words.slice(0, 3).join(' ').toUpperCase()}\n${words.slice(3, 6).join(' ').toUpperCase()}`
      : headlineRaw;

  const subtitle = lower.includes('sale') || discountMatch
    ? 'Limited time offer • Crafted with Magic AI'
    : lower.includes('opening')
    ? 'Join us this weekend • Doors open 9:00 AM'
    : lower.includes('quote')
    ? '— Designed in CanvaClone Studio'
    : 'Customize every color, font, and shape on the canvas';

  const ctaText = lower.includes('sale') || discountMatch
    ? 'SHOP NOW'
    : lower.includes('summit') || lower.includes('event') || lower.includes('opening')
    ? 'RSVP TODAY'
    : 'LEARN MORE';

  const pad = Math.round(Math.min(width, height) * 0.08);
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  const objects = [
    {
      type: 'rect',
      left: pad,
      top: pad,
      width: cardW,
      height: cardH,
      fill: theme.card,
      rx: 24,
      ry: 24,
    },
    {
      type: 'circle',
      left: width - pad - 150,
      top: pad + 18,
      radius: 75,
      fill: theme.secondary,
      opacity: 0.28,
    },
    {
      type: 'circle',
      left: width - pad - 95,
      top: height - pad - 140,
      radius: 55,
      fill: theme.primary,
      opacity: 0.24,
    },
    {
      type: 'rect',
      left: pad + 36,
      top: pad + 36,
      width: 175,
      height: 32,
      fill: theme.primary,
      rx: 16,
      ry: 16,
    },
    {
      type: 'i-text',
      left: pad + 52,
      top: pad + 44,
      text: badgeText,
      fontSize: 14,
      fontWeight: 'bold',
      fontFamily: 'Arial',
      fill: theme.ctaText === '#1c1917' ? '#1c1917' : '#0f172a',
    },
    {
      type: 'i-text',
      left: pad + 36,
      top: pad + 95,
      text: headline || 'CREATIVE STUDIO',
      fontSize: width < 650 ? 34 : 44,
      fontWeight: 'bold',
      fontFamily: lower.includes('quote') || lower.includes('luxury') ? 'Georgia' : 'Arial',
      fill: theme.text,
    },
    {
      type: 'i-text',
      left: pad + 36,
      top: pad + 215,
      text: subtitle,
      fontSize: 19,
      fontFamily: 'Arial',
      fill: theme.subtext,
    },
    {
      type: 'rect',
      left: pad + 36,
      top: Math.min(height - pad - 76, pad + 270),
      width: 175,
      height: 48,
      fill: theme.ctaBg,
      rx: 12,
      ry: 12,
    },
    {
      type: 'i-text',
      left: pad + 68,
      top: Math.min(height - pad - 63, pad + 283),
      text: ctaText,
      fontSize: 18,
      fontWeight: 'bold',
      fontFamily: 'Arial',
      fill: theme.ctaText,
    },
  ];

  return {
    title: words.slice(0, 4).join(' ') || 'AI Design',
    backgroundColor: theme.bg,
    objects,
    source: 'built-in-ai',
  };
};

export const generateAiDesign = async (prompt, width = 800, height = 500) => {
  const apiKey = getSavedAiKey();
  if (!apiKey) {
    return buildLocalDesignFromPrompt(prompt, width, height);
  }

  try {
    const sysInstruction = `Return ONLY valid JSON (no markdown) for a Canva design of ${width}x${height} px:
{"title":"short title","backgroundColor":"#hex","badge":"SHORT BADGE","headline":"2-5 WORD HEADLINE","subtitle":"short subtitle","cta":"2 WORD CTA","cardColor":"#hex","accentColor":"#hex","textColor":"#hex","ctaColor":"#hex"}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${sysInstruction}\nPrompt: ${prompt}` }] }],
        }),
      }
    );

    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON');

    const parsed = JSON.parse(jsonMatch[0]);
    const pad = Math.round(Math.min(width, height) * 0.08);
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    return {
      title: parsed.title || 'Gemini AI Design',
      backgroundColor: parsed.backgroundColor || '#1e1b4b',
      source: 'gemini-api',
      objects: [
        {
          type: 'rect',
          left: pad,
          top: pad,
          width: cardW,
          height: cardH,
          fill: parsed.cardColor || '#312e81',
          rx: 24,
          ry: 24,
        },
        {
          type: 'circle',
          left: width - pad - 140,
          top: pad + 20,
          radius: 72,
          fill: parsed.accentColor || '#facc15',
          opacity: 0.28,
        },
        {
          type: 'rect',
          left: pad + 36,
          top: pad + 36,
          width: 175,
          height: 32,
          fill: parsed.accentColor || '#facc15',
          rx: 16,
          ry: 16,
        },
        {
          type: 'i-text',
          left: pad + 52,
          top: pad + 44,
          text: (parsed.badge || 'MAGIC AI').toUpperCase(),
          fontSize: 14,
          fontWeight: 'bold',
          fontFamily: 'Arial',
          fill: '#0f172a',
        },
        {
          type: 'i-text',
          left: pad + 36,
          top: pad + 95,
          text: parsed.headline || 'DESIGN WITH AI',
          fontSize: width < 650 ? 34 : 44,
          fontWeight: 'bold',
          fontFamily: 'Arial',
          fill: parsed.textColor || '#ffffff',
        },
        {
          type: 'i-text',
          left: pad + 36,
          top: pad + 215,
          text: parsed.subtitle || 'Generated live with AI',
          fontSize: 19,
          fontFamily: 'Arial',
          fill: parsed.textColor || '#e2e8f0',
        },
        {
          type: 'rect',
          left: pad + 36,
          top: Math.min(height - pad - 76, pad + 270),
          width: 175,
          height: 48,
          fill: parsed.ctaColor || '#ec4899',
          rx: 12,
          ry: 12,
        },
        {
          type: 'i-text',
          left: pad + 68,
          top: Math.min(height - pad - 63, pad + 283),
          text: (parsed.cta || 'GET STARTED').toUpperCase(),
          fontSize: 18,
          fontWeight: 'bold',
          fontFamily: 'Arial',
          fill: '#ffffff',
        },
      ],
    };
  } catch {
    return buildLocalDesignFromPrompt(prompt, width, height);
  }
};

export const magicRewriteText = (text, mode) => {
  const clean = (text || '').trim();
  if (!clean) return 'Create Something Extraordinary';

  if (mode === 'punchy') {
    const short = clean.split(/\s+/).slice(0, 5).join(' ').toUpperCase();
    return `${short}!`;
  }
  if (mode === 'professional') {
    const capitalized = clean.charAt(0).toUpperCase() + clean.slice(1);
    return capitalized.endsWith('.') ? capitalized : `${capitalized} — Crafted for Excellence.`;
  }
  if (mode === 'expand') {
    return `${clean}\nDiscover modern templates, smart tools, and effortless creation.`;
  }
  if (mode === 'cta') {
    return 'GET STARTED NOW →';
  }
  return clean;
};

export const generateHeadlineIdeas = (topic) => {
  const base = (topic || 'Your Brand').trim();
  return [
    `${base.toUpperCase()}: ELEVATE YOUR STYLE`,
    `DISCOVER THE NEW ${base.toUpperCase()}`,
    `LIMITED OFFER ON ${base.toUpperCase()}`,
    `MAKE EVERY MOMENT COUNT WITH ${base.toUpperCase()}`,
  ];
};
