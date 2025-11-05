/**
 *  Temporary registry for sports and their teams, need to deciede if it's worth syncing with firebase
 *  or some other backend to make it easier to update without code changes.
 *
 *  To add more sports, update the SPORTS object with a unique key, label, and teams array.
 */

export const SPORTS = {
  f1: {
    label: "F1",
    teams: [
      "Red Bull Racing",
      "Scuderia Ferrari",
      "Mercedes-AMG Petronas",
      "McLaren F1 Team",
      "Aston Martin",
      "Alpine",
      "Williams Racing",
      "Sauber",
      "Haas F1 Team",
      "RB F1 Team",
    ],
  },
  afl: {
    label: "AFL",
    teams: null,
  },
  nfl: {
    label: "NFL",
  },
  nba: {
    label: "NBA",
  },
  f1: { label: "Formula 1" },
};
