import {assetURL} from '../js/assets.js';

const entries = [
  ['rajagala-bird','Rajagala Bird','Arcade',0,'1 min','Fly between mossy pillars and gather discovery tokens.','Tap or press Space to flap. Pass the pillars and collect the golden discovery tokens.','Flight',10],
  ['stone-jump','Stone Jump','Skill and Timing',1,'1 min','Find your rhythm across a rushing forest stream.','Hold and release Jump or Space. Watch the charge and land on the center of the next stepping stone.','River crossing',6],
  ['jungle-escape','Jungle Escape','Adventure',1,'1–2 min','Find your way through an ever-changing jungle maze.','Swipe, use the direction buttons, or press arrows or WASD. Find the trail marker at the far corner.','Maze exploration',450],
  ['catch-the-brahmi','Catch the Brahmi','Educational',0,'1 min','Catch the matching Brahmi letters as they fall into your tray.','Drag the tray, or use Left and Right. Catch only the Brahmi letter shown at the top. Letter shapes follow the Unicode Brahmi chart.','Symbol matching',160],
  ['rajagala-match3','Rajagala Match 3','Puzzle',1,'1–2 min','Swap lotus, pottery and stone tiles to trigger cascades.','Tap two adjacent tiles or swipe a tile to swap. Match three or more in a row or column.','Tile matching',620],
  ['restore-the-ruins','Restore the Ruins','Archaeology',1,'1–2 min','Piece together artistic illustrations of Rajagala heritage.','Drag a fragment onto the grid or select a fragment and tap its slot. Use Rotate until its orientation matches the reference. Reconstructions are artistic illustrations.','Reconstruction',420],
  ['hidden-rajagala','Hidden Rajagala','Puzzle',0,'1 min','Search forest scenes for illustrated heritage emblems.','Find the listed emblems in the scene. Tap any landmark to examine it. Use Zoom for a closer look.','Hidden objects',400],
  ['mountain-climber','Mountain Climber','Adventure',2,'1 min','Follow a fictional mountain trail to the summit.','Move with Left and Right. Tap Jump or press Space to reach higher ledges. Take care around thorns.','Platforming',700],
  ['brahmi-memory','Brahmi Memory','Educational',0,'1 min','Turn over cards and remember matching heritage symbols.','Flip two cards at a time. Find every pair before time expires. Harder boards include standardized Brahmi letters.','Memory',380],
  ['spot-the-difference','Spot the Difference','Puzzle',0,'1 min','Study two illustrated scenes and discover what changed.','Tap a changed feature in either illustration. An incorrect selection costs time.','Observation',400],
  ['ancient-water-flow','Ancient Water Flow','Strategy',2,'1–2 min','Rotate stone channels to guide water to a pond.','Tap a channel to rotate it clockwise. Route water to the pond without leaving openings on the connected network.','Water routing',420],
  ['archaeology-sort','Archaeology Sort','Archaeology',0,'1 min','Identify and sort virtual replicas by their features.','Drag the illustrated replica onto a category, or tap the category. Leave real archaeological finds in place and notify site staff.','Classification',350],
  ['sliding-puzzle','Rajagala Sliding Puzzle','Puzzle',1,'1–2 min','Slide illustrated tiles to put a landscape back together.','Tap a tile beside the empty space or use arrows. The small numbers show each tile’s destination.','Sliding tiles',350],
  ['forest-dash','Forest Dash','Arcade',1,'1 min','Switch lanes to dodge trail obstacles and pick up tokens.','Swipe or press Left and Right to change lanes. Collect gold tokens and green shields.','Lane dodging',600],
  ['ancient-balance','Ancient Balance','Strategy',1,'1 min','Distribute the weight of stone replicas on a tilting beam.','Drag stones from the supply onto the beam. Tap a stone and then the beam for an alternative. Move stones already placed to improve stability.','Balance physics',350],
  ['rajagala-run','Rajagala Run','Adventure',1,'1 min','Jump over roots and duck under low branches.','Tap or press Space to jump. Swipe down or hold Down to duck. Desktop and touch also have dedicated action buttons.','Endless running',500],
  ['ancient-discovery','Ancient Discovery','Archaeology',0,'1 min','Brush away virtual soil to reveal educational replicas.','Brush the virtual soil with a pointer or keyboard cursor. A small brush protects delicate finds. Real excavation requires authorization and professional supervision.','Virtual excavation',400],
  ['stone-builder','Stone Builder','Skill and Timing',1,'1 min','Time each drop to build a tall, precise stack.','Tap or press Space when the moving stone lines up with the stack. Only the overlap stays in place.','Precision stacking',280]
];
export const games = entries.map(([id,title,category,difficulty,duration,description,instructions,mechanic,target],index) => ({
  id,title,category,difficulty,duration,description,instructions,mechanic,target,index,
  art: assetURL('thumbnails/' + id + '.svg')
}));
export const categories = ['Adventure','Arcade','Archaeology','Puzzle','Educational','Strategy','Skill and Timing'];
export const featured = ['rajagala-bird','jungle-escape','restore-the-ruins'];
export const difficultyNames = ['Easy','Medium','Hard'];
export const endless = new Set(['rajagala-bird','forest-dash','rajagala-run','stone-builder']);
