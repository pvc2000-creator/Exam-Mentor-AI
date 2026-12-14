/**
 * Plain-language text for the review, the result pages and the to-do list, in simple English and simple
 * Hindi. Written for students who find long or technical words hard: short sentences, everyday words, and
 * for every pattern what it means, an example, why it happens and what to do about it, step by step.
 */
import type { ErrorCategoryT } from "./engine/errors";
import type { StudentErrorTypeT } from "./engine/student-errors";
import type { Lang } from "./i18n";

export interface Explained {
  /** Short name a student understands at a glance. */
  name: string;
  nameHi: string;
  /** What it means, in one sentence. */
  means: string;
  meansHi: string;
  /** A small, real-looking example of this mistake. */
  example?: string;
  exampleHi?: string;
  /** Why it usually happens. */
  why: string;
  whyHi: string;
  /** What to do, as small steps. */
  fix: string[];
  fixHi: string[];
}

/** The same text in one language, for components that show one language at a time. */
export function inLang(e: Explained, lang: Lang) {
  const hi = lang === "HI";
  return { name: hi ? e.nameHi : e.name, means: hi ? e.meansHi : e.means, example: hi ? e.exampleHi : e.example, why: hi ? e.whyHi : e.why, fix: hi ? e.fixHi : e.fix };
}

