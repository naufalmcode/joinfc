// The 7-a-side positions as events made before the position codes still have them
export const OLD7 = ([["kiper", "Kiper", 1], ["bek", "Bek", 2], ["tengah", "Tengah", 1], ["sayap", "Sayap", 2], ["striker", "Striker", 1]] as const)
  .map(([id, name, perTeam]) => ({ id: id as string, role: id as string, name: name as string, perTeam: perTeam as number, isGoalkeeper: id === "kiper" }));
