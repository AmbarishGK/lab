// Small helpers for joint values: units, display text and the start pose.
// URDF joint values are radians for turning joints and meters for sliding (prismatic) joints.

export const DEG = 180 / Math.PI;

/** Radians as degrees text, like "12.5°". Tiny values show as 0. */
export const fmtDeg = (rad) => {
  const d = rad * DEG;
  return (Math.abs(d) < 0.05 ? 0 : d).toFixed(1) + '°';
};

/** Meters as millimeters text, like "12.5 mm". Sliding joints move in meters; the page shows millimeters. */
export const fmtMm = (m) => {
  const mm = m * 1000;
  return (Math.abs(mm) < 0.05 ? 0 : mm).toFixed(1) + ' mm';
};

/** True for a sliding (prismatic) joint, false for a turning one. */
export const isSliding = (joint) => joint.jointType === 'prismatic';

/** A joint value as text in the joint's own unit (degrees or millimeters). */
export const fmtJoint = (joint, v) => (isSliding(joint) ? fmtMm(v) : fmtDeg(v));

/** A joint's start pose value: o.home[joint] if set, else 0, kept inside the joint limits. */
export const homeValue = (o, joint) => {
  const v = o.home && joint.name in o.home ? o.home[joint.name] : 0;
  return Math.min(joint.limit.upper, Math.max(joint.limit.lower, v));
};

/** True while the page shows its dark colors. */
export const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
