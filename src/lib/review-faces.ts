/** Faces for the app review, from unhappy to very happy, with a plain word under each (English / Hindi). */
export const FACES = [
  { value: 1, emoji: "😞", en: "Very bad", hi: "बहुत खराब" },
  { value: 2, emoji: "🙁", en: "Bad", hi: "खराब" },
  { value: 3, emoji: "😐", en: "Okay", hi: "ठीक-ठाक" },
  { value: 4, emoji: "🙂", en: "Good", hi: "अच्छा" },
  { value: 5, emoji: "😍", en: "Very good", hi: "बहुत अच्छा" },
] as const;
