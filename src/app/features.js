import { setup as setupRoomFurniture } from '../house/furniture/index.js';
import { setup as setupHelpers } from '../core/helpers.js';
import { setup as setupMaterials } from '../engine/materials.js';
import { setup as setupBaseItems } from '../wardrobe/base-items.js';
import { setup as setupPet } from '../pets/pet.js';
import { setup as setupRenderer } from '../engine/renderer.js';
import { setup as setupParticles } from '../engine/particles.js';
import { setup as setupToolbar } from '../ui/toolbar.js';
import { setup as setupPointerInput } from '../input/pointer-input.js';
import { setup as setupGameLoop } from '../engine/game-loop.js';
import { setup as setupScriptRunner } from '../scripting/script-runner.js';
import { setup as setupDesignStudio } from '../wardrobe/design-studio.js';
import { setup as setupPersonalSpace } from '../pets/movement/personal-space.js';
import { setup as setupRopeAndFriends } from '../pets/social/rope-and-friends.js';
import { setup as setupPawPainting } from '../activities/home/paw-painting.js';
import { setup as setupPartyItems } from '../wardrobe/party-items.js';
import { setup as setupStudioExtras } from '../wardrobe/studio-extras.js';
import { setup as setupMixedBreeds } from '../pets/breeds/mixed-breeds.js';
import { setup as setupMusicAndPlay } from '../activities/home/music-and-play.js';
import { setup as setupMoreBreeds } from '../pets/breeds/more-breeds.js';
import { setup as setupRoomBuilder } from '../house/room-builder.js';
import { setup as setupHomecoming } from '../game/homecoming.js';
import { setup as setupEverydayItems } from '../wardrobe/everyday-items.js';
import { setup as setupDestinations } from '../outings/destinations.js';
import { setup as setupDresses } from '../wardrobe/dresses.js';
import { setup as setupShirts } from '../wardrobe/shirts.js';
import { setup as setupSeasonActivities } from '../activities/yard/season-activities.js';
import { setup as setupPersonaHabits } from '../pets/personality/persona-habits.js';
import { setup as setupPotty } from '../pets/care/potty.js';
import { setup as setupObjectActions } from '../house/object-actions.js';
import { setup as setupMoreGames } from '../games/more-games.js';
import { setup as setupBrainTeasers } from '../games/brain-teasers.js';
import { setup as setupQuirks } from '../pets/personality/quirks.js';
import { setup as setupResting } from '../pets/behavior/resting.js';
import { setup as setupChemistry } from '../pets/social/chemistry.js';
import { setup as setupNaturalChoices } from '../pets/behavior/natural-choices.js';
import { setup as setupDesignerBreeds } from '../pets/breeds/designer-breeds.js';
import { setup as setupCues } from '../pets/care/cues.js';
import { setup as setupHats } from '../wardrobe/hats.js';
import { setup as setupShoes } from '../wardrobe/shoes.js';
import { setup as setupBandanas } from '../wardrobe/bandanas.js';
import { setup as setupSmartFurniture } from '../house/smart-furniture.js';
import { setup as setupFurniturePhysics } from '../house/furniture-physics.js';
import { setup as setupDailyGoals } from '../game/daily-goals.js';
import { setup as setupVoices } from '../audio/voices.js';
import { setup as setupAmbience } from '../audio/ambience.js';
import { setup as setupCountryside } from '../outings/countryside.js';
import { setup as setupAnimalBehavior } from '../creatures/animal-behavior.js';
import { setup as setupCountrysideActivities } from '../activities/outings/countryside-activities.js';
import { setup as setupBreedDrives } from '../pets/personality/breed-drives.js';
import { setup as setupBreedHabits } from '../pets/personality/breed-habits.js';
import { setup as setupRoomCustomizer } from '../house/room-customizer.js';
import { setup as setupGardenCustomizer } from '../house/garden-customizer.js';
import { setup as setupGardenPatio } from '../house/garden-patio.js';
import { setup as setupCraftPanel } from '../ui/craft-panel.js';
import { setup as setupMakeCraft } from '../activities/home/make-craft.js';
import { setup as setupPlayDates } from '../house/play-dates.js';
import { setup as setupFriendBook } from '../ui/friend-book.js';
import { setup as setupFineDetails } from '../engine/fine-details.js';
import { setup as setupRecordedVoices } from '../audio/recorded-voices.js';
import { setup as setupSoftBody } from '../creatures/soft-body.js';
import { setup as setupHen } from '../creatures/hen.js';
import { setup as setupHikeTrail } from '../outings/hike-trail.js';
import { setup as setupFarm } from '../outings/farm.js';
import { setup as setupChores } from '../activities/farm/chores.js';
import { setup as setupRealLifePups } from '../pets/breeds/real-life-pups.js';
import { setup as setupHowlsAndWindowWeather } from '../audio/howls-and-window-weather.js';
import { setup as setupTrailNature } from '../outings/trail-nature.js';
import { setup as setupTrailTrek } from '../activities/hike/trail-trek.js';
import { setup as setupJackets } from '../wardrobe/jackets.js';
import { setup as setupPrettyThings } from '../wardrobe/pretty-things.js';
import { setup as setupMoreShoes } from '../wardrobe/more-shoes.js';
import { setup as setupWildColors } from '../wardrobe/wild-colors.js';
import { setup as setupSnailCostume } from '../wardrobe/snail-costume.js';
import { setup as setupPark } from '../outings/park.js';
import { setup as setupParkRegulars } from '../pets/social/park-regulars.js';
import { setup as setupParkActivities } from '../activities/park/park-activities.js';
import { setup as setupSaveSync } from '../save/save-sync.js';
import { setup as setupSaveMenu } from '../save/save-menu.js';
import { setup as setupHeadSmoothing } from '../pets/movement/head-smoothing.js';
import { setup as setupOverview } from '../input/overview.js';
import { setup as setupShareButton } from '../ui/share-button.js';
import { setup as setupOutingAutonomy } from '../pets/behavior/outing-autonomy.js';
import { setup as setupBeach } from '../outings/beach.js';
import { setup as setupMoreRoomStyles } from '../house/more-room-styles.js';
import { setup as setupZoo } from '../outings/zoo/index.js';
import { setup as setupZooActivities } from '../activities/zoo/index.js';
import { setup as setupBistro } from '../outings/cafe/index.js';
import { setup as setupBistroActivities } from '../activities/cafe/index.js';
import { setup as setupCareVisits } from '../outings/care/index.js';
import { setup as setupCareVisitActivities } from '../activities/care/index.js';
import { setup as setupOwnIdeas } from '../pets/personality/own-ideas.js';
import { setup as setupCareNeeds } from '../pets/care/care-needs.js';
import { setup as setupCareNotice } from '../ui/care-notice.js';
import { setup as setupLivingWithIt } from '../pets/care/living-with-it.js';
import { setup as setupPracticeTogether } from '../activities/home/practice-together.js';
import { setup as setupCareGearList } from '../ui/care-gear-list.js';
import { setup as setupCraftDisplay } from '../crafts/display.js';
import { setup as setupCraftPlacing } from '../ui/craft-display.js';
import { setup as setupStops } from '../outings/stops/index.js';
import { setup as setupStopActivities } from '../activities/stops/index.js';
import { setup as setupLeaveButton } from '../ui/leave-button.js';
import { setup as setupBootstrap } from './bootstrap.js';

