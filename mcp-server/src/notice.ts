/**
 * Attached to every score and report the MCP server returns. The grass model
 * is fit to one person's logged reactions and nothing here is clinically
 * tested, so no scoring output may leave without this.
 * tests/server.test.ts fails if any scoring tool omits it.
 */
export const NOT_MEDICAL_ADVICE =
  "Not medical advice. Directional estimate only: the grass score is fit to one person's logged reactions, every other allergen is modeled from climate and flora data, and none of it is clinically tested. Ask an allergist about your own sensitivities.";

/** Tools whose output is a score or a report; each must carry the notice. */
export const SCORING_TOOLS = ["get_allergy_severity", "get_composite_score", "generate_report"];

/** Tools that return lookups or links, never a score. */
export const NON_SCORING_TOOLS = ["list_cities", "list_allergens", "build_shareable_url", "get_city", "get_allergen"];
