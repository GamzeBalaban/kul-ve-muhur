// En fazla 3 tam ekran görsel. when: sahne başı, seçimden önce, sahne kapanışı.
export const CG: Record<string, { name: string; when: 'start' | 'choice' | 'end' }> = {
  b1_s06: { name: 'cg_esik_golgesi', when: 'choice' },
  b1_s07: { name: 'cg_kan_hatirlar', when: 'start' },
  b1_s13: { name: 'cg_nox_muhur', when: 'end' },
};
