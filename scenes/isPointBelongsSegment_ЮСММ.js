(() => {
  const params = [
    { id: 'ax', label: 'X точки A', min: -10, max: 10, step: 0.1, value: -4 },
    { id: 'ay', label: 'Y точки A', min: -10, max: 10, step: 0.1, value: 0 },
    { id: 'az', label: 'Z точки A', min: -10, max: 10, step: 0.1, value: -2 },
    { id: 'bx', label: 'X точки B', min: -10, max: 10, step: 0.1, value: 4 },
    { id: 'by', label: 'Y точки B', min: -10, max: 10, step: 0.1, value: 0 },
    { id: 'bz', label: 'Z точки B', min: -10, max: 10, step: 0.1, value: 2 },
    { id: 'cx', label: 'X точки C', min: -10, max: 10, step: 0.01, value: 0 },
    { id: 'cy', label: 'Y точки C', min: -10, max: 10, step: 0.01, value: 0 },
    { id: 'cz', label: 'Z точки C', min: -10, max: 10, step: 0.01, value: 0 },
    { id: 'checkSegment_YuSMM', type: 'button', label: 'Случайный пример' }
  ];

  // Ядро макета строит ползунок для каждого переданного ему параметра.
  const coordinateParams = params.filter(p => p.type !== 'button');
  const checkParam = params.find(p => p.type === 'button');

  MathSite.register({
    id: 'isPointBelongsSegment_YuSMM',
    name: 'Проверка принадлежности точки к отрезку ЮСММ',
    mode: '3d',
    icon: '∈',
    legend: [
      ['#5aa9ff', 'Точка A'],
      ['#55dacf', 'Точка B'],
      ['#ffcc33', 'Шар C'],
      ['#ff6347', 'Отрезок AB']
    ],
    camera: { alpha: -1.1, beta: 1.1, radius: 16, target: [0, 0, 0] },
    params: coordinateParams,
    info: [
      { title: 'Как пользоваться', html: 'Кнопка «Случайный пример» перемещает отрезок и шар. Примеры с попаданием и промахом чередуются. Ползунками можно менять координаты вручную.' },
      { title: 'Условие попадания', html: 'Находим ближайшую к центру C точку конечного отрезка AB. Если расстояние до неё не превышает радиус жёлтого шара (0,27), отрезок пересекает шар или касается его края.' }
    ],
    build({ B, scene, root, mat }) {
      const radius = 0.27;
      function check({ ax, ay, az, bx, by, bz, cx, cy, cz }) {
        const dx = bx - ax, dy = by - ay, dz = bz - az;
        const lengthSquared = dx * dx + dy * dy + dz * dz;
        const projection = (cx - ax) * dx + (cy - ay) * dy + (cz - az) * dz;
        const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, projection / lengthSquared));
        const distance = Math.hypot(cx - (ax + t * dx), cy - (ay + t * dy), cz - (az + t * dz));
        return distance <= radius + 1e-12
          ? ['ok', 'Попадание. Отрезок AB пересекает шар C или касается его края.']
          : ['warn', 'Промах. Отрезок AB проходит вне шара C.'];
      }

      function createPoint(name, color, diameter) {
        const point = B.MeshBuilder.CreateSphere(name, { diameter, segments: 16 }, scene);
        point.parent = root;
        point.material = mat(color);
        return point;
      }

      const pointA = createPoint('A', '#5aa9ff', 0.42);
      const pointB = createPoint('B', '#55dacf', 0.42);
      const pointC = createPoint('C', '#ffcc33', 2 * radius);
      const ends = [pointA.position, pointB.position];
      const segment = B.MeshBuilder.CreateLines('AB', { points: ends, updatable: true }, scene);
      segment.parent = root;
      segment.color = B.Color3.FromHexString('#ff6347');

      let nextHit = true;
      function randomTenth(min, max) {
        return (min * 10 + Math.floor(Math.random() * ((max - min) * 10 + 1))) / 10;
      }

      function generate() {
        const a = { x: randomTenth(-4, -2), y: randomTenth(-2, 2), z: randomTenth(-3, 3) };
        const b = { x: randomTenth(2, 4), y: randomTenth(-2, 2), z: randomTenth(-3, 3) };
        const t = 0.2 + 0.6 * Math.random();
        // Смещение до 0,2 остаётся внутри радиуса шара.
        // Для промаха смещаем по Y минимум на 1 при |dy| ≤ |dx|.
        const offset = (Math.random() < 0.5 ? -1 : 1) *
          (nextHit ? randomTenth(0, 0.2) : randomTenth(1, 2));
        const coordinates = { ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z,
          cx: a.x + t * (b.x - a.x), cy: a.y + t * (b.y - a.y) + offset,
          cz: a.z + t * (b.z - a.z) };
        for (const { id } of coordinateParams) {
          const input = document.querySelector('input[data-id="' + id + '"]');
          input.value = coordinates[id].toFixed(2);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        nextHit = !nextHit;
      }

      const playButton = document.getElementById('play');
      const wasHidden = playButton.hidden;
      const wasPlaying = playButton.textContent.trim() === 'Пауза';

      const checkButton = document.createElement('button');
      checkButton.id = checkParam.id;
      checkButton.type = checkParam.type;
      checkButton.textContent = checkParam.label;
      checkButton.className = 'btn primary';
      checkButton.onclick = generate;
      document.getElementById('sliders').append(checkButton);

      // Анимация могла остаться включённой при переходе из другой сцены.
      if (wasPlaying) playButton.click();
      playButton.hidden = true;

      return {
        update(values) {
          pointA.position.set(values.ax, values.ay, values.az);
          pointB.position.set(values.bx, values.by, values.bz);
          pointC.position.set(values.cx, values.cy, values.cz);
          pointB.setEnabled(!pointA.position.equals(pointB.position));
          B.MeshBuilder.CreateLines('AB', { points: ends, instance: segment }, scene);
          segment.refreshBoundingInfo();

          return check(values);
        },
        run(values) {
          return check(values)[1];
        },
        reset() {
          nextHit = true;
        },
        dispose() {
          checkButton.onclick = null;
          checkButton.remove();
          playButton.hidden = wasHidden;
          if (wasPlaying) playButton.click();

          for (const point of [pointA, pointB, pointC]) {
            point.material.dispose();
          }
        }
      };
    }
  });
})();
