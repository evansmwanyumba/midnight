import { pool } from './db.js';

const openings = [
  'May this year remind you', 'Let this season inspire you', 'Carry this belief with you',
  'Trust that', 'As this new chapter opens', 'Give yourself permission',
  'Remember that', 'Step confidently because', 'Let hope guide you',
  'Choose progress knowing', 'This year will reward', 'Begin again because',
  'Keep building while', 'Move forward with the knowledge', 'Welcome every chance',
  'Let courage become', 'Make room for', 'Honor the strength',
  'Look ahead knowing', 'Stay open to', 'Celebrate every moment',
  'Take bold steps because', 'Find beauty in', 'Build your dreams',
  'Keep faith in', 'Notice how far', 'Choose to believe',
  'Turn intention into', 'Meet tomorrow with', 'Let your heart lead'
];

const closings = [
  'every small step is still moving you forward.',
  'you are capable of creating meaningful change.',
  'patience and courage can carry you farther than fear.',
  'your effort is quietly shaping a brighter tomorrow.',
  'there is wisdom in beginning exactly where you are.',
  'each honest choice creates a new possibility.',
  'the future is wide enough for your ambitions.',
  'consistent hope can transform ordinary days.',
  'you do not have to see the whole path to take the next step.',
  'your story is still unfolding in remarkable ways.',
  'today is a strong place to begin again.',
  'the work you do for yourself matters.',
  'joy can be found in purposeful progress.',
  'your resilience deserves to be trusted.',
  'growth often arrives quietly and stays deeply.',
  'a kinder thought can change the direction of a day.',
  'small acts of courage are building your future.',
  'there are new doors waiting for your curiosity.',
  'you are allowed to begin gently and grow steadily.',
  'your best days can still surprise you.',
  'what you nurture now may become your greatest strength.',
  'your dreams are worthy of patient attention.',
  'good things become possible when you keep showing up.',
  'the person you are becoming is worth the journey.',
  'rest is part of the path, not a departure from it.',
  'your voice and vision belong in the world.',
  'even uncertain progress is progress worth honoring.',
  'one brave decision can open an entirely new season.',
  'your future has room for both peace and adventure.',
  'keep believing in the possibility of better.'
];

async function seed() {
  await pool.query(`
    INSERT INTO events (title, slug, target_timestamp, timezone, theme, celebration_settings)
    VALUES ('New Year 2027', 'new-year-2027', '2027-01-01T00:00:00+03:00',
      'Africa/Nairobi', 'cinematic', '{"fireworks":true,"sound":true}'::jsonb)
    ON CONFLICT (slug) DO NOTHING
  `);

  for (let i = 0; i < openings.length; i++) {
    for (let j = 0; j < closings.length; j++) {
      const quoteId = `q-${String(i * closings.length + j + 1).padStart(3, '0')}`;
      const text = `${openings[i]} ${closings[j]}`;
      await pool.query(
        `INSERT INTO quotes (event_slug, quote_id, quote_text)
         VALUES ('new-year-2027', $1, $2)
         ON CONFLICT (event_slug, quote_id) DO NOTHING`,
        [quoteId, text]
      );
    }
  }
  console.log('Seeded New Year 2027 and 900 encouraging quotes.');
  await pool.end();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