/** The reasons a student picks for each wrong answer during the review. */
export const MISTAKE_WORDS: Record<StudentErrorTypeT, Explained> = {
  CONCEPT: {
    name: "Didn't know how to solve it",
    nameHi: "हल करने का तरीका नहीं आता था",
    means: "You did not know the topic, or the method (the steps) to solve this kind of question.",
    meansHi: "आपको यह टॉपिक, या इस तरह के प्रश्न को हल करने का तरीका (स्टेप) नहीं पता था।",
    example: "A question asks for simple interest, but you don't remember that interest = amount × rate × time ÷ 100.",
    exampleHi: "प्रश्न साधारण ब्याज पूछता है, पर आपको याद नहीं कि ब्याज = मूलधन × दर × समय ÷ 100 होता है।",
    why: "This happens when a topic was never studied properly, or was read once and never practised.",
    whyHi: "ऐसा तब होता है जब टॉपिक कभी ठीक से पढ़ा ही नहीं, या एक बार पढ़ा और फिर अभ्यास नहीं किया।",
    fix: [
      "Open this topic and read the notes again, slowly. Read the solved examples too.",
      "Write the main rule or formula in your notebook in your own words.",
      "Solve 5 to 10 easy questions on it, and check the answer after each one.",
      "Only after that, try the topic again in a timed test.",
    ],
    fixHi: [
      "यह टॉपिक खोलें और नोट्स दोबारा धीरे-धीरे पढ़ें। हल किए हुए उदाहरण भी पढ़ें।",
      "मुख्य नियम या सूत्र अपनी भाषा में कॉपी में लिखें।",
      "इस पर 5 से 10 आसान प्रश्न हल करें, और हर प्रश्न के बाद उत्तर मिलाएँ।",
      "इसके बाद ही यह टॉपिक समय वाले टेस्ट में दोबारा करें।",
    ],
  },
  UNDERSTANDING: {
    name: "Didn't understand the question",
    nameHi: "प्रश्न समझ नहीं आया",
    means: "You could not tell what the question was asking you to find.",
    meansHi: "आप समझ नहीं पाए कि प्रश्न आपसे क्या निकालने को कह रहा है।",
    example: "The question asks for the speed of the train, but you worked out the time it takes.",
    exampleHi: "प्रश्न ट्रेन की चाल पूछ रहा था, पर आपने उसका लगने वाला समय निकाल दिया।",
    why: "The language of the question was hard, or this kind of question was new to you.",
    whyHi: "प्रश्न की भाषा कठिन थी, या इस तरह का प्रश्न आपके लिए नया था।",
    fix: [
      "Before solving, say in one short line what the question wants: \"I have to find ___\".",
      "Underline what is given and circle what you have to find.",
      "Practise the same kind of question slowly and read the explanation every time.",
      "If English is hard, switch the app to हिन्दी with the button at the top.",
    ],
    fixHi: [
      "हल करने से पहले एक लाइन में बोलें: \"मुझे ___ निकालना है\"।",
      "जो दिया है उसके नीचे लाइन खींचें, और जो निकालना है उस पर गोला बनाएँ।",
      "इसी तरह के प्रश्न धीरे-धीरे हल करें और हर बार उसका हल पढ़ें।",
      "अगर अंग्रेज़ी कठिन लगे तो ऊपर वाले बटन से ऐप को हिन्दी में कर लें।",
    ],
  },
  CONFUSED: {
    name: "Confused between two answers",
    nameHi: "दो विकल्पों में उलझ गए",
    means: "You came close, but picked the wrong one out of two answers that looked right.",
    meansHi: "आप सही उत्तर के पास थे, पर दो सही दिखने वाले उत्तरों में से गलत वाला चुन लिया।",
    example: "You knew the dam is on the Narmada, but mixed up Indira Sagar and Omkareshwar.",
    exampleHi: "आपको पता था कि बाँध नर्मदा पर है, पर इंदिरा सागर और ओंकारेश्वर में उलझ गए।",
    why: "You know the topic a little, but not the small differences. Exams use look-alike answers on purpose to catch this.",
    whyHi: "आप टॉपिक थोड़ा जानते हैं, पर छोटे-छोटे अंतर नहीं। परीक्षा में जानबूझकर मिलते-जुलते विकल्प दिए जाते हैं।",
    fix: [
      "For each such question, write one line on why the right answer is right and one line on why the other is wrong.",
      "Make a short list of look-alike facts (similar names, dates, places) and revise it every few days.",
      "In the exam, cut the options you are sure are wrong first, then compare the last two carefully.",
    ],
    fixHi: [
      "ऐसे हर प्रश्न के लिए एक लाइन लिखें कि सही उत्तर क्यों सही है, और एक लाइन कि दूसरा क्यों गलत है।",
      "मिलते-जुलते तथ्यों (एक जैसे नाम, तारीख, जगह) की छोटी सूची बनाएँ और हर कुछ दिन में दोहराएँ।",
      "परीक्षा में पहले पक्के गलत विकल्प काटें, फिर बचे हुए दो विकल्पों को ध्यान से मिलाएँ।",
    ],
  },
  READING: {
    name: "Read the question wrong",
    nameHi: "प्रश्न गलत पढ़ लिया",
    means: "You could have got it right, but you read a word, a number or an option wrongly.",
    meansHi: "आप इसे सही कर सकते थे, पर कोई शब्द, संख्या या विकल्प गलत पढ़ लिया।",
    example: "The question asked which one is NOT a river, and you picked a river.",
    exampleHi: "प्रश्न पूछ रहा था कि कौन-सी नदी नहीं है, और आपने एक नदी चुन ली।",
    why: "It happens when you read too fast, or miss small words like NOT, EXCEPT or ONLY.",
    whyHi: "ऐसा बहुत तेज़ पढ़ने से, या \"नहीं\", \"को छोड़कर\", \"केवल\" जैसे छोटे शब्द छूट जाने से होता है।",
    fix: [
      "Move your pen under each word while you read.",
      "Circle words like NOT, EXCEPT, ONLY, LEAST and MOST.",
      "Read every number twice before you start working.",
      "Before you click, read the question once more and check your answer fits it.",
    ],
    fixHi: [
      "पढ़ते समय पेन को हर शब्द के नीचे चलाएँ।",
      "\"नहीं\", \"को छोड़कर\", \"केवल\", \"सबसे कम\", \"सबसे ज़्यादा\" जैसे शब्दों पर गोला बनाएँ।",
      "हल शुरू करने से पहले हर संख्या दो बार पढ़ें।",
      "क्लिक करने से पहले प्रश्न एक बार और पढ़ें और देखें कि आपका उत्तर उससे मेल खाता है।",
    ],
  },
  RUSHED: {
    name: "Answered too fast",
    nameHi: "जल्दबाज़ी में उत्तर दिया",
    means: "You knew the answer, but you clicked without checking.",
    meansHi: "आपको उत्तर आता था, पर बिना जाँचे क्लिक कर दिया।",
    example: "You knew 15 × 12 = 180, but clicked 160 because it looked close.",
    exampleHi: "आपको पता था कि 15 × 12 = 180 है, पर 160 पास का लगा तो उसी पर क्लिक कर दिया।",
    why: "Fear of running out of time makes us hurry. But a quick wrong answer still gets 0 marks.",
    whyHi: "समय खत्म होने के डर से हम जल्दी करते हैं। पर जल्दी में दिया गया गलत उत्तर भी 0 अंक ही लाता है।",
    fix: [
      "Take 5 more seconds to check before you click.",
      "Look at your answer once more and ask: does it make sense?",
      "Speed comes from practice, not from skipping the check.",
    ],
    fixHi: [
      "क्लिक करने से पहले 5 सेकंड रुककर जाँच लें।",
      "उत्तर को एक बार और देखें और सोचें: क्या यह सही लगता है?",
      "तेज़ी अभ्यास से आती है, जाँच छोड़ने से नहीं।",
    ],
  },
  CALCULATION: {
    name: "Mistake in calculation",
    nameHi: "गणना (हिसाब) में गलती",
    means: "Your method was right, but a small mistake in the working gave the wrong answer.",
    meansHi: "आपका तरीका सही था, पर हिसाब में छोटी-सी गलती से उत्तर गलत हो गया।",
    example: "You set up 25% of 480 correctly, but wrote 480 ÷ 4 = 110 instead of 120.",
    exampleHi: "आपने 480 का 25% सही तरीके से लगाया, पर 480 ÷ 4 = 120 की जगह 110 लिख दिया।",
    why: "Doing steps in your head, or skipping steps, causes small slips.",
    whyHi: "स्टेप मन में करने से, या स्टेप छोड़ देने से ऐसी छोटी गलतियाँ होती हैं।",
    fix: [
      "Write every step on rough paper, even easy ones.",
      "Check that your answer makes sense and matches one of the options.",
      "Practise tables up to 20, squares up to 30 and common percentages for 10 minutes every day.",
    ],
    fixHi: [
      "हर स्टेप रफ़ पेपर पर लिखें, आसान स्टेप भी।",
      "देखें कि उत्तर सही लगता है और किसी विकल्प से मिलता है।",
      "रोज़ 10 मिनट 20 तक के पहाड़े, 30 तक के वर्ग और आम प्रतिशत का अभ्यास करें।",
    ],
  },
  FORGOT: {
    name: "Forgot the fact or formula",
    nameHi: "तथ्य या सूत्र भूल गए",
    means: "You had learned it before, but could not remember it in the test.",
    meansHi: "आपने इसे पहले पढ़ा था, पर टेस्ट में याद नहीं आया।",
    example: "You had read that the area of a circle is πr², but in the test you could not recall it.",
    exampleHi: "आपने पढ़ा था कि वृत्त का क्षेत्रफल πr² होता है, पर टेस्ट में याद नहीं आया।",
    why: "We forget what we do not revise. Most facts fade in a few days if we don't look at them again.",
    whyHi: "जो दोहराते नहीं, वह भूल जाते हैं। ज़्यादातर तथ्य कुछ ही दिनों में धुँधले हो जाते हैं।",
    fix: [
      "Write these facts and formulas on one page (your \"revision page\").",
      "Read that page every 2 to 3 days. Say each fact aloud once.",
      "Your next practice test will ask these again, to check they stay in your memory.",
    ],
    fixHi: [
      "ये तथ्य और सूत्र एक पेज पर लिखें (आपका \"रिवीज़न पेज\")।",
      "उस पेज को हर 2-3 दिन में पढ़ें। हर तथ्य एक बार बोलकर पढ़ें।",
      "आपका अगला प्रैक्टिस टेस्ट इन्हें फिर पूछेगा, ताकि पक्का हो कि ये याद रहें।",
    ],
  },
  GUESSED: {
    name: "Guessed the answer",
    nameHi: "अंदाज़े से उत्तर दिया",
    means: "You did not know the answer and picked one by luck.",
    meansHi: "आपको उत्तर नहीं पता था और आपने किस्मत से एक विकल्प चुन लिया।",
    why: "These topics are new to you or not studied yet.",
    whyHi: "ये टॉपिक आपके लिए नए हैं या अभी पढ़े नहीं हैं।",
    fix: [
      "Study these topics from the beginning first.",
      "Start with the topic notes, then easy practice questions.",
      "In the real exam a guess is better than a blank (no marks are cut), but in practice, learn them first.",
    ],
    fixHi: [
      "पहले ये टॉपिक शुरू से पढ़ें।",
      "टॉपिक के नोट्स से शुरू करें, फिर आसान प्रश्नों का अभ्यास करें।",
      "असली परीक्षा में खाली छोड़ने से अंदाज़ा लगाना बेहतर है (अंक नहीं कटते), पर अभ्यास में पहले इन्हें सीखें।",
    ],
  },
};

