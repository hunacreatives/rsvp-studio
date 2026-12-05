import type { TemplateProps } from "../../engine/registry";
import type { BaseTemplateSettings } from "../../presentation/types";
import { ChristmasInvite } from "../xmas-shared/ChristmasInvite";
import { LOOKS } from "../xmas-shared/looks";

// Office desk: the paper theatre at night (green frame, a window onto the snowy city, a desk with
// a monitor showing a parol). The page itself is the shared Christmas invite.
export default function XmasDeskTemplate(props: TemplateProps<BaseTemplateSettings>) {
  return <ChristmasInvite look={LOOKS.desk} {...props} />;
}
