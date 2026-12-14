/**
 * Hindi for every line of the app, keyed by the English text in the code. Written in simple,
 * everyday Hindi, the way a teacher would say it, keeping common words students already use
 * (टेस्ट, मॉक, रिज़ल्ट, टॉपिक). A unit test checks that every `t("...")` line has Hindi here.
 */
import { account } from "./hi/account";
import { home } from "./hi/home";
import { results } from "./hi/results";
import { test } from "./hi/test";
import { words } from "./hi/words";
import { shell } from "./hi/shell";

export const HI: Record<string, string> = {
  ...shell,
  ...account,
  ...home,
  ...results,
  ...test,
  ...words,
};