/** The app's own reading of mistakes (used for blank answers and as a second opinion). */
export const PATTERN_WORDS: Record<ErrorCategoryT, Explained> = {
  CONCEPTUAL: { name: "Topic not clear yet", nameHi: "टॉपिक अभी साफ़ नहीं", means: "The way you answered shows the basic idea of the topic is not clear yet.", meansHi: "आपके उत्तर से लगता है कि टॉपिक की मूल बात अभी साफ़ नहीं है।", why: "Your answer matched a common wrong method, the kind people use when the idea is not fully understood.", whyHi: "आपका उत्तर एक आम गलत तरीके से मेल खाता है, जो तब होता है जब बात पूरी समझ न आई हो।", fix: ["Go back to the topic notes and learn the method step by step."], fixHi: ["टॉपिक के नोट्स पर वापस जाएँ और तरीका स्टेप-बाय-स्टेप सीखें।"] },
  KNOWLEDGE_GAP: { name: "Fact not known or forgotten", nameHi: "तथ्य पता नहीं या भूल गए", means: "You did not know or did not remember a fact.", meansHi: "कोई तथ्य आपको पता नहीं था या याद नहीं रहा।", why: "Facts need regular revision, or they are forgotten.", whyHi: "तथ्यों को बार-बार दोहराना पड़ता है, नहीं तो वे भूल जाते हैं।", fix: ["Make a short list of these facts and revise it every few days."], fixHi: ["इन तथ्यों की छोटी सूची बनाएँ और हर कुछ दिन में दोहराएँ।"] },
  CALCULATION: { name: "Small mistake in working", nameHi: "हिसाब में छोटी गलती", means: "The method looks right, but the working went wrong.", meansHi: "तरीका सही लगता है, पर हिसाब में गलती हुई।", why: "Your answer was close to the right one, which usually means a small slip.", whyHi: "आपका उत्तर सही उत्तर के बहुत पास था, यानी छोटी-सी चूक हुई।", fix: ["Write all steps on paper and check your answer once."], fixHi: ["सारे स्टेप कागज़ पर लिखें और उत्तर एक बार जाँचें।"] },
  MISREAD: { name: "Question read wrongly", nameHi: "प्रश्न गलत पढ़ा", means: "You may have read the question or a number wrongly.", meansHi: "शायद आपने प्रश्न या कोई संख्या गलत पढ़ी।", why: "Your answer fits a different question from the one that was asked.", whyHi: "आपका उत्तर किसी दूसरे प्रश्न का सही उत्तर है, जो पूछा ही नहीं गया था।", fix: ["Read slowly and circle what the question asks for."], fixHi: ["धीरे पढ़ें और जो पूछा गया है उस पर गोला बनाएँ।"] },
  RULE_MISAPPLICATION: { name: "Rule used the wrong way", nameHi: "नियम गलत तरीके से लगाया", means: "You knew the rule, but used it in the wrong way.", meansHi: "आपको नियम पता था, पर उसे गलत तरीके से लगाया।", why: "Your answer matched a common slip, like forgetting to add 1 or turning left instead of right.", whyHi: "आपका उत्तर एक आम चूक से मेल खाता है, जैसे 1 जोड़ना भूल जाना या दाएँ की जगह बाएँ मुड़ना।", fix: ["Practise a few questions of this type and check each step against the rule."], fixHi: ["इस तरह के कुछ प्रश्न हल करें और हर स्टेप को नियम से मिलाएँ।"] },
  GUESSING: { name: "Guess", nameHi: "अंदाज़ा", means: "It looks like you guessed.", meansHi: "लगता है आपने अंदाज़ा लगाया।", why: "You answered very quickly on a question that needs more time, or changed the answer many times.", whyHi: "आपने ज़्यादा समय वाले प्रश्न का उत्तर बहुत जल्दी दिया, या उत्तर कई बार बदला।", fix: ["Study this topic before the next test."], fixHi: ["अगले टेस्ट से पहले यह टॉपिक पढ़ें।"] },
  RUSHED: { name: "Hurried", nameHi: "जल्दबाज़ी", means: "You may have answered too quickly.", meansHi: "शायद आपने बहुत जल्दी उत्तर दिया।", why: "You spent much less time than this question needs.", whyHi: "इस प्रश्न को जितना समय चाहिए, आपने उससे बहुत कम समय दिया।", fix: ["Slow down a little and check before you click."], fixHi: ["थोड़ा धीरे चलें और क्लिक से पहले जाँच लें।"] },
  TIME_MANAGEMENT: { name: "Ran out of time or left it", nameHi: "समय कम पड़ा या छोड़ दिया", means: "You did not answer, or spent too long on it.", meansHi: "आपने उत्तर नहीं दिया, या इस पर बहुत ज़्यादा समय लगा दिया।", why: "Too much time was used on other questions, or this one was skipped.", whyHi: "दूसरे प्रश्नों पर बहुत समय लग गया, या यह प्रश्न छोड़ दिया गया।", fix: ["Don't get stuck on one question. Mark it, move on, and come back later."], fixHi: ["एक प्रश्न पर अटकें नहीं। उसे मार्क करें, आगे बढ़ें, और बाद में लौटें।"] },
  UNCLASSIFIED: { name: "Reason not clear", nameHi: "कारण साफ़ नहीं", means: "The app could not tell why this went wrong.", meansHi: "ऐप यह नहीं बता पाया कि यह क्यों गलत हुआ।", why: "There was not enough information from this one answer.", whyHi: "इस एक उत्तर से पर्याप्त जानकारी नहीं मिली।", fix: ["Read the explanation for this question."], fixHi: ["इस प्रश्न का हल पढ़ें।"] },
};

