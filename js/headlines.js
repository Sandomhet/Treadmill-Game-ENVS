function generateHeadlines() {
  const h = [];
  const year = 2025 + (state.turn - 1) * 5;

  if (state.gdp >= 75) h.push('GDP SOARS — VERDANIA ATTRACTS RECORD FOREIGN INVESTMENT');
  else if (state.gdp >= 55) h.push('ECONOMY GROWS FOR THIRD CONSECUTIVE YEAR');
  else if (state.gdp < 30)  h.push('ECONOMIC CRISIS DEEPENS AS INVESTMENT FLEES');
  else                       h.push('MIXED ECONOMIC SIGNALS AS GROWTH SLOWS');

  if (state.ecology < 15)   h.push('EMERGENCY: ECOSYSTEMS AT POINT OF NO RETURN, SCIENTISTS WARN');
  else if (state.ecology < 30) h.push('RIVER CONTAMINATION LEVELS REACH CRITICAL THRESHOLD');
  else if (state.ecology < 45) h.push('POLLUTION REPORTS SPARK COMMUNITY PROTESTS NATIONWIDE');
  else if (state.ecology >= 70) h.push('VERDANIA EARNS REGIONAL ENVIRONMENTAL AWARD');

  if (state.employment < 20)  h.push('UNEMPLOYMENT CRISIS: WORKERS BLOCKADE GOVERNMENT DISTRICT');
  else if (state.employment < 35) h.push('JOB LOSSES MOUNT AS FACTORIES AUTOMATE');
  else if (state.employment >= 70) h.push('LABOR MARKET TIGHTENS — WAGES RISE FOR FIRST TIME IN DECADE');

  if (state.equity < 20)    h.push('WATCHDOG REPORT: POOR COMMUNITIES ABSORB 90% OF INDUSTRIAL POLLUTION');
  else if (state.equity < 35) h.push('INEQUALITY INDEX REACHES HISTORIC HIGH, REPORT FINDS');
  else if (state.equity >= 65) h.push('VERDANIA CITED AS MODEL FOR EQUITABLE DEVELOPMENT');

  if (state.happiness < 25)  h.push('POLLS: PUBLIC CONFIDENCE IN GOVERNMENT AT ALL-TIME LOW');
  else if (state.happiness < 40) h.push('CITIZENS REPORT DECLINING QUALITY OF LIFE IN ANNUAL SURVEY');
  else if (state.happiness >= 70) h.push('VERDANIANS REPORT HIGHEST LIFE SATISFACTION IN A DECADE');

  if (state.factoryLocations.length >= 5) h.push('INDUSTRIALIZATION TRANSFORMS VERDANIA\'S LANDSCAPE FOREVER');
  if (state.factoryLocations.length >= 3) h.push('FACTORY EXPANSION CONTINUES AS CORPORATE LOBBYING INTENSIFIES');

  if (state.corporatePressure >= 2) h.push('INDUSTRY GROUPS THREATEN TO RELOCATE UNLESS REGULATIONS EASE');

  h.push(`${year} — VERDANIA ENTERS YEAR ${state.turn * 5} OF YOUR ADMINISTRATION`);

  return h;
}
