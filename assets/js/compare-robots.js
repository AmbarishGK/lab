// Every robot the size comparison (compare.html) can show, in the order of its lists: { slug, name, group, turn, published }.
// slug, name and group are the same as in robots/<slug>/page.html (tools/check-compare.mjs checks it).
//
// turn: only for a robot whose front does not look along x in its model, in degrees to the left. Then the page shows its
//   real front. The hands do not need it: they are all turned the same way (see turnOf in compare.js).
//
// published: a size of the real robot that its maker, a paper or a shop gives, in meters. The page shows it next to the
// size measured on the 3D model, and the test checks that the two fit. Only for robots where we found one.
//   height, width, length   standing (a hand: fingers up, so its height is its length)
//   reach                   arms: how far the arm gets from its base
//   note                    what the number is about, when that is not clear by itself
//   source                  the page it was read on, 25 December 2026
export const GROUPS = ['Humanoids', 'Quadrupeds', 'Bipeds', 'Arms', 'AMRs', 'Hands'];

export const ROBOTS = [
  { slug: 'g1', name: 'Unitree G1', group: 'Humanoids', published: { height: 1.32, width: 0.45, length: 0.2, source: 'https://www.unitree.com/g1/' } },
  { slug: 'h1', name: 'Unitree H1', group: 'Humanoids', published: { height: 1.8, width: 0.57, length: 0.22, source: 'https://www.unitree.com/h1/' } },
  { slug: 'h2', name: 'Unitree H2', group: 'Humanoids', published: { height: 1.82, width: 0.456, length: 0.218, source: 'https://www.unitree.com/H2/' } },
  { slug: 'h2-plus', name: 'Unitree H2 Plus', group: 'Humanoids', published: { height: 1.82, width: 0.456, length: 0.218, source: 'https://www.unitree.com/H2plus' } },
  { slug: 'r1', name: 'Unitree R1', group: 'Humanoids', published: { height: 1.23, width: 0.357, length: 0.19, source: 'https://www.unitree.com/R1/' } },
  { slug: 'r1-air', name: 'Unitree R1 Air', group: 'Humanoids', published: { height: 1.23, width: 0.357, length: 0.19, source: 'https://www.unitree.com/R1/' } },
  { slug: 'r1-d', name: 'Unitree R1-D', group: 'Humanoids', published: { height: 1.6, width: 0.52, length: 0.44, note: 'with its lift all the way up, and 68.3 cm tall with it down', source: 'https://www.unitree.com/mobile/R1-D/' } },
  { slug: 'booster-t1', name: 'Booster T1', group: 'Humanoids', published: { height: 1.18, width: 0.47, length: 0.23, source: 'https://www.robotshop.com/products/booster-t1-humanoid-robot-standard' } },
  { slug: 'op3', name: 'ROBOTIS OP3', group: 'Humanoids', published: { height: 0.51, source: 'https://emanual.robotis.com/docs/en/platform/op3/introduction/' } },
  { slug: 'apollo', name: 'Apptronik Apollo', group: 'Humanoids', published: { height: 1.73, source: 'https://www.prnewswire.com/news-releases/apptronik-unveils-apollo-a-humanoid-robot-to-redefine-the-future-of-work-301907453.html' } },
  { slug: 'berkeley-humanoid-lite', name: 'Berkeley Humanoid Lite', group: 'Humanoids', published: { height: 0.8, source: 'https://arxiv.org/html/2504.17249v1' } },
  { slug: 'toddlerbot', name: 'ToddlerBot', group: 'Humanoids', published: { height: 0.56, source: 'https://arxiv.org/html/2502.00893v4' } },

  { slug: 'go2', name: 'Unitree Go2', group: 'Quadrupeds', published: { height: 0.4, width: 0.31, length: 0.7, source: 'https://www.unitree.com/go2/' } },
  { slug: 'a2', name: 'Unitree A2', group: 'Quadrupeds', published: { height: 0.57, width: 0.44, length: 0.82, note: 'with its legs straighter than here', source: 'https://www.unitree.com/mobile/A2/' } },
  { slug: 'spot', name: 'Boston Dynamics Spot', group: 'Quadrupeds', published: { height: 0.61, width: 0.5, length: 1.1, note: 'without the arm', source: 'https://support.bostondynamics.com/articles/Knowledge/Spot-Specifications-49916' } },
  { slug: 'pupper-v3', name: 'Pupper v3', group: 'Quadrupeds', published: { height: 0.2, width: 0.22, length: 0.25, note: 'when it crouches', source: 'https://pupper-v3-documentation.readthedocs.io/en/latest/learn_more/tech_specs.html' } },
  { slug: 'solo12', name: 'Solo12', group: 'Quadrupeds', published: { width: 0.3, length: 0.45, source: 'https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/quadruped_robot_12dof_v1/README.md' } },

  { slug: 'open-duck-mini', name: 'Open Duck Mini v2', group: 'Bipeds', published: { height: 0.42, note: 'with straight legs, without the antennas', source: 'https://github.com/apirrone/Open_Duck_Mini' } },
  { slug: 'berkeley-humanoid', name: 'Berkeley Humanoid', group: 'Bipeds', published: { height: 0.85, source: 'https://arxiv.org/pdf/2407.21781' } },
  { slug: 'cassie', name: 'Cassie', group: 'Bipeds', published: { height: 1, note: 'the paper says "about one meter"', source: 'https://arxiv.org/pdf/1809.07279' } },

  { slug: 'so101', name: 'SO-101', group: 'Arms' },
  { slug: 'koch', name: 'Koch v1.1', group: 'Arms' },
  { slug: 'panda', name: 'Franka Panda', group: 'Arms', published: { reach: 0.855, source: 'https://www.generationrobots.com/media/panda-franka-emika-datasheet.pdf' } },
  { slug: 'yam', name: 'I2RT YAM', group: 'Arms', published: { reach: 0.75, note: 'the maker calls it the workspace range', source: 'https://i2rt.com/products/yam-6-dof-arm' } },
  { slug: 'xarm7', name: 'UFACTORY xArm7', group: 'Arms', published: { reach: 0.7, source: 'https://www.shop.ufactory.cc/products/xarm-7' } },
  { slug: 'wx250s', name: 'WidowX 250 S', group: 'Arms', published: { reach: 0.65, source: 'https://docs.trossenrobotics.com/interbotix_xsarms_docs/specifications/wx250s.html' } },
  { slug: 'piper', name: 'AgileX PiPER', group: 'Arms', published: { reach: 0.626, source: 'https://global.agilex.ai/products/piper' } },
  { slug: 'iiwa14', name: 'KUKA iiwa 14', group: 'Arms', published: { reach: 0.82, source: 'https://www.kuka.com/en-de/products/robot-systems/industrial-robots/lbr-iiwa' } },
  { slug: 'ur5e', name: 'Universal Robots UR5e', group: 'Arms', published: { reach: 0.85, source: 'https://www.universal-robots.com/manuals/latest/en/datasheets/ur5e/' } },
  { slug: 'rebot-b601', name: 'reBot Arm B601', group: 'Arms', published: { reach: 0.754, note: 'to the gripper\'s fingers', source: 'https://github.com/Seeed-Projects/reBot-DevArm' } },
  { slug: 'ar4', name: 'AR4', group: 'Arms', published: { reach: 0.629, note: 'for the newer mk5', source: 'https://www.anninrobotics.com' } },
  { slug: 'aloha', name: 'ALOHA 2', group: 'Arms', turn: 90, published: { reach: 0.75, note: 'each arm', source: 'https://docs.trossenrobotics.com/interbotix_xsarms_docs/specifications/vx300s.html' } },
  { slug: 'openarm', name: 'OpenArm', group: 'Arms' },
  { slug: 'stretch3', name: 'Hello Robot Stretch 3', group: 'Arms', published: { height: 1.41, width: 0.34, length: 0.33, note: 'with the arm pulled in', source: 'https://www.therobotreport.com/stretch-3-mobile-manipulator-hello-robot-designed-open-source-development/' } },

  { slug: 'turtlebot4', name: 'TurtleBot 4', group: 'AMRs', published: { height: 0.351, width: 0.339, length: 0.342, source: 'https://turtlebot.github.io/turtlebot4-user-manual/overview/features.html' } },
  { slug: 'turtlebot3-burger', name: 'TurtleBot3 Burger', group: 'AMRs', published: { height: 0.192, width: 0.178, length: 0.138, source: 'https://emanual.robotis.com/docs/en/platform/turtlebot3/features/' } },
  { slug: 'andino', name: 'Andino', group: 'AMRs' },
  { slug: 'lekiwi', name: 'LeKiwi', group: 'AMRs' },
  { slug: 'rosbot-xl', name: 'Husarion ROSbot XL', group: 'AMRs', published: { height: 0.1335, width: 0.325, length: 0.332, note: 'without the camera and the LiDAR', source: 'https://husarion.com/manuals/rosbot-xl/' } },
  { slug: 'mpo-700', name: 'Neobotix MPO-700', group: 'AMRs', published: { height: 0.348, width: 0.509, length: 0.822, source: 'https://neobotix-docs.de/hardware/en/platforms/mpo-700/mechanical.html' } },
  { slug: 'rb-watcher', name: 'Robotnik RB-WATCHER', group: 'AMRs', published: { height: 0.904, width: 0.614, length: 0.731, source: 'https://robotnik.eu/wp-content/uploads/2024/07/Robotnik_Datasheet_RB-WATCHER_2024_EN.pdf' } },

  { slug: 'leap-hand', name: 'LEAP Hand', group: 'Hands' },
  { slug: 'allegro-hand', name: 'Allegro Hand', group: 'Hands' },
  { slug: 'shadow-hand', name: 'Shadow Hand', group: 'Hands' },
  { slug: 'brainco-revo2', name: 'BrainCo Revo2', group: 'Hands', published: { height: 0.16, source: 'https://openelab.io/sv/products/brainco-dexterous-hand-revo-2' } },
  { slug: 'inspire-hand', name: 'Inspire RH56DFQ', group: 'Hands' },
  { slug: 'psyonic-ability-hand', name: 'PSYONIC Ability Hand', group: 'Hands', published: { height: 0.2, width: 0.11, length: 0.055, note: 'the large size, with straight fingers', source: 'https://manuals.online/psyonic/medical-equipment/the-ability-hand/user-manual/1fbkh' } },
  { slug: 'wuji-hand', name: 'Wuji Hand', group: 'Hands', published: { height: 0.201, width: 0.075, length: 0.05, source: 'https://openelab.com/products/wuji-hand1' } },
  { slug: 'linkerhand-l20', name: 'LinkerHand L20', group: 'Hands' },
  { slug: 'tesollo-dg5f', name: 'Tesollo DG-5F-M', group: 'Hands' },
  { slug: 'apex-hand', name: 'Rysen Apex Hand', group: 'Hands' },
  { slug: 'unitree-dex3', name: 'Unitree Dex3-1', group: 'Hands', published: { height: 0.175, width: 0.088, length: 0.077, source: 'https://www.unitree.com/mobile/Dex3-1/' } },
  { slug: 'unitree-dex5', name: 'Unitree Dex5-1', group: 'Hands', published: { height: 0.2173, width: 0.1275, length: 0.0721, source: 'https://www.unitree.com/Dex5-1/' } },
  { slug: 'amazing-hand', name: 'Amazing Hand', group: 'Hands' },
  { slug: 'aero-hand-open', name: 'Aero Hand Open', group: 'Hands' },
  { slug: 'ruka', name: 'RUKA', group: 'Hands' },
  { slug: 'orca-hand', name: 'ORCA hand', group: 'Hands' },
];
