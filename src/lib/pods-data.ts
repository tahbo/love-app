export const POD_PROMPTS: string[] = [
  "If we couldn't see each other for a month, what would make you fall for someone's voice and words?",
  "What is one non-negotiable value you carry into every relationship?",
  "Describe your ideal slow Sunday morning with your future partner.",
  "What did your last relationship teach you about what you actually need?",
  "When life gets stressful, do you need space to process or someone right beside you?",
  "What is a small, ordinary thing someone does that instantly makes you feel loved?",
  "Are you more of a 'plan the whole itinerary' person or a 'book the flight and figure it out' person?",
  "What does 'home' feel like to you — a place, a routine, or a person?",
  "What's a fear about opening up that you rarely admit on a first date?",
  "Ten years from now, what kind of life are we building in our city — or somewhere new?",
  "What's the most spontaneous thing you've ever done, and would you do it again?",
  "How do you handle conflict when two people who care deeply disagree?",
  "What's something you're genuinely proud of that has nothing to do with your job?",
  "If we walked through the golden doors right now, what's the first thing you'd want to say to me?",
];

export interface PracticePersona {
  id: string;
  firstName: string;
  age: number;
  city: string;
  style: "warm" | "playful" | "deep";
  openers: string[];
  repliesByTopic: { keywords: string[]; reply: string }[];
  fallbackReplies: string[];
  proposalLine: string;
}

export const PRACTICE_PERSONAS: PracticePersona[] = [
  {
    id: "persona-maya",
    firstName: "Maya",
    age: 27,
    city: "Chicago",
    style: "warm",
    openers: [
      "Okay, this opaque wall is wild — hi! I love that all I know right now is your name, age, and city. How are you feeling in your pod?",
    ],
    repliesByTopic: [
      {
        keywords: ["sunday", "morning", "coffee", "breakfast", "chill"],
        reply:
          "Yes! Slow coffee, music playing in the kitchen, zero alarms, and nowhere to rush. Honestly that tells me so much about someone's energy.",
      },
      {
        keywords: ["trust", "honest", "loyal", "communicate", "respect", "family"],
        reply:
          "That hits home. Without real honesty and emotional safety, nothing else lasts. I'd rather have one uncomfortable, real conversation than ten polite ones.",
      },
      {
        keywords: ["travel", "city", "move", "home", "future"],
        reply:
          "I love that vision. Home to me is less about the zip code and more about feeling completely yourself when you walk through the door.",
      },
      {
        keywords: ["nervous", "weird", "blind", "wall", "pod", "look"],
        reply:
          "Right? Normally we judge in two seconds off a photo. Here, it actually feels refreshing to just listen and be listened to.",
      },
    ],
    fallbackReplies: [
      "I really appreciate how thoughtful your answer is. What made you decide to try a blind pod date?",
      "Tell me more about that — I feel like there's a good story behind it.",
      "I'm smiling behind this wall right now. Do you think you fall faster for humor or for deep conversation?",
      "Honestly, that's such a green flag. Shall we pull another Pod Question or keep going on this?",
    ],
    proposalLine:
      "I don't know what you look like, and for the first time I genuinely don't care — I want to meet you on the other side of these doors.",
  },
  {
    id: "persona-leo",
    firstName: "Leo",
    age: 29,
    city: "Austin",
    style: "playful",
    openers: [
      "Testing, testing... can you hear me through the wall? Hi from across the pod! Ready to skip the small talk?",
    ],
    repliesByTopic: [
      {
        keywords: ["music", "food", "cook", "dinner", "tacos", "coffee"],
        reply:
          "Okay, crucial compatibility check: I cook way too much when I'm excited, so you'd never go hungry. What's your comfort meal?",
      },
      {
        keywords: ["laugh", "humor", "funny", "fun", "spontaneous", "adventure"],
        reply:
          "100%. Life throws enough curveballs — you need someone who can laugh in the middle of a rainy-day detour.",
      },
      {
        keywords: ["love", "value", "honest", "kind", "support", "loyalty"],
        reply:
          "Couldn't agree more. Showing up consistently, even on boring Tuesdays, beats grand gestures every single time.",
      },
    ],
    fallbackReplies: [
      "Wait, I love that answer. Okay, your turn to ask me anything — no filter behind the wall.",
      "Not gonna lie, it's weirdly easy talking to you without all the usual dating-app noise.",
      "I'm jotting that down in my little gold notebook right now. What's something that always gives you energy?",
      "If we make it to the reveal, I'm bringing the terrible jokes in person too — fair warning.",
    ],
    proposalLine:
      "You've officially made this whole experiment real for me. I'm choosing you — ready to walk through the golden doors?",
  },
  {
    id: "persona-sienna",
    firstName: "Sienna",
    age: 26,
    city: "New York",
    style: "deep",
    openers: [
      "Hey there! Sitting here with my gold goblet in the pod. No photos, no distractions — just us. What's on your mind today?",
    ],
    repliesByTopic: [
      {
        keywords: ["fear", "afraid", "vulnerable", "open", "past", "hurt"],
        reply:
          "Thank you for sharing that honestly. Being brave enough to be seen before you're even seen physically takes real courage.",
      },
      {
        keywords: ["work", "passion", "dream", "art", "create", "build"],
        reply:
          "I love hearing people talk about what lights them up. You can literally feel the shift in someone's voice when they care about something.",
      },
      {
        keywords: ["city", "new york", "noise", "peace", "home"],
        reply:
          "Finding quiet with the right person in the middle of a loud city is honestly the best feeling in the world.",
      },
    ],
    fallbackReplies: [
      "That's such an intentional way to look at it. Do you usually trust your gut right away with people?",
      "I feel like we skipped straight past the surface stuff, and I'm really glad we did.",
      "What's something you wish more people asked you on a first date?",
      "Listening to you makes me forget there's even a wall between us.",
    ],
    proposalLine:
      "Connection like this doesn't happen by accident. I'd love to see your face on the other side of the wall.",
  },
];

export function pickPracticeReply(
  persona: PracticePersona,
  userText: string,
  turnCount: number
): string {
  const lower = userText.toLowerCase();
  for (const bucket of persona.repliesByTopic) {
    if (bucket.keywords.some((kw) => lower.includes(kw))) {
      return bucket.reply;
    }
  }
  return persona.fallbackReplies[turnCount % persona.fallbackReplies.length];
}
