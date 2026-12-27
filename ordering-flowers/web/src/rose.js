// The hero rose: petals and sepals (living nets), stem and leaves (static), all in the light of the shop.
// createRose(stage, assets) -> {object3d, setBloom(q 0..1), setYaw(rad), update(dt) -> stillMoving, raycast(ray) -> bool}
import * as THREE from 'three';
import { petalMaterial } from './petals.js';
import { readNets, readLight, makeBloom } from './flower.js';
import { B2T } from './light.js';
import views from '../views.json';
import atlas from '../rose_atlas.json';

export async function createRose(stage, assets) {
  const L = stage.shopLight, rep = { wrap: THREE.RepeatWrapping, anisotropy: 4 }, srgb = { srgb: true };
  const [flower, green, light, slight, front, back, normal, orm, detail, lf, lb, ln, lo] = await Promise.all([
    assets.gltf('rose.glb'), assets.gltf('rose_green.glb'), assets.buffer('rose_petals_light.bin').then(readLight), assets.buffer('rose_sepals_light.bin').then(readLight),
    assets.texture('rose_petal_front', srgb), assets.texture('rose_petal_back', srgb), assets.texture('rose_petal_normal'), assets.texture('rose_petal_orm'), assets.texture('petal_detail_normal', rep),
    assets.texture('rose_leaf_front', srgb), assets.texture('rose_leaf_back', srgb), assets.texture('rose_leaf_normal'), assets.texture('rose_leaf_orm')]);

  // stand (yaw, about the vertical) > tilt (three axes) > Blender frame of the bloom
  const stand = new THREE.Group(), tilt = new THREE.Group(), frame = new THREE.Group(), b = views.bloom; stand.position.set(b.pos[0], b.pos[2], -b.pos[1]);
  tilt.rotation.set(b.tiltX * Math.PI / 180, 0, b.tiltY * Math.PI / 180, 'XYZ'); frame.matrixAutoUpdate = false; frame.matrix.copy(B2T); frame.rotation.setFromRotationMatrix(B2T); stand.add(tilt); tilt.add(frame);

  const petalMat = petalMaterial(L, { front, back, normal, orm, detail }, { relief: 1, detail: .4 });
  const sepalMat = petalMaterial(L, { front: lf, back: lb, normal: ln, orm: lo, detail }, { relief: 1, detail: .25, detailRepeat: 36 / 6, diffuse: 1, tau: [.055, .115, .018], refAlbedo: [.10, .20, .07], sheen: [.02, .03, .02], specular: .8 });
  const nets = readNets(flower.scene), petals = makeBloom(L, nets.petals, light, petalMat), sepals = makeBloom(L, nets.sepals, slight, sepalMat, atlas.sepals);
  frame.add(petals.object, sepals.object);

  // static green: one material, upper and lower faces told apart by _side
  const leaf = new THREE.MeshPhysicalMaterial({ map: lf, normalMap: ln, roughnessMap: lo, metalness: 0, roughness: 1, clearcoat: .22, clearcoatRoughness: .42, specularIntensity: .8 });
  leaf.userData.uniforms = { tUnder: { value: lb } }; leaf.userData.textures = [lb];
  L.apply(leaf, { kind: 'plant', tau: [.62, .68, .32], key: 'leaf', hook(s) {
    s.vertexShader = s.vertexShader.replace('varying vec3 vWPos;', 'varying vec3 vWPos; attribute float _side; varying float vSide;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSide = _side;');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vWPos;', 'varying vec3 vWPos; varying float vSide; uniform sampler2D tUnder;')
      .replace('#include <map_fragment>', 'vec4 under = texture2D(tUnder, vMapUv), upper = texture2D(map, vMapUv); diffuseColor.rgb *= vSide < 0. ? under.rgb : upper.rgb;')
      .replace('vec3 tauT = uTau;', 'float thin = 1. - texture2D(roughnessMap, vRoughnessMapUv).b; vec3 tauT = uTau * upper.rgb * thin * thin * 1.6;');
  } });
  const plant = green.scene; plant.traverse(o => { if (!o.isMesh) return; const g = o.geometry; g.setAttribute('aAO', g.attributes.color); if (!g.attributes._side) g.setAttribute('_side', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); o.material = leaf; o.castShadow = o.receiveShadow = true; });
  tilt.add(plant);

  const ball = new THREE.Sphere(new THREE.Vector3(), .048), move = () => { petals.relight(); sepals.relight(); stage.invalidate({ shadows: true }); };
  const rose = {
    object3d: stand, petals, sepals, petalMat, leaf,
    setBloom(q) { petals.set(q); sepals.set(q); stage.invalidate({ shadows: true }); },
    setYaw(r) { stand.rotation.y = r; stand.updateMatrixWorld(true); move(); },
    relight: move, update() { return false; },
    raycast(ray) { stand.getWorldPosition(ball.center); ball.center.y += .02; return ray.intersectsSphere(ball); },
  };
  stand.updateMatrixWorld(true); rose.setBloom(0); rose.setYaw(0); return rose;
}
