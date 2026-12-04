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

  const radius = 0.27;
  const tolerance = 1e-12;
  let currentValues = Object.fromEntries(coordinateParams.map(p => [p.id, p.value]));

  function calculate({ ax, ay, az, bx, by, bz, cx, cy, cz }) {
    const u = [bx - ax, by - ay, bz - az];
    const v = [cx - ax, cy - ay, cz - az];
    const squared = u[0] ** 2 + u[1] ** 2 + u[2] ** 2;
    const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const projection = squared === 0 ? 0 : dot / squared;
    const t = Math.max(0, Math.min(1, projection));
    const q = [ax + t * u[0], ay + t * u[1], az + t * u[2]];
    const d = Math.hypot(cx - q[0], cy - q[1], cz - q[2]);
    return { u, v, squared, dot, projection, t, q, d, hit: d <= radius + tolerance };
  }

  const fmt = n => Number(n.toFixed(5)).toLocaleString('ru-RU', { maximumFractionDigits: 5 });
  const point = coords => '(' + coords.map(fmt).join('; ') + ')';

  function check(values) {
    const { d, hit } = calculate(values);
    const verdict = hit ? 'Попадание' : 'Промах';
    return [hit ? 'ok' : 'warn', verdict + '. Расстояние от центра C до отрезка ≈ ' + fmt(d) + ', радиус шара ' + fmt(radius) + '.'];
  }

  function info(values = currentValues) {
    const { u, v, squared, dot, projection, t, q, d, hit } = calculate(values);
    return [
      { title: 'О сцене', html: '<p class="usmm-intro">AB — отрезок, C — центр шара. Меняйте координаты ползунками или кнопкой «Случайный пример».</p>' },
      { title: 'Формулы', formulas: [
        { label: '1. Векторы AB и AC', tex: '\\vec u=B-A,\\quad \\vec v=C-A',
          target: 'AB', color: '#ff6347', note: 'u ≈ ' + point(u) + ', v ≈ ' + point(v) + '.' },
        { label: '2. Проекция на прямую AB',
          tex: squared === 0 ? 'A=B,\\quad t=0' : 's=\\frac{\\vec v\\cdot\\vec u}{\\vec u\\cdot\\vec u}',
          target: 'AB', color: '#ff6347',
          note: squared === 0 ? 'Концы совпали, поэтому Q = A и t = 0.' :
            's ≈ ' + fmt(dot) + ' / ' + fmt(squared) + ' ≈ ' + fmt(projection) + '. При s = 0 получаем A, при s = 1 — B.' },
        { label: '3. Ближайшая точка Q',
          tex: squared === 0 ? 'Q=A=B' : '\\begin{gathered}t=\\min(1,\\max(0,s))\\\\Q=A+t\\vec u\\end{gathered}',
          target: 'AB', color: '#ff6347', note: 't ≈ ' + fmt(t) + ', Q ≈ ' + point(q) + '.' },
        { label: '4. Расстояние от центра C до Q',
          tex: 'd=\\sqrt{(\\Delta x)^2+(\\Delta y)^2+(\\Delta z)^2}',
          target: 'C', color: '#ffcc33', note: 'Δx, Δy и Δz — координаты C − Q. Сейчас d ≈ ' + fmt(d) + '.' },
        { label: '5. Пересечение или касание',
          tex: 'd\\le R+\\varepsilon',
          target: 'C', color: hit ? '#4ade80' : '#ff9f43',
          note: (hit ? 'Попадание. ' : 'Промах. ') + 'R = 0,27, ε = 10⁻¹². При d = R шар касается отрезка.' }
      ].map(f => ({ ...f, tex: '\\footnotesize ' + f.tex })) }
    ];
  }

  // Старый макет вызывает info.map(...) и выводит только поле html.
  info.map = callback => info(currentValues).map(section => section.formulas ? {
    title: section.title, html: section.formulas.map(f => '<p><b>' + f.label + '</b><br>' + f.note + '</p>').join('')
  } : section).map(callback);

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
    info,
    build({ B, scene, root, mat }) {
      const panelStyle = document.createElement('style');
      panelStyle.textContent = `
        :is(section, article, div):has(> .usmm-intro),
        :is(section, article, div):has(> .usmm-intro) ~ :is(section, article, div),
        section:has(.usmm-intro) ~ section {
          box-sizing: border-box;
          min-width: 0;
          max-width: 100%;
          font-size: 13px;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }
        .usmm-intro { margin: 0; font-size: 13px; line-height: 1.35; }
        :is(section, article, div):has(> .usmm-intro) ~ * :is(p, small, [class*="note"], [class*="label"]),
        section:has(.usmm-intro) ~ section :is(p, small, [class*="note"], [class*="label"]) {
          font-size: 12px;
          line-height: 1.3;
          white-space: normal;
        }
        :is(section, article, div):has(> .usmm-intro) ~ * :is(.katex-display, mjx-container[display]),
        section:has(.usmm-intro) ~ section :is(.katex-display, mjx-container[display]) {
          margin-block: 0.2em;
        }`;
      document.head.append(panelStyle);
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
          currentValues = values;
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
          panelStyle.remove();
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
