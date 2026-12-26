// Loads one robot model to look at: at its start pose, with no sliders and no collision check.
// The robot pages have their own loader in robot-viewer.js, which also needs those. If you change how the
// meshes get their colors there, change it here too.
import { Color, Group, LoadingManager, MeshStandardMaterial, SRGBColorSpace, GLTFLoader, MeshoptDecoder, URDFLoader } from '../../vendor/lab-vendor.min.js';
import { homeValue } from './viewer-format.js';

const LAB = new URL('../../', import.meta.url); // the lab's folder, wherever the site is hosted

/**
 * @param {string} slug                            the robot's folder in robots/
 * @param {(loaded: number, total: number) => void} [onProgress]  called after each file
 * @returns {Promise<Group>}  the robot, in meters: x to its front, y to its left, z up
 */
export async function loadRobot(slug, onProgress = () => {}) {
  const page = new URL(`robots/${slug}/`, LAB);
  const config = (await import(new URL('config.js', page).href)).default;

  const manager = new LoadingManager();
  const gltf = new GLTFLoader(manager);
  gltf.setMeshoptDecoder(MeshoptDecoder);
  const loader = new URDFLoader(manager);
  loader.parseCollision = false;
  loader.loadMeshCb = (path, _manager, urdfMaterial, done) => {
    gltf.load(path, (res) => {
      const c = urdfMaterial ? urdfMaterial.color : new Color(0.8, 0.8, 0.8);
      const urdfColor = new Color().setRGB(c.r, c.g, c.b, SRGBColorSpace);
      res.scene.traverse((m) => {
        if (!m.isMesh) return;
        const color = config.meshColors && m.material && m.material.color ? m.material.color.clone() : urdfColor;
        m.material = new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true });
        m.castShadow = true;
      });
      done(res.scene);
    }, undefined, (err) => done(null, err));
  };

  const robot = await new Promise((resolve, reject) => {
    let model = null;
    manager.onProgress = (_url, loaded, total) => onProgress(loaded, total);
    manager.onError = (url) => reject(new Error(`Could not load ${url}`));
    manager.onLoad = () => { if (model) resolve(model); };
    loader.load(new URL(config.urdf, page).href, (r) => { model = r; }, undefined, reject);
  });

  robot.traverse((c) => {
    if (c.isURDFJoint && c.jointType !== 'fixed' && !c.isURDFMimicJoint && !c.mimicJoint) robot.setJointValue(c.name, homeValue(config, c));
  });
  const group = new Group();
  group.add(robot);
  return group;
}

/** Frees the graphics memory of a robot that is no longer shown. */
export function disposeRobot(group) {
  group.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
}
