export const exercises = [
  { id: 'hw5', label: '1 · שיפוע ומגרעת', description: 'הרצאה 6, שקופית 13 · Π₁ ו־Π₂ נתונים',
    load: async () => ({ ...await import('./isometry-k/hw5.mjs'), ...await import('./isometry-k/hw5-projections.mjs'), hasK: true }) },
  { id: 'stepped', label: '2 · גוף מדורג ותעלת זנב־יונה', description: 'הרצאה 6, שקופית 14 · Π₁ ו־Π₂ נתונים',
    load: async () => ({ ...await import('./isometry-k/stepped.mjs'), hasK: true }) },
  { id: 'bracket', label: '3 · תושבת עם צלע חיזוק', description: 'האיזומטריה נתונה · בחירת חזית והפקת שלושה מבטים',
    load: async () => ({ ...await import('./isometry-k/bracket.mjs'), givenViews: [], hasK: false }) },
];
