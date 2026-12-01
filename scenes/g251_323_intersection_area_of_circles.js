
MathSite.register({
  id: 'g251_323_intersection_area_of_circles',
  name: 'Площадь пересечения двух кругов',
  mode: '2d',
  icon: '◯',
  author: 'USMM',
  legend: [['#5aa9ff', 'Круг 1'], ['#ff9f43', 'Круг 2'], ['#4ade80', 'Область пересечения']],

  params: [
    { id: 'r1', label: 'Радиус круга 1', min: 0.5, max: 15, step: 0.5, value: 4, unit: 'м' },
    { id: 'r2', label: 'Радиус круга 2', min: 0.5, max: 15, step: 0.5, value: 3, unit: 'м' },
    { id: 'd',  label: 'Расстояние между центрами', min: 0, max: 30, step: 0.5, value: 5, unit: 'м' },
  ],

 info: v => [
  { title: 'О сцене', html: '<p>Два круга с радиусами $r_1$ и $r_2$, расстояние между центрами — $d$. <b>Нажмите на формулу</b> или на объект в сцене. Колесо мыши — масштаб, перетаскивание — сдвиг.</p>' },
  { title: 'Формулы', formulas: [
    { label: 'Круги не пересекаются (d ≥ r1 + r2)',
      tex: String.raw`S = 0`,
      target: 'area',
      color: '#9ca3af',
      note: 'если расстояние между центрами больше суммы радиусов, круги не касаются друг друга и пересечения нет' },
    { label: 'Касание (d = r1 + r2)',
      tex: String.raw`S = 0`,
      target: 'area',
      color: '#9ca3af',
      note: 'круги касаются в одной точке, но площадь пересечения нулевая' },
    { label: 'Меньший круг внутри большего (d ≤ |r1 − r2|)',
      tex: String.raw`S = \pi \cdot \min(r_1, r_2)^2`,
      target: 'area',
      color: '#4ade80',
      note: 'меньший круг целиком лежит в большем, поэтому пересечение — это весь меньший круг' },
    { label: 'Частичное пересечение (|r1 − r2| < d < r1 + r2)',
     tex: String.raw`\small
     \begin{aligned}
S ={}& r_1^2 \arccos\frac{d^2+r_1^2-r_2^2}{2 d r_1} \\
   &+ r_2^2 \arccos\frac{d^2+r_2^2-r_1^2}{2 d r_2} \\
   &- \frac12 \sqrt{(-d+r_1+r_2)(d+r_1-r_2)} \\
   &\quad \overline{(d-r_1+r_2)(d+r_1+r_2)}
\end{aligned}`,
      target: 'area',
      color: '#4ade80',
      note: 'общий случай: d — расстояние между центрами' },
  ]},
],

  build({ B, root, mat }) {
  
    const c1 = B.MeshBuilder.CreateDisc('c1', { radius: 1, tessellation: 64 }, scene);
    c1.parent = root; c1.material = mat('#5aa9ff', 0.25, true);
    c1.alwaysSelectAsActiveMesh = true;

    const c2 = B.MeshBuilder.CreateDisc('c2', { radius: 1, tessellation: 64 }, scene);
    c2.parent = root; c2.material = mat('#ff9f43', 0.25, true);
    c2.alwaysSelectAsActiveMesh = true;

    const lens = new B.Mesh('lens', scene);
    lens.parent = root; lens.material = mat('#4ade80', 0.75, true);
    lens.alwaysSelectAsActiveMesh = true;

    function rebuildLens(r1, r2, d) {
      const a  = (d*d + r1*r1 - r2*r2) / (2*d);     
      const h  = Math.sqrt(Math.max(0, r1*r1 - a*a)); 
      const ax = -d/2 + a;                         
      const ang2A = Math.atan2( h, ax - d/2);
      let   ang2B = Math.atan2(-h, ax - d/2);
      if (ang2B < ang2A) ang2B += 2*Math.PI;

      const ang1B = Math.atan2(-h, a);
      let   ang1A = Math.atan2( h, a);
      if (ang1A < ang1B) ang1A += 2*Math.PI;

      const N = 48, pts = [];

      for (let i = 0; i <= N; i++) {
        const t = ang2A + (ang2B - ang2A) * i / N;
        pts.push([d/2 + r2*Math.cos(t), r2*Math.sin(t)]);
      }
    
      for (let i = 1; i <= N; i++) {               
        const t = ang1B + (ang1A - ang1B) * i / N;
        pts.push([-d/2 + r1*Math.cos(t), r1*Math.sin(t)]);
      }

      const Np = pts.length;
      const positions = [ax, 0, 0], normals = [0, 0, 1];
      for (const p of pts) { positions.push(p[0], p[1], 0); normals.push(0, 0, 1); }

      const indices = [];
      for (let i = 0; i < Np; i++) indices.push(0, i+1, ((i+1) % Np) + 1);

      const vd = new B.VertexData();
      vd.positions = positions;
      vd.indices   = indices;
      vd.normals   = normals;
      vd.applyToMesh(lens, true);                   
    }

    return {
      update({ r1, r2, d }) {
        if (d < 0) d = 0;

        c1.scaling.set(r1, r1, 1); c1.position.set(-d/2, 0, 0);
        c2.scaling.set(r2, r2, 1); c2.position.set( d/2, 0, 0);

        // 1) Не пересекаются
        if (d >= r1 + r2) {
          lens.setEnabled(false);
          return ['ok', `Круги не пересекаются. S = 0 м²`];
        }

        if (d <= Math.abs(r1 - r2)) {
          const S = Math.PI * Math.min(r1, r2) ** 2;
          lens.setEnabled(false);
          return ['ok', `Один круг внутри другого. S = π·min(r₁,r₂)² = ${S.toFixed(3)} м²`];
        }

        const clip = x => Math.max(-1, Math.min(1, x));
        const t1 = Math.acos(clip((d*d + r1*r1 - r2*r2) / (2*d*r1)));
        const t2 = Math.acos(clip((d*d + r2*r2 - r1*r1) / (2*d*r2)));
        const rad = Math.sqrt(Math.max(0,
          (-d+r1+r2) * (d+r1-r2) * (d-r1+r2) * (d+r1+r2)));
        const S = r1*r1*t1 + r2*r2*t2 - 0.5*rad;

        lens.setEnabled(true);
        rebuildLens(r1, r2, d);
        return ['ok', `Частичное пересечение. S = ${S.toFixed(3)} м²`];
      }
    };
  }
});