/** "recurring" = seen again and again; "possible" = seen a little, not sure yet. */
export function patternStrength(status: string, lang: Lang = "EN") {
  const hi = lang === "HI";
  return status === "recurring"
    ? { text: hi ? "बार-बार हो रहा है" : "Happens again and again", tone: "red" as const }
    : { text: hi ? "थोड़ा दिखा, अभी पक्का नहीं" : "Seen a little, not sure yet", tone: "gray" as const };
}

/** Simple verdict for a score. These are study bands, not official cut-offs. */
export function scoreVerdict(percentage: number, lang: Lang = "EN"): { title: string; line: string; tone: "red" | "amber" | "blue" | "green" } {
  const hi = lang === "HI";
  if (percentage < 40)
    return hi
      ? { title: "चलिए, नींव मज़बूत करें", line: "कई प्रश्न आपको कठिन लगे। कोई बात नहीं, हर कोई कहीं से शुरू करता है। कमज़ोर टॉपिक को छोटे-छोटे कदमों में पढ़ें, आप ज़रूर सुधरेंगे।", tone: "red" }
      : { title: "Let's build your base", line: "Many questions were hard for you. That is okay, everyone starts somewhere. Practise your weak topics in small steps and you will improve.", tone: "red" };
  if (percentage < 60)
    return hi
      ? { title: "आप सही रास्ते पर हैं", line: "आपको बहुत कुछ आता है। आपके ज़्यादातर अंक कुछ ही टॉपिक में कट रहे हैं। पहले उन्हें ठीक करें, अंक जल्दी बढ़ेंगे।", tone: "amber" }
      : { title: "You are on the way", line: "You know many things. Most of your marks are lost in only a few topics. Fix those first and your score will go up quickly.", tone: "amber" };
  if (percentage < 75)
    return hi
      ? { title: "अच्छा काम, जारी रखें", line: "आप अच्छा कर रहे हैं। अब छोटी-छोटी भूलें कम करें और गति पर काम करें।", tone: "blue" }
      : { title: "Good work, keep going", line: "You are doing well. Now cut down silly mistakes and work on speed.", tone: "blue" };
  return hi
    ? { title: "बहुत अच्छे अंक", line: "आप मज़बूत हैं। समय के साथ पूरे टेस्ट देते रहें ताकि परीक्षा के लिए तैयार रहें।", tone: "green" }
    : { title: "Very good score", line: "You are strong. Keep taking full tests on time so you stay ready for the exam.", tone: "green" };
}

