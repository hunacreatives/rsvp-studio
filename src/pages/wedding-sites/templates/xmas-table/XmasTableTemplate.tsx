import type { TemplateProps } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { ChristmasInvite } from "../xmas-shared/ChristmasInvite";
import { LOOKS } from "../xmas-shared/looks";

// The gift table: a Noche Buena table in the paper theatre (red frame with candy-cane posts, a green wall with two parols, ham, queso de bola, bibingka, the bowl of papers).
// The page itself is the shared Christmas invite.
export default function XmasTableTemplate(props: TemplateProps<BaseTemplateSettings>) {
  return <ChristmasInvite look={LOOKS.table} {...props} />;
}
