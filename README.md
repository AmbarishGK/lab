# lab

Real robot models you can explore in the browser: arms, mobile robots (AMRs), robot dogs,
humanoids, two legged walkers and hands.
Live at https://ambarishgk.me/lab/

Open a robot, turn it around, and move each joint with a slider. The models
are real robot descriptions shared under open licenses.

## Live perception

`perception/` is a separate page: a live view of a real two-arm robot station
(3D objects from three depth cameras, 6D poses, a vision-language stream
monitor). It reads from a read-only server at `live.ambarishgk.me`, which only
runs while the station's GPU server is on; otherwise the page says it is
offline. Code: [Agentic-Robotics/perception](https://github.com/AmbarishGK/Agentic-Robotics/tree/perception/perception).

## Robots

| Robot | Type | Page | Source | License |
| --- | --- | --- | --- | --- |
| SO-101 robot arm | Arm | `robots/so101/` | [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) | Apache-2.0 |
| Franka Panda | Arm | `robots/panda/` | [MuJoCo Menagerie `franka_emika_panda`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/franka_emika_panda) | Apache-2.0 |
| I2RT YAM | Arm | `robots/yam/` | [MuJoCo Menagerie `i2rt_yam`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/i2rt_yam) | MIT |
| UFACTORY xArm7 | Arm | `robots/xarm7/` | [MuJoCo Menagerie `ufactory_xarm7`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/ufactory_xarm7) | BSD-3-Clause |
| Trossen WidowX 250 S | Arm | `robots/wx250s/` | [MuJoCo Menagerie `trossen_wx250s`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/trossen_wx250s) | BSD-3-Clause |
| AgileX PiPER | Arm | `robots/piper/` | [MuJoCo Menagerie `agilex_piper`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/agilex_piper) | MIT |
| KUKA LBR iiwa 14 | Arm | `robots/iiwa14/` | [MuJoCo Menagerie `kuka_iiwa_14`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/kuka_iiwa_14) | BSD-3-Clause |
| Universal Robots UR5e | Arm | `robots/ur5e/` | [MuJoCo Menagerie `universal_robots_ur5e`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur5e) | BSD-3-Clause |
| ALOHA 2 (two ViperX 300 arms) | Arm | `robots/aloha/` | [MuJoCo Menagerie `aloha`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/aloha) | BSD-3-Clause |
| Hello Robot Stretch 3 | Arm on a wheeled base | `robots/stretch3/` | [MuJoCo Menagerie `hello_robot_stretch_3`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/hello_robot_stretch_3) | Apache-2.0 |
| Koch v1.1 (follower) | Arm | `robots/koch/` | [MuJoCo Menagerie `low_cost_robot_arm`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/low_cost_robot_arm) | Apache-2.0 |
| Seeed reBot Arm B601-RS | Arm | `robots/rebot-b601/` | [MuJoCo Menagerie `seeed_rebot_devarm`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/seeed_rebot_devarm) | MIT |
| OpenArm 2.0 (two arms) | Arm | `robots/openarm/` | [enactic/openarm_description](https://github.com/enactic/openarm_description) | Apache-2.0 |
| AR4 (mk3) | Arm | `robots/ar4/` | [ycheng517/ar4_ros_driver](https://github.com/ycheng517/ar4_ros_driver) | MIT |
| TurtleBot 4 (standard) | Mobile robot (AMR) | `robots/turtlebot4/` | [turtlebot/turtlebot4](https://github.com/turtlebot/turtlebot4) and [iRobotEducation/create3_sim](https://github.com/iRobotEducation/create3_sim) | Apache-2.0 and BSD-3-Clause |
| Husarion ROSbot XL (mecanum wheels, autonomy package) | Mobile robot (AMR) | `robots/rosbot-xl/` | [husarion/rosbot_ros](https://github.com/husarion/rosbot_ros) and [husarion/husarion_components_description](https://github.com/husarion/husarion_components_description) | Apache-2.0 |
| Neobotix MPO-700 | Mobile robot (AMR) | `robots/mpo-700/` | [neobotix/neo_simulation2 `robots/mpo_700`](https://github.com/neobotix/neo_simulation2/tree/humble/robots/mpo_700) | MIT |
| Robotnik RB-WATCHER | Mobile robot (AMR) | `robots/rb-watcher/` | [RobotnikAutomation/robotnik_description](https://github.com/RobotnikAutomation/robotnik_description) and [robotnik_sensors](https://github.com/RobotnikAutomation/robotnik_sensors) | BSD-3-Clause |
| LeKiwi (SO-101 style arm on omni wheels) | Mobile robot (AMR) | `robots/lekiwi/` | [SIGRobotics-UIUC/LeKiwi](https://github.com/SIGRobotics-UIUC/LeKiwi) | Apache-2.0 |
| TurtleBot3 Burger | Mobile robot (AMR) | `robots/turtlebot3-burger/` | [ROBOTIS-GIT/turtlebot3](https://github.com/ROBOTIS-GIT/turtlebot3) | Apache-2.0 |
| Andino | Mobile robot (AMR) | `robots/andino/` | [Ekumen-OS/andino](https://github.com/Ekumen-OS/andino) | BSD-3-Clause |
| Unitree Go2 | Quadruped | `robots/go2/` | [MuJoCo Menagerie `unitree_go2`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_go2) | BSD-3-Clause |
| Unitree A2 | Quadruped | `robots/a2/` | [unitree_ros `robots/a2_description`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/a2_description) | BSD-3-Clause |
| Boston Dynamics Spot (with arm) | Quadruped | `robots/spot/` | [MuJoCo Menagerie `boston_dynamics_spot`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/boston_dynamics_spot) | BSD-3-Clause |
| Pupper v3 | Quadruped | `robots/pupper-v3/` | [G-Levine/pupper_v3_description](https://github.com/G-Levine/pupper_v3_description) | MIT |
| Solo12 | Quadruped | `robots/solo12/` | [Gepetto/example-robot-data `robots/solo_description`](https://github.com/Gepetto/example-robot-data) | BSD-3-Clause |
| Unitree G1 (29 joints) | Humanoid | `robots/g1/` | [MuJoCo Menagerie `unitree_g1`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_g1) | BSD-3-Clause |
| Unitree H2 | Humanoid | `robots/h2/` | [unitree_ros `robots/h2_description`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/h2_description) | BSD-3-Clause |
| Unitree H2 Plus (with Sharpa Wave hands) | Humanoid | `robots/h2-plus/` | [unitree_ros `robots/h2_plus`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/h2_plus) | BSD-3-Clause |
| Unitree R1 | Humanoid | `robots/r1/` | [unitree_ros `robots/r1_description`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/r1_description) | BSD-3-Clause |
| Unitree R1 Air | Humanoid | `robots/r1-air/` | [unitree_ros `robots/r1_air_description`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/r1_air_description) | BSD-3-Clause |
| Unitree R1-D (two arms on a wheeled base) | Humanoid | `robots/r1-d/` | [unitree_ros `robots/r1d_description`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/r1d_description) | BSD-3-Clause |
| Unitree H1 | Humanoid | `robots/h1/` | [MuJoCo Menagerie `unitree_h1`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_h1) | BSD-3-Clause |
| Booster T1 | Humanoid | `robots/booster-t1/` | [MuJoCo Menagerie `booster_t1`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/booster_t1) | Apache-2.0 |
| ROBOTIS OP3 | Humanoid | `robots/op3/` | [MuJoCo Menagerie `robotis_op3`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/robotis_op3) | Apache-2.0 |
| Apptronik Apollo | Humanoid | `robots/apollo/` | [MuJoCo Menagerie `apptronik_apollo`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/apptronik_apollo) | Apache-2.0 |
| Berkeley Humanoid Lite | Humanoid | `robots/berkeley-humanoid-lite/` | [HybridRobotics/Berkeley-Humanoid-Lite-Assets](https://github.com/HybridRobotics/Berkeley-Humanoid-Lite-Assets) | CC BY-SA 4.0 |
| ToddlerBot 2XC | Humanoid | `robots/toddlerbot/` | [MuJoCo Menagerie `toddlerbot_2xc`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/toddlerbot_2xc) | MIT |
| LEAP Hand (right) | Hand | `robots/leap-hand/` | [MuJoCo Menagerie `leap_hand`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/leap_hand) | MIT |
| Allegro Hand v3 (right) | Hand | `robots/allegro-hand/` | [MuJoCo Menagerie `wonik_allegro`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/wonik_allegro) | BSD-2-Clause |
| Shadow Dexterous Hand E3M5 (right) | Hand | `robots/shadow-hand/` | [MuJoCo Menagerie `shadow_hand`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/shadow_hand) | Apache-2.0 |
| BrainCo Revo2 (right) | Hand | `robots/brainco-revo2/` | [BrainCoTech/revo2_description](https://github.com/BrainCoTech/revo2_description) | Apache-2.0 |
| Inspire RH56DFQ (right) | Hand | `robots/inspire-hand/` | [unitree_ros `robots/g1_description/inspire_hand`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/g1_description/inspire_hand) | BSD-3-Clause |
| PSYONIC Ability Hand (right, large) | Hand | `robots/psyonic-ability-hand/` | [psyonicinc/ability-hand-api `URDF`](https://github.com/psyonicinc/ability-hand-api/tree/master/URDF) | MIT |
| Wuji Hand (right) | Hand | `robots/wuji-hand/` | [wuji-technology/wuji-hand-description](https://github.com/wuji-technology/wuji-hand-description) | MIT |
| LinkerHand L20 (right) | Hand | `robots/linkerhand-l20/` | [linker-bot/linkerhand-urdf `L20`](https://github.com/linker-bot/linkerhand-urdf/tree/main/L20) | Apache-2.0 |
| Tesollo DG-5F-M (right) | Hand | `robots/tesollo-dg5f/` | [tesollodelto/tesollo_model `dg5f`](https://github.com/tesollodelto/tesollo_model/tree/main/dg5f) | BSD-3-Clause |
| Rysen Apex Hand (right) | Hand | `robots/apex-hand/` | [RysenRobotics/apex-hand-urdf](https://github.com/RysenRobotics/apex-hand-urdf) | BSD-3-Clause |
| Unitree Dex3-1 (right) | Hand | `robots/unitree-dex3/` | [unitree_ros `robots/dexterous_hand_description/dex3_1`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/dexterous_hand_description/dex3_1) | BSD-3-Clause |
| Unitree Dex5-1 (right) | Hand | `robots/unitree-dex5/` | [unitree_ros `robots/dexterous_hand_description/dex5_1`](https://github.com/unitreerobotics/unitree_ros/tree/master/robots/dexterous_hand_description/dex5_1) | BSD-3-Clause |
| Amazing Hand (right) | Hand | `robots/amazing-hand/` | [pollen-robotics/AmazingHand](https://github.com/pollen-robotics/AmazingHand) | Apache-2.0 |
| Aero Hand Open (right) | Hand | `robots/aero-hand-open/` | [MuJoCo Menagerie `tetheria_aero_hand_open`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/tetheria_aero_hand_open) | Apache-2.0 |
| RUKA (right) | Hand | `robots/ruka/` | [ruka-hand/RUKA](https://github.com/ruka-hand/RUKA) | MIT |
| ORCA hand v1 (right) | Hand | `robots/orca-hand/` | [orcahand/orcahand_description `v1`](https://github.com/orcahand/orcahand_description) | MIT |
| Open Duck Mini v2 | Biped | `robots/open-duck-mini/` | [Open_Duck_Mini `mini_bdx/robots/open_duck_mini_v2`](https://github.com/apirrone/Open_Duck_Mini/tree/main/mini_bdx/robots/open_duck_mini_v2) | Apache-2.0 |
| Berkeley Humanoid (legs) | Biped | `robots/berkeley-humanoid/` | [MuJoCo Menagerie `berkeley_humanoid`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/berkeley_humanoid) | BSD-3-Clause |
| Agility Robotics Cassie | Biped | `robots/cassie/` | [MuJoCo Menagerie `agility_cassie`](https://github.com/google-deepmind/mujoco_menagerie/tree/main/agility_cassie) | MIT |

Robot and company names are used only to say what each model is. This site
is not made by or connected to the companies that make these robots.

Each robot folder in `assets/robots/` has the upstream license and a
`SOURCE.md` that lists where the files came from and what was changed.

### Robots that people can build

Every robot has a tag: "Can be built" or "Cannot be built". It is on the card on the home page and under the intro of the
robot's page, and "Can be built" on the home page lists them. 19 of the 57 robots can be built.

- The rule: "Can be built" means that the maker shares the part files, and a parts list or building steps. "Cannot be
  built" means that we looked and found no such set from the maker. It is not enough that parts of it are open.
- Where it is set: `build: yes` or `build: no` at the top of `robots/<name>/page.html`. With `yes` it also needs
  `build-short` (a few words for the card, such as the price), `build-note` (the line under the intro) and a card with
  `id="build"` that says what the maker shares, what it costs and what that price covers.
- Prices come only from the maker, with the date they were read. If the maker gives none, the page says so.
- `node tools/check-configs.mjs` checks that the card and the page say the same.

## How it is built

- Static site: HTML, CSS and plain JavaScript. No server and no cookies. The
  robot pages are plain HTML files built ahead of time by
  `tools/build-robot-pages.mjs` and committed, so GitHub Pages serves them as
  they are. Each page loads one visit counter (Umami, at
  analytics.ambarishgk.me) that counts page views without cookies. If you
  fork the lab, remove or change that script tag in the `<head>` of
  `tools/robot-page-template.mjs` (all robot pages), `index.html`, `about.html`
  and `perception/index.html`.
- 3D: three.js, urdf-loader and the meshoptimizer decoder, vendored in `vendor/` with their licenses.
- Self-collision: `assets/js/collision.js` samples each link's mesh surface into
  small cubes (2 to 6 mm) when the model loads. A slider move that would make two
  links touch stops just before that point. The whole way is checked in small
  steps, so a click far along the slider cannot jump through a part. The floor check is looser: on the
  legged robots a part may sink 1 to 4 cm (the page's `floorMargin` plus one cube) before it stops.
  A preset whose straight path would hit goes back to the start pose first.
  The way back is checked too: if the straight way hits, joints go home one at a
  time, the last moved first. Each link pair keeps its last answer, so a check
  after moving one joint only tests the pairs that moved.
- Reset always reaches the start pose, which is known to be clear. If no clear
  way back is found within 150 ms, it moves straight back without the check.
- Legged robots and hands have a fixed base: the body, pelvis or palm is held
  still, so moving a joint never makes the robot fall.
- Share links: "Copy link" on a robot page gives a link that keeps the pose,
  the camera and the view options after `#`, for example
  `robots/h2/#pose=24:-1.4&view=1.5,1.2,1.5,0,0.8,0&floor=1`. `pose` lists only
  the joints that are not at the start pose, as joint number and value.
- Play motion: the button under the 3D view moves the robot through its poses
  in a loop (`assets/js/motion.js`). A robot's `config.js` can set its own
  `motion` (for example the humanoids wave, the robot dogs trot on the spot);
  without one, the robot goes through every preset and back to the start pose.
  Moving a slider, picking a pose or pressing Stop ends it. `play=1` after `#`
  in a shared link starts it when the page opens.
- Drag a part: with "Drag a part of the robot to move its joint" ticked, dragging
  a part in the 3D view turns (or slides) the joint that moves it, with the
  collision check on. It is on by default with a mouse and off on touch
  screens, where one finger turns the view.
- Joint locks: each slider has a lock button, and more than one joint can be
  locked. A locked joint stays where it is, whatever moves the robot (slider,
  keys, drag, game controller, poses, Play motion, Teach mode). Poses and
  motions still move every other joint. A locked part blinks red (slowly) when a
  move wants to turn it, and the note under the view says which joint is held
  and where the pose would have put it. Reset brings the other joints home and
  leaves the locked ones where they are. This compares joint angles only; it
  does not say whether the robot could reach the same place another way.
- Hits: when the collision check is on and a move would make parts touch, the
  move stops just before that point and the parts blink red quickly. With the
  check off, parts pass through each other.
- Reach view (`assets/js/reach.js`, arm pages only): "Show reach" puts the arm
  through 100,000 random poses inside its joint limits and draws where the end
  of the wrist got to (20,000 dots shown). With joints locked it runs again with
  the same random numbers and colors red the places that are lost, and says what
  share of 8 cm cubes is lost. It is geometry only: no motor strength, speed,
  payload, balance or collision check. Each arm page sets the tip link in its
  `config.js` (`reach: { tip: '...' }`). Test: `cd tools && npm install && node
  check-reach.mjs` checks each arm's reach against the maker's published number
  (within 15%, since makers measure from different points) and that two runs
  with different random numbers agree (the error the page states).
- LiDAR robots: 12 of the 57 robots carry a LiDAR in real life (the Go2, A2, G1, H1, R1-D, Stretch 3 and six of the
  AMRs), and all twelve have the LiDAR mode. The home page marks them (`data-lidar="view"` on the card, or `"no-view"` for a
  robot that carries one but has no LiDAR mode yet; `check-configs.mjs` checks it), "With LiDAR" lists them,
  and each robot page says it under the intro (`lidar-note` in `page.html`).
- LiDAR mode: a robot page shows the robot alone. "LiDAR mode" on the 3D view puts the robot in a room with
  objects, turns its LiDAR on and shows arrow buttons to move it. The "Point cloud" check box on the 3D view
  turns only the dots on and off. "Exit LiDAR" brings the robot alone back, with the camera where it was.
  In a link, `lidar=1` opens the mode, `cloud=0` leaves the point cloud off and `at=x,y,turn` keeps the
  robot's place. Test: `cd tools && npm install && node check-lidar.mjs`.
- The room (`assets/js/room.js`, `move.js`): walls, a person, a table, a chair, shelves, boxes and a sofa, all
  made up; the shapes are the lists at the top of `room.js`. The arrow buttons (or the arrow keys, with a
  button in focus) move the robot, and it stops before it drives into something. The robots with legs take
  steps: a simple picture of walking, not the maker's own way. The wheels of the AMRs turn as the real ones have to
  (see Driving below). The speeds are not the real robots' speeds.
  Moving a joint does not check the room. Reset brings the robot back to its start spot.
- The point cloud (`assets/js/lidar.js` and `lidar-scan.js`): a simulated laser scanner where the maker's own
  files mount the real one, with the real sensor's field of view, range and blind zone:

  | Robot | Sensor | Where |
  | --- | --- | --- |
  | Go2 | Unitree L2 | under the chin, turned over |
  | A2 | Hesai JT128 | on the nose, facing forward (the A2 Pro's second one, at the back, is not shown) |
  | G1 | Livox MID-360 | in the head, upside down |
  | H1 | Livox MID-360 | in the head |
  | R1-D | Livox MID-360 (Flagship edition; the others have a Unitree L2) | on the front of the base, tilted forward 30° |
  | Stretch 3 | Slamtec RPLIDAR A1 (2D, so it draws one flat ring) | on the base |
  | TurtleBot 4 | Slamtec RPLIDAR A1 (2D) | on top of the shell |
  | ROSbot XL | Slamtec RPLIDAR S3 (2D) | on top of the body |
  | MPO-700 | SICK S300, two of them (2D, 270° each) | front and back (`second` in its `lidar` entry) |
  | TurtleBot3 Burger | ROBOTIS LDS-02 (2D) | on the top plate |
  | Andino | Slamtec RPLIDAR A1 (2D) | on top of the front |
  | RB-WATCHER | RoboSense Helios 16P (16 flat fans of rays, `beams`) | under the top camera |

  The room turns dark, so the dots stand out on the things they hit. Each ray leaves a dot on the first thing
  it hits. The dots of the last sweeps stay on screen (15 sweeps of 5,000 rays on a computer, 12 of 2,000 on a
  phone) and are colored by height or by distance. When something moves, its old dots are taken away and new
  sweeps fill in; when nothing moves, the sweeps stop. Boxes, poles and walls can be added, moved and removed.
  The panel says it is simulated: no real scan pattern, fewer points than the real sensor, no noise, no dark or
  shiny surfaces, and the part the sensor is mounted on is left out.
- Driving (`assets/js/drive.js`): when an AMR moves in the room, its wheels turn as far as it drives. `drive` under
  `room` in its `config.js` has the places and the size of the wheels, and one of four kinds:

  | Kind | Robot | How it drives |
  | --- | --- | --- |
  | `plain` | TurtleBot 4, TurtleBot3 Burger, Andino, RB-WATCHER | The left and the right wheels turn at different speeds, and the robot turns around the middle between them. The four wheels of the RB-WATCHER skid a little in a turn. |
  | `mecanum` | ROSbot XL | Rollers at 45° around each wheel. It can also slide sideways, so it has two more arrow buttons. |
  | `omni` | LeKiwi | Rollers straight across each of its three wheels, which are a third of a turn apart. It can slide sideways too. |
  | `steered` | MPO-700 | Every wheel turns to its new direction first, then rolls. It can slide sideways too. |

  `node tools/check-drive.mjs` checks that no wheel slips where it should not. The Stretch 3 and R1-D also ride on wheels,
  but theirs are fixed in their models, so they do not turn.
- Drive mode: a robot on wheels with no LiDAR and no stereo camera (LeKiwi) gets a "Drive mode" button that opens the same
  room, only to drive around. It appears by itself when `config.js` has a `room` with `drive`, and no `lidar` or `cameras`.
  In a link, `drive=1` opens it.
- To give a robot the LiDAR mode, add a `lidar` entry (the sensor's numbers, and where they come from) and a
  `room` entry (the start view, speed and steps) to its `config.js`, a `lidar-note` to its `page.html`, its
  card's marks in `index.html`, and its frame check in `tools/check-lidar.mjs`.
- Stereo camera robots: 16 of the 57 robots carry a pair of cameras, or a depth camera, in real life. 12 have the
  Camera mode. Spot, Booster T1, H2 Plus and ToddlerBot do not, because no maker file says where the camera sits
  (`data-cameras="view"` or `"no-view"` on the card, `camera-note` in `page.html`, "With stereo camera" on the
  home page).
- Camera mode (`assets/js/stereo.js`, `stereo-math.js`): the same room as the LiDAR mode, seen by the robot's own
  cameras. It shows the pictures of both cameras, live, or both in one for red and cyan paper glasses; the depth
  picture; and the same spots as points in the 3D view, in their own colors ("Point cloud" turns them on and
  off). Press a picture to measure the distance of a spot. LiDAR mode and Camera mode take turns, and the robot
  stays where it is. In a link, `camera=<id>` opens it; `cloud=0` and `at=` work as above.

  | Robot | Camera | Where, and who says so |
  | --- | --- | --- |
  | Stretch 3 | RealSense D435if, RealSense D405 | head, gripper (Hello Robot) |
  | G1, H1 | RealSense D435 | head (Unitree) |
  | H2 | Unitree's own pair | head (Unitree's part) |
  | R1, R1-D | Unitree's own pair | head (Unitree's part; the R1-D has the same head) |
  | Apollo | Luxonis OAK-D Pro W | front and back of the waist (MuJoCo Menagerie) |
  | TurtleBot 4 | Luxonis OAK-D Pro | above the LiDAR (the maker's robot file) |
  | ROSbot XL | Luxonis OAK-D Pro | on a holder above the LiDAR (Husarion) |
  | RB-WATCHER | RealSense D435 | front (Robotnik's robot file) |
  | ALOHA 2 | RealSense D405, four of them | both wrists, above and low in front (MuJoCo Menagerie) |
  | OpenArm | Stereolabs ZED Mini | on top of the body, looking down (the makers' robot file) |

  The depth is worked out from the 3D shapes by casting rays from both cameras: a spot that only one of them sees
  has no depth, and far things are rougher, as with a real pair. It does not compare the two pictures. The panel
  says it is simulated, and what is left out. Unitree publishes no picture size or depth range for the pair in the
  H2 and R1, so those two numbers are assumed, and the panel says so. ALOHA 2 and OpenArm stand still, on a
  table with small things (`room-table.js`). Test: `cd tools && npm install && node check-stereo.mjs [robot ...]`.
- To give a robot the Camera mode, add a `cameras` list (the camera from `camera-models.js`, its place, and where
  that comes from) and a `room` entry to its `config.js`, a `camera-note` to its `page.html`, its card's marks in
  `index.html`, and its rows in `FRAMES` and `LOOKS` in `tools/check-stereo.mjs`.
- To add another kind of sensor to the room: open it with `viewer.room.open()`, add a check box to the box on
  the 3D view with `viewer.room.addSwitch(label, onChange)`, and draw what it sees from `viewer.room.shapes`.
  `lidar.js` and `stereo.js` are the examples, and `panels.js` turns them on and off.
- Teach mode (`assets/js/teach.js`): save poses one by one, then play them back
  in a loop, the way many real robot arms are taught a job. "Copy link" keeps
  the taught motion after `#`, as `#teach=3:0.52,7:-1.2~1:0.3~&tspeed=1`: one
  pose per `~` part (joint number and value, only joints not at the start pose;
  an empty part is the start pose), `tspeed` 0, 1 or 2 for slow, normal, fast.
- Game controller (`assets/js/gamepad.js`): a 3D controller, built from simple
  shapes in three.js, shows which stick, trigger or button moves which joint.
  The joints are split into groups of up to 6; L1 and R1 change the group.
  A real controller (PlayStation, Xbox or another) works through the browser
  Gamepad API, and the 3D controller can be used with a mouse or a finger.
- "Show me" buttons (`assets/js/show-me.js`): the robot acts out a "Try this" tip once. The moves are in
  the tip's `data-show` in `page.html`, for example `<li data-show="pick; joint3=0.4; joint3=0">`: pose
  ids and joint values, with `;` between the steps. Tips without `data-show` have no button.
- Start here (`assets/js/guide.js`): the button on the home page opens the Panda with `?guide=1`, which
  shows three short hints above the 3D view. The hints are the `guide` list in `robots/panda/config.js`,
  and any other robot can have one too.
- Size comparison (`compare.html`, `assets/js/compare.js`): two robots side by side at one scale, next to the outline of a
  person who is 1.70 m tall. With a robot hand in the pair, there is also the outline of a person's hand (18.5 cm). The
  address keeps the choice: `compare.html?a=h1&b=go2`, and `&from=side` shows them from the side. Every robot page links to it.
  - The sizes in its table are measured on the 3D models, in the start pose, when the page loads. The published size of the
    real robot and its source are in `assets/js/compare-robots.js`. If no source gives one, the page says so.
  - On a phone the heaviest pair is not more work to draw than the heaviest robot page: there are no shadows on touch
    screens and no collision check. Without 3D graphics the table still works.
  - Test: `cd tools && npm install && node check-compare.mjs [robot ...]`.
- Joint numbers start hidden on robots with more than 20 joints (`numbers: off` in `page.html`), because
  they cover the robot. The check box shows them.
- Loading: the page asks for the URDF and its meshes in the `<head>`, while the
  JavaScript downloads, and shows a still picture of the robot until the 3D
  view is ready. Teach mode and the game controller load only when opened.
  `vendor/lab-vendor.min.js` holds only the three.js parts the site uses.
- Embed: add `?embed=1` to a robot page to show only the 3D view, for an
  `<iframe>` on another site ("Embed code" on the page writes it for you).
  `?theme=dark` or `?theme=light` picks the colors.
- Home page search: a search box and type buttons filter the robot cards
  (`assets/js/home.js`). The search looks at the name, the short text, the
  DOF and a few extra words in `data-tags` (for example the maker). The
  filter is kept in the address, for example `?type=hands&q=unitree`.
  Without JavaScript every robot shows and the type links jump to each group.
- Font: Inter, self-hosted in `vendor/inter/`.
- All links are relative, so the site works under `/lab/` on any host.
- Hosting on Cloudflare: `wrangler.jsonc` says how the files are published under
  `/lab/`, `_redirects` and `_headers` keep addresses and caching as they were on
  GitHub Pages, and `.assetsignore` lists what is not published. To try it:
  `npx wrangler dev`, then open http://localhost:8787/lab/.

## How the code is laid out

```
index.html                 home page: robot cards, grouped by type (search: assets/js/home.js)
about.html
compare.html               two robots side by side, next to a person (assets/js/compare.js, assets/css/compare.css)
robots/<name>/
  config.js                joint text, start pose, presets, Play motion, collision settings, reach tip
  page.html                the page's own text: settings at the top, then the info cards
  index.html               built from page.html and the shared template (do not edit by hand)
perception/                the live perception page (its own HTML, CSS and JavaScript)
assets/css/                site.css (whole site), robot.css (robot pages)
assets/js/                 the code, see below
assets/robots/<name>/      URDF, GLB meshes, LICENSE.txt, SOURCE.md
vendor/                    third-party code and font, with licenses (do not edit, see vendor/README.md)
tools/                     scripts for building pages, converting models and checks (the site does not load them)
```

What runs on a robot page, in `assets/js/`:

| File | What it does |
| --- | --- |
| `robot-page.js` | Starts a robot page: finds the page's elements and starts the viewer, share links and panels. |
| `robot-viewer.js` | The viewer: loads the URDF, builds the sliders, and keeps the robot's state (joints, locks, poses, Reset, Play motion). A list at its top says where the other parts are. |
| `viewer-stage.js` | Scene, camera, lights, floor, grid and the Front / Side / Top / Under views. |
| `viewer-drag.js` | Drag a part of the robot to move its joint. |
| `viewer-tags.js` | Joint numbers drawn over the 3D view. |
| `viewer-blink.js` | Parts that blink red when a move is stopped or a lock holds them. |
| `viewer-paths.js` | Collision checks along a move, and the way back to the start pose. |
| `viewer-body.js` | Points on the robot's surface, to stop it before it drives into something. |
| `viewer-format.js` | Joint values as text (degrees, millimeters) and the start pose value. |
| `collision.js` | The self-collision check (meshes turned into small cubes). |
| `motion.js` | The steps of Play motion. |
| `share.js` | "Copy link", "Embed code" and opening a shared link. |
| `panels.js` | The "Try" buttons. Loads `teach.js`, `gamepad.js`, `reach.js`, `lidar.js` and `stereo.js` only when their panel opens. |
| `teach.js`, `gamepad.js`, `reach.js` | Teach mode, the game controller, the reach view. |
| `room.js`, `move.js` | The room of the LiDAR mode and the Camera mode, and the arrow buttons that move the robot in it. Only on those robots' pages. |
| `drive.js` | How far each wheel turns when a robot on wheels drives. |
| `lidar.js`, `lidar-scan.js` | The LiDAR: its panel and the point cloud, and the ray math. |
| `stereo.js`, `stereo-math.js` | The stereo cameras: the panel with both pictures, and the depth math. |
| `camera-models.js`, `room-table.js` | The numbers of each camera model, and the things on ALOHA 2's table. |
| `compare.js` | The size comparison, `compare.html`: the lists, the table, the row of robots and the camera. |
| `compare-robots.js` | The robots in its lists, with their published sizes and the sources. |
| `compare-shapes.js`, `load-robot.js` | The outlines of the person and the hand, and a robot model to look at (no sliders). |
| `site.js` | Theme toggle, phone menu and footer year, on every page. |
| `show-me.js` | The "Show me" buttons on the "Try this" tips. |
| `guide.js` | The "Start here" guide. Loads only with `?guide=1`. |

Where to change what:

- Text about one robot (heading, intro, check box labels, info cards): `robots/<name>/page.html`,
  then `node tools/build-robot-pages.mjs`.
- Something on every robot page (head, header, view options, footer, a script tag):
  `tools/robot-page-template.mjs`, then `node tools/build-robot-pages.mjs`.
- Joints, poses, motions and collision settings of one robot: `robots/<name>/config.js`.
- What a "Show me" button does: `data-show` on that tip in `robots/<name>/page.html`, then build the pages.
- How the viewer behaves: the files in `assets/js/` above.

Checks to run before a change goes live (from the lab folder):

```sh
node tools/build-robot-pages.mjs --check   # every robot page is built from its page.html
node tools/check-configs.mjs               # every config.js and "Show me" step matches its URDF
cd tools && npm install && node check-reach.mjs   # reach view numbers (arm pages)
node check-lidar.mjs                              # LiDAR mode: point cloud, room, moving (still in tools/)
node check-drive.mjs                              # how the wheels of the AMRs turn (still in tools/)
node check-stereo.mjs                             # Camera mode: both cameras, depth, points (still in tools/)
node check-no-3d.mjs                              # robot page on a device with no 3D graphics (still in tools/)
node check-compare.mjs                            # the size comparison, and every robot's size (still in tools/)
```

## Run locally

```sh
mkdir -p /tmp/site && ln -s "$PWD" /tmp/site/lab
python3 -m http.server 8000 --directory /tmp/site
# open http://localhost:8000/lab/
```

## Adding a robot

1. Check the license allows redistribution. Put the model in
   `assets/robots/<name>/` with the license and a `SOURCE.md`.
   - From a URDF with STL meshes: `cd tools && npm install && node convert-meshes.mjs <stlDir> <outDir>`.
   - From a MuJoCo (MJCF) model: `pip install mujoco`, then
     `python3 tools/mjcf_to_urdf.py model.xml <outDir> <name>` and
     `node tools/compress-glb.mjs <outDir>/meshes`.
     Parts that MuJoCo ties together with an equality constraint (gripper fingers, a leg linkage)
     become mimic joints with `--mimic CHILD=LEADER[:MULT[:OFFSET]]`. For a linkage,
     `python3 tools/fit_mimic.py model.xml --leader <joint> --followers <joints...>` finds MULT and OFFSET.
     `tools/build-menagerie-robots.sh` rebuilds all the MuJoCo Menagerie robots, and
     `tools/build-open-duck-mini.sh` rebuilds Open Duck Mini v2.
   - From a URDF with .stl or .dae meshes (the Unitree models): `python3 tools/urdf_to_web.py robot.urdf <outDir> <name>`
     and `node tools/compress-glb.mjs <outDir>/meshes`. `tools/build-unitree-robots.sh` rebuilds A2, H2, H2 Plus, R1, R1 Air, R1-D and the Unitree and Inspire hands.
     `tools/build-hand-robots.sh` rebuilds the hands that come from their makers' own repositories.
   - From a maker's xacro files (the AMRs): write a short plain URDF with the numbers filled in, as in `tools/amr/`, and use the
     same two commands. `tools/build-amr-robots.sh` rebuilds the first four AMRs.
     `tools/build-buildable-robots.sh` rebuilds the 15 robots that were added for people who want to build one, with short URDFs in `tools/buildable/`.
2. Copy `config.js` and `page.html` from one of `robots/<name>/` (for example `robots/panda/`)
   into a new `robots/<name>/` folder. Edit `config.js` (URDF path, joint text, start pose, presets,
   collision settings, and an optional `motion`) and `page.html` (the settings at the top are listed
   in `tools/build-robot-pages.mjs`, with `build: yes` or `no` for the build tag, then the info cards). Add the card picture as
   `assets/img/<name>-card.png` and `.webp`.
3. Run `node tools/build-robot-pages.mjs`. It writes the robot's `index.html`.
4. Add a card to `index.html` under the right type, and run `python3 tools/build_sitemap.py`.
   Add a line for the size comparison to `assets/js/compare-robots.js`, with a published size if you find one.
5. Run `node tools/check-configs.mjs`. It checks that every joint, preset and Play motion step
   in each `config.js` names something that is really in the robot's URDF, and that the card has the same tags as the page.
6. Run the tests in `tools/` (`cd tools && npm install` first). Each one prints PASS or FAIL lines and ends with 1 when
   something is wrong:

   | Test | What it checks |
   | --- | --- |
   | `node build-robot-pages.mjs --check` | the built pages match their `page.html` and `config.js` |
   | `node check-configs.mjs` | the settings match the URDF, and the cards match the pages |
   | `node check-poses.mjs [robot...]` | no pose and no Play motion step makes parts touch, on the way there too |
   | `node check-home.mjs` | the search box, the filters and the build tag on the home page |
   | `node check-reach.mjs` | the reach of the arms, against the makers' numbers |
   | `node check-drive.mjs` | the wheels roll without slipping |
   | `node check-lidar.mjs [robot...]` | the LiDAR mode |
   | `node check-stereo.mjs [robot...]` | the Camera mode |
   | `node check-no-3d.mjs` | a page still works on a device without 3D graphics |
   | `node check-compare.mjs [robot...]` | the size comparison, and each robot's size against its published size |

## License

Site code: MIT (see `LICENSE`). Robot models and vendored libraries keep
their own licenses, listed above and in `vendor/README.md`.