/** Plain words for the speed boxes. */
export const SPEED_WORDS = {
  fastRight: { name: "Fast and right", nameHi: "तेज़ और सही", means: "You know these well.", meansHi: "ये आपको अच्छी तरह आते हैं।", why: "These topics are strong for you.", whyHi: "ये टॉपिक आपके मज़बूत हैं।", fix: "Keep revising them now and then so they stay strong.", fixHi: "इन्हें बीच-बीच में दोहराते रहें ताकि मज़बूत बने रहें।" },
  slowRight: { name: "Right, but slow", nameHi: "सही, पर धीरे", means: "You got them right, but took more time than needed.", meansHi: "उत्तर सही थे, पर ज़रूरत से ज़्यादा समय लगा।", why: "You may be using a long method, or you are not fully sure yet.", whyHi: "शायद आप लंबा तरीका अपना रहे हैं, या अभी पूरी तरह पक्का नहीं हैं।", fix: "Learn short methods and practise these with a timer. Time saved here can be used for other questions.", fixHi: "छोटे तरीके (शॉर्ट ट्रिक) सीखें और टाइमर लगाकर अभ्यास करें। यहाँ बचा समय दूसरे प्रश्नों में काम आएगा।" },
  fastWrong: { name: "Fast, but wrong", nameHi: "तेज़, पर गलत", means: "You answered quickly, but got them wrong.", meansHi: "आपने जल्दी उत्तर दिया, पर गलत हुआ।", why: "Hurrying, or reading the question too quickly.", whyHi: "जल्दबाज़ी, या प्रश्न बहुत तेज़ पढ़ना।", fix: "Slow down a little. Read the question again before you click.", fixHi: "थोड़ा धीरे चलें। क्लिक से पहले प्रश्न दोबारा पढ़ें।" },
  slowWrong: { name: "Slow and wrong", nameHi: "धीरे और गलत", means: "You took a long time and still got them wrong.", meansHi: "बहुत समय लगाया, फिर भी गलत हुआ।", why: "The topic is not clear to you yet, so you were stuck.", whyHi: "टॉपिक अभी साफ़ नहीं है, इसलिए आप अटक गए।", fix: "Study these topics again first. Work on speed only after you understand them.", fixHi: "पहले ये टॉपिक दोबारा पढ़ें। समझ आने के बाद ही गति पर काम करें।" },
} as const;

