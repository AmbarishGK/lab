// Unitree R1-D (20 sliders, the model in unitreerobotics/unitree_ros): two 7 joint arms with grippers,
// a waist, a head and a lifting column on a wheeled base. Values are radians, and meters for the
// column and the grippers. The base is held still, so its wheels and casters do not turn. In the LiDAR mode the
// arrow buttons move the whole robot.
import { armJoints, armsOut, waveHello } from '../r1/config.js';
import { UNITREE_BINOCULAR } from '../../assets/js/camera-models.js';

const joints = {
  lift_stage1_joint: { group: 'Body', label: 'Lift', help: 'Raises and lowers the upper body on the column. The two parts of the column slide together.' },
  waist_yaw_joint: { group: 'Body', label: 'Waist twist', help: 'Turns the upper body left and right.' },
};
for (const s of ['left', 'right']) {
  const arm = s === 'left' ? 'Left arm' : 'Right arm';
  for (const k of ['shoulder_pitch', 'shoulder_roll', 'shoulder_yaw', 'elbow', 'wrist_roll']) joints[`${s}_${k}_joint`] = armJoints[`${s}_${k}_joint`];
  Object.assign(joints, {
    [`${s}_wrist_pitch_joint`]: { group: arm, label: 'Wrist (up/down)', help: 'Bends the hand up and down.' },
    [`${s}_wrist_yaw_joint`]: { group: arm, label: 'Wrist (side)', help: 'Bends the hand left and right.' },
    [`${s}_dex1_finger_joint_1`]: { group: arm, label: 'Gripper', help: 'Closes the two fingers. At 0 the gripper is fully open. Both fingers move together.' },
  });
}
Object.assign(joints, {
  head_pitch_joint: { group: 'Head', label: 'Head (up/down)', help: 'Tips the head up and down, like a nod.' },
  head_yaw_joint: { group: 'Head', label: 'Head turn', help: 'Turns the head left and right.' },
});

const linkLabels = {
  base_link: 'wheeled base', Left_Wheel_link: 'wheel', Right_Wheel_link: 'wheel',
  lift_mount_link: 'column', lift_stage1_link: 'column', lift_stage2_link: 'column',
  pelvis_link: 'hips', waist_yaw_link: 'chest', head_pitch_Link: 'neck', head_yaw_Link: 'head',
};
for (const c of ['front_left', 'front_right', 'rear_left', 'rear_right']) {
  linkLabels[`${c}_caster_Yaw_link`] = linkLabels[`${c}_caster_Roll_link`] = 'caster wheel';
}
for (const s of ['left', 'right']) {
  Object.assign(linkLabels, {
    [`${s}_shoulder_pitch_Link`]: `${s} shoulder`, [`${s}_shoulder_roll_link`]: `${s} shoulder`,
    [`${s}_shoulder_yaw_link`]: `${s} upper arm`, [`${s}_elbow_link`]: `${s} forearm`,
    [`${s}_wrist_roll_link`]: `${s} wrist`, [`${s}_wrist_pitch_link`]: `${s} wrist`, [`${s}_wrist_yaw_link`]: `${s} wrist`,
    [`${s}_dex1_base_link`]: `${s} gripper`, [`${s}_dex1_camera_link`]: `${s} gripper camera`,
    [`${s}_dex1_finger_link_1`]: `${s} gripper finger`, [`${s}_dex1_finger_link_2`]: `${s} gripper finger`,
  });
}

// Forearms a little down and forward, so the hands stay clear of the wide base.
const rest = { left_shoulder_roll_joint: 0.15, right_shoulder_roll_joint: -0.15, left_elbow_joint: 0.6, right_elbow_joint: 0.6 };
const ready = { left_shoulder_pitch_joint: -0.4, right_shoulder_pitch_joint: -0.4, left_elbow_joint: 0.3, right_elbow_joint: 0.3 };

const wave = { ...rest, right_shoulder_roll_joint: -1.4, right_shoulder_yaw_joint: -1.5, right_elbow_joint: 0, head_pitch_joint: 0.15 };

const presets = [
  { id: 'wave', label: 'Wave', values: wave },
  { id: 'tpose', label: 'Arms out', values: armsOut },
  { id: 'lift', label: 'Lift up', values: { ...rest, lift_stage1_joint: 0.425, head_pitch_joint: 0.3 } },
  { id: 'grab', label: 'Reach and grab', values: { ...ready, left_dex1_finger_joint_1: 0.035, right_dex1_finger_joint_1: 0.035, head_pitch_joint: 0.4 } },
  { id: 'turn', label: 'Turn and look', values: { ...rest, waist_yaw_joint: 0.5, head_yaw_joint: 0.6, lift_stage1_joint: 0.2 } },
];

