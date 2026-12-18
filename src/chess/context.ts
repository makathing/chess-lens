/**
 * All chess knowledge the report leans on, in one place: glossary terms, and the fixed advice tied to
 * each kind of finding. Advice is general chess teaching, never invented per player.
 */
export const GLOSSARY = {
  "back rank": "The row your pieces start on: rank 1 for White, rank 8 for Black. Boards here are drawn from your side, so it’s always the bottom row.",
  "back-rank mate": "Checkmate against a king trapped on its own back rank, usually by its own pawns in front of it, delivered by a rook or queen along the rank.",
  luft: "German for “air”: a pawn move (often h3 or g3, …h6 or …g6) that gives a castled king an escape square off the back rank.",
  castling: "Moving the king two squares toward a rook, and the rook over it, in one move. O-O is kingside, O-O-O queenside. It tucks the king away and brings a rook to the centre.",
  "time trouble": "Having very little time left. Here it means your clock fell below 10% of its starting time at some point in the game.",
  flag: "To lose on time. Your clock’s “flag” falls when it reaches zero.",
  material: "The value of the pieces on the board, counted in pawns: pawn 1, knight 3, bishop 3, rook 5, queen 9.",
  score: "Wins plus half your draws, as a share of games. 50% means you win as often as you lose.",
  repertoire: "The openings you choose to play, as White and against each first move as Black.",
  promotion: "A pawn reaching the far rank turns into another piece, almost always a queen.",
  "opening tree": "Every game starts from the same position and branches with each move. The tree shows which branches you reach and how they go for you.",
} as const;
export type Term = keyof typeof GLOSSARY;

export const ADVICE = {
  backRank: {
    context:
      "Most of these mates land on your back rank with the king still sitting where it castled. That is the classic back-rank mate: pawns in front of the king block its escape, and one rook or queen on the rank finishes it.",
    tryThis: "Once the opening is over and the position is calm, spend a move on luft (h3 or g3; …h6 or …g6 as Black), and check for rook or queen checks on your back rank before every capture.",
  },
  clock: {
    context:
      "In blitz the clock is part of the position. Once you’re below a tenth of your time you are moving on instinct, and the result follows the clock more than the board.",
    tryThis: "Play the first moves of your main openings quickly from memory, and give yourself a budget: about half your time should be left by move 20.",
  },
  flagging: {
    context: "Losing on time means the position was still playable. These are points the board didn’t take from you; the clock did.",
    tryThis: "When you’re short of time, switch to simple, safe moves and recaptures instead of searching for the best one, and use premoves in obvious sequences.",
  },
  weakLine: {
    context: "A line you face often but score badly in costs more than a rare disaster. Fixing your most common weak branch moves your overall score the most.",
    tryThis: "Open this branch in the explorer, replay three of your losses in it, and look for the move where your plan stopped working.",
  },
  strongLine: {
    context: "This is the part of your repertoire that already works. Steering more games toward it is the cheapest rating you can gain.",
    tryThis: "Look for ways to reach this line more often, and learn its main sidelines so opponents can’t avoid it easily.",
  },
  colour: {
    context: "White moves first, so most players score a little better with White. A big gap usually points to the Black repertoire rather than to skill.",
    tryThis: "Compare your Black replies in the explorer: one reliable answer to 1.e4 and one to 1.d4 closes most of this gap.",
  },
  tilt: {
    context: "Tilt is playing worse after losses or in long sessions. A score that drops late in a session is the usual sign of it.",
    tryThis: "Set a stop rule, such as two losses in a row or ten games, and come back fresh.",
  },
  noTilt: {
    context: "Your results hold up deep into a session. Long sessions aren’t costing you points.",
    tryThis: "Nothing to fix here. If anything, longer sessions are a fine way for you to practise.",
  },
  early: {
    context: "Losing 3 points of material in the opening usually comes from one missed tactic: a piece left hanging, a fork, or a pin. Blitz players rarely recover from it.",
    tryThis: "Before every move in the first 15, ask one question: what does my opponent’s last move attack? Then check your move doesn’t leave a piece undefended.",
  },
  castling: {
    context: "Games where you never castle leave the king in the centre, where open files and checks arrive fastest.",
    tryThis: "In open positions aim to castle within the first ten moves unless the queens are off the board.",
  },
} as const;
export type AdviceKey = keyof typeof ADVICE;
