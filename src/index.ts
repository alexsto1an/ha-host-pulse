import { HostPulseCard } from "./card/card";
import { HostPulseContainersCard } from "./card/containers";
import { HostPulseContainersEditor } from "./card/containers-editor";
import { HostPulseEditor } from "./card/editor";
import { HostPulseEventsCard } from "./card/events";
import { HostPulseEventsEditor } from "./card/events-editor";
import { HostPulseFleetCard } from "./card/fleet";
import { HostPulseFleetEditor } from "./card/fleet-editor";
import { PulseFlow } from "./card/flow";
import { HostPulseUpsCard } from "./card/ups";
import { HostPulseUpsEditor } from "./card/ups-editor";
import { PulseNumber } from "./card/number";
import {
  CARD_NAME,
  CARD_TAG,
  CONTAINERS_EDITOR_TAG,
  CONTAINERS_TAG,
  EDITOR_TAG,
  EVENTS_EDITOR_TAG,
  EVENTS_TAG,
  FLEET_EDITOR_TAG,
  FLEET_TAG,
  UPS_EDITOR_TAG,
  UPS_TAG,
} from "./const";
import { announce } from "./ha/announce";
import { defineOnce } from "./ha/define";

defineOnce("hp-number", PulseNumber);
defineOnce("hp-flow", PulseFlow);
defineOnce(CARD_TAG, HostPulseCard);
defineOnce(EDITOR_TAG, HostPulseEditor);
defineOnce(FLEET_TAG, HostPulseFleetCard);
defineOnce(FLEET_EDITOR_TAG, HostPulseFleetEditor);
defineOnce(CONTAINERS_TAG, HostPulseContainersCard);
defineOnce(CONTAINERS_EDITOR_TAG, HostPulseContainersEditor);
defineOnce(EVENTS_TAG, HostPulseEventsCard);
defineOnce(EVENTS_EDITOR_TAG, HostPulseEventsEditor);
defineOnce(UPS_TAG, HostPulseUpsCard);
defineOnce(UPS_EDITOR_TAG, HostPulseUpsEditor);
announce(CARD_TAG, CARD_NAME, "Live vitals of a machine that runs Glances");
announce(FLEET_TAG, `${CARD_NAME} Fleet`, "All your machines at a glance, trouble first");
announce(CONTAINERS_TAG, `${CARD_NAME} Containers`, "Your containers, also the ones that stopped");
announce(EVENTS_TAG, `${CARD_NAME} Events`, "What happened to your machines, day by day");
announce(UPS_TAG, `${CARD_NAME} UPS`, "A UPS from the NUT integration, and the machines it feeds");
