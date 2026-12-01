// אותם חמישה שדות הוראה ואותה הפניה למקור במעבדה ובסרטון.
export function fields(step) {
  const items = [
    ['מה עושים', step.what],
    ['למה זה נדרש', step.why],
    ['מאיפה הנתון', step.source],
    ['איך יודעים מה הצעד הבא', step.next],
    ['טעות נפוצה', step.mistake, 'mistake'],
  ];
  return `<dl class="fields">${items.map(([label, value, className = '']) =>
    `<div class="${className}"><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

export function refHTML(ref) {
  return `<p class="ref"><b>${ref.replace('[מרצה]', 'מרצה:')}</b><br><span class="extra">השלמה:</span> סדר הבנייה, המחוגה על המסך והצבעים.</p>`;
}
