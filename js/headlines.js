// News items tied to current metrics so players see what is at risk
function generateHeadlines() {
  const h = [];
  const year = 2025 + (state.turn - 1);

  if (state.gdp >= 75) h.push('Economic Growth Soars — Treadmill Attracts Record Investment');
  else if (state.gdp >= 55) h.push('Economy Grows For Third Consecutive Year');
  else if (state.gdp < 30)  h.push('Economic Crisis Deepens As Investment Flees');
  else if (state.gdp < 45)  h.push('Growth Slows — Mixed Economic Signals');
  else                       h.push('Moderate Growth As Consumer Spending Holds');

  if (state.ecology < 15)   h.push('River Pollution At Critical Level — Ecosystems Near Collapse');
  else if (state.ecology < 30) h.push('River Pollution Increasing — Downstream Communities At Risk');
  else if (state.ecology < 45) h.push('Pollution Reports Spark Concern Nationwide');
  else if (state.ecology >= 70) h.push('Water Quality Improves — Regional Award For Treadmill');

  if (state.equity < 20)    h.push('Watchdog: One District Bears Most Industrial Burden');
  else if (state.equity < 35) h.push('Inequality Index Reaches Historic High');
  else if (state.equity >= 65) h.push('Treadmill Cited As Model For Equitable Development');

  if (state.poor < 25) h.push('Community Protests Rising — Low-Income Unrest');
  else if (state.poor < 40) h.push('Low-Income Satisfaction Falling — Tension Mounts');
  else if (state.poor >= 70) h.push('Low-Income Reports Highest Satisfaction In Years');

  if (state.rich < 25) h.push('High-Income Backers Withdraw Support — Crisis Looming');
  else if (state.rich < 40) h.push('High-Income Satisfaction Declining');
  else if (state.rich >= 70) h.push('High-Income Confidence In Government Rises');

  if (state.factoryLocations.length >= 5) h.push('Industrialization Transforms Treadmill\'s Landscape');
  if (state.factoryLocations.length >= 3) h.push('Factory Expansion Continues As Corporate Lobbying Intensifies');

  if (state.corporatePressure >= 2) h.push('Industry Groups Threaten To Relocate Unless Regulations Ease');

  h.push(`${year} — Treadmill Enters Year ${state.turn} Of Your Administration`);

  return h;
}
