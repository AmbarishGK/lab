// Unitree R1-D (20 sliders, the model in unitreerobotics/unitree_ros): two 7 joint arms with grippers,
// a waist, a head and a lifting column on a wheeled base. Values are radians, and meters for the
// column and the grippers. The base is held still, so its wheels and casters do not turn.
import { armJoints, armsOut, waveHello } from '../r1/config.js';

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
