const QUOTES = {
  // ✅ VERIFIED EXACT — Gould/Pellow/Schnaiberg, p.2
  factory_general:
    '"Each round of investment weakened the employment situation for production workers and worsened environmental conditions, but it increased profits." — Interrogating The Treadmill Of Production',

  // ✅ VERIFIED EXACT — EJ Principles, Principle 2
  factory_poor:
    '"Environmental Justice demands that public policy be based on mutual respect and justice for all peoples, free from any form of discrimination or bias." — The Principles of Environmental Justice',

  // ✅ FIXED (restored "the nature of" and "and/or") — Gould/Pellow/Schnaiberg, p.7
  factory_refused:
    '"Nonelite treadmill participants alter the nature of social system–ecosystem interactions through pressuring private capital and/or state decision makers to make more proenvironmental decisions in production processes." — Interrogating The Treadmill Of Production',

  // ⚠️ UNVERIFIABLE — Cronon PDF is image-only, no extractable text. Verify manually.
  wilderness:
    '"Far from being the one place on Earth that stands apart from humanity, wilderness is quite profoundly a human creation." — The Trouble with Wilderness; Or, Getting Back to the Wrong Nature',

  // ✅ FIXED — replaced fabricated quote with verified text from Huambachano p.5
  indigenous:
    '"Enacting Indigenous food sovereignty is vital for Quechua and Maori because it reaffirms their rights to self-determination and their responsibilities with the natural world and all relations." — Indigenous Food Sovereignty',

  // ✅ FIXED — replaced fabricated quote with verified text from Jorgenson et al. p.2
  military:
    '"Theorization and macro-comparative research on the environmental impacts of militarism are non-existent in the social sciences." — Militarization and the Environment',

  // ✅ FIXED — restored exact sentence; "treadmill of production" was not the subject in original
  automation:
    '"The nature of capital investment led to higher and higher levels of demand for natural resources for a given level of social welfare (including wages and social expenditures)." — Interrogating The Treadmill Of Production',

  // ✅ FIXED — replaced fabricated quote with verified text from Gould/Pellow/Schnaiberg p.7
  labor:
    '"Producer decisions are influenced by the regulations imposed by the state and by negotiations with their labor forces." — Interrogating The Treadmill Of Production',

  // ✅ FIXED — replaced fabricated quote with verified text from Gould/Pellow/Schnaiberg p.7
  corporate_tax:
    '"Decisions that determine producers\' access to natural resource inputs and to ecosystem waste sinks arise from a stratified and politicized society driven largely by producers\' access to capital, labor [and] producers\' assessment of potential liability, marketability, and profitability." — Interrogating The Treadmill Of Production',

  // ✅ VERIFIED EXACT — EJ Principles, Principle 6
  toxic_waste:
    '"Environmental Justice demands the cessation of the production of all toxins, hazardous wastes, and radioactive materials, and that all past and current producers be held strictly accountable to the people for detoxification and the containment at the point of production." — The Principles of Environmental Justice',

  // ✅ FIXED — replaced fabricated quote with verified text from Gould/Pellow/Schnaiberg p.4
  green_energy:
    '"It is our assessment that the empirical history of the period from 1976 to 2004 is one in which the treadmill has only occasionally been slowed." — Interrogating The Treadmill Of Production',

  // ✅ FIXED — replaced fabricated quote with verified text from Huambachano abstract
  food_sovereignty:
    '"Food can play a fundamental role in asserting collective self-determination, for moving beyond colonial approaches to food, and ultimately for pursuing environmental justice." — Indigenous Food Sovereignty',

  // ✅ VERIFIED EXACT — EJ Principles, Principle 5
  equity_win:
    '"Environmental Justice affirms the fundamental right to political, economic, cultural and environmental self-determination of all peoples." — The Principles of Environmental Justice',

  // ✅ FIXED — replaced fabricated Schnaiberg (1980) attribution with verified text from Gould/Pellow/Schnaiberg p.4
  treadmill_tick:
    '"Rather than the treadmill expanding linearly over this period, it has expanded exponentially." — Interrogating The Treadmill Of Production',

};