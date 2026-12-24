const mean = xs => xs.reduce((total,x)=>total+x,0)/xs.length;
const divide = (a,b) => b ? a/b : null;

// Two-way absolute agreement: random raters for the panel, fixed methods for model vs reference.
export function icc(matrix) {
  const n=matrix.length, k=matrix[0]?.length;
  if (n<2 || k<2) return null;
  const rows=matrix.map(mean);
  const columns=matrix[0].map((_,i)=>mean(matrix.map(row=>row[i])));
  const grand=mean(rows);
  const ss=xs=>xs.reduce((total,x)=>total+x*x,0);
  const subjects=k*ss(rows.map(x=>x-grand))/(n-1);
  const methods=n*ss(columns.map(x=>x-grand))/(k-1);
  const residual=ss(matrix.flatMap((row,i)=>row.map((x,j)=>x-rows[i]-columns[j]+grand)))/((n-1)*(k-1));
  return {
    single:divide(subjects-residual,subjects+(k-1)*residual+k*(methods-residual)/n),
    average:divide(subjects-residual,subjects+(methods-residual)/n)
  };
}

export function fleiss(votes) {
  const prevalence=mean(votes.flat());
  const agreement=mean(votes.map(row=>{
    const yes=row.reduce((n,x)=>n+x,0), no=row.length-yes;
    return (yes*(yes-1)+no*(no-1))/(row.length*(row.length-1));
  }));
  const chance=prevalence**2+(1-prevalence)**2;
  return {prevalence,agreement,kappa:divide(agreement-chance,1-chance)};
}

export function pairedBootstrap(byCondition) {
  let seed=20261224;
  const n=byCondition.zero[0].length;
  function estimate(runs,indexes) {
    const scores=runs.map(rows=>{
      let tp=0,fp=0,fn=0;
      for (const index of indexes) {
        const row=rows[index];
        tp+=row.tp;
        fp+=row.fp;
        fn+=row.fn;
      }
      return divide(2*tp,2*tp+fp+fn);
    });
    return scores.includes(null) ? null : mean(scores);
  }
  const samples={zero:[],few:[],difference:[]};
  for(let b=0;b<2000;b++){
    const indexes=Array.from({length:n},()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return Math.floor(n*seed/4294967296);
    });
    const zero=estimate(byCondition.zero,indexes), few=estimate(byCondition.few,indexes);
    if(zero!==null) samples.zero.push(zero);
    if(few!==null) samples.few.push(few);
    if(zero!==null && few!==null) samples.difference.push(few-zero);
  }
  for(const [key,values] of Object.entries(samples)){
    values.sort((a,b)=>a-b);
    const percentile=p=>values[Math.ceil(p*values.length)-1]??null;
    samples[key]={defined:values.length,lower:percentile(.025),upper:percentile(.975)};
  }
  return samples;
}