export type SpeedKey = keyof typeof SPEED_WORDS;

/** How strong a subject or topic is, from its accuracy (0–1). */
export function strengthWord(accuracy: number | null | undefined, lang: Lang = "EN"): { text: string; tone: "green" | "blue" | "amber" | "red" | "gray" } {
  const hi = lang === "HI";
  if (accuracy === null || accuracy === undefined) return { text: hi ? "उत्तर नहीं दिया" : "Not answered", tone: "gray" };
  if (accuracy >= 0.75) return { text: hi ? "मज़बूत" : "Strong", tone: "green" };
  if (accuracy >= 0.5) return { text: hi ? "ठीक-ठाक" : "Okay", tone: "blue" };
  if (accuracy >= 0.3) return { text: hi ? "मेहनत चाहिए" : "Needs work", tone: "amber" };
  return { text: hi ? "कमज़ोर" : "Weak", tone: "red" };
}

/** Why the app picked the questions in a test, in plain words. */
export const SLOT_WORDS: Record<string, { en: string; hi: string }> = {
  REMEDIATION: { en: "From your weak topics", hi: "आपके कमज़ोर टॉपिक से" },
  REPEATED_ERRORS: { en: "Mistakes you keep making", hi: "जो गलतियाँ आप बार-बार करते हैं" },
  SPEED_ACCURACY: { en: "To improve your speed", hi: "आपकी गति बढ़ाने के लिए" },
  CONFIRMATION: { en: "To check if you have improved", hi: "यह देखने के लिए कि सुधार हुआ या नहीं" },
  SPACED_REVISION: { en: "Revision, so you don't forget", hi: "दोहराने के लिए, ताकि आप भूलें नहीं" },
  MAINTENANCE: { en: "To keep strong topics strong", hi: "मज़बूत टॉपिक को मज़बूत रखने के लिए" },
  COVERAGE: { en: "To cover the whole syllabus", hi: "पूरा सिलेबस कवर करने के लिए" },
  FALLBACK: { en: "Extra questions (not enough in the question bank)", hi: "अतिरिक्त प्रश्न (प्रश्न बैंक में कम थे)" },
  MISTAKE_RETEST: { en: "Questions you got wrong before", hi: "जो प्रश्न पहले गलत हुए थे" },
};

