(() => {
  const THREE = window.THREE;
  const canvas = document.getElementById('glView');
  const scene3d = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 48);
  const renderer = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl'), antialias: true, powerPreference: 'high-performance' });
  const world = new THREE.Group();
  const actors = new THREE.Group();
  const gates = [];
  let worldKey = '';
  let actorTime = 0;
  let lastFrame = 0;
  let scareModel = null;
  const scareScene = new THREE.Scene();
  const scareCamera = new THREE.PerspectiveCamera(52, 1, 0.05, 30);
  const scareLight = new THREE.PointLight(0xffc9b0, 1.8, 12);
  scareScene.background = new THREE.Color(0x030106);
  scareScene.add(new THREE.AmbientLight(0x858080, 1.2));
  scareLight.position.set(0, 1.2, -1.5);
  scareScene.add(scareLight);
  scareCamera.position.set(0, 0.1, 0);
  scareCamera.lookAt(0, 0, -1);
  scene3d.add(world, actors);
  const ambient = new THREE.HemisphereLight(0x8e829b, 0x171018, 1.05);
  const keyLight = new THREE.DirectionalLight(0xc9bdcf, 1.15);
  keyLight.position.set(-5, 9, 4);
  const flashlight = new THREE.SpotLight(0xffe6bc, 3.2, 10, Math.PI / 7, 0.7, 1.5);
  let flashlightNextFlicker = performance.now() + 6500;
  let flashlightFlickerStart = 0;
  let flashlightFlickerUntil = 0;
  let flashlightDarkUntil = 0;
  scene3d.add(ambient, keyLight, flashlight, flashlight.target);

  const materialCache = new Map();
  const material = (color, emissive = 0x000000, intensity = 0) => {
    const key = `${color}|${emissive}|${intensity}`;
    if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshStandardMaterial({
      color, emissive, emissiveIntensity: intensity, roughness: 0.82, metalness: 0.04
    }));
    return materialCache.get(key);
  };
  const mats = {
    toyWall: material(0x4b3546), toyTrim: material(0x573b29), toyGold: material(0xb28a48),
    castleWall: material(0x4a4b53), castleStone: material(0x6a6870), iron: material(0x292a30),
    castleDoor: material(0x8a1828), castleGlass: material(0x3f69a5, 0x14274b, 0.25),
    theaterWall: material(0x30131c), curtain: material(0x6c1427), gold: material(0xb38a43),
    hedge: material(0x173b22), floor: material(0x19161d), dark: material(0x09070a),
    wood: material(0x4b2d1d), porcelain: material(0xd0c3b0), skin: material(0xb89c93),
    hair: material(0x180f17), cloak: material(0x21121c), eye: material(0xff4b8c, 0xff236b, 1.8),
    redEye: material(0xff283c, 0xff1025, 2.1), bone: material(0xeee4d0), steel: material(0x8c929c),
    steelDark: material(0x424a55), leather: material(0x241a18), knightCloth: material(0x4c1822),
    puppetCloth: material(0x38212a), puppetFace: material(0xd5c4aa), puppetHair: material(0x4a1b25),
    flame: material(0xffa34f, 0xff6820, 2.5), crystal: material(0x82e8ff, 0x2ab6ff, 2.4),
    mainCrystal: material(0xffe18a, 0xffa92d, 2.7), portal: material(0x9d61df, 0x6d28b3, 2)
  };
  const mesh = (geometry, mat, parent) => {
    const item = new THREE.Mesh(geometry, mat);
    parent.add(item);
    return item;
  };
  const box = (parent, x, y, z, sx, sy, sz, mat) => {
    const item = mesh(new THREE.BoxGeometry(sx, sy, sz), mat, parent);
    item.position.set(x, y, z);
    return item;
  };
  const sphere = (parent, x, y, z, sx, sy, sz, mat, detail = 12) => {
    const item = mesh(new THREE.SphereGeometry(1, detail, Math.max(8, detail - 2)), mat, parent);
    item.position.set(x, y, z);
    item.scale.set(sx, sy, sz);
    return item;
  };
  const cylinder = (parent, x, y, z, rTop, rBottom, height, mat, sides = 10) => {
    const item = mesh(new THREE.CylinderGeometry(rTop, rBottom, height, sides), mat, parent);
    item.position.set(x, y, z);
    return item;
  };
  const groupAt = (parent, x, y, z) => {
    const item = new THREE.Group();
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  };
  const clearGroup = (group) => {
    group.traverse(item => {
      if (item.geometry) item.geometry.dispose();
    });
    group.clear();
  };

  function makeHumanoid(type, parent, scale = 1) {
    const root = new THREE.Group();
    parent.add(root);
    root.scale.setScalar(scale);
    if (type === 'bierce' || type === 'mara') {
      box(root, 0, 0.63, 0, 0.58, 0.8, 0.36, mats.cloak);
      box(root, 0, 1.0, -0.2, 0.07, 0.22, 0.04, mats.bone);
      sphere(root, 0, 1.47, 0, 0.25, 0.34, 0.22, mats.skin, 14);
      sphere(root, 0, 1.7, 0, 0.29, 0.18, 0.24, mats.hair, 12);
      for (const side of [-1, 1]) {
        sphere(root, side * 0.22, 1.42, 0.015, 0.075, 0.25, 0.19, mats.hair, 10);
        sphere(root, side * 0.075, 1.48, -0.205, 0.04, 0.025, 0.025, mats.dark, 8);
        sphere(root, side * 0.075, 1.48, -0.229, 0.021, 0.016, 0.012, mats.eye, 8);
      }
      sphere(root, 0, 0.97, -0.2, 0.045, 0.06, 0.03, mats.eye, 8);
      return root;
    }
    const knight = type.includes('knight');
    const puppet = type.includes('puppet');
    const boss = type.toLowerCase().includes('boss');
    const darkMonkey = type === 'darkMonkey' || type === 'monkeyBoss';
    const torsoMat = knight ? mats.steelDark : puppet ? material(type === 'puppet' ? 0x57212c : 0x21101f) : darkMonkey ? material(0x211926) : material(0x4a2d23);
    box(root, 0, 0.82, 0, 0.48, 0.66, 0.3, torsoMat);
    box(root, 0, 0.55, -0.01, 0.5, 0.13, 0.32, knight ? mats.leather : torsoMat);
    for (const side of [-1, 1]) {
      cylinder(root, side * 0.3, 0.75, 0, 0.09, 0.075, 0.55, torsoMat, 8).rotation.z = side * -0.12;
      cylinder(root, side * 0.13, 0.28, 0, 0.085, 0.075, 0.42, knight ? mats.steelDark : mats.wood, 8);
      if (knight) {
        sphere(root, side * 0.31, 1.05, 0, 0.14, 0.15, 0.13, mats.steel, 9);
        box(root, side * 0.3, 0.72, -0.17, 0.16, 0.22, 0.1, mats.steel);
      } else if (puppet) {
        sphere(root, side * 0.055, 0.08, 0, 0.095, 0.12, 0.12, mats.wood, 9);
      }
    }

    if (knight) {
      sphere(root, 0, 1.38, 0, 0.27, 0.29, 0.24, mats.steel, 12);
      cylinder(root, 0, 1.65, 0, 0.025, 0.16, 0.18, mats.steelDark, 8);
      box(root, 0, 1.36, -0.222, 0.31, 0.075, 0.035, mats.dark);
      box(root, 0, 1.34, -0.244, 0.19, 0.026, 0.018, mats.redEye);
      box(root, 0.35, 0.62, -0.03, 0.035, 0.85, 0.035, mats.steel);
      box(root, 0.35, 1.05, -0.03, 0.16, 0.035, 0.06, mats.steel);
    } else if (puppet) {
      box(root, 0, 1.27, 0, 0.09, 0.15, 0.1, mats.wood);
      sphere(root, 0, 1.56, 0, 0.31, 0.32, 0.25, mats.puppetFace, 14);
      sphere(root, 0, 1.77, 0, 0.34, 0.12, 0.27, mats.puppetHair, 12);
      for (const side of [-1, 1]) {
        sphere(root, side * 0.27, 1.52, 0, 0.09, 0.19, 0.09, mats.puppetHair, 10);
        sphere(root, side * 0.12, 1.59, -0.226, 0.055, 0.065, 0.025, mats.dark, 10);
        sphere(root, side * 0.12, 1.59, -0.249, 0.03, 0.04, 0.018, type === 'puppet' ? mats.crystal : mats.redEye, 10);
        sphere(root, side * 0.17, 1.48, -0.23, 0.055, 0.035, 0.025, material(0xb54850), 8);
      }
      box(root, 0, 1.4, -0.239, 0.22, 0.035, 0.025, material(0x5e1020));
      for (let i = 0; i < 6; i++) box(root, -0.09 + i * 0.036, 1.385, -0.256, 0.025, 0.04, 0.018, mats.bone);
      const jaw = groupAt(root, 0, 1.37, -0.21);
      box(jaw, 0, -0.075, -0.015, 0.24, 0.12, 0.055, mats.puppetFace);
      for (let i = 0; i < 6; i++) box(jaw, -0.09 + i * 0.036, -0.02, -0.05, 0.025, 0.045, 0.02, mats.bone);
      root.userData.jaw = jaw;
      for (let i = 0; i < 7; i++) {
        const ruffle = box(root, -0.15 + i * 0.05, 1.18 + (i % 2) * 0.035, -0.02, 0.052, 0.1, 0.08, mats.bone);
        ruffle.rotation.z = (i - 3) * 0.08;
      }
      for (let i = 0; i < 3; i++) sphere(root, 0, 0.93 - i * 0.13, -0.17, 0.025, 0.025, 0.02, mats.gold, 7);
      if (boss) {
        cylinder(root, 0, 1.91, 0, 0.018, 0.26, 0.38, mats.hair, 8);
        cylinder(root, 0, 2.12, 0, 0.27, 0.27, 0.06, mats.gold, 10);
      }
      for (const side of [-1, 1]) {
        const string = box(root, side * 0.11, 2.12, 0.01, 0.008, 0.5, 0.008, material(0xc9bca6));
        string.rotation.z = side * -0.17;
      }
    } else {
      sphere(root, 0, 1.38, 0, 0.31, 0.29, 0.25, darkMonkey ? material(0x271d30) : material(0x79513d), 14);
      for (const side of [-1, 1]) {
        sphere(root, side * 0.29, 1.48, 0, 0.12, 0.14, 0.09, darkMonkey ? material(0x3c2b43) : material(0x68412f), 10);
        sphere(root, side * 0.12, 1.42, -0.229, 0.065, 0.055, 0.035, mats.redEye, 10);
        sphere(root, side * 0.13, 1.27, -0.24, 0.11, 0.075, 0.035, darkMonkey ? material(0x694959) : material(0xb17a5d), 10);
      }
      box(root, 0, 1.18, -0.248, 0.29, 0.06, 0.035, mats.dark);
      for (let i = 0; i < 7; i++) {
        const tooth = mesh(new THREE.ConeGeometry(0.025, 0.08, 5), mats.bone, root);
        tooth.position.set(-0.12 + i * 0.04, 1.14, -0.27);
        tooth.rotation.x = Math.PI;
      }
      if (boss) {
        sphere(root, 0, 1.89, 0, 0.21, 0.08, 0.18, material(0x301b20), 8);
        for (const side of [-1, 1]) cylinder(root, side * 0.12, 2.02, 0, 0, 0.045, 0.28, material(0x46202a), 7);
      }
    }
    return root;
  }

  function makeProp(kind, parent, value = {}) {
    const root = new THREE.Group();
    parent.add(root);
    if (['enemy', 'boss', 'watcher', 'bierce', 'mara', 'monkey', 'knight'].includes(kind)) {
      const type = value.monsterType || kind;
      return makeHumanoid(type, root, kind === 'boss' || type.toLowerCase().includes('boss') ? 1.16 : 1);
    }
    if (kind === 'token' || kind === 'collect' || kind === 'main' || kind === 'tKey' || kind === 'secretShard' || kind === 'record' || kind === 'cBonus') {
      const gem = mesh(new THREE.OctahedronGeometry(kind === 'main' ? 0.27 : 0.17), kind === 'main' ? mats.mainCrystal : mats.crystal, root);
      gem.position.y = 0.8;
      return root;
    }
    if (kind === 'glyph') {
      const ring = mesh(new THREE.TorusGeometry(0.18, 0.018, 6, 20), mats.portal, root);
      ring.position.y = 1.15;
      ring.rotation.x = Math.PI / 2;
      return root;
    }
    if (kind === 'tBear' || kind === 'hangDoll') {
      sphere(root, 0, 0.42, 0, 0.24, 0.29, 0.2, kind === 'tBear' ? material(0x754b31) : mats.puppetCloth);
      sphere(root, 0, 0.79, 0, 0.2, 0.2, 0.18, kind === 'tBear' ? material(0x80563c) : mats.puppetFace);
      for (const side of [-1, 1]) {
        sphere(root, side * 0.13, 0.94, 0, 0.075, 0.08, 0.07, kind === 'tBear' ? material(0x80563c) : mats.puppetHair);
        sphere(root, side * 0.07, 0.8, -0.17, 0.025, 0.03, 0.018, mats.redEye, 8);
        cylinder(root, side * 0.27, 0.48, 0, 0.055, 0.045, 0.35, kind === 'tBear' ? material(0x754b31) : mats.wood, 7);
      }
      return root;
    }
    if (kind === 'tBlocks') {
      const blocks = [0xc8353c, 0x3477b9, 0xd7b83f];
      blocks.forEach((c, i) => box(root, (i - 1) * 0.17, 0.2 + (i === 2 ? 0.17 : 0), 0, 0.16, 0.17, 0.16, material(c)));
      return root;
    }
    if (kind === 'tBalloon') {
      [0xc83a4a, 0x3267b2, 0xd2b44a].forEach((c, i) => {
        const x = (i - 1) * 0.2;
        sphere(root, x, 1.25 + Math.abs(i - 1) * 0.08, 0, 0.11, 0.15, 0.1, material(c), 10);
        cylinder(root, 0, 0.69, 0, 0.003, 0.003, 0.48, material(0xbcb7b1), 5).position.x = x * 0.35;
      });
      return root;
    }
    if (kind === 'tHorse') {
      box(root, 0, 0.62, 0, 0.48, 0.24, 0.19, material(0x845431));
      sphere(root, 0.22, 0.84, 0, 0.13, 0.14, 0.12, material(0x97633d));
      for (const side of [-1, 1]) cylinder(root, side * 0.15, 0.36, side * 0.05, 0.025, 0.035, 0.5, mats.wood, 6);
      return root;
    }
    if (kind === 'tLamp' || kind === 'torch' || kind === 'cTorch' || kind === 'cBrazier') {
      cylinder(root, 0, 0.5, 0, 0.04, 0.055, 0.9, mats.wood, 8);
      sphere(root, 0, 1.02, 0, 0.11, 0.15, 0.11, mats.flame, 8);
      return root;
    }
    if (kind === 'cArmor' || kind === 'statue') return makeHumanoid('knight', root, 0.75);
    if (kind === 'cBanner') {
      cylinder(root, 0, 1.05, 0, 0.025, 0.03, 2.0, mats.gold, 7);
      box(root, 0.14, 1.55, 0, 0.34, 0.72, 0.05, material(value.v % 2 ? 0x26366e : 0x70182b));
      return root;
    }
    if (kind === 'cChand' || kind === 'chandelier') {
      cylinder(root, 0, 1.7, 0, 0.025, 0.025, 0.8, mats.gold, 7);
      cylinder(root, 0, 1.28, 0, 0.28, 0.34, 0.12, mats.gold, 10);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        sphere(root, Math.cos(a) * 0.25, 1.12, Math.sin(a) * 0.25, 0.055, 0.1, 0.055, mats.flame, 8);
      }
      return root;
    }
    if (kind === 'fountain') {
      cylinder(root, 0, 0.12, 0, 0.42, 0.5, 0.24, material(0x3c5960), 12);
      cylinder(root, 0, 0.32, 0, 0.06, 0.08, 0.2, mats.castleStone, 8);
      return root;
    }
    if (kind === 'tree') {
      cylinder(root, 0, 0.5, 0, 0.07, 0.11, 1, mats.wood, 7);
      cylinder(root, 0, 1.4, 0, 0, 0.65, 1.5, mats.hedge, 8);
      return root;
    }
    if (kind === 'roses') {
      sphere(root, 0, 0.2, 0, 0.35, 0.14, 0.35, mats.hedge, 8);
      for (let i = 0; i < 5; i++) sphere(root, Math.sin(i * 2.4) * 0.2, 0.28, Math.cos(i * 2.4) * 0.2, 0.06, 0.06, 0.06, material(0x842239), 7);
      return root;
    }
    if (kind === 'seat' || kind === 'booth') {
      box(root, 0, 0.4, 0, 0.75, 0.16, 0.58, material(0x4d111d));
      box(root, 0, 0.76, 0.22, 0.75, 0.62, 0.14, material(0x6a1726));
      box(root, 0, 0.84, 0.12, 0.78, 0.035, 0.72, mats.gold);
      return root;
    }
    if (kind === 'pit') {
      box(root, 0, 0.12, 0, 0.92, 0.25, 0.7, mats.dark);
      box(root, 0, 0.27, 0, 0.92, 0.04, 0.7, mats.gold);
      return root;
    }
    if (kind === 'flat' || kind === 'column' || kind === 'pillar') {
      cylinder(root, 0, 1.0, 0, 0.19, 0.23, 2, mats.castleStone, 8);
      return root;
    }
    if (kind === 'mech' || kind === 'panel') {
      box(root, 0, 0.75, 0, 0.58, 1.4, 0.2, value.on ? mats.eye : mats.steelDark);
      box(root, 0, 0.9, -0.12, 0.24, 0.18, 0.04, value.on ? mats.crystal : mats.redEye);
      return root;
    }
    if (kind === 'portal' || kind === 'sealedPortal' || kind === 'offPortal' || kind === 'exit' || kind === 'lockedExit') {
      const rim = mesh(new THREE.TorusGeometry(0.42, 0.065, 8, 28), kind === 'portal' || kind === 'exit' ? mats.portal : mats.steelDark, root);
      rim.position.y = 0.92;
      rim.scale.y = 1.8;
      box(root, 0, 0.05, 0, 0.98, 0.1, 0.32, mats.iron);
      return root;
    }
    if (kind === 'door' || kind === 'secretDoor') {
      box(root, 0, 1.0, 0, 0.9, 2.0, 0.12, mats.wood);
      box(root, 0, 2.06, 0, 1.0, 0.12, 0.17, mats.gold);
    }
    if (kind === 'tSign') {
      box(root, 0, 1.35, 0, 0.9, 0.42, 0.08, material(0x73152f));
      return root;
    }
    if (kind === 'cLever') {
      box(root, 0, 0.6, 0, 0.2, 0.8, 0.22, mats.iron);
      const handle = cylinder(root, 0, 1.08, -0.04, 0.045, 0.035, 0.5, mats.steel, 8);
      handle.rotation.z = value.on ? -0.7 : 0.7;
      sphere(root, value.on ? -0.16 : 0.16, 1.29, -0.04, 0.07, 0.07, 0.07, value.on ? mats.eye : mats.redEye, 8);
      return root;
    }
    if (kind === 'cHole') {
      cylinder(root, 0, 0.03, 0, 0.36, 0.36, 0.06, mats.dark, 20);
      const rim = mesh(new THREE.TorusGeometry(0.35, 0.035, 8, 24), mats.portal, root);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.07;
      return root;
    }
    return root;
  }

  function decorateWall(parent, x, z, axis, type, variant, normal) {
    const acrossZ = axis === 'z';
    const sx = acrossZ ? 0.8 : 0.06, sz = acrossZ ? 0.06 : 0.8;
    if (type === 'toy') {
      for (const h of [0.52, 1.05, 1.58]) {
        box(parent, x, h, z, acrossZ ? sx : 0.09, 0.055, acrossZ ? 0.09 : sz, mats.toyTrim);
        const colors = [0xc83b4f, 0x397bb5, 0xd5b648, 0x3a8052, 0x884a91];
        const col = colors[(variant + Math.floor(h * 8)) % colors.length];
        box(parent, x, h + 0.12, z, acrossZ ? 0.12 : 0.055, 0.19, acrossZ ? 0.055 : 0.12, material(col));
      }
      box(parent, x, 0.32, z, acrossZ ? 0.88 : 0.12, 0.64, acrossZ ? 0.12 : 0.88, mats.toyTrim);
      return;
    }
    if (type === 'castle') {
      const detailX = x + normal.dx * 0.055, detailZ = z + normal.dz * 0.055;
      const panelWidth = variant < 2 ? 0.56 : 0.42;
      const panelMat = variant < 2 ? mats.castleDoor : mats.castleGlass;
      if (variant < 5) {
        box(parent, detailX, variant < 2 ? 1.04 : 1.35, detailZ, acrossZ ? panelWidth : 0.045, variant < 2 ? 1.58 : 0.72, acrossZ ? 0.045 : panelWidth, panelMat);
        const sideOffset = panelWidth * 0.58;
        for (const side of [-1, 1]) {
          box(parent, detailX + (acrossZ ? side * sideOffset : 0), 1.02, detailZ + (acrossZ ? 0 : side * sideOffset), acrossZ ? 0.055 : 0.055, variant < 2 ? 1.62 : 0.76, acrossZ ? 0.055 : 0.055, mats.gold);
        }
        const arch = mesh(new THREE.TorusGeometry(panelWidth * 0.52, 0.035, 6, 18, Math.PI), mats.gold, parent);
        arch.position.set(detailX, variant < 2 ? 1.82 : 1.72, detailZ);
        if (!acrossZ) arch.rotation.y = Math.PI / 2;
        if (variant < 2) {
          box(parent, detailX, 0.24, detailZ, acrossZ ? panelWidth * 1.18 : 0.06, 0.08, acrossZ ? 0.06 : panelWidth * 1.18, mats.gold);
          sphere(parent, detailX + (acrossZ ? panelWidth * 0.32 : 0.04), 0.95, detailZ + (acrossZ ? 0.04 : panelWidth * 0.32), 0.035, 0.035, 0.035, mats.gold, 7);
        }
      }
      for (const h of [0.42, 0.84, 1.26, 1.68, 2.1]) {
        box(parent, x, h, z, acrossZ ? 0.98 : 0.045, 0.025, acrossZ ? 0.045 : 0.98, mats.iron);
      }
      box(parent, x, 0.12, z, acrossZ ? 1.0 : 0.06, 0.22, acrossZ ? 0.06 : 1.0, mats.castleStone);
      if (variant % 7 === 0) {
        box(parent, x, 1.5, z, acrossZ ? 0.34 : 0.055, 0.7, acrossZ ? 0.055 : 0.34, material(0x681b2c));
      }
      return;
    }
    box(parent, x, 1.1, z, acrossZ ? 0.94 : 0.06, 2.2, acrossZ ? 0.06 : 0.94, mats.curtain);
    box(parent, x, 2.18, z, acrossZ ? 0.98 : 0.08, 0.08, acrossZ ? 0.08 : 0.98, mats.gold);
    box(parent, x, 0.18, z, acrossZ ? 0.98 : 0.08, 0.15, acrossZ ? 0.08 : 0.98, mats.gold);
  }

  function addWall(parent, x, z, symbol, theme, row, col) {
    if (symbol === 'F') {
      for (let i = 0; i < 5; i++) box(parent, x - 0.4 + i * 0.2, 1.05, z, 0.045, 2.1, 0.09, mats.iron);
      box(parent, x, 2.04, z, 1, 0.1, 0.13, mats.iron);
      box(parent, x, 0.1, z, 1, 0.1, 0.13, mats.iron);
      return;
    }
    if (symbol === 'G') {
      const gate = new THREE.Group();
      parent.add(gate);
      for (let i = 0; i < 6; i++) box(gate, x - 0.42 + i * 0.17, 1.05, z, 0.065, 2.1, 0.1, mats.gold);
      box(gate, x, 1.98, z, 1, 0.11, 0.12, mats.gold);
      gates.push(gate);
      return;
    }
    const wallMat = symbol === 'D' ? mats.wood : theme === 'toy' ? mats.toyWall : theme === 'castle' ? mats.castleWall : theme === 'hill' ? mats.hedge : mats.theaterWall;
    box(parent, x, 1.2, z, 1, 2.4, 1, wallMat);
    if (symbol === 'D') {
      box(parent, x, 1.2, z - 0.49, 0.72, 2.05, 0.025, mats.toyTrim);
      box(parent, x, 2.15, z - 0.51, 0.78, 0.09, 0.035, mats.gold);
      return;
    }
    if (theme === 'hill') return;
    const dirs = [
      { dx: -1, dz: 0, axis: 'x' }, { dx: 1, dz: 0, axis: 'x' },
      { dx: 0, dz: -1, axis: 'z' }, { dx: 0, dz: 1, axis: 'z' }
    ];
    dirs.forEach((d, i) => {
      const ny = row + d.dz, nx = col + d.dx;
      if (grid[ny] && grid[ny][nx] !== '#' && grid[ny][nx] !== 'F' && grid[ny][nx] !== 'D' && grid[ny][nx] !== 'R') {
        const faceX = x + d.dx * 0.49, faceZ = z + d.dz * 0.49;
        decorateWall(parent, faceX, faceZ, d.axis, theme, (row * 7 + col * 3 + i) % 17, d);
      }
    });
  }

  function mapTheme() {
    if (stage === 'hall') return 'hall';
    if (stage === 'hill') return 'hill';
    if (stage === 'secret') return 'theater';
    return level === 1 ? 'toy' : level === 2 ? 'castle' : 'theater';
  }

  function buildWorld() {
    clearGroup(world);
    gates.length = 0;
    const width = grid.reduce((n, row) => Math.max(n, row.length), 0);
    const height = grid.length;
    if (!width || !height) return;
    const theme = mapTheme();
    const floorMat = theme === 'hill' ? material(0x193322) : theme === 'castle' ? material(0x252930) : theme === 'toy' ? material(0x211d25) : theme === 'hall' ? material(0x30212c) : material(0x211518);
    const ceilingMat = theme === 'hill' ? material(0x070d09) : theme === 'toy' ? material(0x100b16) : theme === 'castle' ? material(0x11151c) : material(0x11080b);
    box(world, width / 2, -0.08, height / 2, width, 0.16, height, floorMat);
    box(world, width / 2, 2.55, height / 2, width, 0.12, height, ceilingMat);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const symbol = grid[y][x];
        if (symbol === '#' || symbol === 'F' || symbol === 'D' || symbol === 'R' || symbol === 'G' && gateT < 1) {
          addWall(world, x + 0.5, y + 0.5, symbol, theme, y, x);
        } else if (symbol === 'B' && theme === 'theater') {
          const kind = y >= 7 && y <= 13 && x >= 8 && x <= 14 ? 'seat' : y === 5 ? 'pit' : y <= 2 ? 'flat' : x === 11 ? 'column' : 'booth';
          const prop = makeProp(kind, world);
          prop.position.set(x + 0.5, 0, y + 0.5);
        }
      }
    }
    if (theme === 'hill') {
      for (const deco of HILL_DECOR) {
        const prop = makeProp(deco.kind, world, deco);
        prop.position.set(deco.x, 0, deco.y);
      }
    } else if (theme === 'toy') {
      for (const deco of TOY_DECOR) {
        const prop = makeProp(deco.kind, world, deco);
        prop.position.set(deco.x, 0, deco.y);
      }
    } else if (theme === 'castle') {
      for (const deco of CASTLE_DECOR) {
        const prop = makeProp(deco.kind, world, deco);
        prop.position.set(deco.x, 0, deco.y);
      }
    } else if (theme === 'theater' && level === 3 && theatre) {
      for (const deco of theatre.decor) {
        const prop = makeProp(deco.kind, world, deco);
        prop.position.set(deco.x, 0, deco.y);
      }
    }
  }

  function listActors() {
    const result = [];
    if (stage === 'hall') {
      const mara = { x: 9.5, y: 2.1, kind: 'mara' };
      result.push(mara);
      for (const portal of HALL_PORTALS) {
        const state = portalState(portal.level);
        result.push({ ...portal, kind: state === 'off' ? 'offPortal' : state === 'sealed' ? 'sealedPortal' : 'portal' });
      }
      for (const p of [[2.5, 7.5], [16.5, 7.5], [2.5, 12.5], [16.5, 12.5]]) result.push({ x: p[0], y: p[1], kind: 'pillar' });
      for (const p of [[3.5, 2.5], [15.5, 2.5], [3.5, 14.5], [15.5, 14.5]]) result.push({ x: p[0], y: p[1], kind: 'torch' });
    }
    if (stage === 'hill') {
      if (!items.length) for (const [x, y] of HILL_RUNES) result.push({ x, y, kind: 'collect' });
    }
    for (const item of items) if (!item.got) {
      result.push({ ...item, kind: item.kind === 'secretShard' ? 'secretShard' : item.kind === 'token' ? 'token' : level === 1 && stage === 'maze' ? 'tKey' : 'collect' });
    }
    if (main) result.push({ ...main, kind: 'main' });
    for (const enemy of enemies) result.push({ ...enemy, kind: 'enemy' });
    if (boss) result.push({ ...boss, kind: 'boss', monsterType: boss.monsterType || (level === 2 ? 'knightBoss' : 'monkeyBoss') });
    if (exitOpen) result.push({ ...exit, kind: stage === 'maze' && level === 2 ? 'cHole' : 'exit' });
    if (stage === 'maze' && level === 2) {
      result.push({ x: 1.5, y: 0.65, kind: 'door' });
      if (lever) result.push({ ...lever, kind: 'cLever' });
      for (const item of vaultItems) if (!item.got) result.push({ ...item, kind: 'cBonus' });
    }
    if (level === 3 && stage === 'maze' && theatre) {
      for (const glyph of theatre.glyphs) if (glyph.seen) result.push({ ...glyph, kind: 'glyph' });
      for (const mech of theatre.mechs) result.push({ ...mech, kind: 'mech' });
      result.push({ ...theatre.panel, kind: 'panel', on: exitOpen });
      for (const item of theatre.secretItems) if (!item.got) result.push({ ...item, kind: item.kind });
      if (!exitOpen) result.push({ ...exit, kind: 'lockedExit' });
      if (theatre.watch) result.push({ ...theatre.watch, kind: 'watcher' });
    }
    if (stage === 'maze') {
      if (secretDoor) result.push({ ...secretDoor, kind: 'secretDoor' });
      if (record && !record.got) result.push({ ...record, kind: 'record' });
      if (seal && !seal.got && Math.hypot(seal.x - player.x, seal.y - player.y) < 2.6) result.push({ ...seal, kind: 'seal' });
    }
    return result;
  }

  function rebuildActors() {
    clearGroup(actors);
    const visible = listActors();
    for (const item of visible) {
      const kind = item.kind;
      const prop = makeProp(kind, actors, item);
      prop.position.set(item.x, 0, item.y);
      if (['enemy', 'boss', 'watcher', 'mara'].includes(kind)) {
        prop.rotation.y = Math.atan2(player.x - item.x, -(player.y - item.y));
        prop.userData.actor = item;
        prop.userData.kind = kind;
      }
    }
    actorTime = performance.now();
  }

  function ensureScare(type) {
    if (scareModel) scareScene.remove(scareModel);
    const outer = new THREE.Group();
    scareScene.add(outer);
    const actor = makeHumanoid(type, outer, type.includes('Boss') ? 1.5 : 1.45);
    actor.position.set(0, -2.0, -3.2);
    actor.rotation.y = Math.PI;
    outer.userData.actor = actor;
    scareModel = outer;
    scareModel.userData.type = type;
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth || innerWidth);
    const height = Math.max(1, canvas.clientHeight || innerHeight);
    const ratio = Math.min(1.35, window.devicePixelRatio || 1);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    scareCamera.aspect = width / height;
    scareCamera.updateProjectionMatrix();
  }

  function render() {
    if (!renderer) return;
    const now = performance.now();
    if (now - lastFrame < 33) return;
    lastFrame = now;
    const currentKey = `${stage}|${level}|${grid.map(row => row.join('')).join('/')}`;
    if (currentKey !== worldKey) {
      worldKey = currentKey;
      buildWorld();
      actorTime = 0;
    }
    if (now - actorTime > 110) rebuildActors();
    for (const gate of gates) {
      const height = Math.max(0.025, 2.1 * (1 - (gateT || 0)));
      gate.scale.y = height / 2.1;
      gate.position.y = 1.05 - (2.1 - height) / 2;
    }
    const direction = new THREE.Vector3(Math.cos(player.a) * Math.cos(cameraPitch), -Math.sin(cameraPitch), Math.sin(player.a) * Math.cos(cameraPitch));
    camera.position.set(player.x, 1.58, player.y);
    camera.lookAt(player.x + direction.x, 1.58 + direction.y, player.y + direction.z);
    flashlight.position.copy(camera.position);
    flashlight.target.position.copy(camera.position).add(direction);
    const time = gnow();
    if ((scene === 'game' || scene === 'hall') && time >= flashlightNextFlicker) {
      flashlightFlickerStart = time;
      flashlightFlickerUntil = time + 420 + Math.random() * 650;
      flashlightDarkUntil = Math.random() < 0.35 ? time + 180 + Math.random() * 420 : 0;
      flashlightNextFlicker = time + 5000 + Math.random() * 8500;
    }
    const flickering = time < flashlightFlickerUntil;
    const blinkOff = flickering && Math.floor((time - flashlightFlickerStart) / 85) % 3 === 1;
    flashlight.intensity = time < flashlightDarkUntil || blinkOff
      ? 0.04
      : lightPulseStart && time - lightPulseStart < 950 ? 5.2 : 3.2;
    scene3d.fog = new THREE.Fog(0x09070d, level === 3 ? 5 : 6, level === 3 ? 14 : 18);
    scene3d.background = new THREE.Color(stage === 'hill' ? 0x111c18 : level === 3 ? 0x13080d : 0x09070d);
    if (!$('jumpscare3d').classList.contains('hidden') && scareModel) {
      const t = Math.max(0, gnow() - scareStart);
      const progress = Math.min(1, t / 700);
      scareModel.scale.setScalar(0.06 + progress * 0.94 + Math.max(0, Math.sin(t / 70)) * 0.035);
      scareModel.rotation.z = Math.sin(t / 65) * 0.035;
      scareLight.intensity = t < 140 ? 0.7 : 1.8 + (Math.floor(t / 65) % 2) * 1.2;
      if (scareModel.userData.actor.userData.jaw) scareModel.userData.actor.userData.jaw.rotation.x = -Math.min(0.75, progress * 0.75);
      renderer.setClearColor(0x030106, 1);
      renderer.render(scareScene, scareCamera);
      return;
    }
    renderer.setClearColor(0x09070d, 1);
    renderer.render(scene3d, camera);
  }

  window.game3d = {
    init() {
      try {
        renderer.setClearColor(0x09070d, 1);
        renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
        renderer.setSize(innerWidth, innerHeight, false);
        resize();
      } catch (error) {
        console.error(error);
        const message = document.getElementById('webglError');
        message.textContent = 'Не удалось запустить Three.js: ' + error.message;
        message.classList.remove('hidden');
      }
    },
    resize,
    render,
    startScare(type) {
      ensureScare(type);
    }
  };
})();
