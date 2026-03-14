// News items tied to current metrics so players see what is at risk
function generateHeadlines() {
  const h = [];
  const year = 2025 + (state.turn - 1) * 5;

  if (state.gdp >= 75) h.push('ECONOMIC GROWTH SOARS — TREADMILL ATTRACTS RECORD INVESTMENT');
  else if (state.gdp >= 55) h.push('ECONOMY GROWS FOR THIRD CONSECUTIVE YEAR');
  else if (state.gdp < 30)  h.push('ECONOMIC CRISIS DEEPENS AS INVESTMENT FLEES');
  else if (state.gdp < 45)  h.push('GROWTH SLOWS — MIXED ECONOMIC SIGNALS');
  else                       h.push('MODERATE GROWTH AS CONSUMER SPENDING HOLDS');

  if (state.ecology < 15)   h.push('RIVER POLLUTION AT CRITICAL LEVEL — ECOSYSTEMS NEAR COLLAPSE');
  else if (state.ecology < 30) h.push('RIVER POLLUTION INCREASING — DOWNSTREAM COMMUNITIES AT RISK');
  else if (state.ecology < 45) h.push('POLLUTION REPORTS SPARK CONCERN NATIONWIDE');
  else if (state.ecology >= 70) h.push('WATER QUALITY IMPROVES — REGIONAL AWARD FOR TREADMILL');

  if (state.equity < 20)    h.push('WATCHDOG: ONE DISTRICT BEARS MOST INDUSTRIAL BURDEN');
  else if (state.equity < 35) h.push('INEQUALITY INDEX REACHES HISTORIC HIGH');
  else if (state.equity >= 65) h.push('TREADMILL CITED AS MODEL FOR EQUITABLE DEVELOPMENT');

  if (state.satisfactionLowIncome < 25) h.push('COMMUNITY PROTESTS RISING — LOW-INCOME UNREST');
  else if (state.satisfactionLowIncome < 40) h.push('LOW-INCOME SATISFACTION FALLING — TENSION MOUNTS');
  else if (state.satisfactionLowIncome >= 70) h.push('LOW-INCOME REPORTS HIGHEST SATISFACTION IN YEARS');

  if (state.satisfactionHighIncome < 25) h.push('HIGH-INCOME BACKERS WITHDRAW SUPPORT — CRISIS LOOMING');
  else if (state.satisfactionHighIncome < 40) h.push('HIGH-INCOME SATISFACTION DECLINING');
  else if (state.satisfactionHighIncome >= 70) h.push('HIGH-INCOME CONFIDENCE IN GOVERNMENT RISES');

  if (state.factoryLocations.length >= 5) h.push('INDUSTRIALIZATION TRANSFORMS TREADMILL\'S LANDSCAPE');
  if (state.factoryLocations.length >= 3) h.push('FACTORY EXPANSION CONTINUES AS CORPORATE LOBBYING INTENSIFIES');

  if (state.corporatePressure >= 2) h.push('INDUSTRY GROUPS THREATEN TO RELOCATE UNLESS REGULATIONS EASE');

  h.push(`${year} — TREADMILL ENTERS YEAR ${state.turn * 5} OF YOUR ADMINISTRATION`);

  return h;
}
