// The two outlines that robots are compared with in compare.html: a standing person and an open hand.
// Each one is a flat shape. They are drawn here, not taken from a real person.
import { Color, EdgesGeometry, ExtrudeGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, Shape, Vector2 } from '../../vendor/lab-vendor.min.js';

// How tall the person is, in meters. Adults are 1.71 m (men) and 1.59 m (women) on average worldwide:
// https://ourworldindata.org/human-height. 1.70 m is a round number that many people know as a person's height.
export const PERSON = 1.7;
// How long the hand is, from the wrist to the tip of the middle finger. Adults' hands are 19.3 cm (men) and
// 17.3 cm (women) on average: https://www.healthline.com/health/average-hand-size. This is close to the middle.
export const HAND = 0.185;

// The right half of the person, from between the legs around to the top of the head, as parts of the height.
// The places of the joints follow the average body proportions of Drillis and Contini (1966): knee 0.285,
// hip 0.53, wrist 0.485, elbow 0.63, shoulder 0.82, and shoulders 0.26 wide.
const HALF_PERSON = [
  [0, 0.47], [0.017, 0.38], [0.02, 0.285], [0.018, 0.2], [0.028, 0.05], [0.022, 0.004], [0.05, 0], [0.085, 0.004], // inside of the leg, foot
  [0.07, 0.05], [0.078, 0.2], [0.076, 0.285], [0.096, 0.42], [0.098, 0.5], [0.08, 0.62], [0.096, 0.74],               // outside of the leg, hip, waist
  [0.116, 0.63], [0.146, 0.49], [0.146, 0.44], [0.162, 0.378], [0.178, 0.43], [0.172, 0.49], [0.156, 0.63],           // arm and hand
  [0.138, 0.775], [0.105, 0.815], [0.045, 0.836], [0.033, 0.862], [0.041, 0.895], [0.045, 0.945], [0.028, 0.988], [0, 1], // shoulder, neck, head
];
// A right hand seen from the palm, in centimeters, from the wrist around.
const HAND_CM = [
  [-2.9, 0], [-3.5, 2.6], [-4.1, 5.5], [-4.3, 9.3], [-4.8, 13], [-4.3, 14.1], [-3.5, 13.3], [-2.6, 10.2], // little finger
  [-2.75, 15.6], [-1.95, 16.9], [-1.1, 15.9], [-0.5, 10.9], [-0.35, 17.2], [0.5, 18.3], [1.35, 17.3], [1.5, 10.9], // ring and middle
  [2.4, 15.5], [3.35, 16.6], [4.05, 15.3], [3.9, 9.6], [4.4, 7.8], [6.4, 10.2], [7.6, 10.7], [7.8, 9.4], [5.9, 5.3], [3.7, 2.4], [2.9, 0], // index and thumb
];

function outline(points, scale) {
  const shape = new Shape();
  shape.moveTo(points[0][0] * scale, points[0][1] * scale);
  shape.splineThru(points.slice(1).map(([x, y]) => new Vector2(x * scale, y * scale)));
  const geometry = new ExtrudeGeometry(shape, { depth: 0.002, bevelEnabled: false, curveSegments: 6 });
  const fill = new Mesh(geometry, new MeshStandardMaterial({ transparent: true, opacity: 0.3, depthWrite: false, roughness: 1 }));
  const line = new LineSegments(new EdgesGeometry(geometry, 40), new LineBasicMaterial());
  const group = new Group();
  group.add(fill, line);
  group.setColor = (hex) => {
    fill.material.color = new Color(hex);
    fill.material.emissive = new Color(hex); // so it looks the same from every side
    fill.material.emissiveIntensity = 0.5;
    line.material.color = new Color(hex);
  };
  return group;
}

/** The person: a flat shape that stands on y = 0, facing z, with x to the side. */
export function personOutline() {
  const left = HALF_PERSON.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return outline([...HALF_PERSON, ...left, HALF_PERSON[0]], PERSON);
}

/** The hand, fingers up, in the same way. */
export function handOutline() {
  return outline([...HAND_CM, HAND_CM[0]], HAND / 18.5);
}
