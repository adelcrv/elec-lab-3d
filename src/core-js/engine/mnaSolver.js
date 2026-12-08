                                                                                      

                                    
             
                
                
                     
 

                                 
                     
                                       
                                          
                                         
 

const GMIN_SHUNT_SIEMENS = 1e-12;
const PIVOT_EPSILON = 1e-14;

/**
 * يحل مصفوفة التحليل العقدي المعدّل (Modified Nodal Analysis - MNA)
 * باستخدام الحذف الغاوسي مع الاختيار الجزئي للمحور (Partial Pivoting).
 */
export function solveMnaCircuit(
  circuit              ,
  passiveElements                     ,
  voltageSources                       
)                 {
  const nodes = Object.values(circuit.nodes);
  const groundNodes = nodes.filter((n) => n.isGroundReference);

  if (groundNodes.length === 0) {
    return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
  }

  const nonGroundNodes = nodes.filter((n) => !n.isGroundReference);
  const nodeColById = new Map                ();

  for (const g of groundNodes) {
    g.matrixIndex = 0;
    nodeColById.set(g.id, -1);
  }
  nonGroundNodes.forEach((n, idx) => {
    n.matrixIndex = idx + 1;
    nodeColById.set(n.id, idx);
  });

  const numN = nonGroundNodes.length;
  const numV = voltageSources.length;
  const dim = numN + numV;

  if (dim === 0) {
    const nodeVoltages                         = {};
    for (const g of groundNodes) nodeVoltages[g.id] = 0;
    return { converged: true, nodeVoltages, passiveCurrents: {}, sourceCurrents: {} };
  }

  const A                 = Array.from({ length: dim }, () => new Float64Array(dim));
  const z = new Float64Array(dim);

  // تنعيم عددي ضئيل (1 TΩ) يمنع المصفوفات المفردة للعقد المعزولة دون التأثير على الدقة الفيزيائية
  for (let i = 0; i < numN; i++) {
    A[i][i] += GMIN_SHUNT_SIEMENS;
  }

  // بصمات المقاومات والمواصل (Passive conductances)
  for (const elem of passiveElements) {
    if (!Number.isFinite(elem.resistance) || elem.resistance <= 0) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }
    const g = 1 / elem.resistance;
    const iA = nodeColById.get(elem.nodeA);
    const iB = nodeColById.get(elem.nodeB);
    if (iA === undefined || iB === undefined) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }

    if (iA >= 0) A[iA][iA] += g;
    if (iB >= 0) A[iB][iB] += g;
    if (iA >= 0 && iB >= 0) {
      A[iA][iB] -= g;
      A[iB][iA] -= g;
    }
  }

  // بصمات مصادر الجهد المثالية/شبه المثالية: V(nodeA) - V(nodeB) + R_int * I_src = V_rms
  for (let k = 0; k < numV; k++) {
    const src = voltageSources[k];
    if (!Number.isFinite(src.rmsVoltage) || !Number.isFinite(src.internalResistance) || src.internalResistance < 0) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }

    const rowV = numN + k;
    const iA = nodeColById.get(src.nodeA);
    const iB = nodeColById.get(src.nodeB);
    if (iA === undefined || iB === undefined) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }

    if (iA >= 0) {
      A[iA][rowV] -= 1;
      A[rowV][iA] += 1;
    }
    if (iB >= 0) {
      A[iB][rowV] += 1;
      A[rowV][iB] -= 1;
    }
    A[rowV][rowV] += src.internalResistance;
    z[rowV] = src.rmsVoltage;
  }

  // حل الجملة الخطية A * x = z بالاختيار الجزئي للمحور
  for (let col = 0; col < dim; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(A[col][col]);
    for (let r = col + 1; r < dim; r++) {
      const val = Math.abs(A[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }

    if (!Number.isFinite(maxAbs) || maxAbs < PIVOT_EPSILON) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }

    if (pivotRow !== col) {
      const tmpRow = A[col];
      A[col] = A[pivotRow];
      A[pivotRow] = tmpRow;
      const tmpZ = z[col];
      z[col] = z[pivotRow];
      z[pivotRow] = tmpZ;
    }

    const pivot = A[col][col];
    for (let r = col + 1; r < dim; r++) {
      const factor = A[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c < dim; c++) {
        A[r][c] -= factor * A[col][c];
      }
      z[r] -= factor * z[col];
    }
  }

  const x = new Float64Array(dim);
  for (let r = dim - 1; r >= 0; r--) {
    let sum = z[r];
    for (let c = r + 1; c < dim; c++) {
      sum -= A[r][c] * x[c];
    }
    const val = sum / A[r][r];
    if (!Number.isFinite(val)) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }
    x[r] = val;
  }

  const nodeVoltages                         = {};
  for (const g of groundNodes) {
    nodeVoltages[g.id] = 0;
  }
  nonGroundNodes.forEach((n, idx) => {
    nodeVoltages[n.id] = x[idx];
  });

  const passiveCurrents                         = {};
  for (const elem of passiveElements) {
    const vA = nodeVoltages[elem.nodeA];
    const vB = nodeVoltages[elem.nodeB];
    const current = (vA - vB) / elem.resistance;
    if (!Number.isFinite(current)) {
      return { converged: false, nodeVoltages: {}, passiveCurrents: {}, sourceCurrents: {} };
    }
    passiveCurrents[elem.id] = current;
  }

  const sourceCurrents                         = {};
  for (let k = 0; k < numV; k++) {
    const src = voltageSources[k];
    sourceCurrents[src.id] = x[numN + k];
  }

  return {
    converged: true,
    nodeVoltages,
    passiveCurrents,
    sourceCurrents
  };
}
