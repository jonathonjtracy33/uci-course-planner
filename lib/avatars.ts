// Profile pictures students can pick from: a fun emoji on a colorful background. Saved in this
// browser only (no accounts yet).
export type Avatar = { id: string; emoji: string; from: string; to: string; label: string };

const PALETTES: [string, string][] = [
  ["#ffd6e0", "#ffb3c6"], ["#cde7ff", "#9fd0ff"], ["#d9f5d0", "#b4e8a5"], ["#fff1c2", "#ffe08a"],
  ["#e6dcff", "#cbb8ff"], ["#ffe0cc", "#ffc29e"], ["#d0f4f1", "#a3e7e0"], ["#f2f2f2", "#dcdcdc"],
];

const EMOJIS: [string, string][] = [
  ["🦊", "Fox"], ["🐼", "Panda"], ["🐨", "Koala"], ["🐯", "Tiger"], ["🦁", "Lion"], ["🐸", "Frog"],
  ["🐵", "Monkey"], ["🐧", "Penguin"], ["🦉", "Owl"], ["🦄", "Unicorn"], ["🐙", "Octopus"], ["🐢", "Turtle"],
  ["🐝", "Bee"], ["🦋", "Butterfly"], ["🐳", "Whale"], ["🦖", "Dinosaur"], ["🐶", "Dog"], ["🐱", "Cat"],
  ["🐰", "Bunny"], ["🐻", "Bear"], ["🦦", "Otter"], ["🦩", "Flamingo"], ["🐲", "Dragon"], ["👾", "Alien"],
  ["🚀", "Rocket"], ["🎸", "Guitar"], ["🎨", "Paint"], ["⚡", "Lightning"], ["🌵", "Cactus"], ["🍩", "Donut"],
  ["🎧", "Headphones"], ["🏀", "Basketball"], ["🌙", "Moon"], ["🔥", "Fire"], ["🌊", "Wave"], ["☕", "Coffee"],
];

export const AVATARS: Avatar[] = EMOJIS.map(([emoji, label], i) => {
  const [from, to] = PALETTES[i % PALETTES.length];
  return { id: label.toLowerCase(), emoji, from, to, label };
});

export const DEFAULT_AVATAR = AVATARS[0];
export const avatarById = (id: string | null) => AVATARS.find((a) => a.id === id) ?? DEFAULT_AVATAR;
