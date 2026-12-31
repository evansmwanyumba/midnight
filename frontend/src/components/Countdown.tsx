import { motion } from 'framer-motion';

type Props = {
  values: { days: number; hours: number; minutes: number; seconds: number };
  hour24: boolean;
};

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <motion.div className="count-unit" key={value} initial={{ opacity: 0.6, y: 5 }} animate={{ opacity: 1, y: 0 }}>
      <span>{String(value).padStart(2, '0')}</span>
      <small>{label}</small>
    </motion.div>
  );
}

export function Countdown({ values, hour24 }: Props) {
  const now = new Date();
  const time = hour24
    ? now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    : now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  return (
    <div className="countdown-wrap">
      <div className="countdown">
        <Unit value={values.days} label="Days" />
        <Unit value={values.hours} label="Hours" />
        <Unit value={values.minutes} label="Minutes" />
        <Unit value={values.seconds} label="Seconds" />
      </div>
      <div className="live-clock"><span className="live-dot" /> Live clock <b>{time}</b></div>
    </div>
  );
}
