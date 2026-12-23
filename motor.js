/* Motor de cálculo: RMI pela Lei 8.213/91 (média de até 36 salários em 48 meses), DIB de 03/1994 a 28/11/1999.
   Competências são 'AAAA-MM'. */
const Motor=(()=>{
  const n15=x=>+(+x).toPrecision(15);
  const trunc=(x,d)=>{const p=10**d;return Math.trunc(n15(x*p))/p};
  const round=(x,d)=>{const p=10**d,s=x<0?-1:1;return s*Math.floor(n15(Math.abs(x)*p)+.5)/p};
  const add=(ym,k)=>{const [y,m]=ym.split('-').map(Number),t=y*12+m-1+k;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')};
  const vig=(t,ym)=>{let v=null;for(const [a,b] of t){if(a>ym)break;v=b}return v};
  const IRSM=1.3967;

  function tabelas(D,extra=[]){
    const pos=D.pos.map(x=>x.slice()),min=D.minimo.slice(),teto=D.teto.slice(),por={};
    for(const r of [...D.novos,...extra])por[r[0]]=r;
    const ks=Object.keys(por).sort();
    for(const k of ks){const [a,f,m,t]=por[k];pos.push([a,f]);min.push([a,m]);teto.push([a,t])}
    const ord=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0;pos.sort(ord);min.sort(ord);teto.sort(ord);
    return{...D,pos,min,teto,fim:ks.pop().slice(0,4)+'-12'};
  }

  function rmi(e,T){
    const orig=e.modo==='planilha',dib=e.dib.slice(0,7),ini=add(dib,-48),idx=Object.fromEntries(T.idx),linhas=[];
    /* a lei corrige até o mês anterior à DIB; a planilha inclui também o índice do mês da DIB */
    const ref=idx[orig?dib:add(dib,-1)],comIrsm=orig||e.irsm!=='NÃO';
    let soma=0,somaSem=0,n=0;
    for(let k=0;k<48;k++){
      const c=add(ini,k),sc=+e.sc[c]||0,teto=vig(T.teto,c),cons=e.tetoSC==='NÃO'?sc:Math.min(sc,teto);
      /* 1ª linha da planilha: fator fica 1 por erro de referência */
      const fator=orig&&k===0?1:round(ref/idx[add(c,-1)],8),mult=c==='1993-08'?1000:1;
      const cheio=trunc(cons*fator*mult,2),sem=c<='1994-02'?trunc(cheio/IRSM,2):cheio,cor=comIrsm?cheio:sem;
      if(sc>0)n++;soma+=cor;somaSem+=sem;
      linhas.push({c,sc,teto,cons,fator:n15(fator*mult/(comIrsm||c>'1994-02'?1:IRSM)),cor,limitado:cons<sc});
    }
    soma=round(soma,2);somaSem=round(somaSem,2);
    const div=e.div24==='SIM'?24:n,tetoSB=vig(T.teto,dib),min=vig(T.min,dib);
    const fecha=s=>{const sb=div?trunc(s/div,2):0,sbt=e.tetoSB==='NÃO'?sb:Math.min(sb,tetoSB),b=trunc(sbt*e.coef,2);
      return{sb,sbt,valor:Math.max(b,min),noMinimo:b<=min,irt:e.tetoSB!=='NÃO'&&sb>tetoSB?trunc(sb/tetoSB,4):1}};
    const A=fecha(soma),S=fecha(somaSem);
    return{linhas,soma,n,div,tetoSB,min,...A,excede:A.sb>tetoSB,sem:S,temIrsm:linhas.some(l=>l.sc&&l.c<='1994-02')};
  }

  function evolucao(valor,dibFull,T,o){
    const dib=dibFull.slice(0,7),L=[];let b=valor,primeiro=true;
    const push=(c,f,ev)=>{const t=vig(T.teto,c),m=vig(T.min,c);L.push({c,base:b,teto:t,min:m,renda:Math.max(o.tetoSB==='NÃO'?b:Math.min(b,t),m),f,ev})};
    push(dib,null,'DIB');
    for(const [c,f] of T.pos){
      if(c<=dib||f===1)continue;
      if(f===null){push(c,null,c==='1998-12'?'Novo teto, EC 20/1998':'Novo teto, EC 41/2003');continue}
      let g=f,ev='Reajuste';
      if(primeiro){
        const p=(T.prim[c]||[]).find(x=>x[0]===dib);if(p){g=p[1];ev='Primeiro reajuste, proporcional'}else ev='Primeiro reajuste';
        if(o.irt>1){g=n15(g*o.irt);ev+=' com índice-teto'}
        primeiro=false;
      }
      b=trunc(b*g,2);if(o.manter==='NÃO')b=Math.min(b,vig(T.teto,c));push(c,round(g,6),ev);
    }
    return L;
  }

  function calcular(e,D,extra){
    const T=tabelas(D,extra),R=rmi(e,T);
    return{T,R,dev:evolucao(R.valor,e.dib,T,{tetoSB:e.tetoSB,manter:e.manter,irt:R.irt}),
      rec:evolucao(e.rmi,e.dib,T,{tetoSB:'SIM',manter:e.manter,irt:e.irtRec||1})};
  }
  return{calcular,tabelas,rmi,add,vig,trunc,round};
})();
if(typeof module!=='undefined')module.exports=Motor;