export default {
  urdf: '../../assets/robots/r1d/r1d.urdf',
  // The LiDAR (assets/js/lidar.js). Unitree's R1-A-D developer guide says: a Livox MID-360 on the Flagship
  // edition and a Unitree L2 on the Standard and Smart editions, on the base, tilted 30 degrees.
  // (https://support.unitree.com/home/en/R1-A-D_SDK_Development_Guide/lidar_services, checked 2026-12-23)
  // This is the MID-360, because the model's base has that sensor's dome on it, as in the guide's drawing of the
  // Flagship edition.
  // Mount: the guide gives (-133.184, -0.016, -47.115) mm and a pitch of -30 degrees "relative to the robot".
  // With the signs turned around, that is the dome on the front of the model's base, to within 6 mm, and the
  // 30 degree slope that it sits on. With the signs as written it would be inside the base, under the column.
  // Numbers from https://www.livoxtech.com/mid-360/specs.
  lidar: {
    name: 'Livox MID-360', where: 'on the front of the base, tilted forward 30°', mountSource: "Unitree's developer guide",
    parent: 'base_link', xyz: [0.133184, 0.000016, 0.047115], rpy: [0, Math.PI / 6, 0],
    hFov: [-180, 180], vFov: [-7, 52],
    range: 40, blind: 0.1,
    colorTop: 2.5, // meters: the top of the height colors (the height of the room)
    sees: 'From the front of the base, 20 cm up, it sees the floor and the things ahead. Behind it, it mostly sees the robot itself. The Flagship edition has this sensor; the Standard and Smart editions have a Unitree L2 in the same place.',
    fovText: 'It sees 360° around, from 7° below its flat plane to 52° above, and here that plane is tilted forward 30°.',
    rangeText: 'Livox gives 40 m on dark surfaces (70 m on bright ones) and a 10 cm blind zone.',
    realPoints: 'The real MID-360 measures 200,000 points a second, in its own pattern that does not repeat.',
    sourceName: 'Livox MID-360 specs', sourceUrl: 'https://www.livoxtech.com/mid-360/specs',
  },
  // The LiDAR mode's room, where it can drive (assets/js/move.js explains these).
  room: {
    view: { target: [0.75, 0.6, 0], dir: [-0.75, 0.45, 0.82], distance: 4 },
    speed: 0.4, turn: 0.9,
  },
  // Camera view (assets/js/stereo.js). Unitree lists a "Binocular Camera" with "Binocular FOV: Horizontal 146, Vertical 124"
  // (https://www.unitree.com/R1-D, checked 2026-12-23). Its r1d.urdf has no camera, but its head part is the same as the
  // R1's, point for point, so the camera sits where Unitree's R1.urdf has it (see ../r1/config.js).
  cameras: [{
    ...UNITREE_BINOCULAR, id: 'head', label: 'Head', where: 'in the head, looking 20° down', mountSource: "Unitree's own file of the R1, which has the same head,",
    parent: 'head_yaw_Link', skip: ['head_pitch_Link'], xyz: [0.079, 0.03, -0.02601], rpy: [0, 0.34907, 0], light: 1,
    sees: 'Its two lenses sit about as far apart as your eyes and look a little down. Raise the <strong>Lift</strong> and see the pictures change.',
    fovText: 'Unitree gives 146° across and 124° up and down for this camera. This view shows the middle 100° by 75°, because a flat picture stretches the edges.',
    rangeText: 'Unitree gives no depth range, so this view starts at 40 cm and the way the depth gets rougher is a guess.',
    sourceName: 'Unitree R1-D page', sourceUrl: 'https://www.unitree.com/R1-D',
  }],
  meshColors: true,
  viewDir: [0.85, 0.35, 1],
  home: rest,
  joints,
  linkLabels,
  collision: {
    voxel: 0.005, floor: 'start', floorMargin: 0.03,
    // These pairs touch in every pose: the shoulder part turns inside the chest cover, the waist sits on
    // top of the column, the rear casters sit in the base, and the two finger rails slide side by side.
    ignore: [
      ['waist_yaw_link', 'left_shoulder_roll_link'], ['waist_yaw_link', 'right_shoulder_roll_link'],
      ['lift_stage2_link', 'waist_yaw_link'],
      // The head turns on a neck about 1 cm above the chest at every angle; at this voxel size they seem to touch.
      ['waist_yaw_link', 'head_yaw_Link'],
      ['base_link', 'rear_left_caster_Roll_link'], ['base_link', 'rear_right_caster_Roll_link'],
      ['left_dex1_finger_link_1', 'left_dex1_finger_link_2'], ['right_dex1_finger_link_1', 'right_dex1_finger_link_2'],
    ],
  },
  floorName: 'floor',
  presets,
  motion: [...waveHello(presets[0].values), 'home', 'tpose', 'home', 'lift', 'home', 'grab', 'home', 'turn', 'home'],
};
