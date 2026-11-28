// The only parts of three.js the site uses (the 3D book on /books). Importing this file
// instead of the 'three' namespace lets the bundler drop the rest of the library.
export {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three'
