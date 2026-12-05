import type { TemplateProps } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { ChristmasInvite } from "../xmas-shared/ChristmasInvite";
import { LOOKS } from "../xmas-shared/looks";

// Raffle night: the paper theatre's stage (navy and gold frame, plum curtains, confetti, a spotlight on the raffle drum, the prize table).
// The page itself is the shared Christmas invite.
export default function XmasRaffleTemplate(props: TemplateProps<BaseTemplateSettings>) {
  return <ChristmasInvite look={LOOKS.raffle} {...props} />;
}
