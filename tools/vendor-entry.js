// Entry for vendor/lab-vendor.min.js. Only the three.js parts the site uses are exported,
// so the minifier can leave the rest out. Add a name here when a page needs a new one
// (assets/js/*.js and robots/*/*.js import from the bundle by name).
export {
  Box3, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight,
  Euler, EventDispatcher, ExtrudeGeometry, GridHelper, Group, HemisphereLight, LoadingManager, MathUtils, Matrix4,
  Mesh, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster,
  SRGBColorSpace, Scene, ShadowMaterial, Shape, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
// Used by perception/perception.js (point cloud, boxes and labels).
export {
  AxesHelper, CanvasTexture, EdgesGeometry, LineBasicMaterial, LineDashedMaterial, LineSegments, Points,
  PointsMaterial, Sprite, SpriteMaterial,
} from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
export { default as URDFLoader } from 'urdf-loader/src/URDFLoader.js';
