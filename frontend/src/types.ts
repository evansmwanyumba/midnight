export type MidnightEvent = {
  title: string;
  slug: string;
  target: string;
  timezone: string;
  theme: string;
  celebration: { fireworks: boolean; sound: boolean };
};

export type Quote = { id: string; text: string };
