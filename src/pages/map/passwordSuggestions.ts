const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const PASSWORD_CHARS = `${UPPER}${LOWER}`;
const SUGGESTED_PASSWORD_SIZE = 10;

function randomIndex(max: number) {
  if (max <= 0) return 0;
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  return Math.floor(Math.random() * max);
}

export function generateStrongPassword(size = SUGGESTED_PASSWORD_SIZE) {
  const safeSize = Math.max(2, size);
  const chars = [
    UPPER[randomIndex(UPPER.length)],
    LOWER[randomIndex(LOWER.length)],
  ];

  for (let i = chars.length; i < safeSize; i++) {
    chars.push(PASSWORD_CHARS[randomIndex(PASSWORD_CHARS.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

