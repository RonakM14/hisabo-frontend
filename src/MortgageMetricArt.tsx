import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export default function MortgageMetricArt({ src, label, style }: {
  src: string;
  label: string;
  style: "save" | "principal" | "calendar" | "interest";
}) {
  const [play, setPlay] = useState(0);
  const reduced = useReducedMotion();
  const movement = style === "calendar"
    ? { rotate: [0, -8, 5, 0], y: [0, -4, 0] }
    : style === "principal"
      ? { y: [0, -9, 0, -3, 0], rotate: [0, 3, 0] }
      : style === "interest"
        ? { scale: [1, 1.12, 1], rotate: [0, -3, 0] }
        : { rotate: [0, -7, 7, -3, 0], y: [0, -5, 0] };
  return <motion.button type="button" className="mortgage-metric-art-button"
    aria-label={`Animate ${label.toLowerCase()} illustration`}
    onClick={() => setPlay(value => value + 1)}
    whileHover={reduced ? undefined : { y: -4, scale: 1.05 }}
    whileTap={reduced ? undefined : { scale: 0.94 }}>
    <motion.img key={play} src={src} alt="" width="84" height="84"
      initial={false} animate={!reduced && play > 0 ? movement : { rotate: 0, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: "easeInOut" }} />
  </motion.button>;
}
