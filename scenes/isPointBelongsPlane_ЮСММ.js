(() => {
  const params = [
    { id: "px", label: "X точки P", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "py", label: "Y точки P", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "pz", label: "Z точки P", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "plx", label: "X плоскости", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "ply", label: "Y плоскости", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "plz", label: "Z плоскости", min: -10, max: 10, step: 0.1, value: 0 },
    {
      id: "tiltX",
      label: "Наклон плоскости X (°)",
      min: -85,
      max: 85,
      step: 1,
      value: 25,
    },
    {
      id: "tiltZ",
      label: "Наклон плоскости Z (°)",
      min: -85,
      max: 85,
      step: 1,
      value: -15,
    },
    {
      id: "randomPlanePointExample",
      type: "button",
      label: "Случайный пример",
    },
  ];

  const coordinateParams = params.filter((p) => p.type !== "button");
  const randomParam = params.find((p) => p.type === "button");
  const TOLERANCE = 0.08;

  MathSite.register({
    id: "isPointBelongsPlane",
    name: "Принадлежность точки к плоскости",
    mode: "3d",
    icon: "◪",
    legend: [
      ["#ffcc33", "Точка P"],
      ["#4ade80", "Квадратная плоскость"],
    ],
    camera: { alpha: -1.1, beta: 1.05, radius: 18, target: [0, 0, 0] },
    params: coordinateParams,
    info: [
      {
        title: "Как пользоваться",
        html: "Нажмите «Случайный пример», чтобы задать случайное положение центра плоскости (X, Y, Z), углы наклона и точку P (случаи принадлежности и непринадлежности чередуются). Все параметры можно менять ползунками.",
      },
      {
        title: "Условие принадлежности",
        html: "Плоскость проходит через точку <code>P₀(x₀, y₀, z₀)</code> и имеет нормаль <code>n</code>. Точка <code>P</code> лежит на плоскости, если <code>n · (P − P₀) = 0</code> (в пределах допуска).",
      },
    ],
    build({ B, scene, root, mat }) {
      const pointP = B.MeshBuilder.CreateSphere(
        "pointP",
        { diameter: 0.48, segments: 20 },
        scene,
      );
      pointP.parent = root;
      pointP.material = mat("#ffcc33");

      const planeSize = 12;
      const squarePlane = B.MeshBuilder.CreatePlane(
        "squarePlane",
        { size: planeSize },
        scene,
      );
      squarePlane.parent = root;
      const planeMat = new B.StandardMaterial("squarePlaneMat", scene);
      planeMat.diffuseColor = B.Color3.FromHexString("#4ade80");
      planeMat.emissiveColor = B.Color3.FromHexString("#166534");
      planeMat.alpha = 0.35;
      planeMat.backFaceCulling = false;
      squarePlane.material = planeMat;

      function getPlaneTransform(tiltXDeg, tiltZDeg) {
        const rx = B.Tools.ToRadians(tiltXDeg);
        const rz = B.Tools.ToRadians(tiltZDeg);

        const rotMatrix = B.Matrix.RotationX(rx).multiply(
          B.Matrix.RotationZ(rz),
        );
        const normal = B.Vector3.TransformNormal(
          new B.Vector3(0, 0, 1),
          rotMatrix,
        ).normalize();
        const uAxis = B.Vector3.TransformNormal(
          new B.Vector3(1, 0, 0),
          rotMatrix,
        ).normalize();
        const vAxis = B.Vector3.Cross(normal, uAxis).normalize();

        return { normal, uAxis, vAxis, rotMatrix };
      }

      function evaluate(values) {
        const p = new B.Vector3(values.px, values.py, values.pz);
        const p0 = new B.Vector3(values.plx, values.ply, values.plz);

        pointP.position.copyFrom(p);

        const { normal, rotMatrix } = getPlaneTransform(
          values.tiltX,
          values.tiltZ,
        );
        squarePlane.position.copyFrom(p0);
        squarePlane.rotationQuaternion =
          B.Quaternion.FromRotationMatrix(rotMatrix);

        const signedValue = B.Vector3.Dot(normal, p.subtract(p0));
        const dCoeff = -B.Vector3.Dot(normal, p0);
        const belongs = Math.abs(signedValue) <= TOLERANCE;

        const eq =
          `${normal.x.toFixed(2)}x + ` +
          `${normal.y.toFixed(2)}y + ` +
          `${normal.z.toFixed(2)}z + ` +
          `${dCoeff.toFixed(2)} = 0`;

        if (belongs) {
          return [
            "ok",
            `Точка P лежит на плоскости (${eq}; отклонение ${Math.abs(signedValue).toFixed(3)}).`,
          ];
        }
        return [
          "warn",
          `Точка P не лежит на плоскости (${eq}; отклонение ${Math.abs(signedValue).toFixed(3)}).`,
        ];
      }

      let nextOnPlane = true;

      function randStep(min, max, step) {
        const steps = Math.round((max - min) / step);
        const val = min + Math.floor(Math.random() * (steps + 1)) * step;
        return Math.max(min, Math.min(max, Number(val.toFixed(2))));
      }

      function generateRandomCase() {
        const plx = randStep(-4, 4, 0.5);
        const ply = randStep(-4, 4, 0.5);
        const plz = randStep(-4, 4, 0.5);
        const tiltX = randStep(-65, 65, 5);
        const tiltZ = randStep(-65, 65, 5);

        const p0 = new B.Vector3(plx, ply, plz);
        const { normal, uAxis, vAxis } = getPlaneTransform(tiltX, tiltZ);

        const u = randStep(-4, 4, 0.5);
        const v = randStep(-4, 4, 0.5);
        const offset = nextOnPlane
          ? 0
          : (Math.random() < 0.5 ? -1 : 1) * randStep(1.5, 4.5, 0.5);

        let p = p0
          .add(uAxis.scale(u))
          .add(vAxis.scale(v))
          .add(normal.scale(offset));

        p = new B.Vector3(
          Math.max(-10, Math.min(10, Number(p.x.toFixed(2)))),
          Math.max(-10, Math.min(10, Number(p.y.toFixed(2)))),
          Math.max(-10, Math.min(10, Number(p.z.toFixed(2)))),
        );

        const nextValues = {
          px: p.x,
          py: p.y,
          pz: p.z,
          plx,
          ply,
          plz,
          tiltX,
          tiltZ,
        };

        for (const { id } of coordinateParams) {
          const input = document.querySelector(`input[data-id="${id}"]`);
          if (input) {
            input.value = String(nextValues[id]);
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }

        nextOnPlane = !nextOnPlane;
      }

      const playButton = document.getElementById("play");
      const wasHidden = playButton ? playButton.hidden : false;
      const wasPlaying = playButton
        ? playButton.textContent.trim() === "Пауза"
        : false;

      const randomBtn = document.createElement("button");
      randomBtn.id = randomParam.id;
      randomBtn.type = "button";
      randomBtn.textContent = randomParam.label;
      randomBtn.className = "btn primary";
      randomBtn.onclick = generateRandomCase;
      const slidersContainer = document.getElementById("sliders");
      if (slidersContainer) slidersContainer.append(randomBtn);

      if (wasPlaying && playButton) playButton.click();
      if (playButton) playButton.hidden = true;

      return {
        update(values) {
          return evaluate(values);
        },
        run(values) {
          return evaluate(values)[1];
        },
        reset() {
          nextOnPlane = true;
        },
        dispose() {
          randomBtn.onclick = null;
          randomBtn.remove();
          if (playButton) {
            playButton.hidden = wasHidden;
            if (wasPlaying) playButton.click();
          }
          planeMat.dispose();
          if (pointP.material) pointP.material.dispose();
          squarePlane.dispose();
          pointP.dispose();
        },
      };
    },
  });
})();