/** Every feature that registers something at start-up. Order matters: later features may extend earlier ones. */
export const FEATURES = [
  setupHelpers,
  setupMaterials,
  setupBaseItems,
  setupPet,
  setupRenderer,
  setupParticles,
  setupToolbar,
  setupPointerInput,
  setupGameLoop,
  setupScriptRunner,
  setupDesignStudio,
  setupPersonalSpace,
  setupRopeAndFriends,
  setupPawPainting,
  setupPartyItems,
  setupStudioExtras,
  setupMixedBreeds,
  setupMusicAndPlay,
  setupMoreBreeds,
  setupRoomBuilder,
  setupHomecoming,
  setupEverydayItems,
  setupDestinations,
  setupDresses,
  setupShirts,
  setupSeasonActivities,
  setupPersonaHabits,
  setupPotty,
  setupObjectActions,
  setupBrainTeasers,
  setupMoreGames,
  setupQuirks,
  setupResting,
  setupChemistry,
  setupNaturalChoices,
  setupDesignerBreeds,
  setupCues,
  setupHats,
  setupShoes,
  setupJackets,
  setupMoreShoes,
  setupPrettyThings,
  setupBandanas,
  setupSmartFurniture,
  setupFurniturePhysics,
  setupDailyGoals,
  setupVoices,
  setupAmbience,
  setupCountryside,
  setupAnimalBehavior,
  setupCountrysideActivities,
  setupBreedDrives,
  setupBreedHabits,
  setupRoomCustomizer,
  setupGardenCustomizer,
  setupFineDetails,
  setupRecordedVoices,
  setupSoftBody,
  setupHen,
  setupHikeTrail,
  setupFarm,
  setupChores,
  setupRealLifePups,
  setupHowlsAndWindowWeather,
  setupTrailNature,
  setupTrailTrek,
  setupSnailCostume,
  setupWildColors,
  setupPark,
  setupParkRegulars,
  setupParkActivities,
  setupSaveSync,
  setupSaveMenu,
  setupHeadSmoothing,
  setupOverview,
  setupShareButton,
  setupMoreRoomStyles,
  setupZoo,
  setupZooActivities,
  setupBistro,
  setupBistroActivities,
  setupOutingAutonomy,
  setupBeach,
  setupRoomFurniture,
  setupGardenPatio,
  setupCraftPanel,
  setupMakeCraft,
  setupPlayDates,
  setupFriendBook,
  setupCraftDisplay,
  setupCraftPlacing,
  setupStops,
  setupStopActivities,
  setupCareVisits,
  setupCareVisitActivities,
  setupLivingWithIt,
  setupPracticeTogether,
  setupCareGearList,
  setupLeaveButton,
  setupOwnIdeas,
  setupCareNeeds,
  setupCareNotice,
  setupBootstrap,
];