/** "How to do it" steps for each kind of to-do item, so a student knows exactly what to do. */
export const TODO_HOW: Record<string, { en: string[]; hi: string[] }> = {
  REVIEW_CONCEPT: {
    en: ["Open the topic and read the notes slowly.", "Write the main rule or formula in your notebook.", "Then do 5 easy practice questions on it."],
    hi: ["टॉपिक खोलें और नोट्स धीरे-धीरे पढ़ें।", "मुख्य नियम या सूत्र अपनी कॉपी में लिखें।", "फिर इस पर 5 आसान प्रश्न हल करें।"],
  },
  TARGETED_PRACTICE: {
    en: ["Open topic practice for this topic.", "Answer one question at a time and read the explanation after each one.", "Move to harder questions only when most easy ones are right."],
    hi: ["इस टॉपिक की टॉपिक प्रैक्टिस खोलें।", "एक-एक प्रश्न हल करें और हर प्रश्न के बाद उसका हल पढ़ें।", "जब ज़्यादातर आसान प्रश्न सही होने लगें, तभी कठिन प्रश्नों पर जाएँ।"],
  },
  REASSESS: {
    en: ["Do a short practice on this topic.", "If you get many wrong, read the notes again."],
    hi: ["इस टॉपिक पर छोटी प्रैक्टिस करें।", "अगर कई गलत हों, तो नोट्स दोबारा पढ़ें।"],
  },
  RETRY_SIMILAR: {
    en: ["Open \"Practise old mistakes\" and read the explanations of your wrong answers.", "Then try new questions on the same things and see if you get them right now."],
    hi: ["\"पुरानी गलतियों का अभ्यास\" खोलें और अपने गलत उत्तरों के हल पढ़ें।", "फिर उसी चीज़ पर नए प्रश्न हल करें और देखें कि अब सही होते हैं या नहीं।"],
  },
  TIMED_DRILL: {
    en: ["Practise this topic with a timer.", "Learn the short method from the explanations.", "Try to finish each question within its fair time."],
    hi: ["टाइमर लगाकर इस टॉपिक का अभ्यास करें।", "हल में दिया छोटा तरीका सीखें।", "हर प्रश्न को उसके सही समय में पूरा करने की कोशिश करें।"],
  },
  REVISE: {
    en: ["Answer a few questions on this topic without looking at notes.", "If you get them right, it means you have really learned it."],
    hi: ["बिना नोट्स देखे इस टॉपिक के कुछ प्रश्न हल करें।", "अगर सही हो जाएँ, तो इसका मतलब है आपने इसे सच में सीख लिया है।"],
  },
  MIXED_ASSESSMENT: {
    en: ["Start the test when you have 30 to 40 quiet minutes.", "Answer every question; don't leave any blank."],
    hi: ["जब आपके पास 30-40 मिनट शांत समय हो, तब टेस्ट शुरू करें।", "हर प्रश्न का उत्तर दें; कोई भी खाली न छोड़ें।"],
  },
  DIAGNOSTIC: {
    en: ["Start the starting test when you have about an hour of quiet time.", "Answer every question you can."],
    hi: ["जब लगभग एक घंटे का शांत समय हो, तब शुरुआती टेस्ट शुरू करें।", "जितने प्रश्न हो सकें, सबके उत्तर दें।"],
  },
  RETEST_MISTAKES: {
    en: ["Start your next practice test.", "Your old wrong questions will come again. Try to get them right this time."],
    hi: ["अपना अगला प्रैक्टिस टेस्ट शुरू करें।", "आपके पुराने गलत प्रश्न फिर आएँगे। इस बार इन्हें सही करने की कोशिश करें।"],
  },
  FIX_ERROR_TYPE: { en: [], hi: [] },
};

/** Steps for a to-do item: the advice for a mistake type, or the general steps for its kind. */
export function howSteps(kind: string, nodeId: string | null, lang: Lang): string[] {
  if (kind === "FIX_ERROR_TYPE" && nodeId && nodeId in MISTAKE_WORDS) {
    const w = MISTAKE_WORDS[nodeId as StudentErrorTypeT];
    return lang === "HI" ? w.fixHi : w.fix;
  }
  const t = TODO_HOW[kind];
  return t ? (lang === "HI" ? t.hi : t.en) : [];
}

/** Title and reason of a stored to-do item in the chosen language (older items have English only). */
export function recText(r: { title: string; reason: string; titleHi?: string | null; reasonHi?: string | null }, lang: Lang) {
  return lang === "HI" ? { title: r.titleHi || r.title, reason: r.reasonHi || r.reason } : { title: r.title, reason: r.reason };
}

/** One speed box in the chosen language. */
export function speedIn(k: SpeedKey, lang: Lang) {
  const w = SPEED_WORDS[k];
  return lang === "HI" ? { name: w.nameHi, means: w.meansHi, why: w.whyHi, fix: w.fixHi } : { name: w.name, means: w.means, why: w.why, fix: w.fix };
}
