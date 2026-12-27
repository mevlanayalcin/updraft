import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import {AgainKeepsTheGlass} from "./AgainKeepsTheGlass";
import {CloudStartsAtTheRing} from "./CloudStartsAtTheRing";
import {DampVersusDry} from "./DampVersusDry";
import {FilmTake} from "./FilmTake";
import {LiftCoolsTheAir} from "./LiftCoolsTheAir";
import {PlaceOnTable} from "./PlaceOnTable";
import {RainFillsTheGlass} from "./RainFillsTheGlass";
import {WithinReach} from "./WithinReach";

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenarios: ScenarioMetadata[] = [
    {id: "1_place_on_table", typename: PlaceOnTable.getTypeName()},
    {id: "2_lift_cools_the_air", typename: LiftCoolsTheAir.getTypeName()},
    {id: "3_cloud_starts_at_the_ring", typename: CloudStartsAtTheRing.getTypeName()},
    {id: "4_rain_fills_the_glass", typename: RainFillsTheGlass.getTypeName()},
    {id: "5_again_keeps_the_glass", typename: AgainKeepsTheGlass.getTypeName()},
    {id: "6_damp_versus_dry", typename: DampVersusDry.getTypeName()},
    {id: "7_within_reach", typename: WithinReach.getTypeName()},
    {id: "film_take", typename: FilmTake.getTypeName(), parameters: {table: "0,-144.4,-289", part: "all", pace: "1"}}
  ];
}
